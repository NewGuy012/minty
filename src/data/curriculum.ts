import type { BenchmarkYear, StateId } from "../finance/benchmarks.ts";
import { getStage1Lessons } from "./stages/stage1.ts";
import { getStage2Lessons } from "./stages/stage2.ts";
import { getStage3Lessons } from "./stages/stage3.ts";
import { getStage4Lessons } from "./stages/stage4.ts";
import { getStage5Lessons } from "./stages/stage5.ts";
import { STAGE_6_LESSONS } from "./stages/stage6.ts";
import { getStage7Lessons } from "./stages/stage7.ts";
import type { Lesson, Stage, StageId } from "./types.ts";

export const STAGES: Stage[] = [
	{
		id: "stage-1",
		number: 1,
		title: "First Job & Everyday Money",
		ageRange: "Ages 16–23",
		summary: "Read your first paycheck, stash emergency cash, handle moving out, and beat lifestyle creep.",
	},
	{
		id: "stage-2",
		number: 2,
		title: "Interest, Credit & College",
		ageRange: "Ages 18–24",
		summary: "Put compounding on your side, avoid APR traps, build credit, price college, and crush multi-debt.",
	},
	{
		id: "stage-3",
		number: 3,
		title: "Taxes & Public Support",
		ageRange: "Ages 18–26",
		summary: "Understand W-2 withholding, tax brackets, credits vs. deductions, and how safety nets work.",
	},
	{
		id: "stage-4",
		number: 4,
		title: "Big Purchases: Cars, Insurance & Homes",
		ageRange: "Ages 22–32",
		summary: "See the real 6-year cost of cars, avoid insurance gaps, and run honest rent-vs-buy math.",
	},
	{
		id: "stage-5",
		number: 5,
		title: "Investing & Retirement",
		ageRange: "Ages 24–35",
		summary: "Capture free 401(k) matches, compare Roth vs. Traditional, and let time + low fees compound.",
	},
	{
		id: "stage-6",
		number: 6,
		title: "High-Risk & Speculation",
		ageRange: "Anytime",
		summary: "Use strict position sizing so speculative crypto bets never threaten your core plan.",
	},
	{
		id: "stage-7",
		number: 7,
		title: "Advanced & Extracurricular",
		ageRange: "Optional · Anytime",
		optional: true,
		summary: "Deep dives on HSAs, capital gains, RSUs, joint taxes, childcare/529s, and early retirement math.",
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

export const CORE_STAGES: Stage[] = STAGES.filter((s) => !s.optional && !s.special);
export const EXTRA_STAGE: Stage | undefined = STAGES.find((s) => s.optional);
export const SPECIAL_STAGE: Stage | undefined = STAGES.find((s) => s.special);

interface YearCurriculum {
	year: BenchmarkYear;
	defaultState: StateId;
	coreLessons: Lesson[];
	extraLessons: Lesson[];
	lessons: Lesson[];
	lessonBySlug: Map<string, Lesson>;
	lessonsByStage: Map<StageId, Lesson[]>;
}

function buildYearCurriculum(year: BenchmarkYear, defaultState: StateId): YearCurriculum {
	const coreLessons: Lesson[] = [
		...getStage1Lessons(year, defaultState),
		...getStage2Lessons(year),
		...getStage3Lessons(year, defaultState),
		...getStage4Lessons(defaultState),
		...getStage5Lessons(year, defaultState),
		...STAGE_6_LESSONS,
	];
	const extraLessons: Lesson[] = [...getStage7Lessons(year, defaultState)];
	const lessons: Lesson[] = [...coreLessons, ...extraLessons];
	const lessonBySlug = new Map<string, Lesson>(lessons.map((l) => [l.slug, l]));
	const lessonsByStage = new Map<StageId, Lesson[]>(
		STAGES.map((s) => [s.id, lessons.filter((l) => l.stageId === s.id)]),
	);
	return { year, defaultState, coreLessons, extraLessons, lessons, lessonBySlug, lessonsByStage };
}

const CURRICULUM_CACHE = new Map<string, YearCurriculum>();

export function getCurriculum(year: BenchmarkYear = 2026, defaultState: StateId = "ca"): YearCurriculum {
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
export const LESSONS: Lesson[] = DEFAULT_CURRICULUM.lessons;

export const STAGE_BY_ID = new Map<StageId, Stage>(STAGES.map((s) => [s.id, s]));
export const LESSON_BY_SLUG = DEFAULT_CURRICULUM.lessonBySlug;
export const LESSONS_BY_STAGE = DEFAULT_CURRICULUM.lessonsByStage;

export function isExtraLesson(lesson: Lesson): boolean {
	return STAGE_BY_ID.get(lesson.stageId)?.optional === true;
}

export function formatLessonTag(lesson: Lesson): string {
	return isExtraLesson(lesson) ? `Extra #${lesson.number}` : `#${lesson.number}`;
}
