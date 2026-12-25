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

function fmtExtremeUSD(value: number): string {
	return `${value < 0 ? "-" : ""}$${Math.abs(value).toExponential(1)}`;
}

export function fmtUSD(value: number, decimals: 0 | 2 = 0): string {
	if (!Number.isFinite(value)) return "$0";
	const safe = Math.abs(value) < (decimals === 2 ? 0.005 : 0.5) ? 0 : value;
	if (Math.abs(safe) >= 1e15) return fmtExtremeUSD(safe);
	return (decimals === 2 ? usd2 : usd0).format(safe);
}

export function fmtPct(rate: number, decimals = 1): string {
	return `${(rate * 100).toFixed(decimals)}%`;
}

export function fmtCompact(value: number): string {
	if (!Number.isFinite(value)) return "$0";
	const safe = Math.abs(value) < 0.5 ? 0 : value;
	if (Math.abs(safe) >= 1e15) return fmtExtremeUSD(safe);
	return compactUsd.format(safe);
}

export function fmtSignedUSD(value: number, compact = false): string {
	if (!Number.isFinite(value) || Math.abs(value) < 0.5) return "$0";
	const body = compact ? fmtCompact(Math.abs(value)) : fmtUSD(Math.abs(value));
	return `${value > 0 ? "+" : "-"}${body}`;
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
		buckets,
	};
}

/** Computes federal marginal tax buckets on taxable income. */
export function calcMarginalTax(
	taxableIncome: number,
	status: FilingStatus = "single",
	year: BenchmarkYear = 2026,
) {
	return applyBrackets(
		taxableIncome,
		getBenchmarks(year).federalBrackets[status],
	);
}

/** Computes state income tax with filing-status brackets, exemption phaseouts, and surcharges. */
function calcStateIncomeTax(
	agi: number,
	stateId: StateId,
	status: FilingStatus = "single",
	year: BenchmarkYear = 2026,
) {
	const b = getBenchmarks(year);
	const profile = b.stateProfiles.get(stateId) ?? b.defaultStateProfile;
	const cleanAgi = Math.max(0, agi);
	const phaseout = profile.exemptionPhaseoutAgi?.[status];
	const stdDed =
		phaseout !== undefined && cleanAgi > phaseout
			? 0
			: profile.stdDeduction[status];
	const taxable = Math.max(0, cleanAgi - stdDed);
	const result = applyBrackets(taxable, profile.brackets[status]);
	const surchargeExcess = profile.surcharge
		? Math.max(0, taxable - profile.surcharge.threshold)
		: 0;
	const surchargeTax = profile.surcharge
		? surchargeExcess * profile.surcharge.rate
		: 0;
	const marginalRate =
		profile.surcharge && surchargeExcess > 0
			? result.marginalRate + profile.surcharge.rate
			: result.marginalRate;
	return {
		tax: result.totalTax + surchargeTax,
		marginalRate,
	};
}

function calcSs(gross: number, year: BenchmarkYear): number {
	const { ssWageBase, ssRate } = getBenchmarks(year).fica;
	return Math.min(Math.max(0, gross), ssWageBase) * ssRate;
}

function calcMedicare(
	gross: number,
	status: FilingStatus,
	year: BenchmarkYear,
): number {
	const { medicareRate, additionalMedicareRate, additionalMedicareThreshold } =
		getBenchmarks(year).fica;
	const g = Math.max(0, gross);
	return (
		g * medicareRate +
		Math.max(0, g - additionalMedicareThreshold[status]) *
			additionalMedicareRate
	);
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
	const employerMatch = Math.min(
		employee401k,
		gross * (clamp(employerMatchPct, 0, 100) / 100),
	);
	const federal = calcMarginalTax(
		Math.max(0, gross - employee401k - b.standardDeduction[status]),
		status,
		year,
	);
	const state = calcStateIncomeTax(
		Math.max(0, gross - employee401k),
		stateId,
		status,
		year,
	);

	// 401(k) deferrals reduce income tax, not FICA payroll taxes.
	const socialSecurity = calcSs(gross, year);
	const medicare = calcMedicare(gross, status, year);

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
export function calcCompound({
	principal,
	monthly,
	annualRate,
	years,
	feeRate = 0,
}: CompoundInput) {
	const yrs = Math.max(0, Math.round(years));
	const p0 = Math.max(0, principal);
	const m0 = Math.max(0, monthly);
	const rNet = Math.max(-0.99, annualRate - feeRate) / 12;
	const rGross = Math.max(-0.99, annualRate) / 12;

	let balance = p0;
	let grossBalance = p0;
	let contributed = p0;
	const series: CompoundPoint[] = [
		{ year: 0, balance: p0, contributed: p0, growth: 0 },
	];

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
	const series: CompoundPoint[] = [
		{ year: 0, balance: p0, contributed: p0, growth: 0 },
	];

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
}

/** Computes standard loan amortization, payoff acceleration, and 0% APR edge cases. */
export function calcAmortizedLoan({
	principal,
	annualRate,
	months,
	extraMonthly = 0,
}: LoanInput) {
	const p = Math.max(0, principal);
	const term = Math.max(1, Math.round(months));
	const extra = Math.max(0, extraMonthly);
	const r = Math.max(0, annualRate) / 12;

	if (p === 0) {
		return {
			monthlyPayment: 0,
			totalInterest: 0,
			totalPaid: 0,
			payoffMonths: 0,
			series: [
				{
					year: 0,
					remainingBalance: 0,
					interestPaidYear: 0,
					principalPaidYear: 0,
				},
			],
		};
	}

	const growth = (1 + r) ** term;
	const monthlyPayment =
		r === 0
			? p / term
			: !Number.isFinite(growth)
				? p * r
				: (p * r * growth) / (growth - 1);

	let balance = p;
	let totalInterest = 0;
	let totalPaid = 0;
	let payoffMonths = 0;
	let interestYear = 0;
	let principalYear = 0;
	const series: LoanYearPoint[] = [
		{ year: 0, remainingBalance: p, interestPaidYear: 0, principalPaidYear: 0 },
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
			});
			interestYear = 0;
			principalYear = 0;
		}
	}

	return {
		monthlyPayment,
		totalInterest,
		totalPaid,
		payoffMonths,
		series,
	};
}

interface PayoffPoint {
	month: number;
	balance: number;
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
	const neverPaysOff =
		startBalance > 0.01 && monthlyPayment <= firstMonthInterest + 1e-6;
	let current = startBalance;
	let totalInterest = initialInterest;
	let totalPaid = initialPaid;
	const maxMonths = startMonth + (neverPaysOff ? 60 : 600);
	const series: PayoffPoint[] = initialSeries
		? [...initialSeries]
		: [{ month: startMonth, balance: startBalance }];
	let months = startMonth;

	for (let m = startMonth + 1; m <= maxMonths && current > 0.01; m++) {
		const interest = current * monthlyRate;
		const payment = neverPaysOff
			? monthlyPayment
			: Math.min(current + interest, monthlyPayment);
		current = Math.max(0, current + interest - payment);
		totalInterest += interest;
		totalPaid += payment;
		months = m;
		if (m % 3 === 0 || current <= 0.01 || m === maxMonths) {
			series.push({ month: m, balance: current });
		}
	}

	return {
		neverPaysOff,
		payoffMonths: neverPaysOff || current > 0.01 ? null : months,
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
			series: [{ month: 0, balance: 0 }],
		};
	}

	return simulateRevolvingPayoff({
		startBalance: b0,
		monthlyRate: r,
		monthlyPayment: pmt,
	});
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
			series: [{ month: 0, balance: 0 }],
		};
	}

	let current = b0;
	let deferredAccrued = 0;
	let totalPaid = 0;
	let months = 0;
	const series: PayoffPoint[] = [{ month: 0, balance: b0 }];

	for (let m = 1; m <= promo && current > 0.01; m++) {
		deferredAccrued += current * r;
		const payment = Math.min(current, pmt);
		current = Math.max(0, current - payment);
		totalPaid += payment;
		months = m;
		if (current <= 0.01) {
			series.push({ month: m, balance: 0 });
			break;
		}
		if (m < promo && (m % 3 === 0 || m === promo - 1)) {
			series.push({ month: m, balance: current });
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
	series.push({ month: promo, balance: postCliffBalance });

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
	const utilScore =
		util <= 5
			? 1
			: util <= 30
				? 1 - ((util - 5) / 25) * 0.25
				: 0.75 * (1 - (util - 30) / 70);
	const ageScore = Math.sqrt(yrs / 20);
	const mixScore = 0.72;
	const newScore = Math.max(0, 1 - pulls * 0.14);

	const raw =
		300 +
		550 *
			(0.35 * payScore +
				0.3 * utilScore +
				0.15 * ageScore +
				0.1 * mixScore +
				0.1 * newScore);
	const score = Math.round(clamp(raw, 300, 850));

	const tier =
		score >= 800
			? "Exceptional"
			: score >= 740
				? "Very Good"
				: score >= 670
					? "Good"
					: score >= 580
						? "Fair"
						: "Poor";
	const autoApr =
		score >= 740 ? 0.054 : score >= 670 ? 0.069 : score >= 580 ? 0.098 : 0.145;
	const mortgageApr =
		score >= 740 ? 0.061 : score >= 670 ? 0.065 : score >= 580 ? 0.071 : 0.079;

	return {
		score,
		tier,
		autoApr,
		mortgageApr,
		factors: [
			{ label: "Payment History (35%)", scorePct: Math.round(payScore * 100) },
			{
				label: "Credit Utilization (30%)",
				scorePct: Math.round(utilScore * 100),
			},
			{
				label: "Credit History Age (15%)",
				scorePct: Math.round(ageScore * 100),
			},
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

	const deductionSavings = Math.max(
		0,
		baseline.totalTax - afterDeduction.totalTax,
	);
	const creditSavings = Math.min(baseline.totalTax, Math.max(0, taxCredit));

	return {
		baselineTax: baseline.totalTax,
		marginalRate: baseline.marginalRate,
		deductionSavings,
		creditSavings,
		winner:
			creditSavings >= deductionSavings
				? ("credit" as const)
				: ("deduction" as const),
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
	status?: FilingStatus;
}

const TAXABLE_LTCG_RATE = 0.15;

const afterTaxPortfolio = (balance: number, contributed: number): number =>
	contributed + Math.max(0, balance - contributed) * (1 - TAXABLE_LTCG_RATE);

/** Compares buyer net equity (after closing, upkeep, PMI, and § 121) vs after-tax renter portfolio (15% LTCG). */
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
	status = "mfj",
}: RentVsBuyInput) {
	const price = Math.max(0, homePrice);
	const dpPct = clamp(downPaymentPct, 0, 100) / 100;
	const downPayment = price * dpPct;
	const loanPrincipal = price - downPayment;
	const buyerClosing = price * 0.03;
	const sellerClosingPct = 0.06;
	const homeGainExclusion = status === "mfj" ? 500_000 : 250_000;
	const yrs = Math.max(1, Math.round(years));

	const loan = calcAmortizedLoan({
		principal: loanPrincipal,
		annualRate: mortgageRate,
		months: 360,
	});
	const monthlyPI = loan.monthlyPayment;
	const monthlyInvestRate = investmentReturnRate / 12;

	let homeValue = price;
	let remainingLoan = loanPrincipal;
	let rentPortfolio = downPayment + buyerClosing;
	let rentContributed = rentPortfolio;
	let buySurplusPortfolio = 0;
	let buySurplusContributed = 0;
	let monthlyRent = Math.max(0, annualRent) / 12;
	const rLoan = Math.max(0, mortgageRate) / 12;

	const series: {
		year: number;
		buyNetWealth: number;
		rentNetWealth: number;
	}[] = [
		{
			year: 0,
			buyNetWealth: downPayment - price * sellerClosingPct,
			rentNetWealth: rentPortfolio,
		},
	];

	let finalMonthlyBuyCost = 0;
	let finalMonthlyRentCost = monthlyRent;

	for (let y = 1; y <= yrs; y++) {
		for (let m = 0; m < 12; m++) {
			const interest = remainingLoan * rLoan;
			const principalPaid = Math.min(
				remainingLoan,
				Math.max(0, monthlyPI - interest),
			);
			remainingLoan = Math.max(0, remainingLoan - principalPaid);

			const pmi =
				remainingLoan > price * 0.78 && dpPct < 0.2
					? (loanPrincipal * 0.006) / 12
					: 0;
			const monthlyBuyOutflow =
				monthlyPI +
				pmi +
				(homeValue * propertyTaxRate) / 12 +
				(homeValue * 0.0045) / 12 +
				(homeValue * maintenanceRate) / 12;

			const diff = monthlyBuyOutflow - monthlyRent;
			const rentAdd = Math.max(0, diff);
			const buyAdd = Math.max(0, -diff);
			rentPortfolio = rentPortfolio * (1 + monthlyInvestRate) + rentAdd;
			rentContributed += rentAdd;
			buySurplusPortfolio =
				buySurplusPortfolio * (1 + monthlyInvestRate) + buyAdd;
			buySurplusContributed += buyAdd;

			homeValue *= 1 + homeAppreciationRate / 12;
			finalMonthlyBuyCost = monthlyBuyOutflow;
			finalMonthlyRentCost = monthlyRent;
		}
		monthlyRent *= 1 + rentGrowthRate;

		const netSaleBeforeTax = homeValue * (1 - sellerClosingPct);
		const taxableHomeGain = Math.max(
			0,
			netSaleBeforeTax - (price + buyerClosing) - homeGainExclusion,
		);
		const netSaleProceeds =
			netSaleBeforeTax -
			taxableHomeGain * TAXABLE_LTCG_RATE -
			remainingLoan +
			afterTaxPortfolio(buySurplusPortfolio, buySurplusContributed);
		series.push({
			year: y,
			buyNetWealth: netSaleProceeds,
			rentNetWealth: afterTaxPortfolio(rentPortfolio, rentContributed),
		});
	}

	const last = series[series.length - 1] ?? {
		year: 0,
		buyNetWealth: 0,
		rentNetWealth: 0,
	};
	return {
		downPayment,
		monthlyPI,
		finalMonthlyBuyCost,
		finalMonthlyRentCost,
		buyNetWealth: last.buyNetWealth,
		rentNetWealth: last.rentNetWealth,
		winner:
			last.buyNetWealth >= last.rentNetWealth
				? ("buy" as const)
				: ("rent" as const),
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
	const monthsOff = clamp(monthsUnemployed, 0, 12);
	const earnedIncome = fullIncome * ((12 - monthsOff) / 12);

	const weeklyWage = fullIncome / 52;
	const weeksOff = Math.min(26, monthsOff * 4.33);
	const uiBenefit = weeksOff * Math.min(550, weeklyWage * 0.45);

	const eitcRule = hasChild ? b.eitc.oneChild : b.eitc.single;

	// IRS EITC worksheet bases phase-out on the greater of earned income or AGI (incl. taxable UI).
	const phaseIn =
		earnedIncome >= eitcRule.phaseInEnd
			? eitcRule.maxCredit
			: eitcRule.maxCredit * (earnedIncome / eitcRule.phaseInEnd);
	const phaseOutIncome = Math.max(earnedIncome, earnedIncome + uiBenefit);
	const phaseOut =
		phaseOutIncome <= eitcRule.plateauEnd
			? eitcRule.maxCredit
			: phaseOutIncome >= eitcRule.phaseoutEnd
				? 0
				: eitcRule.maxCredit *
					((eitcRule.phaseoutEnd - phaseOutIncome) /
						(eitcRule.phaseoutEnd - eitcRule.plateauEnd));
	const eitcCredit = earnedIncome > 0 ? Math.min(phaseIn, phaseOut) : 0;

	const totalResources = earnedIncome + uiBenefit + eitcCredit;
	// shortcut: FY2025–26 CBO federal outlay shares rounded for educational illustration
	const taxDollarSplit = [
		{ label: "Health & Medicare", pct: 26 },
		{ label: "Social Security", pct: 22 },
		{ label: "Safety Net, Veterans & Other", pct: 26 },
		{ label: "Net Interest on Debt", pct: 14 },
		{ label: "National Defense", pct: 12 },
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
	const effectivePct =
		salary > 0
			? Math.min(contribPct, (b.retirement.k401Employee / salary) * 100)
			: 0;
	const effectiveMatchPct = Math.min(effectivePct, matchPct);

	const pay0 = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: 0,
		year,
	});
	const payTrad = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: effectivePct,
		employerMatchPct: effectiveMatchPct,
		year,
	});

	const employeeAnnual = payTrad.employee401k;
	const matchAnnual = payTrad.employerMatch;
	const fedSavedNow = Math.max(0, pay0.federalTax - payTrad.federalTax);
	const stateSavedNow = Math.max(0, pay0.stateTax - payTrad.stateTax);
	const taxSavedNow = Math.max(
		0,
		payTrad.netAnnual + employeeAnnual - pay0.netAnnual,
	);

	const stateMarginal = calcStateIncomeTax(
		salary,
		stateId,
		"single",
		year,
	).marginalRate;
	const effectiveFedSavedRate =
		employeeAnnual > 0
			? fedSavedNow / employeeAnnual
			: pay0.marginalFederalRate;
	const effectiveStateSavedRate =
		employeeAnnual > 0 ? stateSavedNow / employeeAnnual : stateMarginal;
	const marginalCombinedNow =
		employeeAnnual > 0
			? taxSavedNow / employeeAnnual
			: pay0.marginalFederalRate + stateMarginal;

	const unitCurve = calcCompound({
		principal: 0,
		monthly: 1 / 12,
		annualRate: annualReturn,
		years,
	});

	const fullEffectivePct =
		salary > 0
			? Math.min(matchPct, (b.retirement.k401Employee / salary) * 100)
			: 0;
	const fullMatchPay = calcPaycheck({
		grossAnnual: salary,
		stateId,
		preTax401kPct: fullEffectivePct,
		employerMatchPct: fullEffectivePct,
		year,
	});
	const fullEmployeeAnnual = fullMatchPay.employee401k;
	const fullMatchAnnual = fullMatchPay.employerMatch;
	const fullTaxSavedNow = Math.max(
		0,
		fullMatchPay.netAnnual + fullEmployeeAnnual - pay0.netAnnual,
	);

	// Reinvest Traditional tax savings tax-free inside remaining 401(k) cap; tax overflow gains at 15% LTCG.
	const taxAdvReinvested = Math.min(
		taxSavedNow,
		Math.max(0, b.retirement.k401Employee - employeeAnnual),
	);
	const taxableReinvested = Math.max(0, taxSavedNow - taxAdvReinvested);
	const growSplit = (
		taxSaved: number,
		empAnnual: number,
		yr: number,
		perDollar: number,
	) => {
		const taxAdv = Math.min(
			taxSaved,
			Math.max(0, b.retirement.k401Employee - empAnnual),
		);
		const taxable = Math.max(0, taxSaved - taxAdv);
		return (
			taxAdv * perDollar + afterTaxPortfolio(taxable * perDollar, taxable * yr)
		);
	};

	const series = unitCurve.series.map(({ year: yr, balance: perDollar }) => {
		const grossBalance = (employeeAnnual + matchAnnual) * perDollar;
		const empBal = employeeAnnual * perDollar;
		const matchBal = matchAnnual * perDollar;
		const reinvestedTaxBreak = growSplit(
			taxSavedNow,
			employeeAnnual,
			yr,
			perDollar,
		);
		const fullTotalBal = (fullEmployeeAnnual + fullMatchAnnual) * perDollar;
		const fullEmpBal = fullEmployeeAnnual * perDollar;
		const fullMatchBal = fullMatchAnnual * perDollar;
		const fullTaxBreakBal = growSplit(
			fullTaxSavedNow,
			fullEmployeeAnnual,
			yr,
			perDollar,
		);

		return {
			year: yr,
			rothAfterTax: empBal + matchBal * (1 - retireTaxRate),
			tradAfterTax: grossBalance * (1 - retireTaxRate) + reinvestedTaxBreak,
			fullMatchRothAfterTax: fullEmpBal + fullMatchBal * (1 - retireTaxRate),
			fullMatchTradAfterTax:
				fullTotalBal * (1 - retireTaxRate) + fullTaxBreakBal,
		};
	});

	const finalPt = series[series.length - 1] ?? {
		year: 0,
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
		taxAdvReinvested,
		taxableReinvested,
		effectiveFedSavedRate,
		effectiveStateSavedRate,
		marginalCombinedNow,
		rothAfterTax: finalPt.rothAfterTax,
		tradAfterTax: finalPt.tradAfterTax,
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
	const employeeHsa = clamp(
		hsaEmployeeContrib,
		0,
		Math.max(0, irsLimit - seed),
	);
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

	const fedStdDed = b.standardDeduction[filingStatus];
	const calcPayrollTotalTax = (taxableBase: number) =>
		calcMarginalTax(Math.max(0, taxableBase - fedStdDed), filingStatus, year)
			.totalTax +
		calcStateIncomeTax(taxableBase, stateId, filingStatus, year).tax +
		calcSs(taxableBase, year) +
		calcMedicare(taxableBase, filingStatus, year);

	// Section 125 shields both HDHP and PPO payroll premiums from federal, state (incl. CA), and FICA tax.
	const baseTax = calcPayrollTotalTax(gross);
	const hdhpPremBase = Math.max(0, gross - hdhpPremium);
	const hdhpPremTaxSaved = Math.max(
		0,
		baseTax - calcPayrollTotalTax(hdhpPremBase),
	);
	const ppoPremTaxSaved = Math.max(
		0,
		baseTax - calcPayrollTotalTax(Math.max(0, gross - ppoPremium)),
	);

	const fedBefore = calcMarginalTax(
		Math.max(0, hdhpPremBase - fedStdDed),
		filingStatus,
		year,
	).totalTax;
	const fedAfter = calcMarginalTax(
		Math.max(0, hdhpPremBase - employeeHsa - fedStdDed),
		filingStatus,
		year,
	).totalTax;
	// CA does not conform to federal HSA exclusions (taxes employee HSA and employer seed).
	const stateSaved =
		stateId === "ca"
			? 0
			: Math.max(
					0,
					calcStateIncomeTax(hdhpPremBase, stateId, filingStatus, year).tax -
						calcStateIncomeTax(
							Math.max(0, hdhpPremBase - employeeHsa),
							stateId,
							filingStatus,
							year,
						).tax,
				);
	const caSeedTax =
		stateId === "ca" && seed > 0
			? Math.max(
					0,
					calcStateIncomeTax(hdhpPremBase + seed, "ca", filingStatus, year)
						.tax -
						calcStateIncomeTax(hdhpPremBase, "ca", filingStatus, year).tax,
				)
			: 0;
	const ssSaved = Math.max(
		0,
		calcSs(hdhpPremBase, year) -
			calcSs(Math.max(0, hdhpPremBase - employeeHsa), year),
	);
	const medSaved = Math.max(
		0,
		calcMedicare(hdhpPremBase, filingStatus, year) -
			calcMedicare(Math.max(0, hdhpPremBase - employeeHsa), filingStatus, year),
	);

	const hsaTaxSaved = Math.max(
		0,
		fedBefore - fedAfter + stateSaved + ssSaved + medSaved,
	);
	const hdhpNetCost =
		hdhpPremium - hdhpPremTaxSaved + hdhpOop - seed + caSeedTax - hsaTaxSaved;
	const ppoNetCost = ppoPremium - ppoPremTaxSaved + ppoOop;

	// Equal paycheck cash cost invested in taxable brokerage (no employer seed, 15% LTCG tax on growth)
	const afterTaxSelfCost = Math.max(0, employeeHsa - hsaTaxSaved);
	const hsaGrowth = calcCompound({
		principal: 0,
		monthly: totalHsaContrib / 12,
		annualRate: annualReturn,
		years,
	});
	const taxableGrowth = calcCompound({
		principal: 0,
		monthly: afterTaxSelfCost / 12,
		annualRate: annualReturn,
		years,
	});
	const series = hsaGrowth.series.map((pt, idx) => {
		const taxPt = taxableGrowth.series[idx] ?? {
			balance: 0,
			contributed: 0,
		};
		return {
			year: pt.year,
			hsaBalance: pt.balance,
			taxableAfterTax: afterTaxPortfolio(taxPt.balance, taxPt.contributed),
		};
	});
	const finalPt = series[series.length - 1] ?? {
		year: 0,
		hsaBalance: 0,
		taxableAfterTax: 0,
	};

	return {
		irsLimit,
		employeeHsa,
		employerSeed: seed,
		hsaTaxSaved,
		caSeedTax,
		hdhpPremTaxSaved,
		ppoPremTaxSaved,
		totalHsaContrib,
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
		const slice = Math.max(
			0,
			Math.min(ordinaryTaxable + g, cap) - Math.max(ordinaryTaxable, prev),
		);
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
	const stdDed = b.standardDeduction[status];
	const ordinaryTaxable = Math.max(0, income - stdDed);
	const totalTaxableWithGain = Math.max(0, income + gain - stdDed);
	const taxableGain = Math.max(0, totalTaxableWithGain - ordinaryTaxable);
	const niitThresh = b.niit.threshold[status];

	const niitForGain = (g: number) =>
		g > 0 ? b.niit.rate * Math.min(g, Math.max(0, income + g - niitThresh)) : 0;

	const baseOrdTax = calcMarginalTax(ordinaryTaxable, status, year).totalTax;
	const shortTermFedTax =
		calcMarginalTax(totalTaxableWithGain, status, year).totalTax - baseOrdTax;
	const shortTermNiit = niitForGain(gain);
	const shortTermTotalTax = shortTermFedTax + shortTermNiit;

	const longTermFedTax = calcStackedLtcgTax(
		ordinaryTaxable,
		taxableGain,
		status,
		year,
	);
	const longTermNiit = niitForGain(gain);
	const longTermTotalTax = longTermFedTax + longTermNiit;

	const netAfterLoss = gain - loss;
	let harvestedTax: number;
	let ordinaryLossOffset = 0;
	if (netAfterLoss >= 0) {
		const taxableNetGain = Math.max(
			0,
			Math.max(0, income + netAfterLoss - stdDed) - ordinaryTaxable,
		);
		harvestedTax =
			calcStackedLtcgTax(ordinaryTaxable, taxableNetGain, status, year) +
			niitForGain(netAfterLoss);
	} else {
		ordinaryLossOffset = Math.min(b.niit.capitalLossOrdinaryCap, -netAfterLoss);
		const reducedOrdTax = calcMarginalTax(
			Math.max(0, ordinaryTaxable - ordinaryLossOffset),
			status,
			year,
		).totalTax;
		harvestedTax = -(baseOrdTax - reducedOrdTax);
	}

	return {
		shortTermTotalTax,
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
	const combinedPay = calcPaycheck({
		grossAnnual: salary + vest,
		stateId,
		status,
		year,
	});

	const actualFedTax = Math.max(0, combinedPay.federalTax - basePay.federalTax);
	const actualStateTax = Math.max(0, combinedPay.stateTax - basePay.stateTax);
	const actualFicaTax = Math.max(
		0,
		combinedPay.socialSecurity +
			combinedPay.medicare -
			(basePay.socialSecurity + basePay.medicare),
	);
	const totalTax = actualFedTax + actualStateTax + actualFicaTax;

	// Mandatory 37% federal supplemental withholding applies above $1M per year.
	const withheldFed =
		Math.min(vest, b.supplementalHighThreshold) *
			b.supplementalWithholdingRate +
		Math.max(0, vest - b.supplementalHighThreshold) * b.supplementalHighRate;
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

	const payA = calcPaycheck({
		grossAnnual: incA,
		stateId,
		status: "single",
		year,
	});
	const payB = calcPaycheck({
		grossAnnual: incB,
		stateId,
		status: "single",
		year,
	});
	const combinedSingleFedTax = payA.federalTax + payB.federalTax;
	const totalIncome = incA + incB;
	const mfjTaxable = Math.max(0, totalIncome - b.standardDeduction.mfj);
	const mfjFedTax = calcMarginalTax(mfjTaxable, "mfj", year).totalTax;
	const federalIncomeDelta = combinedSingleFedTax - mfjFedTax;

	const singleMedicare = payA.medicare + payB.medicare;
	const mfjMedicare = calcMedicare(totalIncome, "mfj", year);
	const additionalMedicareDelta = singleMedicare - mfjMedicare;
	const marriageDelta = federalIncomeDelta + additionalMedicareDelta;

	const combinedSingleStateTax = payA.stateTax + payB.stateTax;
	const mfjStateTax = calcStateIncomeTax(totalIncome, stateId, "mfj", year).tax;

	// Allocate joint taxes proportionally so partner net pay sums exactly to MFJ household take-home.
	const shareA = totalIncome > 0 ? incA / totalIncome : 0.5;
	const shareB = 1 - shareA;
	const splitJoint = (mfjTotal: number, partA: number, partB: number) => {
		const singleSum = partA + partB;
		const a =
			singleSum > 0 ? mfjTotal * (partA / singleSum) : mfjTotal * shareA;
		return [a, mfjTotal - a] as const;
	};
	const [fedA, fedB] = splitJoint(mfjFedTax, payA.federalTax, payB.federalTax);
	const [stateA, stateB] = splitJoint(
		mfjStateTax,
		payA.stateTax,
		payB.stateTax,
	);
	const [medA, medB] = splitJoint(mfjMedicare, payA.medicare, payB.medicare);

	const netMonthlyA =
		Math.max(0, incA - fedA - stateA - payA.socialSecurity - medA) / 12;
	const netMonthlyB =
		Math.max(0, incB - fedB - stateB - payB.socialSecurity - medB) / 12;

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
		federalIncomeDelta,
		additionalMedicareDelta,
		combinedSingleStateTax,
		mfjStateTax,
		marriageDelta,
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
	const sr = clamp(savingsRatePct, 1, 100) / 100;
	const annualSave = annualIncome * sr;
	const annualSpend = annualIncome * (1 - sr);
	const fiTarget = annualSpend * 25;
	const rMonth = Math.max(0, realReturn) / 12;
	const monthlySave = annualSave / 12;

	let bal = Math.max(0, startPortfolio);
	let monthsToFi: number | null = bal >= fiTarget ? 0 : null;
	const yearlyPoints: { year: number; portfolio: number; fiTarget: number }[] =
		[{ year: 0, portfolio: bal, fiTarget }];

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
		yearsToFi:
			monthsToFi !== null ? Number((monthsToFi / 12).toFixed(1)) : null,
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
	const rate = clamp(realReturn, 0.01, 5);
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
		fiAge:
			primary.yearsToFi !== null
				? Math.round(currentAge + primary.yearsToFi)
				: null,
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
	const needsPct = clamp(fixedNeedsPct, 25, 100);
	const needsMonthly = takeHome * (needsPct / 100);
	const sinkingActual = Math.min(
		Math.max(0, takeHome - needsMonthly),
		Math.max(0, sinkingMonthly),
	);
	const remaining = Math.max(0, takeHome - needsMonthly - sinkingActual);
	const wantsMonthly = Math.min(
		remaining,
		Math.max(takeHome * 0.1, takeHome * 0.3 - sinkingActual),
	);
	const savingsMonthly = Math.max(0, remaining - wantsMonthly);
	const savingsRatePct = takeHome > 0 ? (savingsMonthly / takeHome) * 100 : 0;

	const yrs = Math.max(1, Math.round(years));
	const raiseRate = clamp(annualRaisePct, 0, 500) / 100;
	const saveRaiseFraction = clamp(saveRaisePct, 0, 100) / 100;
	const rMonth = Math.max(0, annualReturn) / 12;

	let smartBal = 0;
	let creepBal = 0;
	const series: { year: number; smartWealth: number; creepWealth: number }[] = [
		{ year: 0, smartWealth: 0, creepWealth: 0 },
	];

	let finalMonthlySmartSave = savingsMonthly;

	for (let y = 1; y <= yrs; y++) {
		const yearTakeHome = takeHome * (1 + raiseRate) ** (y - 1);
		const raiseGain = Math.max(0, yearTakeHome - takeHome);
		const monthlySmartSave = savingsMonthly + raiseGain * saveRaiseFraction;
		for (let m = 0; m < 12; m++) {
			smartBal = smartBal * (1 + rMonth) + monthlySmartSave;
			creepBal = creepBal * (1 + rMonth) + savingsMonthly;
		}
		finalMonthlySmartSave = monthlySmartSave;
		series.push({ year: y, smartWealth: smartBal, creepWealth: creepBal });
	}

	return {
		takeHome,
		needsMonthly,
		sinkingActual,
		wantsMonthly,
		savingsMonthly,
		savingsRatePct,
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
	let investedContributed = 0;
	let payoffMonths = accounts.every((d) => d.balance <= 0.01)
		? 0
		: (null as number | null);
	const yearly: {
		year: number;
		cardBalance: number;
		autoBalance: number;
		studentBalance: number;
		netWorth: number;
	}[] = [
		{
			year: 0,
			cardBalance: accounts.find((d) => d.id === "card")?.balance ?? 0,
			autoBalance: accounts.find((d) => d.id === "auto")?.balance ?? 0,
			studentBalance: accounts.find((d) => d.id === "student")?.balance ?? 0,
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
			investedContributed += pool;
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
				investedContributed += pool;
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
				netWorth:
					afterTaxPortfolio(investedPortfolio, investedContributed) -
					remainingTotal,
			});
		}
	}

	return {
		payoffMonths: payoffMonths ?? maxMonths,
		hitDebtFree: payoffMonths !== null,
		totalInterest,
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
			minPayment:
				cardStart > 0
					? Math.max(40, cardStart * (cardApr / 12) + cardStart * 0.015)
					: 0,
		},
		{
			id: "auto",
			balance: autoStart,
			apr: autoApr,
			minPayment:
				autoStart > 0
					? calcAmortizedLoan({
							principal: autoStart,
							annualRate: autoApr,
							months: 60,
						}).monthlyPayment
					: 0,
		},
		{
			id: "student",
			balance: studentStart,
			apr: studentApr,
			minPayment:
				studentStart > 0
					? calcAmortizedLoan({
							principal: studentStart,
							annualRate: studentApr,
							months: 120,
						}).monthlyPayment
					: 0,
		},
	];

	const horizonMonths = 120;
	const avalanche = runDebtSimulation({
		debts: baseDebts,
		extraMonthly: extra,
		mode: "avalanche",
		investReturn,
		maxMonths: horizonMonths,
	});
	const snowball = runDebtSimulation({
		debts: baseDebts,
		extraMonthly: extra,
		mode: "snowball",
		investReturn,
		maxMonths: horizonMonths,
	});
	const investExtra = runDebtSimulation({
		debts: baseDebts,
		extraMonthly: extra,
		mode: "invest",
		investReturn,
		maxMonths: horizonMonths,
	});

	const totalDebtStart = cardStart + autoStart + studentStart;
	const totalBaseMin = baseDebts.reduce((s, d) => s + d.minPayment, 0);
	const plotMaxYear = Math.min(
		10,
		Math.max(
			3,
			Math.ceil(Math.max(avalanche.payoffMonths, snowball.payoffMonths) / 12) +
				1,
		),
	);
	const compareHorizonPt =
		investExtra.yearly[plotMaxYear] ??
		investExtra.yearly[investExtra.yearly.length - 1]!;
	const avalHorizonPt =
		avalanche.yearly[plotMaxYear] ??
		avalanche.yearly[avalanche.yearly.length - 1]!;
	const snowHorizonPt =
		snowball.yearly[plotMaxYear] ??
		snowball.yearly[snowball.yearly.length - 1]!;

	return {
		totalDebtStart,
		totalBaseMin,
		totalBudget: totalBaseMin + extra,
		plotMaxYear,
		avalancheInterestSavedVsSnowball: Math.max(
			0,
			snowball.totalInterest - avalanche.totalInterest,
		),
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

	const mfjFedOne = calcMarginalTax(
		Math.max(0, incA - b.standardDeduction.mfj),
		"mfj",
		year,
	).totalTax;
	const mfjFedTwo = calcMarginalTax(
		Math.max(0, incA + incB - b.standardDeduction.mfj),
		"mfj",
		year,
	).totalTax;
	const fedIncrementalB = Math.max(0, mfjFedTwo - mfjFedOne);

	const stateOne = calcStateIncomeTax(incA, stateId, "mfj", year).tax;
	const stateTwo = calcStateIncomeTax(incA + incB, stateId, "mfj", year).tax;
	const stateIncrementalB = Math.max(0, stateTwo - stateOne);

	const ficaIncrementalB =
		calcSs(incB, year) +
		Math.max(
			0,
			calcMedicare(incA + incB, "mfj", year) - calcMedicare(incA, "mfj", year),
		);

	const incrementalTaxOnB =
		fedIncrementalB + stateIncrementalB + ficaIncrementalB;

	// Form 8812: $50 phaseout per $1,000 (or fraction) over threshold; ACTC = 15% of earned income over $2,500.
	const ctcAmount = (agi: number, earnedIncome: number, fedTax: number) => {
		const excess = Math.max(0, agi - b.familyTax.ctcPhaseout.mfj);
		const reduction = excess > 0 ? Math.ceil(excess / 1_000) * 50 : 0;
		const grossCtc = Math.max(0, b.familyTax.ctcMax - reduction);
		const nonRefundable = Math.min(grossCtc, Math.max(0, fedTax));
		const earnedRefundCap = Math.min(
			b.familyTax.ctcRefundableMax,
			Math.max(0, earnedIncome - b.familyTax.ctcEarnedIncomeFloor) *
				b.familyTax.ctcRefundableRate,
		);
		return (
			nonRefundable +
			Math.min(Math.max(0, grossCtc - nonRefundable), earnedRefundCap)
		);
	};

	const lowerEarner = Math.min(incA, incB);
	const dcfsaUsed =
		incA > 0 && incB > 0
			? Math.min(childcare, lowerEarner, b.familyTax.dcfsaLimit)
			: 0;
	const mfjFedAfterDcfsa = calcMarginalTax(
		Math.max(0, incA + incB - dcfsaUsed - b.standardDeduction.mfj),
		"mfj",
		year,
	).totalTax;
	const dcfsaFedSaved = Math.max(0, mfjFedTwo - mfjFedAfterDcfsa);
	// CA PIT caps DCFSA exclusion at $5,000 (non-conforming to the $7,500 federal OBBBA limit).
	const dcfsaStateCap =
		stateId === "ca"
			? Math.min(dcfsaUsed, b.familyTax.caDcfsaLimit)
			: dcfsaUsed;
	const dcfsaStateSaved = Math.max(
		0,
		stateTwo -
			calcStateIncomeTax(
				Math.max(0, incA + incB - dcfsaStateCap),
				stateId,
				"mfj",
				year,
			).tax,
	);
	const dcfsaFicaSaved =
		Math.max(
			0,
			calcSs(lowerEarner, year) -
				calcSs(Math.max(0, lowerEarner - dcfsaUsed), year),
		) +
		Math.max(
			0,
			calcMedicare(incA + incB, "mfj", year) -
				calcMedicare(Math.max(0, incA + incB - dcfsaUsed), "mfj", year),
		);
	const dcfsaTaxSaved = dcfsaFedSaved + dcfsaStateSaved + dcfsaFicaSaved;

	const ctcOne = ctcAmount(incA, incA, mfjFedOne);
	const ctcTwo = ctcAmount(
		incA + incB - dcfsaUsed,
		incA + incB - dcfsaUsed,
		mfjFedAfterDcfsa,
	);
	const ctcDelta = ctcTwo - ctcOne;

	const year1NetCashFromWorking =
		incB - incrementalTaxOnB - childcare + dcfsaTaxSaved + ctcDelta;
	// 5-year career equity: retained 4% employer 401(k) match + ~3.5%/yr cumulative salary progression compounded
	const annualMatchSaved = incB * 0.04;
	const match5Yr = calcCompound({
		principal: 0,
		monthly: annualMatchSaved / 12,
		annualRate: 0.075,
		years: 5,
	}).finalBalance;
	let wageGrowthGain5Yr = 0;
	for (let y = 1; y < 5; y++) {
		wageGrowthGain5Yr += incB * (1.035 ** y - 1) * 0.72;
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
		const taxableAfterTax =
			pt.contributed + Math.max(0, pt.growth) * (1 - 0.15);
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
		incrementalTaxOnB,
		effectiveMarginalRateOnB: incB > 0 ? incrementalTaxOnB / incB : 0,
		dcfsaUsed,
		dcfsaStateCap,
		dcfsaStateSaved,
		dcfsaTaxSaved,
		ctcTwo,
		ctcDelta,
		year1NetCashFromWorking,
		annualChildcare: childcare,
		career5YrValue,
		fiveYearWorkingNet: year1NetCashFromWorking * 5 + career5YrValue,
		final529Balance: final529Pt.balance529,
		finalTaxableBalance: final529Pt.taxableAfterTax,
		taxFree529Advantage: Math.max(
			0,
			final529Pt.balance529 - final529Pt.taxableAfterTax,
		),
		series529,
	};
}

interface NextDollarAllocationItem {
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

/** Computes the active priority rung and monthly surplus waterfall across the 8-step Next-Dollar Priority Ladder. */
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
	const surplus = Number.isFinite(monthlySurplus)
		? Math.max(0, Math.round(monthlySurplus))
		: 0;
	const completed = new Set(completedStepIds);
	const firstUncheckedIdx = ORDERED_LADDER_IDS.findIndex(
		(id) => !completed.has(id),
	);
	const activeStepId =
		firstUncheckedIdx >= 0 ? ORDERED_LADDER_IDS[firstUncheckedIdx]! : null;

	const hsaCapMonthly = Math.round(
		(household === "couple" ? b.hsa.familyLimit : b.hsa.selfLimit) / 12,
	);
	const rothCapMonthly = Math.round(
		(household === "couple" ? b.retirement.ira * 2 : b.retirement.ira) / 12,
	);
	const taxAdvCapMonthly = hsaCapMonthly + rothCapMonthly;

	const allocations: NextDollarAllocationItem[] = [];

	if (surplus === 0) {
		return {
			activeStepId,
			taxAdvCapMonthly,
			hsaCapMonthly,
			rothCapMonthly,
			allocations,
		};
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
		return {
			activeStepId,
			taxAdvCapMonthly,
			hsaCapMonthly,
			rothCapMonthly,
			allocations,
		};
	}

	if (firstUncheckedIdx < 5) {
		const gateMeta: Record<
			string,
			{ title: string; color: string; note: string }
		> = {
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
				note:
					household === "couple"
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
		return {
			activeStepId,
			taxAdvCapMonthly,
			hsaCapMonthly,
			rothCapMonthly,
			allocations,
		};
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

	return {
		activeStepId,
		taxAdvCapMonthly,
		hsaCapMonthly,
		rothCapMonthly,
		allocations,
	};
}

function calcSelfEmploymentTax(
	netProfit: number,
	existingW2Wages: number,
	year: BenchmarkYear,
) {
	const b = getBenchmarks(year);
	const profit = Math.max(0, netProfit);
	const w2 = Math.max(0, existingW2Wages);
	const seBase = profit * b.selfEmployment.seEarningsFactor;
	if (seBase < b.selfEmployment.seFilingThreshold) {
		return { ssTax: 0, medicareTax: 0, seTax: 0, halfSeDeduction: 0 };
	}

	const ssRoom = Math.max(0, b.fica.ssWageBase - w2);
	const ssTax = Math.min(seBase, ssRoom) * (b.fica.ssRate * 2);
	const regularMedicareTax = seBase * (b.fica.medicareRate * 2);
	const addMedThresh = b.fica.additionalMedicareThreshold.single;
	const additionalMedicareBase =
		Math.max(0, w2 + seBase - addMedThresh) - Math.max(0, w2 - addMedThresh);
	const medicareTax =
		regularMedicareTax + additionalMedicareBase * b.fica.additionalMedicareRate;
	const seTax = ssTax + medicareTax;
	const halfSeDeduction = 0.5 * (ssTax + regularMedicareTax);

	return { ssTax, medicareTax, seTax, halfSeDeduction };
}

function calcQbiDeduction(
	qbiIncome: number,
	taxableIncomeBeforeQbi: number,
	year: BenchmarkYear,
): number {
	const {
		qbiRate,
		qbiThresholdSingle,
		qbiPhaseoutRangeSingle,
		qbiMinDeduction,
		qbiMinActiveIncome,
	} = getBenchmarks(year).selfEmployment;
	const qbi = Math.max(0, qbiIncome);
	const preQbiTaxable = Math.max(0, taxableIncomeBeforeQbi);
	if (qbi === 0 || preQbiTaxable === 0) return 0;

	const phaseRatio =
		preQbiTaxable <= qbiThresholdSingle
			? 1
			: preQbiTaxable >= qbiThresholdSingle + qbiPhaseoutRangeSingle
				? 0
				: 1 - (preQbiTaxable - qbiThresholdSingle) / qbiPhaseoutRangeSingle;
	const standardQbi = Math.min(
		qbi * qbiRate * phaseRatio,
		preQbiTaxable * qbiRate,
	);
	const minQbi =
		qbi >= qbiMinActiveIncome ? Math.min(qbiMinDeduction, preQbiTaxable) : 0;
	return Math.max(standardQbi, minQbi);
}

/** Models stacked Schedule C side-hustle taxes (15.3% SE cap interaction, 20% QBI, and quarterly estimates). */
export function calcSideHustleTax({
	w2Salary,
	sideRevenue,
	sideExpenses,
	stateId = "ca",
	year = 2026,
}: {
	w2Salary: number;
	sideRevenue: number;
	sideExpenses: number;
	stateId?: StateId;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const w2 = Math.max(0, w2Salary);
	const rev = Math.max(0, sideRevenue);
	const rawExpenses = Math.max(0, sideExpenses);
	const basePay = calcPaycheck({
		grossAnnual: w2,
		stateId,
		status: "single",
		year,
	});

	const evalProfitTax = (profit: number) => {
		const se = calcSelfEmploymentTax(profit, w2, year);
		const agiWithSide = w2 + profit - se.halfSeDeduction;
		const preQbiTaxable = Math.max(0, agiWithSide - b.standardDeduction.single);
		const qbiBase = Math.max(0, profit - se.halfSeDeduction);
		const qbiDeduction = calcQbiDeduction(qbiBase, preQbiTaxable, year);
		const totalFedTax = calcMarginalTax(
			Math.max(0, preQbiTaxable - qbiDeduction),
			"single",
			year,
		).totalTax;
		const incrementalFedTax = Math.max(0, totalFedTax - basePay.federalTax);
		const totalStateTax = calcStateIncomeTax(
			agiWithSide,
			stateId,
			"single",
			year,
		).tax;
		const incrementalStateTax = Math.max(0, totalStateTax - basePay.stateTax);
		return {
			...se,
			qbiDeduction,
			incrementalFedTax,
			incrementalStateTax,
			totalSideTax: se.seTax + incrementalFedTax + incrementalStateTax,
		};
	};

	const netProfit = Math.max(0, rev - rawExpenses);
	const taxed = evalProfitTax(netProfit);
	const noExpenseTax =
		rawExpenses > 0 && rev > 0
			? evalProfitTax(rev).totalSideTax
			: taxed.totalSideTax;
	const expenseTaxSaved = Math.max(0, noExpenseTax - taxed.totalSideTax);
	const netCashKept = rev - rawExpenses - taxed.totalSideTax;

	return {
		sideRevenue: rev,
		sideExpenses: rawExpenses,
		netProfit,
		ssTax: taxed.ssTax,
		medicareTax: taxed.medicareTax,
		seTax: taxed.seTax,
		halfSeDeduction: taxed.halfSeDeduction,
		qbiDeduction: taxed.qbiDeduction,
		incrementalFedTax: taxed.incrementalFedTax,
		incrementalStateTax: taxed.incrementalStateTax,
		totalSideTax: taxed.totalSideTax,
		effectiveSideTaxRate: netProfit > 0 ? taxed.totalSideTax / netProfit : 0,
		netCashKept,
		quarterlyEstimate: taxed.totalSideTax / 4,
		monthlyW4Extra: taxed.totalSideTax / 12,
		expenseTaxSaved,
	};
}

/** Compares a W-2 job package against going solo (health, Solo 401(k), SE/QBI tax, and break-even revenue). */
export function calcGoingSolo({
	w2Salary,
	soloRevenue,
	expensePct,
	soloHealthAnnual,
	solo401kContrib,
	stateId = "ca",
	year = 2026,
}: {
	w2Salary: number;
	soloRevenue: number;
	expensePct: number;
	soloHealthAnnual: number;
	solo401kContrib: number;
	stateId?: StateId;
	year?: BenchmarkYear;
}) {
	const b = getBenchmarks(year);
	const w2 = Math.max(0, w2Salary);
	const rev = Math.max(0, soloRevenue);
	const expRate = clamp(expensePct, 0, 90) / 100;
	const healthCost = Math.max(0, soloHealthAnnual);
	const requestedSolo401k = Math.max(0, solo401kContrib);

	// Baseline W-2 package assumes 4% employee deferral + 4% match and $1,800/yr Section 125 pre-tax health share.
	const w2HealthShare = w2 > 0 ? Math.min(w2, 1_800) : 0;
	const w2Pay = calcPaycheck({
		grossAnnual: w2,
		stateId,
		preTax401kPct: 4,
		employerMatchPct: 4,
		status: "single",
		year,
	});
	const w2HealthTaxSaved =
		w2HealthShare > 0
			? Math.max(
					0,
					calcMarginalTax(
						Math.max(0, w2 - w2Pay.employee401k - b.standardDeduction.single),
						"single",
						year,
					).totalTax -
						calcMarginalTax(
							Math.max(
								0,
								w2 -
									w2HealthShare -
									w2Pay.employee401k -
									b.standardDeduction.single,
							),
							"single",
							year,
						).totalTax +
						(calcStateIncomeTax(
							w2 - w2Pay.employee401k,
							stateId,
							"single",
							year,
						).tax -
							calcStateIncomeTax(
								Math.max(0, w2 - w2HealthShare - w2Pay.employee401k),
								stateId,
								"single",
								year,
							).tax) +
						(calcSs(w2, year) - calcSs(w2 - w2HealthShare, year)) +
						(calcMedicare(w2, "single", year) -
							calcMedicare(w2 - w2HealthShare, "single", year)),
				)
			: 0;
	const w2SpendableCash = Math.max(
		0,
		w2Pay.netAnnual - w2HealthShare + w2HealthTaxSaved,
	);
	const w2RetirementAdded = w2Pay.employee401k + w2Pay.employerMatch;
	const w2TotalWealth = w2SpendableCash + w2RetirementAdded;

	const evalSolo = (grossRev: number, desired401k: number) => {
		const businessExpenses = grossRev * expRate;
		const netProfit = Math.max(0, grossRev - businessExpenses);
		const se = calcSelfEmploymentTax(netProfit, 0, year);
		const netSeAfterHalf = Math.max(0, netProfit - se.halfSeDeduction);

		const empDeferralMax = Math.min(b.retirement.k401Employee, netSeAfterHalf);
		const solo401kMax = Math.min(
			b.retirement.solo401kTotal,
			netSeAfterHalf,
			empDeferralMax + netSeAfterHalf * 0.2,
		);
		const solo401kActual = Math.min(desired401k, solo401kMax);
		const healthDeduction = Math.min(
			healthCost,
			Math.max(0, netSeAfterHalf - solo401kActual),
		);

		const agi = Math.max(
			0,
			netProfit - se.halfSeDeduction - solo401kActual - healthDeduction,
		);
		const preQbiTaxable = Math.max(0, agi - b.standardDeduction.single);
		const qbiDeduction = calcQbiDeduction(agi, preQbiTaxable, year);
		const fedTax = calcMarginalTax(
			Math.max(0, preQbiTaxable - qbiDeduction),
			"single",
			year,
		).totalTax;
		const stateTax = calcStateIncomeTax(agi, stateId, "single", year).tax;
		const totalTax = se.seTax + fedTax + stateTax;

		const soloSpendableCash =
			netProfit - totalTax - healthCost - solo401kActual;
		const soloTotalWealth = soloSpendableCash + solo401kActual;
		return {
			businessExpenses,
			totalTax,
			solo401kMax,
			solo401kActual,
			healthDeduction,
			soloSpendableCash,
			soloTotalWealth,
		};
	};

	const active = evalSolo(rev, requestedSolo401k);

	// Binary search the gross business revenue where solo total wealth matches the W-2 package.
	let breakEvenRevenue = 0;
	if (w2TotalWealth > 0) {
		let lo = 0;
		let hi = Math.max(
			10_000,
			(w2 + healthCost + 50_000) / Math.max(0.1, 1 - expRate),
		);
		while (
			hi < 1e12 &&
			evalSolo(hi, requestedSolo401k).soloTotalWealth < w2TotalWealth
		) {
			hi *= 2;
		}
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (evalSolo(mid, requestedSolo401k).soloTotalWealth >= w2TotalWealth)
				hi = mid;
			else lo = mid;
		}
		breakEvenRevenue = hi;
	}

	const w2MonthlyBurn = w2SpendableCash / 12;

	return {
		w2SpendableCash,
		w2RetirementAdded,
		w2TotalWealth,
		soloRevenue: rev,
		...active,
		wealthDelta: active.soloTotalWealth - w2TotalWealth,
		breakEvenRevenue,
		breakEvenMultiplier: w2 > 0 ? breakEvenRevenue / w2 : 0,
		runway6Mo: Math.round(w2MonthlyBurn * 6),
		runway12Mo: Math.round(w2MonthlyBurn * 12),
		irsSolo401kCap: b.retirement.solo401kTotal,
	};
}
