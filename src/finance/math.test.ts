import { describe, expect, test } from "bun:test";
import {
	getBenchmarks,
	getPropertyTaxProfile,
	parseStateId,
} from "./benchmarks.ts";
import {
	calcAmortizedLoan,
	calcBudgetPlan,
	calcCapitalGains,
	calcChildcareAnd529,
	calcCompound,
	calcCreditCardPayoff,
	calcCreditScore,
	calcDebtPayoffStrategies,
	calcDeductionVsCredit,
	calcDeferredInterestPayoff,
	calcFireTimeline,
	calcGoingSolo,
	calcHsaVsPpo,
	calcMarginalTax,
	calcMarriageTaxes,
	calcNextDollarAllocation,
	calcPaycheck,
	calcRentVsBuy,
	calcRothVsTrad,
	calcRsuVesting,
	calcSafetyNet,
	calcSideHustleTax,
	calcSimpleInterest,
	fmtCompact,
	fmtSignedUSD,
	fmtUSD,
} from "./math.ts";

describe("2026 taxes & paycheck math", () => {
	test("crossing federal marginal bracket strictly increases take-home pay", () => {
		const beforeRaise = calcPaycheck({ grossAnnual: 66_500, stateId: "co" });
		const afterRaise = calcPaycheck({ grossAnnual: 76_100, stateId: "co" });

		expect(beforeRaise.marginalFederalRate).toBe(0.12);
		expect(afterRaise.marginalFederalRate).toBe(0.22);
		expect(afterRaise.netAnnual).toBeGreaterThan(beforeRaise.netAnnual);
		// Only the slice above $50,400 taxable is taxed at 22%, so federal tax rises by $2,112.
		expect(afterRaise.federalTax - beforeRaise.federalTax).toBeCloseTo(
			2_112,
			2,
		);
	});

	test("FICA caps Social Security at $184,500 and adds 0.9% Medicare above $200,000", () => {
		const atCap = calcPaycheck({ grossAnnual: 184_500, stateId: "tx" });
		const highEarner = calcPaycheck({ grossAnnual: 220_000, stateId: "tx" });

		const b2026 = getBenchmarks(2026);
		const expectedSsCap = b2026.fica.ssWageBase * b2026.fica.ssRate;
		expect(atCap.socialSecurity).toBeCloseTo(expectedSsCap, 2);
		expect(highEarner.socialSecurity).toBeCloseTo(expectedSsCap, 2);
		expect(highEarner.medicare).toBeCloseTo(
			220_000 * 0.0145 + 20_000 * 0.009,
			2,
		);
	});

	test("tax credit beats equal deduction below and above $16,100 standard deduction", () => {
		const nonItemizer = calcDeductionVsCredit({
			grossIncome: 70_000,
			extraDeduction: 2_000,
			taxCredit: 2_000,
			alreadyItemizing: false,
		});
		expect(nonItemizer.deductionSavings).toBe(0);
		expect(nonItemizer.creditSavings).toBe(2_000);

		const itemizer = calcDeductionVsCredit({
			grossIncome: 70_000,
			extraDeduction: 2_000,
			taxCredit: 2_000,
			alreadyItemizing: true,
		});
		expect(itemizer.deductionSavings).toBeCloseTo(440, 2);
		expect(itemizer.creditSavings).toBe(2_000);
		expect(itemizer.winner).toBe("credit");
	});

	test("2026 childless EITC peaks at $664, phases out with UI in AGI, and drops to $0 above $19,540", () => {
		const peak = calcSafetyNet({
			annualIncome: 10_000,
			monthsUnemployed: 0,
			hasChild: false,
		});
		const withUi = calcSafetyNet({
			annualIncome: 20_000,
			monthsUnemployed: 6,
			hasChild: false,
		});
		const aboveCap = calcSafetyNet({
			annualIncome: 30_000,
			monthsUnemployed: 2,
			hasChild: false,
		});

		expect(peak.eitcCredit).toBe(664);
		expect(withUi.earnedIncome).toBe(10_000);
		expect(withUi.uiBenefit).toBeGreaterThan(4_000);
		expect(withUi.eitcCredit).toBeLessThan(664);
		expect(withUi.eitcCredit).toBeGreaterThan(350);
		expect(aboveCap.eitcCredit).toBe(0);
		expect(calcMarginalTax(0).totalTax).toBe(0);
	});
});

describe("loans, credit cards, compounding & housing", () => {
	test("30-yr $300k mortgage at 6.5% matches reference payment, 0% APR guard, and extra principal savings", () => {
		const base = calcAmortizedLoan({
			principal: 300_000,
			annualRate: 0.065,
			months: 360,
		});
		const accelerated = calcAmortizedLoan({
			principal: 300_000,
			annualRate: 0.065,
			months: 360,
			extraMonthly: 250,
		});
		const zeroApr = calcAmortizedLoan({
			principal: 12_000,
			annualRate: 0,
			months: 24,
		});

		expect(base.monthlyPayment).toBeCloseTo(1896.2, 2);
		expect(accelerated.totalInterest).toBeLessThan(base.totalInterest);
		expect(accelerated.payoffMonths).toBeLessThan(360);
		expect(zeroApr.monthlyPayment).toBe(500);
		expect(zeroApr.totalInterest).toBe(0);
	});

	test("credit card detects negative amortization when payment <= monthly interest", () => {
		const trapped = calcCreditCardPayoff({
			balance: 5_000,
			apr: 0.24,
			monthlyPayment: 90,
		});
		const paying = calcCreditCardPayoff({
			balance: 5_000,
			apr: 0.24,
			monthlyPayment: 200,
		});
		const overCap = calcCreditCardPayoff({
			balance: 10_000,
			apr: 0.24,
			monthlyPayment: 200.001,
		});

		expect(trapped.neverPaysOff).toBe(true);
		expect(trapped.payoffMonths).toBeNull();
		expect(paying.neverPaysOff).toBe(false);
		expect(paying.payoffMonths).toBeGreaterThan(0);
		expect(overCap.neverPaysOff).toBe(false);
		expect(overCap.payoffMonths).toBeNull();
		expect(fmtUSD(-0.3, 0)).toBe("$0");
		expect(fmtUSD(-0.004, 2)).toBe("$0.00");
		expect(fmtUSD(Number.NaN)).toBe("$0");
		expect(fmtCompact(Number.POSITIVE_INFINITY)).toBe("$0");
		expect(fmtUSD(1.25e18)).toBe("$1.3e+18");
		expect(fmtCompact(-2.5e16)).toBe("-$2.5e+16");
		expect(fmtSignedUSD(0)).toBe("$0");
		expect(fmtSignedUSD(-0.4)).toBe("$0");
		expect(fmtSignedUSD(250)).toBe("+$250");
		expect(fmtSignedUSD(-250)).toBe("-$250");
		expect(fmtSignedUSD(1_500_000, true)).toBe("+$1.5M");
	});

	test("compound fee drag and rent-vs-buy holding horizon boundaries behave accurately", () => {
		const lowFee = calcCompound({
			principal: 10_000,
			monthly: 400,
			annualRate: 0.08,
			years: 30,
			feeRate: 0.0004,
		});
		const highFee = calcCompound({
			principal: 10_000,
			monthly: 400,
			annualRate: 0.08,
			years: 30,
			feeRate: 0.01,
		});
		expect(highFee.feeDrag).toBeGreaterThan(50_000);
		expect(lowFee.finalBalance).toBeGreaterThan(highFee.finalBalance);

		const shortStay = calcRentVsBuy({
			homePrice: 400_000,
			downPaymentPct: 10,
			mortgageRate: 0.065,
			annualRent: 24_000,
			years: 2,
		});
		const longStay = calcRentVsBuy({
			homePrice: 400_000,
			downPaymentPct: 20,
			mortgageRate: 0.06,
			annualRent: 30_000,
			years: 15,
		});
		expect(shortStay.winner).toBe("rent");
		expect(longStay.winner).toBe("buy");

		const prime = calcCreditScore({
			onTimePct: 100,
			utilizationPct: 4,
			historyYears: 10,
			inquiries: 0,
		});
		const subprime = calcCreditScore({
			onTimePct: 80,
			utilizationPct: 85,
			historyYears: 1,
			inquiries: 5,
		});
		expect(prime.score).toBeGreaterThan(subprime.score);
		expect(prime.autoApr).toBeLessThan(subprime.autoApr);
	});

	test("calcSimpleInterest matches principal * rate * years at $0 monthly and stays below calcCompound", () => {
		const simpleFlat = calcSimpleInterest({
			principal: 5_000,
			monthly: 0,
			annualRate: 0.08,
			years: 10,
		});
		expect(simpleFlat.totalGrowth).toBeCloseTo(5_000 * 0.08 * 10, 6);
		expect(simpleFlat.finalBalance).toBeCloseTo(9_000, 6);

		const simpleMonthly = calcSimpleInterest({
			principal: 2_000,
			monthly: 150,
			annualRate: 0.07,
			years: 5,
		});
		const compMonthly = calcCompound({
			principal: 2_000,
			monthly: 150,
			annualRate: 0.07,
			years: 5,
		});
		expect(simpleMonthly.totalContributed).toBe(compMonthly.totalContributed);
		expect(simpleMonthly.finalBalance).toBeLessThan(compMonthly.finalBalance);
	});

	test("calcDeferredInterestPayoff clears inside promo at $0, hits cliff if $1 remains, and detects post-cliff trap", () => {
		const paidInside = calcDeferredInterestPayoff({
			balance: 3_000,
			apr: 0.26,
			monthlyPayment: 250,
			promoMonths: 12,
		});
		expect(paidInside.triggeredDeferred).toBe(false);
		expect(paidInside.retroactiveHit).toBe(0);
		expect(paidInside.totalInterest).toBe(0);
		expect(paidInside.payoffMonths).toBe(12);

		// Paying $2,999 over 12 months leaves $1 at month 12, triggering exact accumulated deferred interest
		const oneDollarLeft = calcDeferredInterestPayoff({
			balance: 3_000,
			apr: 0.24,
			monthlyPayment: 2_999 / 12,
			promoMonths: 12,
		});
		let expectedAccrued = 0;
		let bal = 3_000;
		for (let m = 1; m <= 12; m++) {
			expectedAccrued += bal * (0.24 / 12);
			bal -= 2_999 / 12;
		}
		expect(oneDollarLeft.triggeredDeferred).toBe(true);
		expect(oneDollarLeft.retroactiveHit).toBeCloseTo(expectedAccrued, 4);
		expect(oneDollarLeft.neverPaysOff).toBe(false);

		// Paying $10/mo leaves a large post-cliff balance whose monthly interest exceeds $10
		const trapped = calcDeferredInterestPayoff({
			balance: 3_000,
			apr: 0.26,
			monthlyPayment: 10,
			promoMonths: 12,
		});
		expect(trapped.triggeredDeferred).toBe(true);
		expect(trapped.neverPaysOff).toBe(true);
		expect(trapped.payoffMonths).toBeNull();
	});

	test("calcCreditScore factors remain bounded [0..100] and move monotonically with habits", () => {
		const weak = calcCreditScore({
			onTimePct: 75,
			utilizationPct: 90,
			historyYears: 1,
			inquiries: 6,
		});
		const strong = calcCreditScore({
			onTimePct: 100,
			utilizationPct: 5,
			historyYears: 12,
			inquiries: 0,
		});
		expect(weak.factors).toHaveLength(5);
		for (const f of [...weak.factors, ...strong.factors]) {
			expect(f.scorePct).toBeGreaterThanOrEqual(0);
			expect(f.scorePct).toBeLessThanOrEqual(100);
		}
		// Payment History, Utilization, Age, and Inquiries (idx 0,1,2,4) strictly improve
		expect(strong.factors[0]!.scorePct).toBeGreaterThan(
			weak.factors[0]!.scorePct,
		);
		expect(strong.factors[1]!.scorePct).toBeGreaterThan(
			weak.factors[1]!.scorePct,
		);
		expect(strong.factors[2]!.scorePct).toBeGreaterThan(
			weak.factors[2]!.scorePct,
		);
		expect(strong.factors[4]!.scorePct).toBeGreaterThan(
			weak.factors[4]!.scorePct,
		);
	});

	test("Roth vs Traditional flips cleanly when retirement tax crosses today's effective marginal rate", () => {
		const lowRetireTax = calcRothVsTrad({
			grossAnnual: 64_000,
			contribPct: 5,
			matchPct: 5,
			retireTaxRate: 0.12,
			stateId: "co",
		});
		expect(lowRetireTax.marginalCombinedNow).toBeCloseTo(0.164, 3);
		expect(lowRetireTax.tradAfterTax).toBeGreaterThan(
			lowRetireTax.rothAfterTax,
		);

		const highRetireTax = calcRothVsTrad({
			grossAnnual: 64_000,
			contribPct: 5,
			matchPct: 5,
			retireTaxRate: 0.22,
			stateId: "co",
		});
		expect(highRetireTax.rothAfterTax).toBeGreaterThan(
			highRetireTax.tradAfterTax,
		);

		const cliff = calcRothVsTrad({
			grossAnnual: 70_000,
			contribPct: 15,
			matchPct: 5,
			retireTaxRate: 0.22,
			stateId: "ca",
		});
		expect(
			cliff.effectiveFedSavedRate + cliff.effectiveStateSavedRate,
		).toBeCloseTo(cliff.marginalCombinedNow, 6);
	});

	test("calcPaycheck caps employer 401(k) match at employee contribution", () => {
		const zeroContrib = calcPaycheck({
			grossAnnual: 60_000,
			stateId: "co",
			preTax401kPct: 0,
			employerMatchPct: 4,
		});
		expect(zeroContrib.employee401k).toBe(0);
		expect(zeroContrib.employerMatch).toBe(0);

		const partialContrib = calcPaycheck({
			grossAnnual: 60_000,
			stateId: "co",
			preTax401kPct: 2,
			employerMatchPct: 4,
		});
		expect(partialContrib.employee401k).toBe(1_200);
		expect(partialContrib.employerMatch).toBe(1_200);
	});
});

describe("Benefits, family, investing & extracurricular engines", () => {
	test("calcHsaVsPpo respects 2026 cap, saves income+FICA tax, and outpaces taxable growth", () => {
		const sim = calcHsaVsPpo({
			grossIncome: 80_000,
			expectedMedical: 750,
			hsaEmployeeContrib: 4_400,
			stateId: "co",
			employerSeed: 500,
		});
		expect(sim.totalHsaContrib).toBe(getBenchmarks(2026).hsa.selfLimit);
		expect(sim.employeeHsa).toBe(3_900);
		expect(sim.hsaTaxSaved).toBeGreaterThan(
			3_900 * (0.22 + 0.044 + 0.0765) - 250,
		);
		expect(sim.hsa20YrBalance).toBeGreaterThan(sim.taxable20YrAfterTax);

		// California does not conform to federal HSA income-tax exclusions.
		const ca = calcHsaVsPpo({
			grossIncome: 80_000,
			expectedMedical: 750,
			hsaEmployeeContrib: 3_900,
			stateId: "ca",
		});
		const tx = calcHsaVsPpo({
			grossIncome: 80_000,
			expectedMedical: 750,
			hsaEmployeeContrib: 3_900,
			stateId: "tx",
		});
		expect(ca.hsaTaxSaved).toBeCloseTo(tx.hsaTaxSaved, 6);
		expect(ca.hsaTaxSaved).toBeLessThan(sim.hsaTaxSaved);
	});

	test("calcCapitalGains stacks LTCG at 0%/15%, triggers 3.8% NIIT above $200k, and caps loss offset at $3k", () => {
		const zeroBracket = calcCapitalGains({
			ordinaryIncome: 55_000,
			realizedGain: 10_000,
			status: "single",
		});
		expect(zeroBracket.longTermTotalTax).toBe(0);
		expect(zeroBracket.shortTermTotalTax).toBeGreaterThan(0);

		const niitCase = calcCapitalGains({
			ordinaryIncome: 220_000,
			realizedGain: 20_000,
			harvestedLoss: 30_000,
			status: "single",
		});
		const niit2026 = getBenchmarks(2026).niit;
		expect(niitCase.longTermNiit).toBeCloseTo(20_000 * niit2026.rate, 2);
		expect(niitCase.ordinaryLossOffset).toBe(niit2026.capitalLossOrdinaryCap);
		expect(niitCase.harvestedTax).toBeLessThan(0);

		// Unused MFJ standard deduction ($32,200 in 2026) absorbs gains before taxes apply.
		const belowStdDed = calcCapitalGains({
			ordinaryIncome: 30_000,
			realizedGain: 2_000,
			status: "mfj",
			year: 2026,
		});
		expect(belowStdDed.shortTermTotalTax).toBe(0);
		expect(belowStdDed.longTermTotalTax).toBe(0);
		const partialStdDed = calcCapitalGains({
			ordinaryIncome: 30_000,
			realizedGain: 5_000,
			status: "mfj",
			year: 2026,
		});
		expect(partialStdDed.shortTermTotalTax).toBeCloseTo(280, 2);
	});

	test("calcRsuVesting captures 22% supplemental gap above 22% marginal bracket and conserves gross value", () => {
		const highEarner = calcRsuVesting({
			baseSalary: 185_000,
			vestingValue: 60_000,
			stateId: "ca",
		});
		expect(highEarner.withheldFed).toBeCloseTo(60_000 * 0.22, 2);
		expect(highEarner.aprilFedGap).toBeGreaterThan(0);
		expect(highEarner.netAfterTax + highEarner.totalTax).toBeCloseTo(
			highEarner.vestingValue,
			4,
		);
		expect(highEarner.diversified3Yr).toBeGreaterThan(highEarner.heldCrash3Yr);
	});

	test("calcMarriageTaxes detects bonus on unequal incomes, penalty at top dual incomes, and proportional equity", () => {
		const bonusCase = calcMarriageTaxes({
			incomeA: 120_000,
			incomeB: 40_000,
			sharedMonthlyBills: 3_250,
			stateId: "co",
		});
		expect(bonusCase.marriageDelta).toBeGreaterThan(0);
		expect(bonusCase.leftoverPropB).toBeGreaterThan(bonusCase.leftover50B);

		const penaltyCase = calcMarriageTaxes({
			incomeA: 450_000,
			incomeB: 450_000,
			sharedMonthlyBills: 4_500,
			stateId: "ca",
		});
		expect(penaltyCase.marriageDelta).toBeLessThan(0);
	});

	test("calcFireTimeline cuts years to FI with higher savings rate and matches exact Coast FIRE compounding", () => {
		const slow = calcFireTimeline({
			afterTaxIncome: 85_000,
			savingsRatePct: 15,
			currentPortfolio: 20_000,
			realReturn: 0.06,
			currentAge: 28,
		});
		const fast = calcFireTimeline({
			afterTaxIncome: 85_000,
			savingsRatePct: 45,
			currentPortfolio: 20_000,
			realReturn: 0.06,
			currentAge: 28,
		});
		expect(fast.fiTarget).toBeCloseTo(fast.annualSpending * 25, 2);
		expect(fast.yearsToFi!).toBeLessThan(slow.yearsToFi!);

		const coastCheck = calcCompound({
			principal: fast.coastFireTarget,
			monthly: 0,
			annualRate: 0.06,
			years: 65 - 28,
		});
		expect(coastCheck.finalBalance).toBeCloseTo(fast.fiTarget, 2);
	});

	test("state benchmarks and engines default to California", () => {
		expect(getBenchmarks(2026).defaultStateProfile.name).toBe("California");
		expect(parseStateId("unknown")).toBe("ca");
		expect(getPropertyTaxProfile("unknown")).toEqual(
			getPropertyTaxProfile("ca"),
		);
		expect(calcPaycheck({ grossAnnual: 78_000 }).stateTax).toBeCloseTo(
			calcPaycheck({ grossAnnual: 78_000, stateId: "ca" }).stateTax,
			6,
		);
		expect(
			calcRothVsTrad({
				grossAnnual: 64_000,
				contribPct: 5,
				matchPct: 5,
				retireTaxRate: 0.22,
			}).rothAfterTax,
		).toBeCloseTo(
			calcRothVsTrad({
				grossAnnual: 64_000,
				contribPct: 5,
				matchPct: 5,
				retireTaxRate: 0.22,
				stateId: "ca",
			}).rothAfterTax,
			6,
		);
		expect(
			calcHsaVsPpo({
				grossIncome: 75_000,
				expectedMedical: 750,
				hsaEmployeeContrib: 3_900,
			}).hsaTaxSaved,
		).toBeCloseTo(
			calcHsaVsPpo({
				grossIncome: 75_000,
				expectedMedical: 750,
				hsaEmployeeContrib: 3_900,
				stateId: "ca",
			}).hsaTaxSaved,
			6,
		);
		expect(
			calcMarriageTaxes({
				incomeA: 120_000,
				incomeB: 40_000,
				sharedMonthlyBills: 3_250,
			}).leftoverPropA,
		).toBeCloseTo(
			calcMarriageTaxes({
				incomeA: 120_000,
				incomeB: 40_000,
				sharedMonthlyBills: 3_250,
				stateId: "ca",
			}).leftoverPropA,
			6,
		);
	});
});

describe("expanded decision engines & priority ladder", () => {
	test("calcBudgetPlan conserves monthly take-home and compounds raise savings vs lifestyle creep", () => {
		const plan = calcBudgetPlan({
			monthlyTakeHome: 4_800,
			fixedNeedsPct: 50,
			sinkingMonthly: 300,
			annualRaisePct: 4,
			saveRaisePct: 50,
			years: 10,
		});
		expect(
			plan.needsMonthly +
				plan.sinkingActual +
				plan.wantsMonthly +
				plan.savingsMonthly,
		).toBeCloseTo(4_800, 6);
		expect(plan.savingsRatePct).toBeCloseTo(20, 2);
		expect(plan.smartEndWealth).toBeGreaterThan(plan.creepEndWealth);
		expect(plan.creepOpportunityCost).toBeCloseTo(
			plan.smartEndWealth - plan.creepEndWealth,
			6,
		);
	});

	test("calcDebtPayoffStrategies: Avalanche beats Snowball on interest and handles $0 debt cleanly", () => {
		const sim = calcDebtPayoffStrategies({
			cardBalance: 8_500,
			autoBalance: 5_500,
			studentBalance: 16_000,
			extraMonthly: 400,
			investReturn: 0.08,
		});
		expect(sim.avalanche.totalInterest).toBeLessThan(
			sim.snowball.totalInterest,
		);
		expect(sim.avalanche.payoffMonths).toBeLessThanOrEqual(
			sim.snowball.payoffMonths,
		);
		expect(sim.avalancheHorizonNetWorth).toBeGreaterThan(
			sim.investHorizonNetWorth,
		);

		const zero = calcDebtPayoffStrategies({
			cardBalance: 0,
			autoBalance: 0,
			studentBalance: 0,
			extraMonthly: 300,
		});
		expect(zero.totalDebtStart).toBe(0);
		expect(zero.avalanche.totalInterest).toBe(0);
	});

	test("calcHsaVsPpo supports Family coverage ($8,750 cap) and calcChildcareAnd529 captures 2026 DCFSA/CTC & 529 advantage", () => {
		const famHsa = calcHsaVsPpo({
			grossIncome: 150_000,
			expectedMedical: 2_500,
			hsaEmployeeContrib: 8_000,
			coverage: "family",
		});
		const familyLimit2026 = getBenchmarks(2026).hsa.familyLimit;
		expect(famHsa.irsLimit).toBe(familyLimit2026);
		expect(famHsa.totalHsaContrib).toBe(familyLimit2026);
		expect(famHsa.hsa20YrBalance).toBeGreaterThan(famHsa.taxable20YrAfterTax);

		const kids = calcChildcareAnd529({
			partnerAIncome: 115_000,
			partnerBIncome: 75_000,
			annualChildcare: 18_000,
			monthly529: 250,
		});
		expect(kids.dcfsaUsed).toBe(7_500);
		expect(kids.ctcTwo).toBe(2_200);
		expect(kids.dcfsaTaxSaved).toBeGreaterThan(1_500);
		expect(kids.final529Balance).toBeGreaterThan(kids.finalTaxableBalance);

		const highAgiKids = calcChildcareAnd529({
			partnerAIncome: 380_000,
			partnerBIncome: 100_000,
			annualChildcare: 24_000,
			monthly529: 300,
		});
		expect(highAgiKids.ctcTwo).toBeLessThan(2_200);
		// Above $250k MFJ, pre-tax DCFSA excludes 0.9% Add'l Medicare + CA PIT on $5,000 non-conforming cap ($465 at 9.3%).
		const highCouple = calcChildcareAnd529({
			partnerAIncome: 220_000,
			partnerBIncome: 110_000,
			annualChildcare: 24_000,
			monthly529: 500,
		});
		expect(highCouple.dcfsaStateCap).toBe(5_000);
		expect(highCouple.dcfsaStateSaved).toBeCloseTo(5_000 * 0.093, 2);
		expect(highCouple.dcfsaTaxSaved).toBeCloseTo(
			7_500 * (0.24 + 0.062 + 0.0145 + 0.009) + 5_000 * 0.093,
			2,
		);
		// Form 8812 CTC phaseout rounds up per $1k fraction and ACTC scales at 15% over $2,500 earned income.
		expect(
			calcChildcareAnd529({
				partnerAIncome: 40_000,
				partnerBIncome: 0,
				annualChildcare: 0,
				monthly529: 0,
			}).ctcTwo,
		).toBe(2_200);
		expect(
			calcChildcareAnd529({
				partnerAIncome: 10_000,
				partnerBIncome: 0,
				annualChildcare: 0,
				monthly529: 0,
			}).ctcTwo,
		).toBeCloseTo(1_125, 2);
		expect(
			calcChildcareAnd529({
				partnerAIncome: 400_001,
				partnerBIncome: 0,
				annualChildcare: 0,
				monthly529: 0,
			}).ctcTwo,
		).toBe(2_150);
	});

	test("calcRentVsBuy handles negative home appreciation (2008 housing crash) cleanly", () => {
		const crash = calcRentVsBuy({
			homePrice: 400_000,
			downPaymentPct: 5,
			mortgageRate: 0.065,
			annualRent: 28_800,
			homeAppreciationRate: -0.05,
			years: 4,
		});
		expect(crash.winner).toBe("rent");
		expect(crash.buyNetWealth).toBeLessThan(0);
	});

	test("calcNextDollarAllocation routes foundational steps 100% and waterfalls post-emergency surplus across 2026 caps", () => {
		const early = calcNextDollarAllocation({
			completedStepIds: ["checking-buffer"],
			monthlySurplus: 800,
			household: "single",
		});
		expect(early.activeStepId).toBe("starter-emergency");
		expect(early.allocations).toHaveLength(1);
		expect(early.allocations[0]?.monthlyAmount).toBe(800);

		const postFoundations = calcNextDollarAllocation({
			completedStepIds: [
				"checking-buffer",
				"starter-emergency",
				"employer-match",
				"high-apr-debt",
				"full-emergency",
			],
			monthlySurplus: 2_500,
			household: "couple",
		});
		expect(postFoundations.activeStepId).toBe("tax-advantaged");
		expect(postFoundations.allocations.length).toBeGreaterThanOrEqual(2);
		const sum = postFoundations.allocations.reduce(
			(s, a) => s + a.monthlyAmount,
			0,
		);
		expect(sum).toBe(2_500);

		for (const badSurplus of [Number.NaN, Number.POSITIVE_INFINITY, -100]) {
			const safe = calcNextDollarAllocation({
				completedStepIds: [],
				monthlySurplus: badSurplus,
				household: "single",
			});
			expect(safe.allocations).toEqual([]);
		}
	});
});

describe("2027 benchmarks & tax parity", () => {
	test("2027 federal brackets, $16,600 standard deduction, $192,300 SS wage base, and Colorado graduated brackets", () => {
		// In 2027, single 12% ends at $52,025 taxable ($68,625 gross after $16,600 std deduction).
		const before = calcPaycheck({
			grossAnnual: 68_625,
			stateId: "tx",
			year: 2027,
		});
		const after = calcPaycheck({
			grossAnnual: 78_625,
			stateId: "tx",
			year: 2027,
		});
		expect(before.marginalFederalRate).toBe(0.12);
		expect(after.marginalFederalRate).toBe(0.22);
		expect(after.federalTax - before.federalTax).toBeCloseTo(2_200, 2);

		const atCap = calcPaycheck({
			grossAnnual: 192_300,
			stateId: "tx",
			year: 2027,
		});
		const aboveCap = calcPaycheck({
			grossAnnual: 210_000,
			stateId: "tx",
			year: 2027,
		});
		expect(atCap.socialSecurity).toBeCloseTo(
			getBenchmarks(2027).fica.ssWageBase * 0.062,
			2,
		);
		expect(aboveCap.socialSecurity).toBeCloseTo(atCap.socialSecurity, 2);

		// Colorado 2027 Amendment 87 cuts state tax below 4.4% flat for middle incomes ($80k gross -> $63.4k taxable).
		const co2026 = calcPaycheck({
			grossAnnual: 80_000,
			stateId: "co",
			year: 2026,
		});
		const co2027 = calcPaycheck({
			grossAnnual: 80_000,
			stateId: "co",
			year: 2027,
		});
		expect(co2027.stateTax).toBeLessThan(co2026.stateTax);
	});

	test("2027 HSA ($4,500/$9,000), 401(k) ($25,500), EITC ($685), LTCG ($51,050), CTC ($2,300), and Next-Dollar caps", () => {
		const selfHsa = calcHsaVsPpo({
			grossIncome: 80_000,
			expectedMedical: 750,
			hsaEmployeeContrib: 4_500,
			stateId: "tx",
			employerSeed: 500,
			year: 2027,
		});
		expect(selfHsa.irsLimit).toBe(4_500);
		expect(selfHsa.totalHsaContrib).toBe(4_500);

		const famHsa = calcHsaVsPpo({
			grossIncome: 150_000,
			expectedMedical: 2_500,
			hsaEmployeeContrib: 8_000,
			coverage: "family",
			year: 2027,
		});
		expect(famHsa.irsLimit).toBe(9_000);
		expect(famHsa.totalHsaContrib).toBe(9_000);

		const max401k = calcPaycheck({
			grossAnnual: 100_000,
			preTax401kPct: 30,
			stateId: "tx",
			year: 2027,
		});
		expect(max401k.employee401k).toBe(25_500);

		const eitc = calcSafetyNet({
			annualIncome: 10_000,
			monthsUnemployed: 0,
			hasChild: false,
			year: 2027,
		});
		expect(eitc.eitcCredit).toBe(685);

		const zeroLtcg = calcCapitalGains({
			ordinaryIncome: 67_000,
			realizedGain: 500,
			status: "single",
			year: 2027,
		});
		expect(zeroLtcg.longTermTotalTax).toBe(0);

		const kids = calcChildcareAnd529({
			partnerAIncome: 115_000,
			partnerBIncome: 75_000,
			annualChildcare: 18_000,
			monthly529: 250,
			year: 2027,
		});
		expect(kids.dcfsaUsed).toBe(7_500);
		expect(kids.ctcTwo).toBe(2_300);

		const ladder = calcNextDollarAllocation({
			completedStepIds: [
				"checking-buffer",
				"starter-emergency",
				"employer-match",
				"high-apr-debt",
				"full-emergency",
			],
			monthlySurplus: 2_500,
			household: "couple",
			year: 2027,
		});
		expect(ladder.hsaCapMonthly).toBe(750);
		expect(ladder.rothCapMonthly).toBe(1_250);
		expect(ladder.taxAdvCapMonthly).toBe(2_000);
	});

	test("calcSideHustleTax models 15.3% SE tax, W-2 SS wage cap cutoff, expenses, and 20% QBI", () => {
		const typical = calcSideHustleTax({
			w2Salary: 70_000,
			sideRevenue: 15_000,
			sideExpenses: 3_000,
			stateId: "tx",
			year: 2026,
		});
		expect(typical.netProfit).toBe(12_000);
		expect(typical.seTax).toBeCloseTo(12_000 * 0.9235 * 0.153, 2);
		expect(typical.qbiDeduction).toBeCloseTo(
			(12_000 - typical.halfSeDeduction) * 0.2,
			2,
		);
		expect(typical.expenseTaxSaved).toBeGreaterThan(0);
		expect(typical.netCashKept).toBeCloseTo(12_000 - typical.totalSideTax, 4);
		expect(typical.quarterlyEstimate).toBeCloseTo(typical.totalSideTax / 4, 4);

		// Above the $184,500 SS wage base in 2026, Social Security SE tax drops to $0 while Medicare continues.
		const aboveCap = calcSideHustleTax({
			w2Salary: 200_000,
			sideRevenue: 20_000,
			sideExpenses: 0,
			stateId: "tx",
			year: 2026,
		});
		expect(aboveCap.ssTax).toBe(0);
		expect(aboveCap.medicareTax).toBeCloseTo(
			20_000 * 0.9235 * (0.029 + 0.009),
			2,
		);

		// Loss bound: expenses exceeding revenue yield $0 tax without generating negative taxes.
		const loss = calcSideHustleTax({
			w2Salary: 70_000,
			sideRevenue: 2_000,
			sideExpenses: 5_000,
			stateId: "ca",
			year: 2026,
		});
		expect(loss.netProfit).toBe(0);
		expect(loss.totalSideTax).toBe(0);
		expect(loss.netCashKept).toBe(-3_000);
	});

	test("calcGoingSolo computes break-even revenue above W-2 salary and enforces 2026/2027 Solo 401(k) caps", () => {
		const sameRevenue = calcGoingSolo({
			w2Salary: 95_000,
			soloRevenue: 95_000,
			expensePct: 15,
			soloHealthAnnual: 5_400,
			solo401kContrib: 10_000,
			stateId: "ca",
			year: 2026,
		});
		expect(sameRevenue.wealthDelta).toBeLessThan(0);
		expect(sameRevenue.breakEvenRevenue).toBeGreaterThan(95_000);
		expect(sameRevenue.breakEvenMultiplier).toBeGreaterThan(1.1);
		expect(sameRevenue.runway12Mo).toBeCloseTo(sameRevenue.runway6Mo * 2, -1);

		const high2026 = calcGoingSolo({
			w2Salary: 110_000,
			soloRevenue: 320_000,
			expensePct: 10,
			soloHealthAnnual: 6_000,
			solo401kContrib: 80_000,
			stateId: "tx",
			year: 2026,
		});
		const high2027 = calcGoingSolo({
			w2Salary: 110_000,
			soloRevenue: 320_000,
			expensePct: 10,
			soloHealthAnnual: 6_000,
			solo401kContrib: 80_000,
			stateId: "tx",
			year: 2027,
		});
		expect(high2026.irsSolo401kCap).toBe(72_000);
		expect(high2026.solo401kActual).toBe(72_000);
		expect(high2027.irsSolo401kCap).toBe(75_000);
		expect(high2027.solo401kActual).toBe(75_000);

		const zeroRev = calcGoingSolo({
			w2Salary: 80_000,
			soloRevenue: 0,
			expensePct: 20,
			soloHealthAnnual: 5_000,
			solo401kContrib: 15_000,
			stateId: "tx",
			year: 2026,
		});
		expect(zeroRev.solo401kActual).toBe(0);
		expect(zeroRev.healthDeduction).toBe(0);
	});

	test("state surcharges, exemption phaseouts, 37% RSU withholding, SE/QBI floors, Medicare penalty & Section 125", () => {
		// CA 2026 FTB $5,900 deduction + 1% Mental Health surcharge above $1M taxable.
		const caBase = calcPaycheck({
			grossAnnual: 1_005_900,
			stateId: "ca",
			year: 2026,
		});
		const caOver = calcPaycheck({
			grossAnnual: 1_015_900,
			stateId: "ca",
			year: 2026,
		});
		expect(caOver.stateTax - caBase.stateTax).toBeCloseTo(10_000 * 0.133, 2);

		// IL 2026 ($2,925) and 2027 ($3,025) exemptions drop to $0 above $250k AGI.
		const il26Below = calcPaycheck({
			grossAnnual: 250_000,
			stateId: "il",
			year: 2026,
		});
		const il26Above = calcPaycheck({
			grossAnnual: 250_001,
			stateId: "il",
			year: 2026,
		});
		expect(il26Below.stateTax).toBeCloseTo((250_000 - 2_925) * 0.0495, 2);
		expect(il26Above.stateTax).toBeCloseTo(250_001 * 0.0495, 2);
		expect(
			calcPaycheck({ grossAnnual: 100_000, stateId: "il", year: 2027 })
				.stateTax,
		).toBeCloseTo((100_000 - 3_025) * 0.0495, 2);

		// NY 2026 uses Phase 1 3.9% bottom rate and includes 10.3% tier ($5M-$25M).
		expect(
			calcPaycheck({ grossAnnual: 16_500, stateId: "ny", year: 2026 }).stateTax,
		).toBeCloseTo(8_500 * 0.039, 2);
		expect(
			calcPaycheck({ grossAnnual: 6_008_000, stateId: "ny", year: 2026 })
				.stateTax -
				calcPaycheck({ grossAnnual: 5_008_000, stateId: "ny", year: 2026 })
					.stateTax,
		).toBeCloseTo(1_000_000 * 0.103, 2);

		// RSU supplemental withholding jumps to 37% above $1M.
		const megaRsu = calcRsuVesting({
			baseSalary: 300_000,
			vestingValue: 1_200_000,
			stateId: "tx",
			year: 2026,
		});
		expect(megaRsu.withheldFed).toBeCloseTo(
			1_000_000 * 0.22 + 200_000 * 0.37,
			2,
		);

		// SE tax exempt below $400 net earnings; QBI § 199A(i) minimum floor $400 (2026) / $415 (2027).
		const tinyGig = calcSideHustleTax({
			w2Salary: 60_000,
			sideRevenue: 400,
			sideExpenses: 0,
			stateId: "tx",
			year: 2026,
		});
		expect(tinyGig.seTax).toBe(0);
		expect(
			calcSideHustleTax({
				w2Salary: 60_000,
				sideRevenue: 1_500,
				sideExpenses: 0,
				stateId: "tx",
				year: 2026,
			}).qbiDeduction,
		).toBe(400);
		expect(
			calcSideHustleTax({
				w2Salary: 60_000,
				sideRevenue: 1_500,
				sideExpenses: 0,
				stateId: "tx",
				year: 2027,
			}).qbiDeduction,
		).toBe(415);

		// 0.9% Additional Medicare Tax creates a $1,350 marriage penalty at $450k + $450k.
		const highPair = calcMarriageTaxes({
			incomeA: 450_000,
			incomeB: 450_000,
			sharedMonthlyBills: 4_500,
			stateId: "co",
			year: 2027,
		});
		expect(highPair.additionalMedicareDelta).toBeCloseTo(-1_350, 2);
		expect(highPair.mfjStateTax).toBeGreaterThan(
			highPair.combinedSingleStateTax,
		);

		// Section 125 shields both plans' premiums, and CA taxes the employer HSA seed.
		const caHsa = calcHsaVsPpo({
			grossIncome: 80_000,
			expectedMedical: 750,
			hsaEmployeeContrib: 3_900,
			stateId: "ca",
			employerSeed: 500,
		});
		expect(caHsa.ppoPremTaxSaved).toBeGreaterThan(caHsa.hdhpPremTaxSaved);
		expect(caHsa.caSeedTax).toBeGreaterThan(0);

		// Roth vs. Trad ties below 401(k) cap at equal rates, while cap overflow incurs 15% LTCG drag.
		const belowCap = calcRothVsTrad({
			grossAnnual: 64_000,
			contribPct: 5,
			matchPct: 5,
			retireTaxRate: 0.12,
			stateId: "tx",
		});
		expect(belowCap.taxableReinvested).toBe(0);
		expect(belowCap.rothAfterTax).toBeCloseTo(belowCap.tradAfterTax, 2);
		const atCap = calcRothVsTrad({
			grossAnnual: 200_000,
			contribPct: 15,
			matchPct: 5,
			retireTaxRate: 0.24,
			stateId: "tx",
			year: 2026,
		});
		expect(atCap.taxableReinvested).toBeGreaterThan(0);
		expect(atCap.rothAfterTax).toBeGreaterThan(atCap.tradAfterTax);

		// Rent-vs-Buy applies § 121 exclusion ($250k single vs $500k MFJ) on large home gains.
		const boomSingle = calcRentVsBuy({
			homePrice: 400_000,
			downPaymentPct: 20,
			mortgageRate: 0.06,
			annualRent: 24_000,
			homeAppreciationRate: 0.08,
			years: 12,
			status: "single",
		});
		const boomMfj = calcRentVsBuy({
			homePrice: 400_000,
			downPaymentPct: 20,
			mortgageRate: 0.06,
			annualRent: 24_000,
			homeAppreciationRate: 0.08,
			years: 12,
			status: "mfj",
		});
		expect(boomMfj.buyNetWealth).toBeGreaterThan(boomSingle.buyNetWealth);
	});
});
