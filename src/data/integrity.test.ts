import { describe, expect, test } from "bun:test";
import { LESSONS, LESSON_BY_SLUG, STAGES, STAGE_BY_ID } from "./curriculum.ts";
import { GLOSSARY_BY_ID, GLOSSARY_TERMS } from "./glossary.ts";
import type { ScenarioInputs, ScenarioResult } from "./types.ts";

function extractGlossaryIds(text: string): string[] {
	const ids: string[] = [];
	const re = /\[\[([^\]]+)\]\]/g;
	for (const match of text.matchAll(re)) {
		const raw = match[1] ?? "";
		const parts = raw.split("|");
		const id = (parts.length > 1 ? parts[1] : parts[0])?.trim().toLowerCase() ?? "";
		if (id) ids.push(id);
	}
	return ids;
}

function assertFiniteResult(res: ScenarioResult) {
	expect(res.verdictTitle.length).toBeGreaterThan(0);
	expect(res.metrics.length).toBeGreaterThan(0);
	expect(res.comparison.length).toBeGreaterThan(0);
	for (const m of res.metrics) {
		expect(m.value).not.toContain("NaN");
		expect(m.value).not.toContain("Infinity");
	}
	if (res.chart.kind === "bar") {
		expect(res.chart.items.length).toBeGreaterThan(0);
		for (const item of res.chart.items) {
			for (const val of item.values) {
				expect(Number.isFinite(val.value)).toBe(true);
			}
		}
	} else if (res.chart.kind === "line") {
		expect(res.chart.series.length).toBeGreaterThan(0);
		for (const s of res.chart.series) {
			expect(s.points.length).toBeGreaterThan(0);
			for (const pt of s.points) {
				expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true);
			}
		}
	} else {
		expect(res.chart.items.length).toBeGreaterThan(0);
		for (const item of res.chart.items) {
			expect(Number.isFinite(item.value)).toBe(true);
		}
	}
}

describe("curriculum & scenario integrity", () => {
	test("6 stages, 20 ordered lessons with unique slugs, and valid glossary cross-links", () => {
		expect(STAGES).toHaveLength(6);
		expect(LESSONS).toHaveLength(20);
		expect(LESSON_BY_SLUG.size).toBe(20);

		for (const [idx, lesson] of LESSONS.entries()) {
			expect(lesson.number).toBe(idx + 1);
			expect(STAGE_BY_ID.has(lesson.stageId)).toBe(true);
			expect(lesson.quickCheck.length).toBeGreaterThanOrEqual(1);

			const allCopy = [
				...lesson.sections.flatMap((s) => [...s.body, ...(s.bullets ?? [])]),
				lesson.myth.reality,
			];
			for (const text of allCopy) {
				for (const termId of extractGlossaryIds(text)) {
					expect(GLOSSARY_BY_ID.has(termId)).toBe(true);
				}
			}
		}

		for (const term of GLOSSARY_TERMS) {
			expect(STAGE_BY_ID.has(term.stageId)).toBe(true);
			expect(LESSON_BY_SLUG.has(term.lessonSlug)).toBe(true);
		}
	});

	test("all 20 scenarios evaluate cleanly across presets and slider min/max extremes", () => {
		for (const lesson of LESSONS) {
			expect(lesson.scenario.choices.length).toBeGreaterThanOrEqual(2);
			for (const choice of lesson.scenario.choices) {
				assertFiniteResult(lesson.scenario.evaluate(choice.id, choice.defaults));

				const minInputs: ScenarioInputs = { ...choice.defaults };
				const maxInputs: ScenarioInputs = { ...choice.defaults };
				for (const ctrl of lesson.scenario.controls) {
					if (ctrl.kind === "range") {
						minInputs[ctrl.id] = ctrl.min;
						maxInputs[ctrl.id] = ctrl.max;
					} else if (ctrl.options.length > 0) {
						minInputs[ctrl.id] = ctrl.options[0]!.value;
						maxInputs[ctrl.id] = ctrl.options[ctrl.options.length - 1]!.value;
					}
				}
				assertFiniteResult(lesson.scenario.evaluate(choice.id, minInputs));
				assertFiniteResult(lesson.scenario.evaluate(choice.id, maxInputs));
			}
		}
	});
});
