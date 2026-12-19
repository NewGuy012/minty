import { describe, expect, test } from "bun:test";
import { parseRoute, resolveRoadmapHash, safeDecodeHash } from "../App.tsx";
import {
	compareGlossaryTerms,
	findGlossaryTermPage,
	getPaginationItems,
} from "../components/GlossaryView.tsx";
import { parseRichText } from "../components/RichText.tsx";
import { CORE_LESSONS } from "../data/curriculum.ts";
import { getGlossaryIndex } from "../data/glossary.ts";
import {
	getRangeInputMax,
	normalizeScenarioInputs,
	type ScenarioControl,
} from "../data/types.ts";
import { parseNextDollarJson } from "./nextDollar.ts";
import {
	getDefaultBenchmarkYear,
	parsePreferencesJson,
} from "./preferences.ts";
import { getContinueLesson, parseProgressJson } from "./progress.ts";

describe("progress persistence parser", () => {
	test("handles null, malformed JSON, and non-object payloads safely", () => {
		expect(parseProgressJson(null)).toEqual({
			completedSlugs: [],
			lastSlug: null,
		});
		expect(parseProgressJson("{bad-json")).toEqual({
			completedSlugs: [],
			lastSlug: null,
		});
		expect(parseProgressJson("[]")).toEqual({
			completedSlugs: [],
			lastSlug: null,
		});
		expect(parseProgressJson('"hello"')).toEqual({
			completedSlugs: [],
			lastSlug: null,
		});
		expect(parseProgressJson("123")).toEqual({
			completedSlugs: [],
			lastSlug: null,
		});
	});

	test("deduplicates valid slugs and strips unknown slugs", () => {
		const parsed = parseProgressJson(
			JSON.stringify({
				completedSlugs: [
					"first-job-paycheck",
					"unknown-lesson",
					"first-job-paycheck",
					42,
					"crypto-speculation",
				],
				lastSlug: "does-not-exist",
			}),
		);
		expect(parsed).toEqual({
			completedSlugs: ["first-job-paycheck", "crypto-speculation"],
			lastSlug: null,
		});

		const validLast = parseProgressJson(
			JSON.stringify({
				completedSlugs: ["property-tax"],
				lastSlug: "property-tax",
			}),
		);
		expect(validLast).toEqual({
			completedSlugs: ["property-tax"],
			lastSlug: "property-tax",
		});
	});

	test("getContinueLesson resumes uncompleted core lastSlug and skips extra or completed lessons", () => {
		const first = CORE_LESSONS[0]!;
		const second = CORE_LESSONS[1]!;
		expect(
			getContinueLesson({ completedSlugs: [], lastSlug: null })?.slug,
		).toBe(first.slug);
		expect(
			getContinueLesson({ completedSlugs: [], lastSlug: "property-tax" })?.slug,
		).toBe("property-tax");
		expect(
			getContinueLesson({
				completedSlugs: [first.slug],
				lastSlug: "fire-savings-rate",
			})?.slug,
		).toBe(second.slug);
		expect(
			getContinueLesson({
				completedSlugs: CORE_LESSONS.map((l) => l.slug),
				lastSlug: second.slug,
			})?.slug,
		).toBe(first.slug);
	});
});

describe("preferences persistence parser", () => {
	test("handles malformed payloads and clamps invalid theme, fontSize, taxYear, or defaultState values", () => {
		expect(parsePreferencesJson(null)).toEqual({
			theme: null,
			fontSize: "md",
			taxYear: null,
			defaultState: "ca",
		});
		expect(parsePreferencesJson("{bad")).toEqual({
			theme: null,
			fontSize: "md",
			taxYear: null,
			defaultState: "ca",
		});
		expect(
			parsePreferencesJson(
				JSON.stringify({
					theme: "sepia",
					fontSize: "xl",
					taxYear: 2025,
					defaultState: "zz",
				}),
			),
		).toEqual({
			theme: null,
			fontSize: "md",
			taxYear: null,
			defaultState: "ca",
		});
		expect(
			parsePreferencesJson(
				JSON.stringify({
					theme: "dark",
					fontSize: "lg",
					taxYear: 2027,
					defaultState: "tx",
				}),
			),
		).toEqual({
			theme: "dark",
			fontSize: "lg",
			taxYear: 2027,
			defaultState: "tx",
		});
		expect(getDefaultBenchmarkYear(2026)).toBe(2026);
		expect(getDefaultBenchmarkYear(2027)).toBe(2027);
	});
});

describe("RichText inline glossary parser", () => {
	test("parses [[id]], [[Display|id]], unknown term fallback, and multiple terms", () => {
		const segments = parseRichText(
			"Compare [[apr]] vs [[Effective Yield|apy]] and [[Missing Term|nonexistent-term]] today.",
		);

		expect(segments).toHaveLength(7);
		expect(segments[0]).toEqual({ kind: "text", value: "Compare " });
		expect(segments[1]).toMatchObject({
			kind: "term",
			label: "apr",
			term: { id: "apr" },
		});
		expect(segments[2]).toEqual({ kind: "text", value: " vs " });
		expect(segments[3]).toMatchObject({
			kind: "term",
			label: "Effective Yield",
			term: { id: "apy" },
		});
		expect(segments[4]).toEqual({ kind: "text", value: " and " });
		expect(segments[5]).toEqual({ kind: "text", value: "Missing Term" });
		expect(segments[6]).toEqual({ kind: "text", value: " today." });

		const std2027 = parseRichText("Claim [[standard-deduction]].", 2027);
		expect(std2027[1]).toMatchObject({
			kind: "term",
			term: { id: "standard-deduction" },
		});
		if (std2027[1]?.kind === "term") {
			expect(std2027[1].term.short).toContain("$16,600");
			expect(std2027[1].term.example).toContain("$33,400");
		}
	});
});

describe("routing & scenario input trust boundaries", () => {
	test("parseRoute and safeDecodeHash handle trailing slashes and malformed hashes safely", () => {
		expect(parseRoute("/glossary")).toEqual({ view: "glossary", slug: null });
		expect(parseRoute("/glossary/")).toEqual({ view: "glossary", slug: null });
		expect(parseRoute("/next-dollar")).toEqual({
			view: "next-dollar",
			slug: null,
		});
		expect(parseRoute("/next-dollar/")).toEqual({
			view: "next-dollar",
			slug: null,
		});
		expect(parseRoute("/checkup")).toEqual({ view: "checkup", slug: null });
		expect(parseRoute("/checkup/")).toEqual({ view: "checkup", slug: null });
		expect(parseRoute("/stage-1")).toEqual({ view: "stage", slug: "stage-1" });
		expect(parseRoute("/stage-7/")).toEqual({ view: "stage", slug: "stage-7" });
		expect(parseRoute("/stage-8")).toEqual({ view: "stage-8", slug: null });
		expect(parseRoute("/stage-8/")).toEqual({ view: "stage-8", slug: null });
		expect(parseRoute("/stage-9")).toEqual({ view: "roadmap", slug: null });
		expect(parseRoute("/lesson/first-job-paycheck")).toEqual({
			view: "lesson",
			slug: "first-job-paycheck",
		});
		expect(parseRoute("/lesson/health-insurance-hsa/")).toEqual({
			view: "lesson",
			slug: "health-insurance-hsa",
		});
		expect(parseRoute("/lesson/not-real")).toEqual({
			view: "roadmap",
			slug: null,
		});

		expect(safeDecodeHash("#apr")).toBe("apr");
		expect(safeDecodeHash("#%E0%A4%A")).toBeNull();
		expect(safeDecodeHash("#")).toBeNull();
		expect(safeDecodeHash("")).toBeNull();

		expect(resolveRoadmapHash("#timeline")).toBe("timeline");
		expect(resolveRoadmapHash("#generosity")).toBe("generosity");
		expect(resolveRoadmapHash("#tools")).toBe("tools");
		expect(resolveRoadmapHash("#extracurricular")).toBe("extracurricular");
		expect(resolveRoadmapHash("#unknown")).toBeNull();
		expect(resolveRoadmapHash("#%E0%A4%A")).toBeNull();
	});

	test("normalizeScenarioInputs allows manual values above slider max up to inputMax and falls back on invalid select options", () => {
		const controls: ScenarioControl[] = [
			{
				id: "amount",
				kind: "range",
				label: "Amount",
				min: 100,
				max: 500,
				step: 50,
				unit: "$",
			},
			{
				id: "pct",
				kind: "range",
				label: "Share",
				min: 0,
				max: 30,
				inputMax: 100,
				step: 5,
				unit: "%",
			},
			{
				id: "state",
				kind: "select",
				label: "State",
				options: [
					{ value: "co", label: "Colorado" },
					{ value: "tx", label: "Texas" },
				],
			},
		];

		expect(
			normalizeScenarioInputs(controls, { amount: 999, pct: 60, state: "tx" }),
		).toEqual({
			amount: 999,
			pct: 60,
			state: "tx",
		});
		expect(
			normalizeScenarioInputs(controls, {
				amount: 1e12,
				pct: 150,
				state: "tx",
			}),
		).toEqual({
			amount: getRangeInputMax(
				controls[0] as Extract<ScenarioControl, { kind: "range" }>,
			),
			pct: 100,
			state: "tx",
		});
		expect(
			normalizeScenarioInputs(controls, {
				amount: "250",
				pct: "50",
				state: "invalid",
			}),
		).toEqual({
			amount: 250,
			pct: 50,
			state: "co",
		});
		expect(
			normalizeScenarioInputs(controls, { amount: "nan", pct: -10 }),
		).toEqual({
			amount: 100,
			pct: 0,
			state: "co",
		});
	});

	test("parseNextDollarJson validates step IDs, household lens, and monthly surplus bounds", () => {
		expect(parseNextDollarJson(null)).toEqual({
			completedStepIds: [],
			household: "single",
			monthlySurplus: 800,
		});
		expect(parseNextDollarJson("{bad")).toEqual({
			completedStepIds: [],
			household: "single",
			monthlySurplus: 800,
		});
		expect(
			parseNextDollarJson(
				JSON.stringify({
					completedStepIds: [
						"employer-match",
						"unknown-step",
						"checking-buffer",
						"employer-match",
					],
					household: "couple",
					monthlySurplus: 99_999,
				}),
			),
		).toEqual({
			completedStepIds: ["checking-buffer", "employer-match"],
			household: "couple",
			monthlySurplus: 5_000,
		});
	});
});

describe("glossary table sorting", () => {
	test("sorts by stage and term ascending by default, and supports stage desc, term, and lesson sorting", () => {
		const { byId } = getGlossaryIndex(2026);
		const sample = [
			byId.get("roth-ira")!, // Stage 4, Lesson 15
			byId.get("net-pay")!, // Stage 1, Lesson 1
			byId.get("gross-pay")!, // Stage 1, Lesson 1
			byId.get("volatility")!, // Stage 7 (Extra #3)
			byId.get("credit-score")!, // Stage 2, Lesson 7
		];

		expect(
			[...sample].sort((a, b) => compareGlossaryTerms(a, b)).map((t) => t.id),
		).toEqual([
			"gross-pay",
			"net-pay",
			"credit-score",
			"roth-ira",
			"volatility",
		]);

		expect(
			[...sample]
				.sort((a, b) => compareGlossaryTerms(a, b, "stage", "desc"))
				.map((t) => t.id),
		).toEqual([
			"volatility",
			"roth-ira",
			"credit-score",
			"gross-pay",
			"net-pay",
		]);

		expect(
			[...sample]
				.sort((a, b) => compareGlossaryTerms(a, b, "term", "desc"))
				.map((t) => t.id),
		).toEqual([
			"volatility",
			"roth-ira",
			"net-pay",
			"gross-pay",
			"credit-score",
		]);

		expect(
			[...sample]
				.sort((a, b) => compareGlossaryTerms(a, b, "lesson", "desc"))
				.map((t) => t.id),
		).toEqual([
			"volatility",
			"roth-ira",
			"credit-score",
			"gross-pay",
			"net-pay",
		]);
	});

	test("getPaginationItems returns compact page windows without single-page ellipses", () => {
		expect(getPaginationItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
		expect(getPaginationItems(1, 10)).toEqual([1, 2, 3, 4, "ellipsis", 10]);
		expect(getPaginationItems(5, 10)).toEqual([
			1,
			"ellipsis",
			4,
			5,
			6,
			"ellipsis",
			10,
		]);
		expect(getPaginationItems(7, 10)).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
		expect(getPaginationItems(10, 10)).toEqual([1, "ellipsis", 7, 8, 9, 10]);
	});

	test("findGlossaryTermPage locates terms under active sort order and falls back to page 1", () => {
		const { terms } = getGlossaryIndex(2026);
		expect(findGlossaryTermPage(terms, "gross-pay")).toBe(1);
		expect(
			findGlossaryTermPage(terms, "amortization", "stage", "asc"),
		).toBeGreaterThan(1);
		expect(
			findGlossaryTermPage(terms, "529-plan", "stage", "asc"),
		).toBeGreaterThan(5);
		expect(
			findGlossaryTermPage(terms, "volatility", "stage", "asc"),
		).toBeGreaterThan(8);
		expect(
			findGlossaryTermPage(terms, "business-runway", "stage", "desc"),
		).toBe(1);
		expect(
			findGlossaryTermPage(terms, "volatility", "stage", "desc"),
		).toBeLessThanOrEqual(2);
		expect(findGlossaryTermPage(terms, "nonexistent-term")).toBe(1);
	});
});
