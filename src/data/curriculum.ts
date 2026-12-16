import { STAGE_1_LESSONS } from "./stages/stage1.ts";
import { STAGE_2_LESSONS } from "./stages/stage2.ts";
import { STAGE_3_LESSONS } from "./stages/stage3.ts";
import { STAGE_4_LESSONS } from "./stages/stage4.ts";
import { STAGE_5_LESSONS } from "./stages/stage5.ts";
import { STAGE_6_LESSONS } from "./stages/stage6.ts";
import type { Lesson, Stage, StageId } from "./types.ts";

export const STAGES: Stage[] = [
	{
		id: "stage-1",
		number: 1,
		title: "First Job & Everyday Money",
		ageRange: "Ages 16–23",
		summary: "Read your first paycheck, stash emergency cash wisely, and handle moving out.",
	},
	{
		id: "stage-2",
		number: 2,
		title: "Interest, Credit & College",
		ageRange: "Ages 18–24",
		summary: "Put compounding on your side, avoid APR/BNPL traps, build credit, and price degrees wisely.",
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
		title: "Investing & Retirement",
		ageRange: "Ages 22–30",
		summary: "Capture free 401(k) matches, compare Roth vs. Traditional, and let time + low fees compound.",
	},
	{
		id: "stage-5",
		number: 5,
		title: "Big Purchases: Cars, Insurance & Homes",
		ageRange: "Ages 24–35",
		summary: "See the real 6-year cost of cars, avoid insurance gaps, and run honest rent-vs-buy math.",
	},
	{
		id: "stage-6",
		number: 6,
		title: "High-Risk & Speculation",
		ageRange: "Anytime",
		summary: "Use strict position sizing so speculative crypto bets never threaten your core plan.",
	},
];

export const LESSONS: Lesson[] = [
	...STAGE_1_LESSONS,
	...STAGE_2_LESSONS,
	...STAGE_3_LESSONS,
	...STAGE_4_LESSONS,
	...STAGE_5_LESSONS,
	...STAGE_6_LESSONS,
];

export const STAGE_BY_ID = new Map<StageId, Stage>(STAGES.map((s) => [s.id, s]));
export const LESSON_BY_SLUG = new Map<string, Lesson>(LESSONS.map((l) => [l.slug, l]));
export const LESSONS_BY_STAGE = new Map<StageId, Lesson[]>(
	STAGES.map((s) => [s.id, LESSONS.filter((l) => l.stageId === s.id)]),
);
