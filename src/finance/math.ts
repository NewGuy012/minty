import {
	type Bracket,
	DEFAULT_STATE_PROFILE,
	EITC_2026_SINGLE,
	FEDERAL_BRACKETS,
	FICA,
	type FilingStatus,
	HSA_2026,
	LTCG_BRACKETS_2026,
	NIIT_2026,
	RETIREMENT_LIMITS_2026,
	STANDARD_DEDUCTION,
	STATE_PROFILES,
	SUPPLEMENTAL_WITHHOLDING_RATE,
	type StateId,
} from "./benchmarks.ts";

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

interface TaxBucket {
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
function calcStateTax(taxableIncome: number, stateId: StateId) {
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

interface PaycheckInput {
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

interface CompoundInput {
	principal: number;
	monthly: number;
	annualRate: number;
	years: number;
	feeRate?: number;
}

interface CompoundPoint {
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

interface LoanInput {
	principal: number;
	annualRate: number;
	months: number;
	extraMonthly?: number;
}

interface LoanYearPoint {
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

interface PayoffPoint {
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

interface RentVsBuyInput {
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

	const unitCurve = calcCompound({
		principal: 0,
		monthly: 1 / 12,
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

	const series = unitCurve.series.map(({ year, balance: perDollar }) => {
		const grossBalance = (employeeAnnual + matchAnnual) * perDollar;
		const empBal = employeeAnnual * perDollar;
		const matchBal = matchAnnual * perDollar;
		const reinvestedTaxBreak = taxSavedNow * perDollar;
		const fullTotalBal = (fullEmployeeAnnual + fullMatchAnnual) * perDollar;
		const fullEmpBal = fullEmployeeAnnual * perDollar;
		const fullMatchBal = fullMatchAnnual * perDollar;
		const fullTaxBreakBal = fullTaxSavedNow * perDollar;

		return {
			year,
			grossBalance,
			reinvestedTaxBreak,
			rothAfterTax: empBal + matchBal * (1 - retireTaxRate),
			tradAfterTax: grossBalance * (1 - retireTaxRate) + reinvestedTaxBreak,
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
		fullMatchGrossBalance: (fullEmployeeAnnual + fullMatchAnnual) * unitCurve.finalBalance,
		fullMatchRothAfterTax: finalPt.fullMatchRothAfterTax,
		fullMatchTradAfterTax: finalPt.fullMatchTradAfterTax,
		series,
	};
}

function calcMedicalOutOfPocket(
	medicalBills: number,
	deductible: number,
	coinsurance: number,
	maxOop: number,
) {
	const bills = Math.max(0, medicalBills);
	if (bills <= deductible) return bills;
	return Math.min(maxOop, deductible + (bills - deductible) * coinsurance);
}

/** Compares 1-year net HDHP + HSA cost vs PPO and 20-year triple-tax HSA growth vs taxable brokerage. */
export function calcHsaVsPpo({
	grossIncome,
	expectedMedical,
	hsaEmployeeContrib,
	stateId = "co",
	years = 20,
	annualReturn = 0.075,
	employerSeed = 500,
}: {
	grossIncome: number;
	expectedMedical: number;
	hsaEmployeeContrib: number;
	stateId?: StateId;
	years?: number;
	annualReturn?: number;
	employerSeed?: number;
}) {
	const gross = Math.max(0, grossIncome);
	const seed = Math.max(0, employerSeed);
	const employeeHsa = clamp(hsaEmployeeContrib, 0, Math.max(0, HSA_2026.selfLimit - seed));
	const totalHsaContrib = employeeHsa + seed;

	const hdhpPremium = 2_160;
	const ppoPremium = 4_560;
	const hdhpOop = calcMedicalOutOfPocket(expectedMedical, 2_000, 0.2, 6_000);
	const ppoOop = calcMedicalOutOfPocket(expectedMedical, 500, 0.2, 3_500);

	const stateProfile = STATE_PROFILES.get(stateId) ?? DEFAULT_STATE_PROFILE;
	const fedBefore = calcMarginalTax(Math.max(0, gross - STANDARD_DEDUCTION.single), "single").totalTax;
	const fedAfter = calcMarginalTax(Math.max(0, gross - employeeHsa - STANDARD_DEDUCTION.single), "single").totalTax;
	const stateBefore = calcStateTax(Math.max(0, gross - stateProfile.stdDeduction), stateId).tax;
	const stateAfter = calcStateTax(Math.max(0, gross - employeeHsa - stateProfile.stdDeduction), stateId).tax;
	const ssSaved =
		Math.max(0, Math.min(gross, FICA.ssWageBase) - Math.min(Math.max(0, gross - employeeHsa), FICA.ssWageBase)) *
		FICA.ssRate;
	const medSaved =
		(gross * FICA.medicareRate +
			Math.max(0, gross - FICA.additionalMedicareThreshold.single) * FICA.additionalMedicareRate) -
		(Math.max(0, gross - employeeHsa) * FICA.medicareRate +
			Math.max(0, gross - employeeHsa - FICA.additionalMedicareThreshold.single) * FICA.additionalMedicareRate);

	const hsaTaxSaved = Math.max(0, fedBefore - fedAfter + (stateBefore - stateAfter) + ssSaved + medSaved);
	const hdhpNetCost = hdhpPremium + hdhpOop - seed - hsaTaxSaved;
	const ppoNetCost = ppoPremium + ppoOop;

	// Equal paycheck cash cost invested in taxable brokerage (no employer seed, 15% LTCG tax on growth)
	const afterTaxSelfCost = Math.max(0, employeeHsa - hsaTaxSaved);
	const hsaGrowth = calcCompound({ principal: 0, monthly: totalHsaContrib / 12, annualRate: annualReturn, years });
	const taxableGrowth = calcCompound({ principal: 0, monthly: afterTaxSelfCost / 12, annualRate: annualReturn, years });
	const series = hsaGrowth.series.map((pt, idx) => {
		const taxPt = taxableGrowth.series[idx] ?? { balance: 0, contributed: 0, growth: 0 };
		return {
			year: pt.year,
			hsaBalance: pt.balance,
			taxableAfterTax: taxPt.contributed + Math.max(0, taxPt.growth) * (1 - 0.15),
		};
	});
	const finalPt = series[series.length - 1] ?? { year: 0, hsaBalance: 0, taxableAfterTax: 0 };

	return {
		employeeHsa,
		employerSeed: seed,
		totalHsaContrib,
		hsaTaxSaved,
		hdhpPremium,
		ppoPremium,
		hdhpOop,
		ppoOop,
		hdhpNetCost,
		ppoNetCost,
		annualSavingsVsPpo: ppoNetCost - hdhpNetCost,
		hsa20YrBalance: finalPt.hsaBalance,
		taxable20YrAfterTax: finalPt.taxableAfterTax,
		series,
	};
}

function calcStackedLtcgTax(ordinaryTaxable: number, gain: number, status: FilingStatus): number {
	const g = Math.max(0, gain);
	if (g === 0) return 0;
	let prev = 0;
	let tax = 0;
	for (const [cap, rate] of LTCG_BRACKETS_2026[status]) {
		const slice = Math.max(0, Math.min(ordinaryTaxable + g, cap) - Math.max(ordinaryTaxable, prev));
		tax += slice * rate;
		prev = cap;
	}
	return tax;
}

/** Computes stacked 2026 LTCG brackets, 3.8% NIIT, short-term vs long-term tax, and loss harvesting savings. */
export function calcCapitalGains({
	ordinaryIncome,
	realizedGain,
	harvestedLoss = 0,
	status = "single",
}: {
	ordinaryIncome: number;
	realizedGain: number;
	harvestedLoss?: number;
	status?: FilingStatus;
}) {
	const income = Math.max(0, ordinaryIncome);
	const gain = Math.max(0, realizedGain);
	const loss = Math.max(0, harvestedLoss);
	const ordinaryTaxable = Math.max(0, income - STANDARD_DEDUCTION[status]);
	const niitThresh = NIIT_2026.threshold[status];

	const niitForGain = (g: number) =>
		g > 0 ? NIIT_2026.rate * Math.min(g, Math.max(0, income + g - niitThresh)) : 0;

	const baseOrdTax = calcMarginalTax(ordinaryTaxable, status).totalTax;
	const shortTermFedTax = calcMarginalTax(ordinaryTaxable + gain, status).totalTax - baseOrdTax;
	const shortTermNiit = niitForGain(gain);
	const shortTermTotalTax = shortTermFedTax + shortTermNiit;

	const longTermFedTax = calcStackedLtcgTax(ordinaryTaxable, gain, status);
	const longTermNiit = niitForGain(gain);
	const longTermTotalTax = longTermFedTax + longTermNiit;

	const netAfterLoss = gain - loss;
	let harvestedTax: number;
	let ordinaryLossOffset = 0;
	if (netAfterLoss >= 0) {
		harvestedTax = calcStackedLtcgTax(ordinaryTaxable, netAfterLoss, status) + niitForGain(netAfterLoss);
	} else {
		ordinaryLossOffset = Math.min(NIIT_2026.capitalLossOrdinaryCap, -netAfterLoss);
		const reducedOrdTax = calcMarginalTax(Math.max(0, ordinaryTaxable - ordinaryLossOffset), status).totalTax;
		harvestedTax = -(baseOrdTax - reducedOrdTax);
	}

	return {
		shortTermTotalTax,
		longTermFedTax,
		longTermNiit,
		longTermTotalTax,
		harvestedTax,
		ordinaryLossOffset,
		holdingSavings: Math.max(0, shortTermTotalTax - longTermTotalTax),
		harvestingSavings: Math.max(0, longTermTotalTax - harvestedTax),
		netProceedsShortTerm: Math.max(0, gain - shortTermTotalTax),
		netProceedsLongTerm: Math.max(0, gain - longTermTotalTax),
		netProceedsHarvested: Math.max(0, gain - Math.max(0, harvestedTax)),
		effectiveLtcgRate: gain > 0 ? longTermTotalTax / gain : 0,
	};
}

/** Models RSU vesting taxes (22% supplemental withholding vs actual marginal gap) and 3-yr diversification. */
export function calcRsuVesting({
	baseSalary,
	vestingValue,
	stateId = "ca",
	status = "single",
}: {
	baseSalary: number;
	vestingValue: number;
	stateId?: StateId;
	status?: FilingStatus;
}) {
	const salary = Math.max(0, baseSalary);
	const vest = Math.max(0, vestingValue);
	const basePay = calcPaycheck({ grossAnnual: salary, stateId, status });
	const combinedPay = calcPaycheck({ grossAnnual: salary + vest, stateId, status });

	const actualFedTax = Math.max(0, combinedPay.federalTax - basePay.federalTax);
	const actualStateTax = Math.max(0, combinedPay.stateTax - basePay.stateTax);
	const actualFicaTax = Math.max(
		0,
		combinedPay.socialSecurity + combinedPay.medicare - (basePay.socialSecurity + basePay.medicare),
	);
	const totalTax = actualFedTax + actualStateTax + actualFicaTax;

	const withheldFed = vest * SUPPLEMENTAL_WITHHOLDING_RATE;
	const aprilFedGap = actualFedTax - withheldFed;
	const netAfterTax = Math.max(0, vest - totalTax);

	const diversified3Yr = calcCompound({
		principal: netAfterTax,
		monthly: 0,
		annualRate: 0.075,
		years: 3,
	}).finalBalance;

	return {
		vestingValue: vest,
		withheldFed,
		actualFedTax,
		actualStateTax,
		actualFicaTax,
		aprilFedGap,
		totalTax,
		netAfterTax,
		effectiveVestTaxRate: vest > 0 ? totalTax / vest : 0,
		diversified3Yr,
		heldCrash3Yr: netAfterTax * 0.5,
		heldFlat3Yr: netAfterTax,
		heldRally3Yr: netAfterTax * 1.8,
	};
}

/** Computes 2026 MFJ marriage tax bonus/penalty vs 2 single filers and compares 50/50 vs proportional bill splits. */
export function calcMarriageTaxes({
	incomeA,
	incomeB,
	sharedMonthlyBills,
	stateId = "co",
}: {
	incomeA: number;
	incomeB: number;
	sharedMonthlyBills: number;
	stateId?: StateId;
}) {
	const incA = Math.max(0, incomeA);
	const incB = Math.max(0, incomeB);
	const bills = Math.max(0, sharedMonthlyBills);

	const payA = calcPaycheck({ grossAnnual: incA, stateId, status: "single" });
	const payB = calcPaycheck({ grossAnnual: incB, stateId, status: "single" });
	const combinedSingleFedTax = payA.federalTax + payB.federalTax;

	const mfjTaxable = Math.max(0, incA + incB - STANDARD_DEDUCTION.mfj);
	const mfjFedTax = calcMarginalTax(mfjTaxable, "mfj").totalTax;
	const marriageDelta = combinedSingleFedTax - mfjFedTax;

	// Allocate joint federal tax across partners cleanly so total household net cash matches.
	const singleFedSum = combinedSingleFedTax;
	const totalIncome = incA + incB;
	const shareA = totalIncome > 0 ? incA / totalIncome : 0.5;
	const shareB = 1 - shareA;
	const fedA = singleFedSum > 0 ? mfjFedTax * (payA.federalTax / singleFedSum) : mfjFedTax * shareA;
	const fedB = mfjFedTax - fedA;

	const netMonthlyA = Math.max(0, incA - fedA - payA.stateTax - payA.socialSecurity - payA.medicare) / 12;
	const netMonthlyB = Math.max(0, incB - fedB - payB.stateTax - payB.socialSecurity - payB.medicare) / 12;

	const split50Bill = bills / 2;
	const leftover50A = netMonthlyA - split50Bill;
	const leftover50B = netMonthlyB - split50Bill;

	const propBillA = bills * shareA;
	const propBillB = bills * shareB;
	const leftoverPropA = netMonthlyA - propBillA;
	const leftoverPropB = netMonthlyB - propBillB;

	return {
		combinedSingleFedTax,
		mfjFedTax,
		marriageDelta,
		netMonthlyA,
		netMonthlyB,
		leftover50A,
		leftover50B,
		leftoverPropA,
		leftoverPropB,
		propBillA,
		propBillB,
		shareA,
	};
}

function simulateFiYears(
	startPortfolio: number,
	annualIncome: number,
	savingsRatePct: number,
	realReturn: number,
	horizonYears = 60,
) {
	const sr = clamp(savingsRatePct, 1, 90) / 100;
	const annualSave = annualIncome * sr;
	const annualSpend = annualIncome * (1 - sr);
	const fiTarget = annualSpend * 25;
	const rMonth = Math.max(0, realReturn) / 12;
	const monthlySave = annualSave / 12;

	let bal = Math.max(0, startPortfolio);
	let monthsToFi: number | null = bal >= fiTarget ? 0 : null;
	const yearlyPoints: { year: number; portfolio: number; fiTarget: number }[] = [
		{ year: 0, portfolio: bal, fiTarget },
	];

	for (let y = 1; y <= horizonYears; y++) {
		for (let m = 1; m <= 12; m++) {
			bal = bal * (1 + rMonth) + monthlySave;
			if (monthsToFi === null && bal >= fiTarget) {
				monthsToFi = (y - 1) * 12 + m;
			}
		}
		yearlyPoints.push({ year: y, portfolio: bal, fiTarget });
	}

	return {
		annualSave,
		annualSpend,
		fiTarget,
		yearsToFi: monthsToFi !== null ? Number((monthsToFi / 12).toFixed(1)) : null,
		yearlyPoints,
	};
}

/** Projects years to 4%-rule Financial Independence (25x spending) and Coast FIRE target by age 65. */
export function calcFireTimeline({
	afterTaxIncome,
	savingsRatePct,
	currentPortfolio,
	realReturn,
	currentAge = 28,
}: {
	afterTaxIncome: number;
	savingsRatePct: number;
	currentPortfolio: number;
	realReturn: number;
	currentAge?: number;
}) {
	const income = Math.max(0, afterTaxIncome);
	const startBal = Math.max(0, currentPortfolio);
	const rate = clamp(realReturn, 0.01, 0.12);
	const yearsTo65 = Math.max(1, 65 - Math.round(currentAge));

	const primary = simulateFiYears(startBal, income, savingsRatePct, rate, 55);
	const coastFactor = (1 + rate / 12) ** (yearsTo65 * 12);
	const coastFireTarget = primary.fiTarget / coastFactor;
	const isCoastReached = startBal >= coastFireTarget;

	const plotMaxYear = Math.min(
		50,
		Math.max(20, Math.ceil((primary.yearsToFi ?? 40) + 5)),
	);
	const series = primary.yearlyPoints.slice(0, plotMaxYear + 1);

	const rateBenchmarks = [10, 20, 35, 50, 65].map((pct) => ({
		savingsRatePct: pct,
		yearsToFi: simulateFiYears(startBal, income, pct, rate, 65).yearsToFi ?? 65,
	}));

	return {
		annualSavings: primary.annualSave,
		annualSpending: primary.annualSpend,
		fiTarget: primary.fiTarget,
		yearsToFi: primary.yearsToFi,
		coastFireTarget,
		isCoastReached,
		fiAge: primary.yearsToFi !== null ? Math.round(currentAge + primary.yearsToFi) : null,
		series,
		rateBenchmarks,
	};
}
