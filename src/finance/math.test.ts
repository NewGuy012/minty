import { describe, expect, test } from "bun:test";
import {
	calcAmortizedLoan,
	calcCompound,
	calcCreditCardPayoff,
	calcCreditScore,
	calcDeductionVsCredit,
	calcMarginalTax,
	calcPaycheck,
	calcRentVsBuy,
	calcSafetyNet,
	FICA,
} from "./math.ts";

describe("2026 taxes & paycheck math", () => {
	test("crossing federal marginal bracket strictly increases take-home pay", () => {
		const beforeRaise = calcPaycheck({ grossAnnual: 66_500, stateId: "co" });
		const afterRaise = calcPaycheck({ grossAnnual: 76_100, stateId: "co" });

		expect(beforeRaise.marginalFederalRate).toBe(0.12);
		expect(afterRaise.marginalFederalRate).toBe(0.22);
		expect(afterRaise.netAnnual).toBeGreaterThan(beforeRaise.netAnnual);
		// Only the slice above $50,400 taxable is taxed at 22%, so federal tax rises by $2,112.
		expect(afterRaise.federalTax - beforeRaise.federalTax).toBeCloseTo(2_112, 2);
	});

	test("FICA caps Social Security at $184,500 and adds 0.9% Medicare above $200,000", () => {
		const atCap = calcPaycheck({ grossAnnual: 184_500, stateId: "tx" });
		const highEarner = calcPaycheck({ grossAnnual: 220_000, stateId: "tx" });

		const expectedSsCap = FICA.ssWageBase * FICA.ssRate;
		expect(atCap.socialSecurity).toBeCloseTo(expectedSsCap, 2);
		expect(highEarner.socialSecurity).toBeCloseTo(expectedSsCap, 2);
		expect(highEarner.medicare).toBeCloseTo(220_000 * 0.0145 + 20_000 * 0.009, 2);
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

	test("2026 childless EITC peaks at $664 and phases out to $0 above $19,540", () => {
		const mid = calcSafetyNet({ annualIncome: 20_000, monthsUnemployed: 6, hasChild: false });
		const aboveCap = calcSafetyNet({ annualIncome: 30_000, monthsUnemployed: 2, hasChild: false });

		expect(mid.eitcCredit).toBe(664);
		expect(aboveCap.eitcCredit).toBe(0);
		expect(calcMarginalTax(0).totalTax).toBe(0);
	});
});

describe("loans, credit cards, compounding & housing", () => {
	test("30-yr $300k mortgage at 6.5% matches reference payment, 0% APR guard, and extra principal savings", () => {
		const base = calcAmortizedLoan({ principal: 300_000, annualRate: 0.065, months: 360 });
		const accelerated = calcAmortizedLoan({
			principal: 300_000,
			annualRate: 0.065,
			months: 360,
			extraMonthly: 250,
		});
		const zeroApr = calcAmortizedLoan({ principal: 12_000, annualRate: 0, months: 24 });

		expect(base.monthlyPayment).toBeCloseTo(1896.2, 2);
		expect(accelerated.totalInterest).toBeLessThan(base.totalInterest);
		expect(accelerated.payoffMonths).toBeLessThan(360);
		expect(zeroApr.monthlyPayment).toBe(500);
		expect(zeroApr.totalInterest).toBe(0);
	});

	test("credit card detects negative amortization when payment <= monthly interest", () => {
		const trapped = calcCreditCardPayoff({ balance: 5_000, apr: 0.24, monthlyPayment: 90 });
		const paying = calcCreditCardPayoff({ balance: 5_000, apr: 0.24, monthlyPayment: 200 });

		expect(trapped.neverPaysOff).toBe(true);
		expect(trapped.payoffMonths).toBeNull();
		expect(paying.neverPaysOff).toBe(false);
		expect(paying.payoffMonths).toBeGreaterThan(0);
	});

	test("compound fee drag and rent-vs-buy holding horizon boundaries behave accurately", () => {
		const lowFee = calcCompound({ principal: 10_000, monthly: 400, annualRate: 0.08, years: 30, feeRate: 0.0004 });
		const highFee = calcCompound({ principal: 10_000, monthly: 400, annualRate: 0.08, years: 30, feeRate: 0.01 });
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

		const prime = calcCreditScore({ onTimePct: 100, utilizationPct: 4, historyYears: 10, inquiries: 0 });
		const subprime = calcCreditScore({ onTimePct: 80, utilizationPct: 85, historyYears: 1, inquiries: 5 });
		expect(prime.score).toBeGreaterThan(subprime.score);
		expect(prime.autoApr).toBeLessThan(subprime.autoApr);
	});
});
