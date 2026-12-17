import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BENCHMARK_YEARS } from "../finance/benchmarks.ts";
import {
	CHECKUP_STEPS,
	type CheckupAnswers,
	evaluateCheckup,
	formatAnswerSummary,
	getStepOptions,
	INITIAL_CHECKUP_ANSWERS,
} from "./checkup.ts";
import { LESSON_BY_SLUG } from "./curriculum.ts";
import type { ScenarioChartSpec } from "./types.ts";

const BAD_SIGN_RE = /-\$0\b|--\$|\+-\$/;

function assertChartFinite(spec: ScenarioChartSpec) {
	if (spec.kind === "gauge") {
		expect(Number.isFinite(spec.value)).toBe(true);
		expect(spec.value).toBeGreaterThanOrEqual(spec.min);
		expect(spec.value).toBeLessThanOrEqual(spec.max);
	} else if (spec.kind === "bar") {
		for (const item of spec.items) {
			for (const v of item.values) expect(Number.isFinite(v.value)).toBe(true);
		}
	} else if (spec.kind === "waterfall") {
		for (const step of spec.steps) expect(Number.isFinite(step.value)).toBe(true);
	} else if (spec.kind === "breakdown") {
		for (const item of spec.items) expect(Number.isFinite(item.value)).toBe(true);
	} else if (spec.kind === "line") {
		for (const s of spec.series) {
			for (const pt of s.points) expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true);
		}
	}
}

describe("guided financial checkup", () => {
	test("scales Needs and Wants dollar ranges dynamically to selected Step 2 take-home income", () => {
		const lowIncome: CheckupAnswers = { ...INITIAL_CHECKUP_ANSWERS, income: "under-2500" };
		const highIncome: CheckupAnswers = { ...INITIAL_CHECKUP_ANSWERS, income: "9000-13000" };

		const lowNeeds = getStepOptions("needs", lowIncome).find((o) => o.id === "balanced");
		const highNeeds = getStepOptions("needs", highIncome).find((o) => o.id === "balanced");
		const highWants = getStepOptions("wants", highIncome).find((o) => o.id === "moderate");

		expect(lowNeeds?.badge).toBe("35%–50% · ~$700–$1,000/mo");
		expect(highNeeds?.badge).toBe("35%–50% · ~$3,850–$5,500/mo");
		expect(highWants?.badge).toBe("15%–25% · ~$1,650–$2,750/mo");
	});

	test("evaluates contrasting profiles into finite dashboard metrics, charts, and valid lesson links", () => {
		const profiles: CheckupAnswers[] = [
			{
				household: "single",
				income: "2500-4000",
				needs: "heavy",
				wants: "high",
				leaks: ["auto", "dining"],
				emergency: "none",
				debt: "high-apr-large",
				match: "missing",
				goal: "crush-debt",
			},
			{
				household: "couple-single",
				income: "6000-9000",
				needs: "unsure",
				wants: "unsure",
				leaks: ["housing", "family"],
				emergency: "mid-checking",
				debt: "mid-apr",
				match: "partial",
				goal: "safety-net",
			},
			{
				household: "couple-dual",
				income: "9000-13000",
				needs: "lean",
				wants: "minimal",
				leaks: [],
				emergency: "strong",
				debt: "none",
				match: "full",
				goal: "wealth-retire",
			},
			{
				household: "single",
				income: "4000-6000",
				needs: "balanced",
				wants: "moderate",
				leaks: ["subscriptions"],
				emergency: "starter",
				debt: "low-apr",
				match: "none-or-unsure",
				goal: "major-purchase",
			},
		];

		for (const year of BENCHMARK_YEARS) {
			for (const profile of profiles) {
				const res = evaluateCheckup(profile, year);
				expect(res.healthScore).toBeGreaterThanOrEqual(0);
				expect(res.healthScore).toBeLessThanOrEqual(100);
				expect(res.verdictTitle).not.toContain("NaN");
				expect(res.verdictTitle).not.toContain("Infinity");
				expect(res.verdictTitle).not.toMatch(BAD_SIGN_RE);
				expect(res.verdictBody).not.toMatch(BAD_SIGN_RE);
				expect(res.kpis).toHaveLength(4);
				for (const kpi of res.kpis) {
					expect(kpi.value).not.toContain("NaN");
					expect(kpi.value).not.toContain("Infinity");
					expect(kpi.value).not.toMatch(BAD_SIGN_RE);
				}
				expect(res.pillars).toHaveLength(5);
				expect(res.suggestions.length).toBeGreaterThanOrEqual(3);
				expect(res.suggestions.length).toBeLessThanOrEqual(5);

				assertChartFinite(res.scoreGauge);
				assertChartFinite(res.benchmarkBarChart);
				assertChartFinite(res.cashFlowWaterfall);
				assertChartFinite(res.spendMixDonut);
				assertChartFinite(res.projectionChart);

				for (const suggestion of res.suggestions) {
					expect(suggestion.lessonSlugs.length).toBeGreaterThan(0);
					for (const slug of suggestion.lessonSlugs) {
						expect(LESSON_BY_SLUG.has(slug)).toBe(true);
					}
				}
			}
		}

		const deficit = evaluateCheckup(profiles[0]!, 2026);
		expect(deficit.verdictTone).toBe("warn");
		expect(deficit.suggestions[0]?.id).toBe("fix-deficit");
		expect(deficit.suggestions.some((s) => s.id === "capture-match")).toBe(true);
		expect(deficit.suggestions.some((s) => s.id === "crush-high-apr")).toBe(true);

		const unsureChecking = evaluateCheckup(profiles[1]!, 2026);
		expect(unsureChecking.hasPlaceholderEstimate).toBe(true);
		expect(unsureChecking.suggestions.some((s) => s.id === "30-day-audit")).toBe(true);
		expect(unsureChecking.suggestions.some((s) => s.id === "move-to-hysa")).toBe(true);

		const optimizer2026 = evaluateCheckup(profiles[2]!, 2026);
		const optimizer2027 = evaluateCheckup(profiles[2]!, 2027);
		expect(optimizer2026.verdictTone).toBe("good");
		expect(optimizer2026.healthScore).toBeGreaterThanOrEqual(85);
		expect(optimizer2026.suggestions.find((s) => s.id === "tax-advantaged-stack")?.title).toContain("$8,750");
		expect(optimizer2027.suggestions.find((s) => s.id === "tax-advantaged-stack")?.title).toContain("$9,000");

		for (const step of CHECKUP_STEPS) {
			expect(formatAnswerSummary(step.id, profiles[2]!).length).toBeGreaterThan(0);
		}

		const deficitSpendingOnly = evaluateCheckup(
			{
				household: "single",
				income: "4000-6000",
				needs: "heavy",
				wants: "high",
				leaks: ["housing", "auto"],
				emergency: "strong",
				debt: "none",
				match: "full",
				goal: "breathing-room",
			},
			2026,
		);
		expect(deficitSpendingOnly.suggestions[0]?.id).toBe("fix-deficit");
		expect(deficitSpendingOnly.suggestions.filter((s) => s.category === "planning")).toHaveLength(0);
	});

	test("maintains strict zero-storage guarantee (no localStorage, sessionStorage, or cookies)", () => {
		const dataSrc = readFileSync(resolve(import.meta.dir, "checkup.ts"), "utf8");
		const viewSrc = readFileSync(resolve(import.meta.dir, "../components/CheckupView.tsx"), "utf8");
		for (const src of [dataSrc, viewSrc]) {
			expect(src).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB/);
		}
	});
});
