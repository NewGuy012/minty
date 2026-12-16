import {
	type Bracket,
	DEFAULT_STATE_PROFILE,
	EITC_2026_SINGLE,
	FEDERAL_BRACKETS,
	FICA,
	type FilingStatus,
	getPropertyTaxProfile,
	parseStateId,
	PROPERTY_TAX_STATES,
	RETIREMENT_LIMITS_2026,
	STANDARD_DEDUCTION,
	STATE_PROFILES,
	type StateId,
	type StateProfile,
	STUDENT_LOAN_RATE_2026,
	TAX_YEAR,
} from "./benchmarks.ts";

export {
	type Bracket,
	EITC_2026_SINGLE,
	FEDERAL_BRACKETS,
	FICA,
	type FilingStatus,
	getPropertyTaxProfile,
	parseStateId,
	PROPERTY_TAX_STATES,
	RETIREMENT_LIMITS_2026,
	STANDARD_DEDUCTION,
	STATE_PROFILES,
	type StateId,
	type StateProfile,
	STUDENT_LOAN_RATE_2026,
	TAX_YEAR,
};

export const clamp = (value: number, min: number, max: number): number =>
	Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

const usd0 = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});
const compactUsd = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	notation: "compact",
	maximumFractionDigits: 1,
});

export function fmtUSD(value: number, decimals: 0 | 2 = 0): string {
	const safe = Math.abs(value) < 0.005 ? 0 : value;
	return (decimals === 2 ? usd2 : usd0).format(safe);
}

export function fmtPct(rate: number, decimals = 1): string {
	return `${(rate * 100).toFixed(decimals)}%`;
}

export function fmtCompact(value: number): string {
	const safe = Math.abs(value) < 0.5 ? 0 : value;
	return compactUsd.format(safe);
}

export interface TaxBucket {
	label: string;
	min: number;
	max: number;
	rate: number;
	taxableInBucket: number;
	tax: number;
}

function applyBrackets(taxableIncome: number, brackets: readonly Bracket[]) {
	const income = Math.max(0, taxableIncome);
	let prev = 0;
	let totalTax = 0;
	let marginalRate = 0;
	const buckets: TaxBucket[] = [];

	for (const [cap, rate] of brackets) {
		const taxableInBucket = income > prev ? Math.min(income, cap) - prev : 0;
		const tax = taxableInBucket * rate;
		totalTax += tax;
		if (taxableInBucket > 0) marginalRate = rate;
		buckets.push({
			label: `${Math.round(rate * 100)}%`,
			min: prev,
			max: cap,
			rate,
			taxableInBucket,
			tax,
		});
		prev = cap;
	}

	return {
		totalTax,
		marginalRate,
		effectiveRate: income > 0 ? totalTax / income : 0,
		buckets,
	};
}

/** Computes 2026 federal marginal tax buckets and effective rate on taxable income. */
export function calcMarginalTax(taxableIncome: number, status: FilingStatus = "single") {
	return applyBrackets(taxableIncome, FEDERAL_BRACKETS[status]);
}

/** Computes state income tax for representative 0%, flat, and progressive states. */
export function calcStateTax(taxableIncome: number, stateId: StateId) {
	const profile = STATE_PROFILES.get(stateId) ?? DEFAULT_STATE_PROFILE;
	const result = applyBrackets(taxableIncome, profile.brackets);
	return {
		stateId,
		name: profile.name,
		kind: profile.kind,
		tax: result.totalTax,
		marginalRate: result.marginalRate,
		effectiveRate: result.effectiveRate,
	};
}

export interface PaycheckInput {
	grossAnnual: number;
	stateId?: StateId;
	preTax401kPct?: number;
	employerMatchPct?: number;
	status?: FilingStatus;
}

/** Breaks down gross pay into federal, state, FICA payroll taxes, 401(k), and take-home pay. */
export function calcPaycheck({
	grossAnnual,
	stateId = "co",
	preTax401kPct = 0,
	employerMatchPct = 0,
	status = "single",
}: PaycheckInput) {
	const gross = Math.max(0, grossAnnual);
	const employee401k = Math.min(
		RETIREMENT_LIMITS_2026.k401Employee,
		gross * (clamp(preTax401kPct, 0, 100) / 100),
	);
	const employerMatch = Math.min(employee401k, gross * (clamp(employerMatchPct, 0, 100) / 100));
	const stateProfile = STATE_PROFILES.get(stateId) ?? DEFAULT_STATE_PROFILE;

	const federal = calcMarginalTax(Math.max(0, gross - employee401k - STANDARD_DEDUCTION[status]), status);
	const state = calcStateTax(Math.max(0, gross - employee401k - stateProfile.stdDeduction), stateId);

	// 401(k) deferrals reduce income tax, not FICA payroll taxes.
	const socialSecurity = Math.min(gross, FICA.ssWageBase) * FICA.ssRate;
	const addThreshold = FICA.additionalMedicareThreshold[status];
	const medicare =
		gross * FICA.medicareRate + Math.max(0, gross - addThreshold) * FICA.additionalMedicareRate;

	const totalTax = federal.totalTax + state.tax + socialSecurity + medicare;
	const netAnnual = Math.max(0, gross - employee401k - totalTax);

	return {
		grossAnnual: gross,
		employee401k,
		employerMatch,
		federalTax: federal.totalTax,
		stateTax: state.tax,
		socialSecurity,
		medicare,
		totalTax,
		netAnnual,
		netMonthly: netAnnual / 12,
		netBiweekly: netAnnual / 26,
		effectiveTaxRate: gross > 0 ? totalTax / gross : 0,
		marginalFederalRate: federal.marginalRate,
	};
}

export interface CompoundInput {
	principal: number;
	monthly: number;
	annualRate: number;
	years: number;
	feeRate?: number;
}

export interface CompoundPoint {
	year: number;
	balance: number;
	contributed: number;
	growth: number;
}

/** Projects monthly compounded growth and fee drag across a multi-year horizon. */
export function calcCompound({ principal, monthly, annualRate, years, feeRate = 0 }: CompoundInput) {
	const yrs = Math.max(0, Math.round(years));
	const p0 = Math.max(0, principal);
	const m0 = Math.max(0, monthly);
	const rNet = Math.max(-0.99, annualRate - feeRate) / 12;
	const rGross = Math.max(-0.99, annualRate) / 12;

	let balance = p0;
	let grossBalance = p0;
	let contributed = p0;
	const series: CompoundPoint[] = [{ year: 0, balance: p0, contributed: p0, growth: 0 }];

	for (let y = 1; y <= yrs; y++) {
		for (let m = 0; m < 12; m++) {
			balance = balance * (1 + rNet) + m0;
			grossBalance = grossBalance * (1 + rGross) + m0;
			contributed += m0;
		}
		series.push({
			year: y,
			balance,
			contributed,
			growth: balance - contributed,
		});
	}

	return {
		finalBalance: balance,
		totalContributed: contributed,
		totalGrowth: balance - contributed,
		feeDrag: Math.max(0, grossBalance - balance),
		series,
	};
}

/** Projects simple interest with end-of-month contributions matching calcCompound timing. */
export function calcSimpleInterest({
	principal,
	monthly,
	annualRate,
	years,
}: Omit<CompoundInput, "feeRate">) {
	const yrs = Math.max(0, Math.round(years));
	const p0 = Math.max(0, principal);
	const m0 = Math.max(0, monthly);
	const rMonth = Math.max(0, annualRate) / 12;

	let contributed = p0;
	let interest = 0;
	const series: CompoundPoint[] = [{ year: 0, balance: p0, contributed: p0, growth: 0 }];

	for (let y = 1; y <= yrs; y++) {
		for (let m = 0; m < 12; m++) {
			interest += contributed * rMonth;
			contributed += m0;
		}
		series.push({
			year: y,
			balance: contributed + interest,
			contributed,
			growth: interest,
		});
	}

	return {
		finalBalance: contributed + interest,
		totalContributed: contributed,
		totalGrowth: interest,
		series,
	};
}

export interface LoanInput {
	principal: number;
	annualRate: number;
	months: number;
	extraMonthly?: number;
}

export interface LoanYearPoint {
	year: number;
	remainingBalance: number;
	interestPaidYear: number;
	principalPaidYear: number;
	cumulativeInterest: number;
}

/** Computes standard loan amortization, payoff acceleration, and 0% APR edge cases. */
export function calcAmortizedLoan({ principal, annualRate, months, extraMonthly = 0 }: LoanInput) {
	const p = Math.max(0, principal);
	const term = Math.max(1, Math.round(months));
	const extra = Math.max(0, extraMonthly);
	const r = Math.max(0, annualRate) / 12;

	if (p === 0) {
		return {
			monthlyPayment: 0,
			actualMonthlyWithExtra: 0,
			totalInterest: 0,
			totalPaid: 0,
			payoffMonths: 0,
			series: [{ year: 0, remainingBalance: 0, interestPaidYear: 0, principalPaidYear: 0, cumulativeInterest: 0 }],
		};
	}

	const monthlyPayment =
		r === 0 ? p / term : (p * r * (1 + r) ** term) / ((1 + r) ** term - 1);

	let balance = p;
	let totalInterest = 0;
	let totalPaid = 0;
	let payoffMonths = 0;
	let interestYear = 0;
	let principalYear = 0;
	const series: LoanYearPoint[] = [
		{ year: 0, remainingBalance: p, interestPaidYear: 0, principalPaidYear: 0, cumulativeInterest: 0 },
	];

	for (let m = 1; m <= term && balance > 0.005; m++) {
		const interest = balance * r;
		const payment = Math.min(balance + interest, monthlyPayment + extra);
		const principalPaid = payment - interest;
		balance = Math.max(0, balance - principalPaid);
		totalInterest += interest;
		totalPaid += payment;
		interestYear += interest;
		principalYear += principalPaid;
		payoffMonths = m;

		if (m % 12 === 0 || balance <= 0.005) {
			series.push({
				year: Math.ceil(m / 12),
				remainingBalance: balance,
				interestPaidYear: interestYear,
				principalPaidYear: principalYear,
				cumulativeInterest: totalInterest,
			});
			interestYear = 0;
			principalYear = 0;
		}
	}

	return {
		monthlyPayment,
		actualMonthlyWithExtra: monthlyPayment + extra,
		totalInterest,
		totalPaid,
		payoffMonths,
		series,
	};
}

export interface PayoffPoint {
	month: number;
	balance: number;
	cumulativeInterest: number;
}

function simulateRevolvingPayoff({
	startBalance,
	monthlyRate,
	monthlyPayment,
	startMonth = 0,
	initialInterest = 0,
	initialPaid = 0,
	initialSeries,
}: {
	startBalance: number;
	monthlyRate: number;
	monthlyPayment: number;
	startMonth?: number;
	initialInterest?: number;
	initialPaid?: number;
	initialSeries?: PayoffPoint[];
}) {
	const firstMonthInterest = startBalance * monthlyRate;
	const neverPaysOff = startBalance > 0.01 && monthlyPayment <= firstMonthInterest + 1e-6;
	let current = startBalance;
	let totalInterest = initialInterest;
	let totalPaid = initialPaid;
	const maxMonths = startMonth + (neverPaysOff ? 60 : 600);
	const series: PayoffPoint[] = initialSeries
		? [...initialSeries]
		: [{ month: startMonth, balance: startBalance, cumulativeInterest: initialInterest }];
	let months = startMonth;

	for (let m = startMonth + 1; m <= maxMonths && current > 0.01; m++) {
		const interest = current * monthlyRate;
		const payment = neverPaysOff ? monthlyPayment : Math.min(current + interest, monthlyPayment);
		current = Math.max(0, current + interest - payment);
		totalInterest += interest;
		totalPaid += payment;
		months = m;
		if (m % 3 === 0 || current <= 0.01 || m === maxMonths) {
			series.push({ month: m, balance: current, cumulativeInterest: totalInterest });
		}
	}

	return {
		neverPaysOff,
		payoffMonths: neverPaysOff ? null : months,
		totalInterest,
		totalPaid,
		firstMonthInterest,
		series,
	};
}

/** Simulates revolving credit card payoff and flags negative amortization traps. */
export function calcCreditCardPayoff({
	balance,
	apr,
	monthlyPayment,
}: {
	balance: number;
	apr: number;
	monthlyPayment: number;
}) {
	const b0 = Math.max(0, balance);
	const r = Math.max(0, apr) / 12;
	const pmt = Math.max(0, monthlyPayment);

	if (b0 <= 0.01) {
		return {
			neverPaysOff: false,
			payoffMonths: 0 as number | null,
			totalInterest: 0,
			totalPaid: 0,
			firstMonthInterest: 0,
			series: [{ month: 0, balance: 0, cumulativeInterest: 0 }],
		};
	}

	return simulateRevolvingPayoff({ startBalance: b0, monthlyRate: r, monthlyPayment: pmt });
}

/** Simulates a 0% deferred-interest promo that bills retroactive interest if any balance remains at month promoMonths. */
export function calcDeferredInterestPayoff({
	balance,
	apr,
	monthlyPayment,
	promoMonths = 12,
}: {
	balance: number;
	apr: number;
	monthlyPayment: number;
	promoMonths?: number;
}) {
	const b0 = Math.max(0, balance);
	const r = Math.max(0, apr) / 12;
	const pmt = Math.max(0, monthlyPayment);
	const promo = Math.max(1, Math.round(promoMonths));

	if (b0 <= 0.01) {
		return {
			neverPaysOff: false,
			payoffMonths: 0 as number | null,
			totalInterest: 0,
			totalPaid: 0,
			firstMonthInterest: 0,
			retroactiveHit: 0,
			triggeredDeferred: false,
			cliffBalance: 0,
			series: [{ month: 0, balance: 0, cumulativeInterest: 0 }],
		};
	}

	let current = b0;
	let deferredAccrued = 0;
	let totalPaid = 0;
	let months = 0;
	const series: PayoffPoint[] = [{ month: 0, balance: b0, cumulativeInterest: 0 }];

	for (let m = 1; m <= promo && current > 0.01; m++) {
		deferredAccrued += current * r;
		const payment = Math.min(current, pmt);
		current = Math.max(0, current - payment);
		totalPaid += payment;
		months = m;
		if (current <= 0.01) {
			series.push({ month: m, balance: 0, cumulativeInterest: 0 });
			break;
		}
		if (m < promo && (m % 3 === 0 || m === promo - 1)) {
			series.push({ month: m, balance: current, cumulativeInterest: 0 });
		}
	}

	if (current <= 0.01) {
		return {
			neverPaysOff: false,
			payoffMonths: months,
			totalInterest: 0,
			totalPaid,
			firstMonthInterest: 0,
			retroactiveHit: 0,
			triggeredDeferred: false,
			cliffBalance: 0,
			series,
		};
	}

	const retroactiveHit = deferredAccrued;
	const postCliffBalance = current + retroactiveHit;
	series.push({ month: promo, balance: postCliffBalance, cumulativeInterest: retroactiveHit });

	const rest = simulateRevolvingPayoff({
		startBalance: postCliffBalance,
		monthlyRate: r,
		monthlyPayment: pmt,
		startMonth: promo,
		initialInterest: retroactiveHit,
		initialPaid: totalPaid,
		initialSeries: series,
	});

	return {
		...rest,
		retroactiveHit,
		triggeredDeferred: true,
		cliffBalance: postCliffBalance,
	};
}

/** Estimates a 300–850 FICO score from its 5 weighted factors and maps to borrowing APRs. */
export function calcCreditScore({
	onTimePct,
	utilizationPct,
	historyYears,
	inquiries,
}: {
	onTimePct: number;
	utilizationPct: number;
	historyYears: number;
	inquiries: number;
}) {
	// shortcut: transparent educational approximation of the 5 FICO weights (35/30/15/10/10)
	const onTime = clamp(onTimePct, 65, 100);
	const util = clamp(utilizationPct, 0, 100);
	const yrs = clamp(historyYears, 0, 20);
	const pulls = clamp(inquiries, 0, 10);

	const payScore = ((onTime - 65) / 35) ** 1.8;
	const utilScore = util <= 5 ? 1 : util <= 30 ? 1 - ((util - 5) / 25) * 0.25 : 0.75 * (1 - (util - 30) / 70);
	const ageScore = Math.sqrt(yrs / 20);
	const mixScore = 0.72;
	const newScore = Math.max(0, 1 - pulls * 0.14);

	const raw = 300 + 550 * (0.35 * payScore + 0.3 * utilScore + 0.15 * ageScore + 0.1 * mixScore + 0.1 * newScore);
	const score = Math.round(clamp(raw, 300, 850));

	const tier =
		score >= 760 ? "Exceptional" : score >= 700 ? "Good" : score >= 660 ? "Fair" : "Subprime";
	const autoApr = score >= 760 ? 0.054 : score >= 700 ? 0.069 : score >= 660 ? 0.098 : 0.145;
	const mortgageApr = score >= 760 ? 0.061 : score >= 700 ? 0.065 : score >= 660 ? 0.071 : 0.079;

	return {
		score,
		tier,
		autoApr,
		mortgageApr,
		factors: [
			{ label: "Payment History (35%)", scorePct: Math.round(payScore * 100) },
			{ label: "Credit Utilization (30%)", scorePct: Math.round(utilScore * 100) },
			{ label: "Credit History Age (15%)", scorePct: Math.round(ageScore * 100) },
			{ label: "Credit Mix (10%)", scorePct: Math.round(mixScore * 100) },
			{ label: "New Inquiries (10%)", scorePct: Math.round(newScore * 100) },
		],
	};
}

/** Compares tax savings from a deduction against a dollar-for-dollar tax credit. */
export function calcDeductionVsCredit({
	grossIncome,
	status = "single",
	extraDeduction = 0,
	taxCredit = 0,
	alreadyItemizing = false,
}: {
	grossIncome: number;
	status?: FilingStatus;
	extraDeduction?: number;
	taxCredit?: number;
	alreadyItemizing?: boolean;
}) {
	const stdDed = STANDARD_DEDUCTION[status];
	const baseTaxable = Math.max(0, grossIncome - stdDed);
	const baseline = calcMarginalTax(baseTaxable, status);

	const afterDeductionTaxable = alreadyItemizing
		? Math.max(0, baseTaxable - Math.max(0, extraDeduction))
		: Math.max(0, grossIncome - Math.max(stdDed, extraDeduction));
	const afterDeduction = calcMarginalTax(afterDeductionTaxable, status);

	const deductionSavings = Math.max(0, baseline.totalTax - afterDeduction.totalTax);
	const creditSavings = Math.min(baseline.totalTax, Math.max(0, taxCredit));

	return {
		baselineTax: baseline.totalTax,
		marginalRate: baseline.marginalRate,
		deductionSavings,
		creditSavings,
		winner: creditSavings >= deductionSavings ? ("credit" as const) : ("deduction" as const),
	};
}

export interface RentVsBuyInput {
	homePrice: number;
	downPaymentPct: number;
	mortgageRate: number;
	annualRent: number;
	rentGrowthRate?: number;
	homeAppreciationRate?: number;
	investmentReturnRate?: number;
	propertyTaxRate?: number;
	maintenanceRate?: number;
	years?: number;
}

/** Compares buyer net equity (after closing, maintenance, PMI, and selling fees) vs investing renter savings. */
export function calcRentVsBuy({
	homePrice,
	downPaymentPct,
	mortgageRate,
	annualRent,
	rentGrowthRate = 0.03,
	homeAppreciationRate = 0.035,
	investmentReturnRate = 0.07,
	propertyTaxRate = 0.011,
	maintenanceRate = 0.01,
	years = 12,
}: RentVsBuyInput) {
	const price = Math.max(0, homePrice);
	const dpPct = clamp(downPaymentPct, 0, 100) / 100;
	const downPayment = price * dpPct;
	const loanPrincipal = price - downPayment;
	const buyerClosing = price * 0.03;
	const sellerClosingPct = 0.06;
	const yrs = Math.max(1, Math.round(years));

	const loan = calcAmortizedLoan({ principal: loanPrincipal, annualRate: mortgageRate, months: 360 });
	const monthlyPI = loan.monthlyPayment;
	const monthlyInvestRate = investmentReturnRate / 12;

	let homeValue = price;
	let remainingLoan = loanPrincipal;
	let rentPortfolio = downPayment + buyerClosing;
	let buySurplusPortfolio = 0;
	let monthlyRent = Math.max(0, annualRent) / 12;
	const rLoan = Math.max(0, mortgageRate) / 12;

	const series: { year: number; buyNetWealth: number; rentNetWealth: number }[] = [
		{ year: 0, buyNetWealth: downPayment - price * sellerClosingPct, rentNetWealth: rentPortfolio },
	];

	let finalMonthlyBuyCost = 0;
	let finalMonthlyRentCost = monthlyRent;

	for (let y = 1; y <= yrs; y++) {
		for (let m = 0; m < 12; m++) {
			const interest = remainingLoan * rLoan;
			const principalPaid = Math.min(remainingLoan, Math.max(0, monthlyPI - interest));
			remainingLoan = Math.max(0, remainingLoan - principalPaid);

			const pmi = remainingLoan > price * 0.78 && dpPct < 0.2 ? (loanPrincipal * 0.006) / 12 : 0;
			const monthlyBuyOutflow =
				monthlyPI +
				pmi +
				(homeValue * propertyTaxRate) / 12 +
				(homeValue * 0.0045) / 12 +
				(homeValue * maintenanceRate) / 12;

			const diff = monthlyBuyOutflow - monthlyRent;
			rentPortfolio = rentPortfolio * (1 + monthlyInvestRate) + Math.max(0, diff);
			buySurplusPortfolio = buySurplusPortfolio * (1 + monthlyInvestRate) + Math.max(0, -diff);

			homeValue *= 1 + homeAppreciationRate / 12;
			finalMonthlyBuyCost = monthlyBuyOutflow;
			finalMonthlyRentCost = monthlyRent;
		}
		monthlyRent *= 1 + rentGrowthRate;

		const netSaleProceeds = homeValue * (1 - sellerClosingPct) - remainingLoan + buySurplusPortfolio;
		series.push({ year: y, buyNetWealth: netSaleProceeds, rentNetWealth: rentPortfolio });
	}

	const last = series[series.length - 1] ?? { year: 0, buyNetWealth: 0, rentNetWealth: 0 };
	return {
		downPayment,
		monthlyPI,
		finalMonthlyBuyCost,
		finalMonthlyRentCost,
		buyNetWealth: last.buyNetWealth,
		rentNetWealth: last.rentNetWealth,
		winner: last.buyNetWealth >= last.rentNetWealth ? ("buy" as const) : ("rent" as const),
		series,
	};
}

/** Models federal tax-dollar allocation and 2026 UI + EITC support during income drops. */
export function calcSafetyNet({
	annualIncome,
	monthsUnemployed = 0,
	hasChild = false,
}: {
	annualIncome: number;
	monthsUnemployed?: number;
	hasChild?: boolean;
}) {
	const fullIncome = Math.max(0, annualIncome);
	const monthsOff = clamp(monthsUnemployed, 0, 6);
	const earnedIncome = fullIncome * ((12 - monthsOff) / 12);

	const weeklyWage = fullIncome / 52;
	const weeksOff = Math.min(26, monthsOff * 4.33);
	const uiBenefit = weeksOff * Math.min(550, weeklyWage * 0.45);

	// 2026 EITC: childless single max $664 / $19,540 phaseout; 1-child scaled reference
	const eitcRule = hasChild
		? { maxCredit: 4_427, phaseInEnd: 12_730, plateauEnd: 23_350, phaseoutEnd: 51_593 }
		: {
				maxCredit: EITC_2026_SINGLE.maxCredit,
				phaseInEnd: 8_750,
				plateauEnd: 10_620,
				phaseoutEnd: EITC_2026_SINGLE.phaseoutEnd,
			};

	let eitcCredit = 0;
	if (earnedIncome > 0 && earnedIncome < eitcRule.phaseoutEnd) {
		if (earnedIncome < eitcRule.phaseInEnd) {
			eitcCredit = eitcRule.maxCredit * (earnedIncome / eitcRule.phaseInEnd);
		} else if (earnedIncome <= eitcRule.plateauEnd) {
			eitcCredit = eitcRule.maxCredit;
		} else {
			eitcCredit =
				eitcRule.maxCredit *
				((eitcRule.phaseoutEnd - earnedIncome) / (eitcRule.phaseoutEnd - eitcRule.plateauEnd));
		}
	}

	const totalResources = earnedIncome + uiBenefit + eitcCredit;
	// shortcut: representative federal + payroll budget shares for educational illustration
	const taxDollarSplit = [
		{ label: "Health & Medicare", pct: 28 },
		{ label: "Social Security", pct: 24 },
		{ label: "Safety Net & Education", pct: 20 },
		{ label: "National Defense", pct: 14 },
		{ label: "Net Interest on Debt", pct: 14 },
	];

	return {
		earnedIncome,
		uiBenefit,
		eitcCredit,
		totalResources,
		replacementPct: fullIncome > 0 ? totalResources / fullIncome : 0,
		taxDollarSplit,
	};
}

/** Compares Roth vs. Traditional 401(k) after-tax wealth at equal take-home paycheck cost. */
export function calcRothVsTrad({
	grossAnnual,
	contribPct,
	matchPct,
	retireTaxRate,
	stateId = "co",
	annualReturn = 0.075,
	years = 30,
}: {
	grossAnnual: number;
	contribPct: number;
	matchPct: number;
	retireTaxRate: number;
	stateId?: StateId;
	annualReturn?: number;
	years?: number;
}) {
	const salary = Math.max(0, grossAnnual);
	const effectivePct = salary > 0 ? Math.min(contribPct, (RETIREMENT_LIMITS_2026.k401Employee / salary) * 100) : 0;
	const effectiveMatchPct = Math.min(effectivePct, matchPct);

	const pay0 = calcPaycheck({ grossAnnual: salary, stateId, preTax401kPct: 0 });
	const payTrad = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: effectivePct,
		employerMatchPct: effectiveMatchPct,
	});

	const employeeAnnual = payTrad.employee401k;
	const matchAnnual = payTrad.employerMatch;
	const taxSavedNow = Math.max(0, payTrad.netAnnual + employeeAnnual - pay0.netAnnual);

	const stateProfile = STATE_PROFILES.get(stateId) ?? DEFAULT_STATE_PROFILE;
	const stateMarginal = calcStateTax(Math.max(0, salary - stateProfile.stdDeduction), stateId).marginalRate;
	const marginalCombinedNow =
		employeeAnnual > 0 ? taxSavedNow / employeeAnnual : pay0.marginalFederalRate + stateMarginal;

	const userCurve = calcCompound({
		principal: 0,
		monthly: (employeeAnnual + matchAnnual) / 12,
		annualRate: annualReturn,
		years,
	});
	const empCurve = calcCompound({
		principal: 0,
		monthly: employeeAnnual / 12,
		annualRate: annualReturn,
		years,
	});
	const taxBreakCurve = calcCompound({
		principal: 0,
		monthly: taxSavedNow / 12,
		annualRate: annualReturn,
		years,
	});

	const fullEffectivePct = salary > 0 ? Math.min(matchPct, (RETIREMENT_LIMITS_2026.k401Employee / salary) * 100) : 0;
	const fullMatchPay = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: fullEffectivePct,
		employerMatchPct: fullEffectivePct,
	});
	const fullEmployeeAnnual = fullMatchPay.employee401k;
	const fullMatchAnnual = fullMatchPay.employerMatch;
	const fullTaxSavedNow = Math.max(0, fullMatchPay.netAnnual + fullEmployeeAnnual - pay0.netAnnual);

	const fullUserCurve = calcCompound({
		principal: 0,
		monthly: (fullEmployeeAnnual + fullMatchAnnual) / 12,
		annualRate: annualReturn,
		years,
	});
	const fullEmpCurve = calcCompound({
		principal: 0,
		monthly: fullEmployeeAnnual / 12,
		annualRate: annualReturn,
		years,
	});
	const fullTaxBreakCurve = calcCompound({
		principal: 0,
		monthly: fullTaxSavedNow / 12,
		annualRate: annualReturn,
		years,
	});

	const series = userCurve.series.map((pt, idx) => {
		const empBal = empCurve.series[idx]?.balance ?? 0;
		const matchBal = pt.balance - empBal;
		const taxBreakBal = taxBreakCurve.series[idx]?.balance ?? 0;

		const fullEmpBal = fullEmpCurve.series[idx]?.balance ?? 0;
		const fullTotalBal = fullUserCurve.series[idx]?.balance ?? 0;
		const fullMatchBal = fullTotalBal - fullEmpBal;
		const fullTaxBreakBal = fullTaxBreakCurve.series[idx]?.balance ?? 0;

		return {
			year: pt.year,
			grossBalance: pt.balance,
			reinvestedTaxBreak: taxBreakBal,
			rothAfterTax: empBal + matchBal * (1 - retireTaxRate),
			tradAfterTax: pt.balance * (1 - retireTaxRate) + taxBreakBal,
			fullMatchRothAfterTax: fullEmpBal + fullMatchBal * (1 - retireTaxRate),
			fullMatchTradAfterTax: fullTotalBal * (1 - retireTaxRate) + fullTaxBreakBal,
		};
	});

	const finalPt = series[series.length - 1] ?? {
		year: 0,
		grossBalance: 0,
		reinvestedTaxBreak: 0,
		rothAfterTax: 0,
		tradAfterTax: 0,
		fullMatchRothAfterTax: 0,
		fullMatchTradAfterTax: 0,
	};

	return {
		employeeAnnual,
		matchAnnual,
		fullMatchAnnual,
		taxSavedNow,
		nowFederalMarginal: pay0.marginalFederalRate,
		marginalCombinedNow,
		userGrossBalance: finalPt.grossBalance,
		reinvestedTaxBreak: finalPt.reinvestedTaxBreak,
		rothAfterTax: finalPt.rothAfterTax,
		tradAfterTax: finalPt.tradAfterTax,
		fullMatchGrossBalance: fullUserCurve.finalBalance,
		fullMatchRothAfterTax: finalPt.fullMatchRothAfterTax,
		fullMatchTradAfterTax: finalPt.fullMatchTradAfterTax,
		series,
	};
}
