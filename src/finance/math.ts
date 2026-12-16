import {
	type BenchmarkYear,
	type Bracket,
	type FilingStatus,
	getBenchmarks,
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

/** Computes federal marginal tax buckets and effective rate on taxable income. */
export function calcMarginalTax(
	taxableIncome: number,
	status: FilingStatus = "single",
	year: BenchmarkYear = 2026,
) {
	return applyBrackets(taxableIncome, getBenchmarks(year).federalBrackets[status]);
}

/** Computes state income tax for representative 0%, flat, and progressive states. */
function calcStateTax(taxableIncome: number, stateId: StateId, year: BenchmarkYear = 2026) {
	const b = getBenchmarks(year);
	const profile = b.stateProfiles.get(stateId) ?? b.defaultStateProfile;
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
	year?: BenchmarkYear;
}

/** Breaks down gross pay into federal, state, FICA payroll taxes, 401(k), and take-home pay. */
export function calcPaycheck({
	grossAnnual,
	stateId = "ca",
	preTax401kPct = 0,
	employerMatchPct = 0,
	status = "single",
	year = 2026,
}: PaycheckInput) {
	const b = getBenchmarks(year);
	const gross = Math.max(0, grossAnnual);
	const employee401k = Math.min(
		b.retirement.k401Employee,
		gross * (clamp(preTax401kPct, 0, 100) / 100),
	);
	const employerMatch = Math.min(employee401k, gross * (clamp(employerMatchPct, 0, 100) / 100));
	const stateProfile = b.stateProfiles.get(stateId) ?? b.defaultStateProfile;

	const federal = calcMarginalTax(Math.max(0, gross - employee401k - b.standardDeduction[status]), status, year);
	const state = calcStateTax(Math.max(0, gross - employee401k - stateProfile.stdDeduction), stateId, year);

	// 401(k) deferrals reduce income tax, not FICA payroll taxes.
	const socialSecurity = Math.min(gross, b.fica.ssWageBase) * b.fica.ssRate;
	const addThreshold = b.fica.additionalMedicareThreshold[status];
	const medicare =
		gross * b.fica.medicareRate + Math.max(0, gross - addThreshold) * b.fica.additionalMedicareRate;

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
	year = 2026,
}: {
	grossIncome: number;
	status?: FilingStatus;
	extraDeduction?: number;
	taxCredit?: number;
	alreadyItemizing?: boolean;
	year?: BenchmarkYear;
}) {
	const stdDed = getBenchmarks(year).standardDeduction[status];
	const baseTaxable = Math.max(0, grossIncome - stdDed);
	const baseline = calcMarginalTax(baseTaxable, status, year);

	const afterDeductionTaxable = alreadyItemizing
		? Math.max(0, baseTaxable - Math.max(0, extraDeduction))
		: Math.max(0, grossIncome - Math.max(stdDed, extraDeduction));
	const afterDeduction = calcMarginalTax(afterDeductionTaxable, status, year);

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

/** Models federal tax-dollar allocation and UI + EITC support during income drops. */
export function calcSafetyNet({
	annualIncome,
	monthsUnemployed = 0,
	hasChild = false,
	year = 2026,
}: {
	annualIncome: number;
	monthsUnemployed?: number;
	hasChild?: boolean;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const fullIncome = Math.max(0, annualIncome);
	const monthsOff = clamp(monthsUnemployed, 0, 6);
	const earnedIncome = fullIncome * ((12 - monthsOff) / 12);

	const weeklyWage = fullIncome / 52;
	const weeksOff = Math.min(26, monthsOff * 4.33);
	const uiBenefit = weeksOff * Math.min(550, weeklyWage * 0.45);

	const eitcRule = hasChild ? b.eitc.oneChild : b.eitc.single;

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
	stateId = "ca",
	annualReturn = 0.075,
	years = 30,
	year = 2026,
}: {
	grossAnnual: number;
	contribPct: number;
	matchPct: number;
	retireTaxRate: number;
	stateId?: StateId;
	annualReturn?: number;
	years?: number;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const salary = Math.max(0, grossAnnual);
	const effectivePct = salary > 0 ? Math.min(contribPct, (b.retirement.k401Employee / salary) * 100) : 0;
	const effectiveMatchPct = Math.min(effectivePct, matchPct);

	const pay0 = calcPaycheck({ grossAnnual: salary, stateId, preTax401kPct: 0, year });
	const payTrad = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: effectivePct,
		employerMatchPct: effectiveMatchPct,
		year,
	});

	const employeeAnnual = payTrad.employee401k;
	const matchAnnual = payTrad.employerMatch;
	const taxSavedNow = Math.max(0, payTrad.netAnnual + employeeAnnual - pay0.netAnnual);

	const stateProfile = b.stateProfiles.get(stateId) ?? b.defaultStateProfile;
	const stateMarginal = calcStateTax(Math.max(0, salary - stateProfile.stdDeduction), stateId, year).marginalRate;
	const marginalCombinedNow =
		employeeAnnual > 0 ? taxSavedNow / employeeAnnual : pay0.marginalFederalRate + stateMarginal;

	const unitCurve = calcCompound({
		principal: 0,
		monthly: 1 / 12,
		annualRate: annualReturn,
		years,
	});

	const fullEffectivePct = salary > 0 ? Math.min(matchPct, (b.retirement.k401Employee / salary) * 100) : 0;
	const fullMatchPay = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: fullEffectivePct,
		employerMatchPct: fullEffectivePct,
		year,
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
	stateId = "ca",
	coverage = "self",
	years = 20,
	annualReturn = 0.075,
	employerSeed,
	year = 2026,
}: {
	grossIncome: number;
	expectedMedical: number;
	hsaEmployeeContrib: number;
	stateId?: StateId;
	coverage?: "self" | "family";
	years?: number;
	annualReturn?: number;
	employerSeed?: number;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const isFamily = coverage === "family";
	const filingStatus: FilingStatus = isFamily ? "mfj" : "single";
	const irsLimit = isFamily ? b.hsa.familyLimit : b.hsa.selfLimit;
	const gross = Math.max(0, grossIncome);
	const seed = Math.max(0, employerSeed ?? (isFamily ? 1_000 : 500));
	const employeeHsa = clamp(hsaEmployeeContrib, 0, Math.max(0, irsLimit - seed));
	const totalHsaContrib = employeeHsa + seed;

	const hdhpPremium = isFamily ? 4_800 : 2_160;
	const ppoPremium = isFamily ? 10_200 : 4_560;
	const hdhpOop = calcMedicalOutOfPocket(
		expectedMedical,
		isFamily ? 4_000 : 2_000,
		0.2,
		isFamily ? 12_000 : 6_000,
	);
	const ppoOop = calcMedicalOutOfPocket(
		expectedMedical,
		isFamily ? 1_000 : 500,
		0.2,
		isFamily ? 7_000 : 3_500,
	);

	const stateProfile = b.stateProfiles.get(stateId) ?? b.defaultStateProfile;
	const fedStdDed = b.standardDeduction[filingStatus];
	const stateStdDed = stateProfile.stdDeduction * (isFamily ? 2 : 1);
	const fedBefore = calcMarginalTax(Math.max(0, gross - fedStdDed), filingStatus, year).totalTax;
	const fedAfter = calcMarginalTax(Math.max(0, gross - employeeHsa - fedStdDed), filingStatus, year).totalTax;
	const stateBefore = calcStateTax(Math.max(0, gross - stateStdDed), stateId, year).tax;
	const stateAfter = calcStateTax(Math.max(0, gross - employeeHsa - stateStdDed), stateId, year).tax;
	const ssSaved =
		Math.max(0, Math.min(gross, b.fica.ssWageBase) - Math.min(Math.max(0, gross - employeeHsa), b.fica.ssWageBase)) *
		b.fica.ssRate;
	const addMedThresh = b.fica.additionalMedicareThreshold[filingStatus];
	const medSaved =
		(gross * b.fica.medicareRate + Math.max(0, gross - addMedThresh) * b.fica.additionalMedicareRate) -
		(Math.max(0, gross - employeeHsa) * b.fica.medicareRate +
			Math.max(0, gross - employeeHsa - addMedThresh) * b.fica.additionalMedicareRate);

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
		coverage,
		irsLimit,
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

function calcStackedLtcgTax(
	ordinaryTaxable: number,
	gain: number,
	status: FilingStatus,
	year: BenchmarkYear = 2026,
): number {
	const g = Math.max(0, gain);
	if (g === 0) return 0;
	let prev = 0;
	let tax = 0;
	for (const [cap, rate] of getBenchmarks(year).ltcgBrackets[status]) {
		const slice = Math.max(0, Math.min(ordinaryTaxable + g, cap) - Math.max(ordinaryTaxable, prev));
		tax += slice * rate;
		prev = cap;
	}
	return tax;
}

/** Computes stacked LTCG brackets, 3.8% NIIT, short-term vs long-term tax, and loss harvesting savings. */
export function calcCapitalGains({
	ordinaryIncome,
	realizedGain,
	harvestedLoss = 0,
	status = "single",
	year = 2026,
}: {
	ordinaryIncome: number;
	realizedGain: number;
	harvestedLoss?: number;
	status?: FilingStatus;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const income = Math.max(0, ordinaryIncome);
	const gain = Math.max(0, realizedGain);
	const loss = Math.max(0, harvestedLoss);
	const ordinaryTaxable = Math.max(0, income - b.standardDeduction[status]);
	const niitThresh = b.niit.threshold[status];

	const niitForGain = (g: number) =>
		g > 0 ? b.niit.rate * Math.min(g, Math.max(0, income + g - niitThresh)) : 0;

	const baseOrdTax = calcMarginalTax(ordinaryTaxable, status, year).totalTax;
	const shortTermFedTax = calcMarginalTax(ordinaryTaxable + gain, status, year).totalTax - baseOrdTax;
	const shortTermNiit = niitForGain(gain);
	const shortTermTotalTax = shortTermFedTax + shortTermNiit;

	const longTermFedTax = calcStackedLtcgTax(ordinaryTaxable, gain, status, year);
	const longTermNiit = niitForGain(gain);
	const longTermTotalTax = longTermFedTax + longTermNiit;

	const netAfterLoss = gain - loss;
	let harvestedTax: number;
	let ordinaryLossOffset = 0;
	if (netAfterLoss >= 0) {
		harvestedTax = calcStackedLtcgTax(ordinaryTaxable, netAfterLoss, status, year) + niitForGain(netAfterLoss);
	} else {
		ordinaryLossOffset = Math.min(b.niit.capitalLossOrdinaryCap, -netAfterLoss);
		const reducedOrdTax = calcMarginalTax(Math.max(0, ordinaryTaxable - ordinaryLossOffset), status, year).totalTax;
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
	year = 2026,
}: {
	baseSalary: number;
	vestingValue: number;
	stateId?: StateId;
	status?: FilingStatus;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const salary = Math.max(0, baseSalary);
	const vest = Math.max(0, vestingValue);
	const basePay = calcPaycheck({ grossAnnual: salary, stateId, status, year });
	const combinedPay = calcPaycheck({ grossAnnual: salary + vest, stateId, status, year });

	const actualFedTax = Math.max(0, combinedPay.federalTax - basePay.federalTax);
	const actualStateTax = Math.max(0, combinedPay.stateTax - basePay.stateTax);
	const actualFicaTax = Math.max(
		0,
		combinedPay.socialSecurity + combinedPay.medicare - (basePay.socialSecurity + basePay.medicare),
	);
	const totalTax = actualFedTax + actualStateTax + actualFicaTax;

	const withheldFed = vest * b.supplementalWithholdingRate;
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

/** Computes MFJ marriage tax bonus/penalty vs 2 single filers and compares 50/50 vs proportional bill splits. */
export function calcMarriageTaxes({
	incomeA,
	incomeB,
	sharedMonthlyBills,
	stateId = "ca",
	year = 2026,
}: {
	incomeA: number;
	incomeB: number;
	sharedMonthlyBills: number;
	stateId?: StateId;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const incA = Math.max(0, incomeA);
	const incB = Math.max(0, incomeB);
	const bills = Math.max(0, sharedMonthlyBills);

	const payA = calcPaycheck({ grossAnnual: incA, stateId, status: "single", year });
	const payB = calcPaycheck({ grossAnnual: incB, stateId, status: "single", year });
	const combinedSingleFedTax = payA.federalTax + payB.federalTax;

	const mfjTaxable = Math.max(0, incA + incB - b.standardDeduction.mfj);
	const mfjFedTax = calcMarginalTax(mfjTaxable, "mfj", year).totalTax;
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

/** Models monthly 50/30/20 + sinking funds allocation and 10-year raise compounding vs. lifestyle creep. */
export function calcBudgetPlan({
	monthlyTakeHome,
	fixedNeedsPct,
	sinkingMonthly,
	annualRaisePct,
	saveRaisePct,
	years = 10,
	annualReturn = 0.07,
}: {
	monthlyTakeHome: number;
	fixedNeedsPct: number;
	sinkingMonthly: number;
	annualRaisePct: number;
	saveRaisePct: number;
	years?: number;
	annualReturn?: number;
}) {
	const takeHome = Math.max(0, monthlyTakeHome);
	const needsPct = clamp(fixedNeedsPct, 25, 85);
	const needsMonthly = takeHome * (needsPct / 100);
	const sinkingActual = Math.min(Math.max(0, takeHome - needsMonthly), Math.max(0, sinkingMonthly));
	const remaining = Math.max(0, takeHome - needsMonthly - sinkingActual);
	const wantsMonthly = Math.min(remaining, Math.max(takeHome * 0.1, takeHome * 0.3 - sinkingActual));
	const savingsMonthly = Math.max(0, remaining - wantsMonthly);
	const savingsRatePct = takeHome > 0 ? (savingsMonthly / takeHome) * 100 : 0;

	const yrs = Math.max(1, Math.round(years));
	const raiseRate = clamp(annualRaisePct, 0, 12) / 100;
	const saveRaiseFraction = clamp(saveRaisePct, 0, 100) / 100;
	const rMonth = Math.max(0, annualReturn) / 12;

	let smartBal = 0;
	let creepBal = 0;
	const series: { year: number; smartWealth: number; creepWealth: number }[] = [
		{ year: 0, smartWealth: 0, creepWealth: 0 },
	];

	let finalMonthlySmartSave = savingsMonthly;
	let finalTakeHome = takeHome;

	for (let y = 1; y <= yrs; y++) {
		const yearTakeHome = takeHome * (1 + raiseRate) ** (y - 1);
		const raiseGain = Math.max(0, yearTakeHome - takeHome);
		const monthlySmartSave = savingsMonthly + raiseGain * saveRaiseFraction;
		for (let m = 0; m < 12; m++) {
			smartBal = smartBal * (1 + rMonth) + monthlySmartSave;
			creepBal = creepBal * (1 + rMonth) + savingsMonthly;
		}
		finalMonthlySmartSave = monthlySmartSave;
		finalTakeHome = yearTakeHome;
		series.push({ year: y, smartWealth: smartBal, creepWealth: creepBal });
	}

	return {
		takeHome,
		needsMonthly,
		sinkingActual,
		wantsMonthly,
		savingsMonthly,
		savingsRatePct,
		finalTakeHome,
		finalMonthlySmartSave,
		smartEndWealth: smartBal,
		creepEndWealth: creepBal,
		creepOpportunityCost: Math.max(0, smartBal - creepBal),
		series,
	};
}

type DebtStrategyMode = "avalanche" | "snowball" | "invest";

interface DebtAccount {
	id: "card" | "auto" | "student";
	balance: number;
	apr: number;
	minPayment: number;
}

function runDebtSimulation({
	debts,
	extraMonthly,
	mode,
	investReturn,
	maxMonths,
}: {
	debts: DebtAccount[];
	extraMonthly: number;
	mode: DebtStrategyMode;
	investReturn: number;
	maxMonths: number;
}) {
	const accounts = debts.map((d) => ({ ...d }));
	const totalBaseMin = accounts.reduce((sum, d) => sum + d.minPayment, 0);
	const totalBudget = totalBaseMin + Math.max(0, extraMonthly);
	const rInvest = Math.max(0, investReturn) / 12;

	let totalInterest = 0;
	let investedPortfolio = 0;
	let payoffMonths = accounts.every((d) => d.balance <= 0.01) ? 0 : null as number | null;
	const yearly: {
		year: number;
		cardBalance: number;
		autoBalance: number;
		studentBalance: number;
		totalDebt: number;
		investedPortfolio: number;
		netWorth: number;
	}[] = [
		{
			year: 0,
			cardBalance: accounts.find((d) => d.id === "card")?.balance ?? 0,
			autoBalance: accounts.find((d) => d.id === "auto")?.balance ?? 0,
			studentBalance: accounts.find((d) => d.id === "student")?.balance ?? 0,
			totalDebt: accounts.reduce((s, d) => s + d.balance, 0),
			investedPortfolio: 0,
			netWorth: -accounts.reduce((s, d) => s + d.balance, 0),
		},
	];

	for (let m = 1; m <= maxMonths; m++) {
		investedPortfolio *= 1 + rInvest;

		let paidThisMonth = 0;
		for (const acc of accounts) {
			if (acc.balance <= 0.01) {
				acc.balance = 0;
				continue;
			}
			const interest = acc.balance * (acc.apr / 12);
			totalInterest += interest;
			const due = acc.balance + interest;
			const reqPay = Math.min(due, acc.minPayment);
			acc.balance = Math.max(0, due - reqPay);
			paidThisMonth += reqPay;
		}

		let pool = Math.max(0, totalBudget - paidThisMonth);
		if (mode === "invest") {
			investedPortfolio += pool;
		} else if (pool > 0) {
			const active = accounts
				.filter((d) => d.balance > 0.01)
				.sort((a, b) =>
					mode === "avalanche"
						? b.apr - a.apr || a.balance - b.balance
						: a.balance - b.balance || b.apr - a.apr,
				);
			for (const target of active) {
				if (pool <= 0.005) break;
				const pay = Math.min(target.balance, pool);
				target.balance = Math.max(0, target.balance - pay);
				pool -= pay;
			}
			if (pool > 0) {
				investedPortfolio += pool;
			}
		}

		const remainingTotal = accounts.reduce((s, d) => s + d.balance, 0);
		if (payoffMonths === null && remainingTotal <= 0.01) {
			payoffMonths = m;
		}

		if (m % 12 === 0) {
			yearly.push({
				year: m / 12,
				cardBalance: accounts.find((d) => d.id === "card")?.balance ?? 0,
				autoBalance: accounts.find((d) => d.id === "auto")?.balance ?? 0,
				studentBalance: accounts.find((d) => d.id === "student")?.balance ?? 0,
				totalDebt: remainingTotal,
				investedPortfolio,
				netWorth: investedPortfolio - remainingTotal,
			});
		}
	}

	const finalPt = yearly[yearly.length - 1]!;
	return {
		payoffMonths: payoffMonths ?? maxMonths,
		hitDebtFree: payoffMonths !== null,
		totalInterest,
		finalInvested: investedPortfolio,
		finalRemainingDebt: finalPt.totalDebt,
		finalNetWorth: finalPt.netWorth,
		yearly,
	};
}

/** Simulates multi-debt Avalanche vs. Snowball vs. Minimums + Invest Extra under equal monthly budget. */
export function calcDebtPayoffStrategies({
	cardBalance,
	autoBalance,
	studentBalance,
	extraMonthly,
	investReturn = 0.08,
	cardApr = 0.24,
	autoApr = 0.075,
	year = 2026,
	studentApr = getBenchmarks(year).studentLoanRate,
}: {
	cardBalance: number;
	autoBalance: number;
	studentBalance: number;
	extraMonthly: number;
	investReturn?: number;
	cardApr?: number;
	autoApr?: number;
	studentApr?: number;
	year?: BenchmarkYear;
}) {
	const cardStart = Math.max(0, cardBalance);
	const autoStart = Math.max(0, autoBalance);
	const studentStart = Math.max(0, studentBalance);
	const extra = Math.max(0, extraMonthly);

	const baseDebts: DebtAccount[] = [
		{
			id: "card",
			balance: cardStart,
			apr: cardApr,
			minPayment: cardStart > 0 ? Math.max(40, cardStart * (cardApr / 12) + cardStart * 0.015) : 0,
		},
		{
			id: "auto",
			balance: autoStart,
			apr: autoApr,
			minPayment: autoStart > 0 ? calcAmortizedLoan({ principal: autoStart, annualRate: autoApr, months: 60 }).monthlyPayment : 0,
		},
		{
			id: "student",
			balance: studentStart,
			apr: studentApr,
			minPayment:
				studentStart > 0 ? calcAmortizedLoan({ principal: studentStart, annualRate: studentApr, months: 120 }).monthlyPayment : 0,
		},
	];

	const horizonMonths = 120;
	const avalanche = runDebtSimulation({ debts: baseDebts, extraMonthly: extra, mode: "avalanche", investReturn, maxMonths: horizonMonths });
	const snowball = runDebtSimulation({ debts: baseDebts, extraMonthly: extra, mode: "snowball", investReturn, maxMonths: horizonMonths });
	const investExtra = runDebtSimulation({ debts: baseDebts, extraMonthly: extra, mode: "invest", investReturn, maxMonths: horizonMonths });

	const totalDebtStart = cardStart + autoStart + studentStart;
	const totalBaseMin = baseDebts.reduce((s, d) => s + d.minPayment, 0);
	const plotMaxYear = Math.min(
		10,
		Math.max(
			3,
			Math.ceil(Math.max(avalanche.payoffMonths, snowball.payoffMonths) / 12) + 1,
		),
	);
	const compareHorizonPt =
		investExtra.yearly[plotMaxYear] ?? investExtra.yearly[investExtra.yearly.length - 1]!;
	const avalHorizonPt =
		avalanche.yearly[plotMaxYear] ?? avalanche.yearly[avalanche.yearly.length - 1]!;
	const snowHorizonPt =
		snowball.yearly[plotMaxYear] ?? snowball.yearly[snowball.yearly.length - 1]!;

	return {
		totalDebtStart,
		totalBaseMin,
		totalBudget: totalBaseMin + extra,
		plotMaxYear,
		avalancheInterestSavedVsSnowball: Math.max(0, snowball.totalInterest - avalanche.totalInterest),
		avalancheInterestSavedVsInvest: Math.max(0, investExtra.totalInterest - avalanche.totalInterest),
		avalancheHorizonNetWorth: avalHorizonPt.netWorth,
		snowballHorizonNetWorth: snowHorizonPt.netWorth,
		investHorizonNetWorth: compareHorizonPt.netWorth,
		avalanche,
		snowball,
		investExtra,
	};
}

/** Models dual-income childcare net cash flow (DCFSA + CTC) and 18-yr 529 vs. taxable wealth. */
export function calcChildcareAnd529({
	partnerAIncome,
	partnerBIncome,
	annualChildcare,
	monthly529,
	stateId = "ca",
	years529 = 18,
	year = 2026,
}: {
	partnerAIncome: number;
	partnerBIncome: number;
	annualChildcare: number;
	monthly529: number;
	stateId?: StateId;
	years529?: number;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const incA = Math.max(0, partnerAIncome);
	const incB = Math.max(0, partnerBIncome);
	const childcare = Math.max(0, annualChildcare);
	const stateProfile = b.stateProfiles.get(stateId) ?? b.defaultStateProfile;

	const payAOnly = calcPaycheck({ grossAnnual: incA, stateId, status: "single", year });
	const payBOnly = calcPaycheck({ grossAnnual: incB, stateId, status: "single", year });

	const mfjFedOne = calcMarginalTax(Math.max(0, incA - b.standardDeduction.mfj), "mfj", year).totalTax;
	const mfjFedTwo = calcMarginalTax(Math.max(0, incA + incB - b.standardDeduction.mfj), "mfj", year).totalTax;
	const fedIncrementalB = Math.max(0, mfjFedTwo - mfjFedOne);

	const mfjStateStd = stateProfile.stdDeduction * 2;
	const stateOne = calcStateTax(Math.max(0, incA - mfjStateStd), stateId, year).tax;
	const stateTwo = calcStateTax(Math.max(0, incA + incB - mfjStateStd), stateId, year).tax;
	const stateIncrementalB = Math.max(0, stateTwo - stateOne);

	const combinedAddMed =
		Math.max(0, incA + incB - b.fica.additionalMedicareThreshold.mfj) * b.fica.additionalMedicareRate -
		Math.max(0, incA - b.fica.additionalMedicareThreshold.mfj) * b.fica.additionalMedicareRate;
	const ficaIncrementalB =
		Math.min(incB, b.fica.ssWageBase) * b.fica.ssRate + incB * b.fica.medicareRate + Math.max(0, combinedAddMed);

	const incrementalTaxOnB = fedIncrementalB + stateIncrementalB + ficaIncrementalB;

	const ctcAmount = (agi: number, fedTax: number) => {
		const excess = Math.max(0, agi - b.familyTax.ctcPhaseout.mfj);
		const reduction = Math.floor(excess / 1_000) * 50;
		const grossCtc = Math.max(0, b.familyTax.ctcMax - reduction);
		return Math.min(grossCtc, Math.max(b.familyTax.ctcRefundableMax, fedTax));
	};

	const dcfsaUsed = incB > 0 ? Math.min(childcare, incB, b.familyTax.dcfsaLimit) : 0;
	const mfjFedAfterDcfsa = calcMarginalTax(
		Math.max(0, incA + incB - dcfsaUsed - b.standardDeduction.mfj),
		"mfj",
		year,
	).totalTax;
	const dcfsaFedSaved = Math.max(0, mfjFedTwo - mfjFedAfterDcfsa);
	const dcfsaFicaSaved =
		Math.max(
			0,
			Math.min(incB, b.fica.ssWageBase) - Math.min(Math.max(0, incB - dcfsaUsed), b.fica.ssWageBase),
		) *
			b.fica.ssRate +
		dcfsaUsed * b.fica.medicareRate;
	const dcfsaTaxSaved = dcfsaFedSaved + dcfsaFicaSaved;

	const ctcOne = ctcAmount(incA, mfjFedOne);
	const ctcTwo = ctcAmount(incA + incB - dcfsaUsed, mfjFedAfterDcfsa);
	const ctcDelta = ctcTwo - ctcOne;

	const year1NetCashFromWorking = incB - incrementalTaxOnB - childcare + dcfsaTaxSaved + ctcDelta;
	// 5-year career equity: retained 4% employer 401(k) match + ~3.5%/yr cumulative salary progression compounded
	const annualMatchSaved = incB * 0.04;
	const match5Yr = calcCompound({ principal: 0, monthly: annualMatchSaved / 12, annualRate: 0.075, years: 5 }).finalBalance;
	let wageGrowthGain5Yr = 0;
	for (let y = 1; y < 5; y++) {
		wageGrowthGain5Yr += incB * ((1.035 ** y) - 1) * 0.72;
	}
	const career5YrValue = match5Yr + wageGrowthGain5Yr;

	// 18-year 529 vs. Taxable Brokerage
	const plan529 = calcCompound({
		principal: 0,
		monthly: Math.max(0, monthly529),
		annualRate: 0.075,
		years: years529,
	});
	const series529 = plan529.series.map((pt) => {
		const taxableAfterTax = pt.contributed + Math.max(0, pt.growth) * (1 - 0.15);
		return {
			year: pt.year,
			contributed: pt.contributed,
			taxFreeGrowth: pt.growth,
			balance529: pt.balance,
			taxableAfterTax,
		};
	});
	const final529Pt = series529[series529.length - 1] ?? {
		year: 0,
		contributed: 0,
		taxFreeGrowth: 0,
		balance529: 0,
		taxableAfterTax: 0,
	};

	return {
		oneIncomeTakeHome: payAOnly.grossAnnual - mfjFedOne - stateOne - payAOnly.socialSecurity - payAOnly.medicare + ctcOne,
		twoIncomePreChildcare:
			incA + incB - mfjFedAfterDcfsa - stateTwo - payAOnly.socialSecurity - payAOnly.medicare - ficaIncrementalB + ctcTwo + dcfsaFicaSaved,
		incrementalTaxOnB,
		effectiveMarginalRateOnB: incB > 0 ? incrementalTaxOnB / incB : 0,
		dcfsaUsed,
		dcfsaTaxSaved,
		ctcTwo,
		ctcDelta,
		year1NetCashFromWorking,
		annualChildcare: childcare,
		career5YrValue,
		fiveYearWorkingNet: year1NetCashFromWorking * 5 + career5YrValue,
		final529Balance: final529Pt.balance529,
		final529Contributed: final529Pt.contributed,
		finalTaxableBalance: final529Pt.taxableAfterTax,
		taxFree529Advantage: Math.max(0, final529Pt.balance529 - final529Pt.taxableAfterTax),
		series529,
		payBStandaloneTakeHome: payBOnly.netAnnual,
	};
}

export interface NextDollarAllocationItem {
	stepId: string;
	title: string;
	monthlyAmount: number;
	sharePct: number;
	color: string;
	note: string;
}

const ORDERED_LADDER_IDS = [
	"checking-buffer",
	"starter-emergency",
	"employer-match",
	"high-apr-debt",
	"full-emergency",
	"tax-advantaged",
	"near-term-goals",
	"wealth-acceleration",
] as const;

/** Computes the active priority rung and monthly surplus waterfall across the 8-step Money Order of Operations. */
export function calcNextDollarAllocation({
	completedStepIds,
	monthlySurplus,
	household,
	year = 2026,
}: {
	completedStepIds: readonly string[];
	monthlySurplus: number;
	household: "single" | "couple";
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const surplus = Math.max(0, Math.round(monthlySurplus));
	const completed = new Set(completedStepIds);
	const firstUncheckedIdx = ORDERED_LADDER_IDS.findIndex((id) => !completed.has(id));
	const activeStepId = firstUncheckedIdx >= 0 ? ORDERED_LADDER_IDS[firstUncheckedIdx]! : null;

	const hsaCapMonthly = Math.round((household === "couple" ? b.hsa.familyLimit : b.hsa.selfLimit) / 12);
	const rothCapMonthly = Math.round((household === "couple" ? b.retirement.ira * 2 : b.retirement.ira) / 12);
	const taxAdvCapMonthly = hsaCapMonthly + rothCapMonthly;

	const allocations: NextDollarAllocationItem[] = [];

	if (surplus === 0) {
		return { activeStepId, taxAdvCapMonthly, hsaCapMonthly, rothCapMonthly, allocations };
	}

	if (firstUncheckedIdx === -1) {
		allocations.push({
			stepId: "wealth-acceleration",
			title: "Wealth Acceleration (401(k) Max / Taxable / Goals)",
			monthlyAmount: surplus,
			sharePct: 100,
			color: "#0f766e",
			note: "All 8 foundation rungs checked—every spare dollar compounds toward FI.",
		});
		return { activeStepId, taxAdvCapMonthly, hsaCapMonthly, rothCapMonthly, allocations };
	}

	if (firstUncheckedIdx < 5) {
		const gateMeta: Record<string, { title: string; color: string; note: string }> = {
			"checking-buffer": {
				title: "Checking Buffer & Zero-Overdraft Base",
				color: "#0f766e",
				note: "Build ~1 month of core bills in checking before investing extra cash.",
			},
			"starter-emergency": {
				title: "Starter Emergency Fund ($1k–$2k HYSA)",
				color: "#0f766e",
				note: "Stops surprise repairs from landing on 24% APR credit cards.",
			},
			"employer-match": {
				title: "Full Workplace 401(k) Match",
				color: "#10b981",
				note: !completed.has("high-apr-debt")
					? "Capture your 100% payroll match first, then aim remaining cash at Step 4 high-APR debt."
					: "Instant 50%–100% guaranteed return before any other investing.",
			},
			"high-apr-debt": {
				title: "Crush 8%+ APR Debt (Avalanche)",
				color: "#d97706",
				note: "Direct 100% of post-match surplus to highest-APR balances first.",
			},
			"full-emergency": {
				title: "Full 3–6 Month HYSA Reserve",
				color: "#0284c7",
				note: household === "couple"
					? "3 months covers dual-income households; target 6 months on 1 income."
					: "Target 4–6 months of core living costs in an FDIC-insured HYSA.",
			},
		};
		const meta = gateMeta[activeStepId!]!;
		allocations.push({
			stepId: activeStepId!,
			title: meta.title,
			monthlyAmount: surplus,
			sharePct: 100,
			color: meta.color,
			note: meta.note,
		});
		return { activeStepId, taxAdvCapMonthly, hsaCapMonthly, rothCapMonthly, allocations };
	}

	let remaining = surplus;
	const needTaxAdv = !completed.has("tax-advantaged");
	const needNearTerm = !completed.has("near-term-goals");
	const needAccel = !completed.has("wealth-acceleration");

	if (needTaxAdv && remaining > 0) {
		const alloc6 = Math.min(remaining, taxAdvCapMonthly);
		allocations.push({
			stepId: "tax-advantaged",
			title: `HSA (${fmtUSD(hsaCapMonthly)}/mo) + Roth IRA (${fmtUSD(rothCapMonthly)}/mo)`,
			monthlyAmount: alloc6,
			sharePct: (alloc6 / surplus) * 100,
			color: "#0f766e",
			note:
				alloc6 >= taxAdvCapMonthly
					? `Hits full ${year} ${household === "couple" ? "couple" : "single"} IRS caps (${fmtUSD(taxAdvCapMonthly)}/mo); overflow cascades forward.`
					: `Fills ${Math.round((alloc6 / taxAdvCapMonthly) * 100)}% of ${year} HSA + Roth IRA space first.`,
		});
		remaining -= alloc6;
	}

	if (needNearTerm && remaining > 0) {
		const alloc7 = needAccel ? Math.round(remaining * 0.65) : remaining;
		if (alloc7 > 0) {
			allocations.push({
				stepId: "near-term-goals",
				title: "Near-Term Goals (Home / Car / Kids / 529)",
				monthlyAmount: alloc7,
				sharePct: (alloc7 / surplus) * 100,
				color: "#0284c7",
				note: "Keep 1–5 yr down-payment cash safe in HYSA while funding 529 or moderate debt.",
			});
			remaining -= alloc7;
		}
	}

	if (remaining > 0) {
		allocations.push({
			stepId: "wealth-acceleration",
			title: "Max 401(k), Taxable Index & <=5% Speculation",
			monthlyAmount: remaining,
			sharePct: (remaining / surplus) * 100,
			color: "#10b981",
			note: "Compounds beyond Roth/HSA caps toward Financial Independence.",
		});
	}

	return { activeStepId, taxAdvCapMonthly, hsaCapMonthly, rothCapMonthly, allocations };
}
