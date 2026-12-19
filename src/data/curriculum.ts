import type { BenchmarkYear, StateId } from "../finance/benchmarks.ts";
import { getStage1Lessons } from "./stages/stage1.ts";
import { getStage2Lessons } from "./stages/stage2.ts";
import { getStage3Lessons } from "./stages/stage3.ts";
import { getStage4Lessons } from "./stages/stage4.ts";
import { getStage5Lessons } from "./stages/stage5.ts";
import { getStage6Lessons } from "./stages/stage6.ts";
import { getStage7Lessons } from "./stages/stage7.ts";
import type { Lesson, Stage, StageId } from "./types.ts";

export const STAGES: Stage[] = [
	{
		id: "stage-1",
		number: 1,
		title: "Starting Out & Money Basics",
		ageRange: "Ages 16–20",
		summary:
			"Read your first paycheck, put compound interest on your side, and build low-expense budgeting habits early.",
	},
	{
		id: "stage-2",
		number: 2,
		title: "College, Roommates & Credit",
		ageRange: "Ages 18–23",
		summary:
			"Split rent with roommates, open checking and HYSA accounts, avoid APR traps, build credit, and price college.",
	},
	{
		id: "stage-3",
		number: 3,
		title: "First Career: Taxes & Paying Off Debt",
		ageRange: "Ages 21–26",
		summary:
			"Master W-2 withholding, tax brackets, credits, side-hustle 1099 taxes, safety nets, and multi-debt payoff.",
	},
	{
		id: "stage-4",
		number: 4,
		title: "Job Benefits, Insurance & Cars",
		ageRange: "Ages 22–28",
		summary:
			"Capture 401(k) matches, pair HDHPs with HSAs, handle RSU vests, and price cars plus auto insurance.",
	},
	{
		id: "stage-5",
		number: 5,
		title: "Marriage, Home & Kids",
		ageRange: "Ages 24–35",
		summary:
			"Navigate joint taxes and splitting finances, run honest rent-vs-buy and mortgage math, and plan for childcare and 529s.",
	},
	{
		id: "stage-6",
		number: 6,
		title: "Investing & Retirement",
		ageRange: "Ages 25–45+",
		summary:
			"Compound in low-fee index funds, master capital gains in taxable accounts, and let time build retirement.",
	},
	{
		id: "stage-7",
		number: 7,
		title: "Miscellaneous",
		ageRange: "Optional · Anytime",
		optional: true,
		summary:
			"Optional deep dives on leaving your W-2 to start a business, early retirement (FIRE) math, and sizing speculative bets.",
	},
	{
		id: "stage-8",
		number: 8,
		title: "Beyond Wealth",
		ageRange: "Special · Anytime",
		special: true,
		summary: "After you acquire wealth, give and give generously.",
	},
];

export const SPECIAL_STAGE: Stage | undefined = STAGES.find((s) => s.special);

interface YearCurriculum {
	coreLessons: Lesson[];
	extraLessons: Lesson[];
	lessons: Lesson[];
	lessonBySlug: Map<string, Lesson>;
	lessonsByStage: Map<StageId, Lesson[]>;
}

function buildYearCurriculum(
	year: BenchmarkYear,
	defaultState: StateId,
): YearCurriculum {
	const coreLessons: Lesson[] = [
		...getStage1Lessons(year, defaultState),
		...getStage2Lessons(year),
		...getStage3Lessons(year, defaultState),
		...getStage4Lessons(year, defaultState),
		...getStage5Lessons(year, defaultState),
		...getStage6Lessons(year),
	];
	const extraLessons: Lesson[] = [...getStage7Lessons(year, defaultState)];
	const lessons: Lesson[] = [...coreLessons, ...extraLessons];
	const lessonBySlug = new Map<string, Lesson>(lessons.map((l) => [l.slug, l]));
	const lessonsByStage = new Map<StageId, Lesson[]>(
		STAGES.map((s) => [s.id, lessons.filter((l) => l.stageId === s.id)]),
	);
	return { coreLessons, extraLessons, lessons, lessonBySlug, lessonsByStage };
}

const CURRICULUM_CACHE = new Map<string, YearCurriculum>();

export function getCurriculum(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): YearCurriculum {
	const key = `${year}:${defaultState}`;
	let cached = CURRICULUM_CACHE.get(key);
	if (!cached) {
		cached = buildYearCurriculum(year, defaultState);
		CURRICULUM_CACHE.set(key, cached);
	}
	return cached;
}

const DEFAULT_CURRICULUM = getCurriculum(2026);
export const CORE_LESSONS: Lesson[] = DEFAULT_CURRICULUM.coreLessons;
export const EXTRA_LESSONS: Lesson[] = DEFAULT_CURRICULUM.extraLessons;

export const STAGE_BY_ID = new Map<StageId, Stage>(
	STAGES.map((s) => [s.id, s]),
);
export const LESSON_BY_SLUG = DEFAULT_CURRICULUM.lessonBySlug;
export const LESSONS_BY_STAGE = DEFAULT_CURRICULUM.lessonsByStage;

export function isExtraLesson(lesson: Lesson): boolean {
	return STAGE_BY_ID.get(lesson.stageId)?.optional === true;
}

export function formatLessonTag(lesson: Lesson): string {
	return isExtraLesson(lesson)
		? `Extra #${lesson.number}`
		: `#${lesson.number}`;
}
