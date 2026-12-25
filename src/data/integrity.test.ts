import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BENCHMARK_YEARS, STATE_IDS } from "../finance/benchmarks.ts";
import { calcNextDollarAllocation } from "../finance/math.ts";
import {
	CORE_LESSONS,
	EXTRA_LESSONS,
	getCurriculum,
	LESSONS_BY_STAGE,
	LESSON_BY_SLUG,
	SPECIAL_STAGE,
	STAGES,
	STAGE_BY_ID,
} from "./curriculum.ts";
import { getGlossaryIndex } from "./glossary.ts";
import { getNextDollarSteps } from "./nextDollar.ts";
import { assertFiniteChart, BAD_SIGN_RE } from "./testHelpers.ts";
import {
	getRangeInputMax,
	normalizeScenarioInputs,
	type ScenarioInputs,
	type ScenarioResult,
} from "./types.ts";

function extractGlossaryIds(text: string): string[] {
	const ids: string[] = [];
	const re = /\[\[([^\]]+)\]\]/g;
	for (const match of text.matchAll(re)) {
		const raw = match[1] ?? "";
		const parts = raw.split("|");
		const id =
			(parts.length > 1 ? parts[1] : parts[0])?.trim().toLowerCase() ?? "";
		if (id) ids.push(id);
	}
	return ids;
}

function assertFiniteResult(res: ScenarioResult) {
	expect(res.verdictTitle.length).toBeGreaterThan(0);
	expect(res.verdictTitle).not.toMatch(BAD_SIGN_RE);
	expect(res.verdictBody).not.toMatch(BAD_SIGN_RE);
	expect(res.metrics.length).toBeGreaterThan(0);
	expect(res.comparison.length).toBeGreaterThan(0);
	for (const m of res.metrics) {
		expect(m.value).not.toContain("NaN");
		expect(m.value).not.toContain("Infinity");
		expect(m.value).not.toMatch(BAD_SIGN_RE);
	}
	for (const row of res.comparison) {
		expect(row.primaryValue).not.toMatch(BAD_SIGN_RE);
		if (row.secondaryValue) expect(row.secondaryValue).not.toMatch(BAD_SIGN_RE);
	}
	assertFiniteChart(res.chart);
	if (res.alternateChart) {
		expect(res.alternateChart.label.length).toBeGreaterThan(0);
		assertFiniteChart(res.alternateChart.chart);
	}
}

describe("curriculum & scenario integrity", () => {
	test("8 stages (6 core + 1 optional + 1 special), 30 ordered lessons with 3-part reading guides and zero orphaned glossary terms across benchmark years", () => {
		expect(STAGES).toHaveLength(8);
		expect(STAGES.filter((s) => !s.optional && !s.special)).toHaveLength(6);
		expect(STAGES.find((s) => s.optional)?.optional).toBe(true);
		expect(SPECIAL_STAGE?.special).toBe(true);
		expect(CORE_LESSONS).toHaveLength(27);
		expect(EXTRA_LESSONS).toHaveLength(3);
		expect(LESSON_BY_SLUG.size).toBe(30);
		expect(LESSONS_BY_STAGE.size).toBe(8);
		expect(LESSONS_BY_STAGE.get("stage-8")).toEqual([]);

		for (const year of BENCHMARK_YEARS) {
			const curriculum = getCurriculum(year);
			const glossary = getGlossaryIndex(year);
			const referencedTerms = new Set<string>();
			let analogyCount = 0;

			expect(curriculum.coreLessons).toHaveLength(27);
			expect(curriculum.extraLessons).toHaveLength(3);
			expect(curriculum.lessons).toHaveLength(30);
			expect(curriculum.lessonBySlug.size).toBe(30);

			for (const [idx, lesson] of curriculum.coreLessons.entries()) {
				expect(lesson.number).toBe(idx + 1);
			}
			for (const [idx, lesson] of curriculum.extraLessons.entries()) {
				expect(lesson.number).toBe(idx + 1);
			}

			for (const lesson of curriculum.lessons) {
				expect(STAGE_BY_ID.has(lesson.stageId)).toBe(true);
				expect(lesson.sections).toHaveLength(3);
				expect(lesson.sections[0]?.heading).toBe("What & Why");
				expect(lesson.sections[1]?.heading).toBe("How It Works");
				expect(lesson.sections[2]?.heading).toBe("Key Takeaways");
				expect(lesson.sections.some((s) => (s.bullets?.length ?? 0) > 0)).toBe(
					true,
				);
				expect(
					glossary.byLesson.get(lesson.slug)?.length ?? 0,
				).toBeGreaterThanOrEqual(1);
				expect(lesson.mistakes).toHaveLength(2);
				for (const item of lesson.mistakes) {
					expect(item.stakes.length).toBeGreaterThan(0);
					expect(item.mistake.length).toBeGreaterThan(0);
					expect(item.instead.length).toBeGreaterThan(0);
				}
				expect(lesson.myths.length).toBeGreaterThanOrEqual(2);
				expect(lesson.faqs.length).toBeGreaterThanOrEqual(2);
				expect(lesson.quickCheck.length).toBeGreaterThanOrEqual(1);

				for (const story of lesson.stories ?? []) {
					expect(story.era.length).toBeGreaterThan(0);
					expect(story.title.length).toBeGreaterThan(0);
					expect(story.summary.length).toBeGreaterThan(0);
					expect(story.takeaway.length).toBeGreaterThan(0);
				}

				for (const s of lesson.sections) {
					if (s.analogy) {
						expect(s.analogy.title.trim().length).toBeGreaterThan(0);
						expect(s.analogy.title).not.toContain("[[");
						expect(s.analogy.body.trim().length).toBeGreaterThan(0);
						analogyCount++;
					}
				}

				const allCopy = [
					...lesson.sections.flatMap((s) => [
						...s.body,
						...(s.bullets ?? []),
						...(s.analogy ? [s.analogy.body] : []),
					]),
					...lesson.mistakes.map((m) => m.instead),
					...lesson.myths.map((m) => m.reality),
					...lesson.faqs.map((f) => f.answer),
					...(lesson.stories ?? []).flatMap((s) => [s.summary, s.takeaway]),
				];
				for (const text of allCopy) {
					for (const termId of extractGlossaryIds(text)) {
						expect(glossary.byId.has(termId)).toBe(true);
						referencedTerms.add(termId);
					}
				}
			}

			expect(analogyCount).toBe(22);

			for (const term of glossary.terms) {
				expect(STAGE_BY_ID.has(term.stageId)).toBe(true);
				expect(curriculum.lessonBySlug.has(term.lessonSlug)).toBe(true);
				expect(curriculum.lessonBySlug.get(term.lessonSlug)?.stageId).toBe(
					term.stageId,
				);
				expect(referencedTerms.has(term.id)).toBe(true);
			}
		}
	});

	test("all 30 scenario defaults match control schemas and evaluate cleanly across extremes for all years & default states", () => {
		for (const year of BENCHMARK_YEARS) {
			for (const defaultState of STATE_IDS) {
				for (const lesson of getCurriculum(year, defaultState).lessons) {
					expect(lesson.scenario.choices.length).toBeGreaterThanOrEqual(2);
					if (lesson.scenario.primerChoiceId) {
						expect(
							lesson.scenario.choices.some(
								(c) => c.id === lesson.scenario.primerChoiceId,
							),
						).toBe(true);
					}
					const controlIds = new Set(lesson.scenario.controls.map((c) => c.id));

					for (const choice of lesson.scenario.choices) {
						expect(Object.keys(choice.defaults).length).toBe(controlIds.size);
						for (const ctrl of lesson.scenario.controls) {
							const val = choice.defaults[ctrl.id];
							expect(val).toBeDefined();
							if (ctrl.kind === "range") {
								expect(typeof val).toBe("number");
								expect(Number.isFinite(val as number)).toBe(true);
								expect(val as number).toBeGreaterThanOrEqual(ctrl.min);
								expect(val as number).toBeLessThanOrEqual(ctrl.max);
								const steps = (ctrl.max - ctrl.min) / ctrl.step;
								expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-6);
								const defaultStep = ((val as number) - ctrl.min) / ctrl.step;
								expect(
									Math.abs(defaultStep - Math.round(defaultStep)),
								).toBeLessThan(1e-6);
							} else {
								expect(typeof val).toBe("string");
								expect(ctrl.options.some((opt) => opt.value === val)).toBe(
									true,
								);
							}
						}

						assertFiniteResult(
							lesson.scenario.evaluate(choice.id, choice.defaults),
						);

						const minInputs: ScenarioInputs = { ...choice.defaults };
						const maxInputs: ScenarioInputs = { ...choice.defaults };
						const manualMaxInputs: ScenarioInputs = { ...choice.defaults };
						for (const ctrl of lesson.scenario.controls) {
							if (ctrl.kind === "range") {
								minInputs[ctrl.id] = ctrl.min;
								maxInputs[ctrl.id] = ctrl.max;
								manualMaxInputs[ctrl.id] = getRangeInputMax(ctrl);
							} else if (ctrl.options.length > 0) {
								minInputs[ctrl.id] = ctrl.options[0]!.value;
								maxInputs[ctrl.id] =
									ctrl.options[ctrl.options.length - 1]!.value;
								manualMaxInputs[ctrl.id] =
									ctrl.options[ctrl.options.length - 1]!.value;
							}
						}
						assertFiniteResult(lesson.scenario.evaluate(choice.id, minInputs));
						assertFiniteResult(lesson.scenario.evaluate(choice.id, maxInputs));
						assertFiniteResult(
							lesson.scenario.evaluate(choice.id, manualMaxInputs),
						);
					}
				}
			}
		}
	});

	test("all range controls handle single-control min and above-slider-max entries cleanly", () => {
		for (const lesson of getCurriculum(2026, "ca").lessons) {
			const choice = lesson.scenario.choices[0]!;
			for (const ctrl of lesson.scenario.controls) {
				if (ctrl.kind !== "range") continue;
				const atMin = normalizeScenarioInputs(lesson.scenario.controls, {
					...choice.defaults,
					[ctrl.id]: ctrl.min,
				});
				assertFiniteResult(lesson.scenario.evaluate(choice.id, atMin));

				const inputMax = getRangeInputMax(ctrl);
				if (inputMax <= ctrl.max) continue;
				const aboveMax = Math.min(inputMax, ctrl.max + Math.max(ctrl.step, 1));
				const normalized = normalizeScenarioInputs(lesson.scenario.controls, {
					...choice.defaults,
					[ctrl.id]: aboveMax,
				});
				expect(normalized[ctrl.id]).toBe(aboveMax);
				assertFiniteResult(lesson.scenario.evaluate(choice.id, normalized));
			}
		}

		// Verify a real above-slider-max entry changes evaluation output instead of clamping to slider max.
		const marriageLesson = LESSON_BY_SLUG.get("marriage-joint-taxes-finances")!;
		const atSliderMax = marriageLesson.scenario.evaluate("unequal-bonus", {
			incomeA: 450_000,
			incomeB: 40_000,
			sharedBills: 3_250,
			state: "ca",
		});
		const aboveSliderMax = marriageLesson.scenario.evaluate("unequal-bonus", {
			incomeA: 500_000,
			incomeB: 40_000,
			sharedBills: 3_250,
			state: "ca",
		});
		expect(aboveSliderMax.comparison[0]?.primaryValue).not.toBe(
			atSliderMax.comparison[0]?.primaryValue,
		);
	});

	test("audit regressions for scenario copy, signed bars, deferred cliff, and DCFSA accuracy", () => {
		const lesson1 = LESSON_BY_SLUG.get("first-job-paycheck")!;
		const lowerOffer = lesson1.scenario.evaluate("offer-a", {
			gross: 35_000,
			state: "ca",
			k401Pct: 0,
			matchPct: 0,
		});
		expect(lowerOffer.verdictBody).toContain("behind");
		expect(lowerOffer.verdictBody).not.toContain("-$");

		const lesson2 = LESSON_BY_SLUG.get("debit-checking-emergency-fund")!;
		const unpaid5Yr = lesson2.scenario.evaluate("checking-plus-card", {
			cashSaved: 500,
			repairCost: 4_000,
			hysaApy: 4.2,
			cardApr: 30,
		});
		expect(unpaid5Yr.metrics[0]?.hint).toContain("> 60 mo");
		if (unpaid5Yr.chart.kind === "bar") {
			expect(unpaid5Yr.chart.items[1]?.values[0]?.value).toBeLessThan(0);
		}

		const lesson6 = LESSON_BY_SLUG.get("credit-cards-bnpl")!;
		const payFullChoice = lesson6.scenario.choices.find(
			(c) => c.id === "pay-full",
		)!;
		const promoCleared = lesson6.scenario.evaluate(
			"pay-full",
			payFullChoice.defaults,
		);
		expect(promoCleared.metrics[1]?.value).toBe("$0");
		const promoCliff = lesson6.scenario.evaluate("pay-full", {
			...payFullChoice.defaults,
			monthlyPay: 200,
		});
		expect(promoCliff.verdictTitle).toContain("back-interest");

		const lesson9 = LESSON_BY_SLUG.get("debt-payoff-avalanche-snowball")!;
		const investWins = lesson9.scenario.evaluate("invest-extra", {
			cardBalance: 0,
			autoBalance: 5_500,
			studentBalance: 16_000,
			extraMonthly: 400,
			investReturnPct: 11,
		});
		expect(investWins.verdictTitle).toContain("ahead of Avalanche");
		expect(investWins.verdictTitle).not.toContain("-$");

		const lesson7_5 = LESSON_BY_SLUG.get("having-kids-childcare-529")!;
		const lowCare = lesson7_5.scenario.evaluate("dual-dcfsa", {
			partnerAIncome: 115_000,
			partnerBIncome: 75_000,
			annualChildcare: 6_000,
			monthly529: 250,
			state: "ca",
		});
		expect(lowCare.verdictBody).toContain(
			"Running $6,000 through a 2026 DCFSA",
		);

		const marriageLesson = LESSON_BY_SLUG.get("marriage-joint-taxes-finances")!;
		const neutralCouple = marriageLesson.scenario.evaluate("unequal-bonus", {
			incomeA: 90_000,
			incomeB: 90_000,
			sharedBills: 3_250,
			state: "ca",
		});
		expect(neutralCouple.metrics[0]?.value).toBe("$0");

		const carsLesson = LESSON_BY_SLUG.get("cars-lease-vs-buy")!;
		const cashUsed = carsLesson.scenario.evaluate("used-36", {
			aprPct: 6.5,
			downPayment: 25_000,
			leaseMonthly: 410,
		});
		expect(cashUsed.metrics[1]?.value).toBe("$10,500");
		const highAprCar = carsLesson.scenario.evaluate("used-36", {
			aprPct: 45,
			downPayment: 0,
			leaseMonthly: 280,
		});
		expect(highAprCar.verdictTitle).toContain("leasing leads used");
		expect(highAprCar.verdictTitle).not.toContain("save -$");
		const leaseAt0Down = carsLesson.scenario.evaluate("lease-6yr", {
			aprPct: 6.5,
			downPayment: 0,
			leaseMonthly: 410,
		});
		const leaseAt8kDown = carsLesson.scenario.evaluate("lease-6yr", {
			aprPct: 6.5,
			downPayment: 8_000,
			leaseMonthly: 410,
		});
		expect(leaseAt8kDown.comparison[3]?.secondaryValue).toBe(
			leaseAt0Down.comparison[3]?.secondaryValue,
		);

		// 2027 Form 1099-NEC threshold indexes to $2,100 in glossary and Lesson 12.
		expect(getGlossaryIndex(2027).byId.get("schedule-c")?.short).toContain(
			"$2,100+",
		);
		expect(
			getCurriculum(2027)
				.lessonBySlug.get("side-hustles-1099-taxes")
				?.myths.some((m) => m.myth.includes("$2,100")),
		).toBe(true);

		const autoInsLesson = LESSON_BY_SLUG.get("auto-insurance")!;
		const hugeDed = autoInsLesson.scenario.evaluate("strong-1000", {
			otherCarDamage: 48_000,
			deductible: 50_000,
			limitProp: "100000",
		});
		expect(hugeDed.metrics[1]?.value).toBe("$4,000");

		const capGainsLesson = LESSON_BY_SLUG.get(
			"capital-gains-taxable-brokerage",
		)!;
		const mfjBelowStd = capGainsLesson.scenario.evaluate("ltcg-zero", {
			ordinaryIncome: 30_000,
			realizedGain: 2_000,
			harvestedLoss: 0,
			status: "mfj",
		});
		assertFiniteResult(mfjBelowStd);
		expect(mfjBelowStd.verdictTitle).toContain(
			"$0 under the standard deduction",
		);

		const indexLesson = LESSON_BY_SLUG.get("investing-stocks-index-funds")!;
		const extremeGrowth = indexLesson.scenario.evaluate("low-cost-index", {
			principal: 1_000_000_000,
			monthly: 1_000_000_000,
			returnPct: 500,
			feePct: 0.03,
			years: 100,
		});
		assertFiniteResult(extremeGrowth);
		expect(extremeGrowth.metrics[0]?.value.length).toBeLessThan(20);

		const sideHustleLesson = LESSON_BY_SLUG.get("side-hustles-1099-taxes")!;
		const aboveSsCap = sideHustleLesson.scenario.evaluate("above-ss-cap", {
			w2Salary: 195_000,
			sideRevenue: 25_000,
			sideExpenses: 4_000,
			state: "ca",
		});
		assertFiniteResult(aboveSsCap);
		expect(aboveSsCap.verdictBody).toContain("12.4% SS SE tax drops to $0");
		expect<string | undefined>(aboveSsCap.comparison[0]?.secondaryValue).toBe(
			"Medicare only",
		);

		const goingSoloLesson = LESSON_BY_SLUG.get("going-solo-starting-business")!;
		const sameSalaryTrap = goingSoloLesson.scenario.evaluate(
			"same-salary-trap",
			{
				w2Salary: 95_000,
				soloRevenue: 95_000,
				expensePct: 15,
				soloHealthAnnual: 5_500,
				solo401kContrib: 10_000,
				state: "ca",
			},
		);
		assertFiniteResult(sameSalaryTrap);
		expect(sameSalaryTrap.verdictTitle).toContain("break even");

		// CSS light-dark() must only wrap color values, never shadow length shorthands.
		const stylesCss = readFileSync(
			resolve(import.meta.dir, "../styles.css"),
			"utf8",
		);
		expect(stylesCss).not.toMatch(/light-dark\([^)]*\d+px/);

		// Auto-insurance benchmark bar tracks damage above $100k.
		const highCrash = autoInsLesson.scenario.evaluate("strong-1000", {
			otherCarDamage: 150_000,
			deductible: 1_000,
			limitProp: "100000",
		});
		if (highCrash.chart.kind === "bar") {
			expect(highCrash.chart.items[1]?.values[1]?.value).toBe(51_000);
		}

		// 401(k) Roth vs Traditional blended rates add up across bracket cliffs & respect IRS caps.
		const k401Tx = getCurriculum(2026, "tx").lessonBySlug.get(
			"401k-match-roth-ira",
		)!;
		const cliffRes = k401Tx.scenario.evaluate("roth-match", {
			salary: 70_000,
			contribPct: 15,
			matchPct: 5,
			taxType: "roth",
			retireTaxPct: 22,
		});
		expect(cliffRes.verdictBody).toContain("15.3% fed + 0.0% TX");
		const cappedMatch = k401Tx.scenario.evaluate("roth-match", {
			salary: 1_000_000,
			contribPct: 3,
			matchPct: 5,
			taxType: "roth",
			retireTaxPct: 22,
		});
		expect(cappedMatch.verdictBody).not.toContain("leaving $0/yr");

		// Capital gains 0% LTCG preset hits $0 in 2026 and labels ordinary loss offset accurately.
		const ltcgZeroChoice = capGainsLesson.scenario.choices.find(
			(c) => c.id === "ltcg-zero",
		)!;
		const ltcgZeroRes = capGainsLesson.scenario.evaluate(
			"ltcg-zero",
			ltcgZeroChoice.defaults,
		);
		expect(ltcgZeroRes.metrics[1]?.value).toBe("$0");
		const ltcgHarvest = capGainsLesson.scenario.evaluate("ltcg-zero", {
			ordinaryIncome: 55_000,
			realizedGain: 10_000,
			harvestedLoss: 15_000,
			status: "single",
		});
		expect(ltcgHarvest.comparison[2]?.primaryValue).toContain(
			"Wage tax saved:",
		);
		expect(ltcgHarvest.verdictBody).toContain(
			"trimmed $3,000 of ordinary wages",
		);

		// Childcare negative 5-yr net wording & negative DCFSA+CTC waterfall color.
		const negCare = lesson7_5.scenario.evaluate("high-cost-care", {
			partnerAIncome: 130_000,
			partnerBIncome: 25_000,
			annualChildcare: 36_000,
			monthly529: 250,
			state: "ca",
		});
		expect(negCare.verdictTitle).toContain("and 5-yr net stays");
		const care2027 = getCurriculum(2027, "ca").lessonBySlug.get(
			"having-kids-childcare-529",
		)!;
		const negOffset = care2027.scenario.evaluate("dual-dcfsa", {
			partnerAIncome: 350_000,
			partnerBIncome: 200_000,
			annualChildcare: 6_000,
			monthly529: 250,
			state: "tx",
		});
		if (negOffset.chart.kind === "waterfall") {
			expect(negOffset.chart.steps[3]?.color).toBe("#dc2626");
		}

		// Deductions-vs-credits handles manual deduction above standard deduction accurately.
		const dedLesson = LESSON_BY_SLUG.get("deductions-vs-credits")!;
		const overStd = dedLesson.scenario.evaluate("deduction-std", {
			grossIncome: 70_000,
			amount: 25_000,
			alreadyItemizing: "no",
		});
		expect(overStd.verdictBody).toContain("clears the");
		expect(overStd.verdictBody).not.toContain("doesn't clear");

		// Fractional manual year/age inputs round cleanly so chart annotations/endpoints stay in bounds.
		const compLesson = LESSON_BY_SLUG.get("simple-vs-compound-interest")!;
		const fracYears = compLesson.scenario.evaluate("compound", {
			principal: 5_000,
			monthly: 150,
			ratePct: 8,
			years: 10.4,
		});
		if (fracYears.chart.kind === "line") {
			expect(fracYears.chart.annotations?.[0]?.x).toBe(10);
		}
		const retireLesson = LESSON_BY_SLUG.get("retirement-starting-early")!;
		const fracAge = retireLesson.scenario.evaluate("age-22", {
			startAge: 22.4,
			monthly: 300,
			returnPct: 7.5,
		});
		if (fracAge.chart.kind === "line") {
			const pts = fracAge.chart.series[1]?.points ?? [];
			expect(pts[pts.length - 1]?.x).toBe(65);
		}

		// Credit-card extreme APR fast-payoff benchmark pays off in ~11 months instead of faking 12 mo on negative amortization.
		const extremeAprCard = lesson6.scenario.evaluate("min-payment", {
			balance: 3_000,
			aprPct: 120,
			monthlyPay: 80,
		});
		expect(extremeAprCard.comparison[1]?.secondaryValue).toBe("11 mo");
	});

	test("all Next-Dollar priority steps have unique IDs and valid lesson links for 2026 & 2027", () => {
		for (const year of BENCHMARK_YEARS) {
			const steps = getNextDollarSteps(year);
			expect(steps).toHaveLength(8);
			const seen = new Set<string>();
			for (const [idx, step] of steps.entries()) {
				expect(step.number).toBe(idx + 1);
				expect(seen.has(step.id)).toBe(false);
				seen.add(step.id);
				expect(step.lessonSlugs.length).toBeGreaterThanOrEqual(1);
				for (const slug of step.lessonSlugs) {
					expect(LESSON_BY_SLUG.has(slug)).toBe(true);
				}
			}

			const completed: string[] = [];
			for (const step of steps) {
				const plan = calcNextDollarAllocation({
					completedStepIds: completed,
					monthlySurplus: 1_000,
					household: "single",
					year,
				});
				expect<string | null>(plan.activeStepId).toBe(step.id);
				completed.push(step.id);
			}
			expect(
				calcNextDollarAllocation({
					completedStepIds: completed,
					monthlySurplus: 1_000,
					household: "single",
					year,
				}).activeStepId,
			).toBeNull();
		}
	});
});
