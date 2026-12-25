import { type BenchmarkYear, getBenchmarks } from "../finance/benchmarks.ts";
import { calcCompound, clamp, fmtSignedUSD, fmtUSD } from "../finance/math.ts";
import type { ScenarioChartSpec } from "./types.ts";

type HouseholdAnswer = "single" | "couple-dual" | "couple-single";
type IncomeAnswer =
	| "under-2500"
	| "2500-4000"
	| "4000-6000"
	| "6000-9000"
	| "9000-13000"
	| "over-13000";
type NeedsAnswer =
	"lean" | "balanced" | "stretched" | "heavy" | "overloaded" | "unsure";
type WantsAnswer = "minimal" | "moderate" | "elevated" | "high" | "unsure";
export type SpendLeakId =
	"housing" | "auto" | "dining" | "subscriptions" | "shopping" | "family";
type EmergencyAnswer =
	"none" | "starter" | "mid-checking" | "mid-hysa" | "strong";
type DebtAnswer =
	"none" | "low-apr" | "mid-apr" | "high-apr-small" | "high-apr-large";
type MatchAnswer = "full" | "partial" | "missing" | "none-or-unsure";
type GoalAnswer =
	| "breathing-room"
	| "crush-debt"
	| "safety-net"
	| "major-purchase"
	| "wealth-retire";

export interface CheckupAnswers {
	household: HouseholdAnswer | null;
	income: IncomeAnswer | null;
	needs: NeedsAnswer | null;
	wants: WantsAnswer | null;
	leaks: SpendLeakId[];
	emergency: EmergencyAnswer | null;
	debt: DebtAnswer | null;
	match: MatchAnswer | null;
	goal: GoalAnswer | null;
}

export const INITIAL_CHECKUP_ANSWERS: CheckupAnswers = {
	household: null,
	income: null,
	needs: null,
	wants: null,
	leaks: [],
	emergency: null,
	debt: null,
	match: null,
	goal: null,
};

export type CheckupStepId = keyof CheckupAnswers;

interface CheckupOption {
	id: string;
	label: string;
	description: string;
	badge?: string;
}

interface CheckupStep {
	id: CheckupStepId;
	chipLabel: string;
	title: string;
	subtitle: string;
	kind: "single" | "multi";
	maxSelect?: number;
	optional?: boolean;
}

export const CHECKUP_STEPS: readonly CheckupStep[] = [
	{
		id: "household",
		chipLabel: "Household",
		title: "What best describes your household?",
		subtitle:
			"Sets your emergency-runway benchmark (3 months for two incomes vs. 6 months on one) and IRS limits.",
		kind: "single",
	},
	{
		id: "income",
		chipLabel: "Take-Home",
		title: "Roughly how much hits your checking each month after taxes?",
		subtitle:
			"Pick the closest take-home range. We use this to scale the spending choices on the next steps.",
		kind: "single",
	},
	{
		id: "needs",
		chipLabel: "Fixed Needs",
		title: "About how much goes to essential fixed bills each month?",
		subtitle:
			"Include housing, utilities, groceries, insurance, transportation, and minimum debt payments.",
		kind: "single",
	},
	{
		id: "wants",
		chipLabel: "Wants",
		title: "About how much goes to flexible & discretionary spending?",
		subtitle:
			"Dining out, delivery, travel, entertainment, shopping, subscriptions, and hobbies.",
		kind: "single",
	},
	{
		id: "leaks",
		chipLabel: "Focus Areas",
		title: "Which spending areas feel tightest or hardest to control?",
		subtitle:
			"Pick up to 3 areas you want targeted ideas for, or skip this step.",
		kind: "multi",
		maxSelect: 3,
		optional: true,
	},
	{
		id: "emergency",
		chipLabel: "Cash Cushion",
		title: "How much emergency cash could you access within 1–2 days?",
		subtitle:
			"Count checking buffer and high-yield savings — not retirement accounts or credit cards.",
		kind: "single",
	},
	{
		id: "debt",
		chipLabel: "Debt",
		title: "Outside of a mortgage, where do your debts stand?",
		subtitle:
			"Interest rates drive the math: clearing a 20%+ card beats almost any safe investment.",
		kind: "single",
	},
	{
		id: "match",
		chipLabel: "401(k) Match",
		title: "Are you capturing any workplace 401(k) / 403(b) match?",
		subtitle:
			"Employer matching is an instant 50%–100% guaranteed return on those payroll dollars.",
		kind: "single",
	},
	{
		id: "goal",
		chipLabel: "Top Goal",
		title: "What matters most to you over the next 1–5 years?",
		subtitle:
			"We rank your dashboard suggestions around this priority alongside urgent cash-flow or debt math.",
		kind: "single",
	},
];

const INCOME_MIDPOINTS: Record<
	IncomeAnswer,
	{ midpoint: number; shortLabel: string }
> = {
	"under-2500": { midpoint: 2_000, shortLabel: "Under $2.5k" },
	"2500-4000": { midpoint: 3_250, shortLabel: "$2.5k–$4k" },
	"4000-6000": { midpoint: 5_000, shortLabel: "$4k–$6k" },
	"6000-9000": { midpoint: 7_500, shortLabel: "$6k–$9k" },
	"9000-13000": { midpoint: 11_000, shortLabel: "$9k–$13k" },
	"over-13000": { midpoint: 15_500, shortLabel: "Over $13k" },
};

const NEEDS_TIERS: Record<
	NeedsAnswer,
	{
		pct: number;
		minPct?: number;
		maxPct?: number;
		label: string;
		desc: string;
		score: number;
		status: string;
	}
> = {
	lean: {
		pct: 30,
		maxPct: 35,
		label: "Lean fixed base",
		desc: "Lots of built-in margin for saving, debt payoff, or life changes.",
		score: 20,
		status: "Strong",
	},
	balanced: {
		pct: 43,
		minPct: 35,
		maxPct: 50,
		label: "On-target essentials",
		desc: "Right inside the classic 50% ceiling for core bills.",
		score: 18,
		status: "On Target",
	},
	stretched: {
		pct: 58,
		minPct: 51,
		maxPct: 65,
		label: "Tight fixed bills",
		desc: "Manageable, though big rent or car payments leave less breathing room.",
		score: 11,
		status: "Tight",
	},
	heavy: {
		pct: 73,
		minPct: 66,
		maxPct: 80,
		label: "Heavy fixed load",
		desc: "Core bills crowd out flexibility and slow down emergency savings.",
		score: 5,
		status: "Heavy",
	},
	overloaded: {
		pct: 86,
		minPct: 80,
		label: "Overloaded essentials",
		desc: "Fixed commitments eat almost every dollar before flexible spending starts.",
		score: 1,
		status: "Action Needed",
	},
	unsure: {
		pct: 58,
		label: "Not sure yet",
		desc: "No problem — we'll use a cautious middle estimate and include a quick audit tip.",
		score: 10,
		status: "Needs Check",
	},
};

const WANTS_TIERS: Record<
	WantsAnswer,
	{
		pct: number;
		minPct?: number;
		maxPct?: number;
		label: string;
		desc: string;
		score: number;
		status: string;
	}
> = {
	minimal: {
		pct: 11,
		maxPct: 15,
		label: "Minimal discretionary",
		desc: "Very intentional flexible spending with high cash-flow discipline.",
		score: 20,
		status: "Strong",
	},
	moderate: {
		pct: 20,
		minPct: 15,
		maxPct: 25,
		label: "Balanced flexible spending",
		desc: "Leaves plenty of room to hit a 20%+ savings rate.",
		score: 18,
		status: "Healthy",
	},
	elevated: {
		pct: 30,
		minPct: 26,
		maxPct: 35,
		label: "Elevated wants",
		desc: "Comfortable lifestyle, but trimming a slice can supercharge goals.",
		score: 11,
		status: "Elevated",
	},
	high: {
		pct: 41,
		minPct: 35,
		label: "High discretionary",
		desc: "Likely squeezing savings or fueling card balances.",
		score: 4,
		status: "High",
	},
	unsure: {
		pct: 28,
		label: "Not sure yet",
		desc: "We'll use an illustrative 28% placeholder and flag where to look first.",
		score: 11,
		status: "Needs Check",
	},
};

const STATIC_STEP_OPTIONS: Partial<Record<CheckupStepId, CheckupOption[]>> = {
	household: [
		{
			id: "single",
			label: "Single / Solo",
			description:
				"Relying on one paycheck — target 6 months of core bills in reserve.",
		},
		{
			id: "couple-dual",
			label: "Couple (2 Incomes)",
			description:
				"Two paychecks sharing core costs — 3 months of bills covers typical risk.",
		},
		{
			id: "couple-single",
			label: "Couple / Family (1 Income)",
			description:
				"Multiple people on one paycheck — aim for a full 6-month safety net.",
		},
	],
	income: [
		{
			id: "under-2500",
			label: "Under $2,500 / mo",
			description: "Early career, student, or part-time take-home.",
		},
		{
			id: "2500-4000",
			label: "$2,500 – $4,000 / mo",
			description: "Roughly $38k – $60k gross annual pay.",
		},
		{
			id: "4000-6000",
			label: "$4,000 – $6,000 / mo",
			description: "Roughly $60k – $92k gross annual pay.",
		},
		{
			id: "6000-9000",
			label: "$6,000 – $9,000 / mo",
			description: "Roughly $92k – $140k gross household take-home.",
		},
		{
			id: "9000-13000",
			label: "$9,000 – $13,000 / mo",
			description: "Roughly $140k – $210k gross household take-home.",
		},
		{
			id: "over-13000",
			label: "Over $13,000 / mo",
			description: "Higher-earning household or dual professional incomes.",
		},
	],
	leaks: [
		{
			id: "housing",
			label: "Rent & Utilities",
			description: "Housing costs or utility bills eat too much of take-home.",
		},
		{
			id: "auto",
			label: "Car & Insurance",
			description: "Monthly payment, lease, fuel, or auto premiums feel heavy.",
		},
		{
			id: "dining",
			label: "Dining & Delivery",
			description: "Restaurants, coffee runs, and delivery fees creep up fast.",
		},
		{
			id: "subscriptions",
			label: "Subscriptions & Apps",
			description: "Recurring streaming, memberships, and forgotten charges.",
		},
		{
			id: "shopping",
			label: "Shopping & Upgrades",
			description: "Impulse buys, hobbies, or lifestyle creep after raises.",
		},
		{
			id: "family",
			label: "Childcare & Loans",
			description: "Daycare, family support, or student loan minimums.",
		},
	],
	emergency: [
		{
			id: "none",
			label: "Under $1,000",
			description:
				"One surprise car repair or copay risks landing on a credit card.",
		},
		{
			id: "starter",
			label: "$1,000 – $2,000",
			description: "Solid starter buffer against everyday surprises.",
		},
		{
			id: "mid-checking",
			label: "1–2 months (Checking)",
			description:
				"Have cash, though standard checking usually pays ~0.01% APY.",
		},
		{
			id: "mid-hysa",
			label: "1–2 months (HYSA)",
			description: "Earning 4%+ interest while building toward full target.",
		},
		{
			id: "strong",
			label: "3–6+ months (HYSA)",
			description:
				"Full liquid safety net parked in an FDIC-insured high-yield account.",
		},
	],
	debt: [
		{
			id: "none",
			label: "Debt-free (or mortgage only)",
			description: "Zero consumer, auto, or student debt balances.",
		},
		{
			id: "low-apr",
			label: "Low-APR only (< 6%)",
			description: "Older student or auto loans under 6% APR.",
		},
		{
			id: "mid-apr",
			label: "Moderate APR (6% – 10%)",
			description:
				"Auto loans, recent federal student loans, or personal loans.",
		},
		{
			id: "high-apr-small",
			label: "High-APR under $5,000",
			description: "Credit cards or BNPL balances at 15%+ APR.",
		},
		{
			id: "high-apr-large",
			label: "High-APR $5,000+",
			description: "Heavy 15%+ credit card or personal debt.",
		},
	],
	match: [
		{
			id: "full",
			label: "Getting full employer match",
			description: "Capturing 100% of free workplace retirement matching.",
		},
		{
			id: "partial",
			label: "Getting a partial match",
			description:
				"Contributing some, but still below the full match threshold.",
		},
		{
			id: "missing",
			label: "Have a match, not contributing",
			description: "Eligible for an employer match, currently at 0%.",
		},
		{
			id: "none-or-unsure",
			label: "No match / Not sure",
			description:
				"No workplace match offered, self-employed, or need to verify HR benefits.",
		},
	],
	goal: [
		{
			id: "breathing-room",
			label: "More monthly breathing room",
			description:
				"Ease cash-flow pressure and eliminate paycheck-to-paycheck stress.",
		},
		{
			id: "crush-debt",
			label: "Become debt-free faster",
			description: "Clear balances and reclaim monthly payments.",
		},
		{
			id: "safety-net",
			label: "Lock in a 3–6 mo safety net",
			description:
				"Build durable cash protection against layoffs or big bills.",
		},
		{
			id: "major-purchase",
			label: "Save for a home, car, or family goal",
			description: "Fund a 1–5 year milestone without over-borrowing.",
		},
		{
			id: "wealth-retire",
			label: "Grow investments & retire earlier",
			description: "Maximize tax-advantaged compounding and net worth.",
		},
	],
};

function roundTo50(value: number): number {
	return Math.max(50, Math.round(value / 50) * 50);
}

function formatScaledBadge(
	tier: { minPct?: number; maxPct?: number },
	incomeMidpoint: number,
): string | undefined {
	if (tier.minPct === undefined && tier.maxPct === undefined) return undefined;
	if (tier.minPct === undefined && tier.maxPct !== undefined) {
		return `Under ${tier.maxPct}% · Under ~${fmtUSD(roundTo50(incomeMidpoint * (tier.maxPct / 100)))}/mo`;
	}
	if (tier.minPct !== undefined && tier.maxPct === undefined) {
		return `Over ${tier.minPct}% · Over ~${fmtUSD(roundTo50(incomeMidpoint * (tier.minPct / 100)))}/mo`;
	}
	const lo = roundTo50(incomeMidpoint * (tier.minPct! / 100));
	const hi = roundTo50(incomeMidpoint * (tier.maxPct! / 100));
	return `${tier.minPct}%–${tier.maxPct}% · ~${fmtUSD(lo)}–${fmtUSD(hi)}/mo`;
}

/** Returns preset options for a step, dynamically scaling Needs & Wants dollar ranges to Step 2 income. */
export function getStepOptions(
	stepId: CheckupStepId,
	answers: CheckupAnswers,
): CheckupOption[] {
	const incomeMid = INCOME_MIDPOINTS[answers.income ?? "4000-6000"].midpoint;
	const scaledTiers =
		stepId === "needs" ? NEEDS_TIERS : stepId === "wants" ? WANTS_TIERS : null;

	if (scaledTiers) {
		return Object.entries(scaledTiers).map(([id, tier]) => ({
			id,
			label: tier.label,
			description: tier.desc,
			badge: formatScaledBadge(tier, incomeMid),
		}));
	}

	return STATIC_STEP_OPTIONS[stepId] ?? [];
}

/** Formats a concise label for click-to-edit answer summary chips on the dashboard. */
export function formatAnswerSummary(
	stepId: CheckupStepId,
	answers: CheckupAnswers,
): string {
	if (stepId === "leaks") {
		if (answers.leaks.length === 0) return "None selected";
		const opts = STATIC_STEP_OPTIONS.leaks ?? [];
		return answers.leaks
			.map((id) => opts.find((o) => o.id === id)?.label ?? id)
			.join(", ");
	}
	if (stepId === "income" && answers.income) {
		return INCOME_MIDPOINTS[answers.income].shortLabel;
	}
	const val = answers[stepId];
	if (!val) return "Not set";
	const opt = getStepOptions(stepId, answers).find((o) => o.id === val);
	if (stepId === "needs" || stepId === "wants") {
		return opt?.badge?.split(" · ")[0] ?? opt?.label ?? String(val);
	}
	return opt?.label ?? String(val);
}

type SuggestionCategory = "urgent" | "spending" | "planning";

interface CheckupSuggestion {
	id: string;
	category: SuggestionCategory;
	title: string;
	impactBadge: string;
	why: string;
	nextMove: string;
	lessonSlugs: string[];
	includeNextDollar?: boolean;
	priority: number;
	annualUpside: number;
	monthlyCashLift: number;
}

interface CheckupPillar {
	id: string;
	label: string;
	currentLabel: string;
	targetLabel: string;
	fillPct: number;
	tone: "good" | "caution" | "warn";
	status: string;
}

interface CheckupKpi {
	label: string;
	value: string;
	hint: string;
	tone: "good" | "caution" | "warn" | "neutral";
}

interface CheckupEvaluation {
	healthScore: number;
	verdictTone: "good" | "caution" | "warn";
	verdictTitle: string;
	verdictBody: string;
	hasPlaceholderEstimate: boolean;
	kpis: CheckupKpi[];
	pillars: CheckupPillar[];
	suggestions: CheckupSuggestion[];
	scoreGauge: ScenarioChartSpec;
	benchmarkBarChart: ScenarioChartSpec;
	cashFlowWaterfall: ScenarioChartSpec;
	spendMixDonut: ScenarioChartSpec;
	projectionChart: ScenarioChartSpec;
}

const LEAK_SUGGESTION_META: Record<
	SpendLeakId,
	{
		title: string;
		why: string;
		nextMove: string;
		lessonSlugs: string[];
		monthlyPct: number;
	}
> = {
	housing: {
		title: "Cap Housing & Utilities Pressure",
		why: "Rent, utilities, and household fixed costs are the hardest expenses to adjust mid-year and can quietly lock out savings.",
		nextMove:
			"Compare lease-renewal vs. roommate/move math before signing, and run an off-peak utility & insurance quote check.",
		lessonSlugs: ["moving-out-roommates", "rent-vs-buy-home"],
		monthlyPct: 0.05,
	},
	auto: {
		title: "Lower True 6-Year Vehicle & Insurance Drag",
		why: "Car payments, depreciation, and full-coverage premiums regularly become the #2 budget squeeze after housing.",
		nextMove:
			"Re-shop auto insurance with a higher deductible if you hold a starter emergency fund, and compare reliable used ownership vs. rolling loans/leases.",
		lessonSlugs: ["cars-lease-vs-buy", "auto-insurance"],
		monthlyPct: 0.04,
	},
	dining: {
		title: "Put a Weekly Guardrail on Dining & Delivery",
		why: "Delivery markups and frequent restaurant runs often cost 2×–3× grocery equivalents without feeling like a major purchase.",
		nextMove:
			"Give yourself a dedicated weekly guilt-free dining amount (separate card or sub-account) so takeout never crowds out savings.",
		lessonSlugs: ["budgeting-lifestyle-creep"],
		monthlyPct: 0.035,
	},
	subscriptions: {
		title: "Run a 15-Minute Subscription Reset",
		why: "Auto-renewing streaming bundles, apps, and memberships silently drain $75–$200+/mo in forgotten friction.",
		nextMove:
			"Export last month's card statement, cancel every unused recurring charge today, and rotate 1–2 streaming apps at a time.",
		lessonSlugs: ["budgeting-lifestyle-creep", "credit-cards-bnpl"],
		monthlyPct: 0.02,
	},
	shopping: {
		title: "Automate Savings First to Beat Lifestyle Creep",
		why: "Discretionary upgrades expand automatically to match whatever sits in checking — especially after a raise or bonus.",
		nextMove:
			"Route savings/investing automatically on payday and apply a 72-hour cooling-off rule on non-essential purchases over $75.",
		lessonSlugs: ["budgeting-lifestyle-creep", "simple-vs-compound-interest"],
		monthlyPct: 0.04,
	},
	family: {
		title: "Capture Childcare & Student Loan Tax Offsets",
		why: "Childcare and education debt strain monthly cash flow, yet pre-tax accounts and credits often soften the real net hit.",
		nextMove:
			"Check workplace Dependent Care FSA eligibility and run student-loan payoff vs. investing math at your actual interest rate.",
		lessonSlugs: ["having-kids-childcare-529", "college-roi-student-loans"],
		monthlyPct: 0.03,
	},
};

function getScoreTier(score: number): string {
	if (score >= 83) return "Thriving";
	if (score >= 65) return "Solid";
	if (score >= 45) return "Building";
	return "Needs Focus";
}

/** Evaluates guided checkup answers against active 2026/2027 benchmarks (strictly pure, zero storage). */
export function evaluateCheckup(
	answers: CheckupAnswers,
	year: BenchmarkYear = 2026,
): CheckupEvaluation {
	const benchmarks = getBenchmarks(year);
	const household = answers.household ?? "single";
	const incomeKey = answers.income ?? "4000-6000";
	const needsKey = answers.needs ?? "balanced";
	const wantsKey = answers.wants ?? "moderate";
	const emergencyKey = answers.emergency ?? "starter";
	const debtKey = answers.debt ?? "none";
	const matchKey = answers.match ?? "none-or-unsure";
	const goalKey = answers.goal ?? "safety-net";

	const monthlyIncome = INCOME_MIDPOINTS[incomeKey].midpoint;
	const needsTier = NEEDS_TIERS[needsKey];
	const wantsTier = WANTS_TIERS[wantsKey];
	const needsPct = needsTier.pct;
	const wantsPct = wantsTier.pct;
	const savingsPct = 100 - needsPct - wantsPct;

	const needsMonthly = Math.round((monthlyIncome * needsPct) / 100);
	const wantsMonthly = Math.round((monthlyIncome * wantsPct) / 100);
	const surplusMonthly = monthlyIncome - needsMonthly - wantsMonthly;
	const hasPlaceholderEstimate = needsKey === "unsure" || wantsKey === "unsure";

	const targetMonths = household === "couple-dual" ? 3 : 6;
	const targetEmergencyDollars = Math.max(1_000, needsMonthly * targetMonths);

	const emergencyMeta: Record<
		EmergencyAnswer,
		{
			score: number;
			monthsLabel: string;
			tone: "good" | "caution" | "warn";
			status: string;
		}
	> = {
		none: {
			score: 2,
			monthsLabel: "< 0.5 mo",
			tone: "warn",
			status: "Exposed",
		},
		starter: {
			score: 8,
			monthsLabel: `~${clamp(1_500 / Math.max(500, needsMonthly), 0.3, 1.2).toFixed(1)} mo`,
			tone: "caution",
			status: "Starter",
		},
		"mid-checking": {
			score: 11,
			monthsLabel: "~1.5 mo",
			tone: "caution",
			status: "Low Yield",
		},
		"mid-hysa": {
			score: 14,
			monthsLabel: "~1.5 mo",
			tone: "caution",
			status: "Building",
		},
		strong: {
			score: 20,
			monthsLabel: `${targetMonths}+ mo`,
			tone: "good",
			status: "On Target",
		},
	};
	const emerg = emergencyMeta[emergencyKey];

	const debtMeta: Record<
		DebtAnswer,
		{
			score: number;
			label: string;
			tone: "good" | "caution" | "warn";
			status: string;
		}
	> = {
		none: { score: 20, label: "Debt-free", tone: "good", status: "Strong" },
		"low-apr": {
			score: 17,
			label: "< 6% APR",
			tone: "good",
			status: "Manageable",
		},
		"mid-apr": {
			score: 12,
			label: "6%–10% APR",
			tone: "caution",
			status: "Moderate",
		},
		"high-apr-small": {
			score: 6,
			label: "15%+ (<$5k)",
			tone: "warn",
			status: "High APR",
		},
		"high-apr-large": {
			score: 2,
			label: "15%+ ($5k+)",
			tone: "warn",
			status: "Urgent",
		},
	};
	const debtInfo = debtMeta[debtKey];

	const matchBaseScore: Record<MatchAnswer, number> = {
		full: 12,
		"none-or-unsure": 10,
		partial: 5,
		missing: 1,
	};
	const savingsBonus =
		savingsPct >= 20
			? 8
			: savingsPct >= 12
				? 6
				: savingsPct >= 5
					? 4
					: savingsPct > 0
						? 2
						: 0;
	const matchScore = matchBaseScore[matchKey] + savingsBonus;
	const matchTone: "good" | "caution" | "warn" =
		matchKey === "missing" || savingsPct < 0
			? "warn"
			: matchKey === "partial" || savingsPct < 15
				? "caution"
				: "good";
	const matchStatus =
		matchKey === "full" && savingsPct >= 15
			? "Strong"
			: matchKey === "missing"
				? "Free Match Missed"
				: matchKey === "partial"
					? "Partial Match"
					: savingsPct < 10
						? "Low Savings"
						: "Solid";

	const deficitPenalty = surplusMonthly < 0 ? 12 : 0;
	const healthScore = clamp(
		needsTier.score +
			wantsTier.score +
			emerg.score +
			debtInfo.score +
			matchScore -
			deficitPenalty,
		0,
		100,
	);
	const scoreTier = getScoreTier(healthScore);

	// Generate candidate suggestions across spending & planning
	const candidates: CheckupSuggestion[] = [];
	const pushCandidate = (s: CheckupSuggestion) => candidates.push(s);

	if (surplusMonthly < 0) {
		const monthlyGap = Math.abs(surplusMonthly);
		const targetNeedsCut = Math.max(
			0,
			needsMonthly - Math.round(monthlyIncome * 0.55),
		);
		const targetWantsCut = Math.max(
			0,
			wantsMonthly - Math.round(monthlyIncome * 0.25),
		);
		pushCandidate({
			id: "fix-deficit",
			category: "urgent",
			title: `Close Your Estimated ~${fmtUSD(monthlyGap)}/mo Cash-Flow Deficit First`,
			impactBadge: `Reclaim ~${fmtUSD(monthlyGap)}/mo`,
			why: `Based on your selected ranges, fixed needs (${needsPct}%) plus wants (${wantsPct}%) exceed take-home by roughly ${fmtUSD(monthlyGap)}/mo, which drains savings or builds card balances.`,
			nextMove: `Trim discretionary wants by ~${fmtUSD(Math.max(100, targetWantsCut || monthlyGap))}/mo immediately and review ~${fmtUSD(targetNeedsCut)}/mo in fixed bills before renewals.`,
			lessonSlugs: ["budgeting-lifestyle-creep", "first-job-paycheck"],
			priority: 100,
			annualUpside: monthlyGap * 12,
			monthlyCashLift: monthlyGap,
		});
	}

	if (matchKey === "missing" || matchKey === "partial") {
		const matchCaptureRate = matchKey === "missing" ? 0.04 : 0.02;
		const estGrossMonthly = Math.round(monthlyIncome / 0.78);
		const estAnnualMatch =
			Math.round((estGrossMonthly * 12 * matchCaptureRate) / 50) * 50;
		const netPayImpact = Math.round((estAnnualMatch * 0.75) / 12);
		pushCandidate({
			id: "capture-match",
			category: "planning",
			title:
				matchKey === "missing"
					? "Claim Your Uncollected 401(k) Employer Match"
					: "Bump Payroll 401(k) Contribution to the Full Match Cap",
			impactBadge: `~${fmtUSD(estAnnualMatch)}/yr free match`,
			why: "An employer match delivers an immediate 50%–100% guaranteed return — outperforming paying down debt or investing in a brokerage.",
			nextMove: `Log into payroll today and raise your 401(k) percentage to the match ceiling (~${fmtUSD(netPayImpact)}/mo out of take-home after tax savings).`,
			lessonSlugs: ["401k-match-roth-ira", "first-job-paycheck"],
			includeNextDollar: true,
			priority: goalKey === "wealth-retire" ? 96 : 95,
			annualUpside: estAnnualMatch,
			monthlyCashLift: Math.round(estAnnualMatch / 12),
		});
	}

	if (debtKey === "high-apr-small" || debtKey === "high-apr-large") {
		const estDebtBal = debtKey === "high-apr-large" ? 9_000 : 2_800;
		const estAnnualInterest = Math.round(estDebtBal * 0.22);
		pushCandidate({
			id: "crush-high-apr",
			category: "planning",
			title: "Attack 15%+ APR Debt with the Avalanche Method",
			impactBadge: `Save ~${fmtUSD(estAnnualInterest)}/yr interest`,
			why: "Credit cards and BNPL stacks around 22% APR compound against you twice as fast as historical stock market returns.",
			nextMove:
				"Pay minimums on every account, automate zero new charges onto revolving cards, and throw every post-match surplus dollar at the highest-APR balance first.",
			lessonSlugs: ["debt-payoff-avalanche-snowball", "credit-cards-bnpl"],
			includeNextDollar: true,
			priority: goalKey === "crush-debt" ? 94 : 89,
			annualUpside: estAnnualInterest,
			monthlyCashLift: Math.round(estAnnualInterest / 12),
		});
	}

	if (emergencyKey === "none" || emergencyKey === "starter") {
		const starterStep = emergencyKey === "none";
		const targetMilestone = starterStep ? 1_500 : targetEmergencyDollars;
		pushCandidate({
			id: "build-emergency",
			category: "planning",
			title: starterStep
				? "Build a $1,000–$2,000 Starter Cash Buffer in an HYSA"
				: `Grow Your Reserve Toward ${targetMonths} Months (~${fmtUSD(targetEmergencyDollars)})`,
			impactBadge: `Target: ${fmtUSD(targetMilestone)}`,
			why: starterStep
				? "Without a starter buffer, a single car repair or medical bill forces you straight into 22%+ credit card debt."
				: `For a ${household === "couple-dual" ? "dual-income couple" : "single-income household"}, ${targetMonths} months of core bills protects you against layoffs or deductibles.`,
			nextMove:
				"Open a dedicated FDIC-insured HYSA (paying ~4%+ APY) separate from daily checking and automate a paycheck transfer.",
			lessonSlugs: [
				"debit-checking-emergency-fund",
				"government-assistance-taxes",
			],
			includeNextDollar: true,
			priority: starterStep ? 97 : goalKey === "safety-net" ? 84 : 74,
			annualUpside: Math.round(targetMilestone * 0.04),
			monthlyCashLift: 0,
		});
	} else if (emergencyKey === "mid-checking") {
		const estCheckingCash = Math.round(needsMonthly * 1.5);
		const missedInterest = Math.max(80, Math.round(estCheckingCash * 0.04));
		pushCandidate({
			id: "move-to-hysa",
			category: "planning",
			title: "Move 1–2 Months of Emergency Cash Out of 0.01% Checking",
			impactBadge: `~${fmtUSD(missedInterest)}/yr lost yield`,
			why: `Holding ~${fmtUSD(estCheckingCash)} in standard checking quietly forfeits ~4% risk-free annual interest — and blurs what's actually safe to spend.`,
			nextMove:
				"Keep ~1 month of bills in checking for autopay, sweep the rest into an HYSA today, and keep topping up toward your full reserve.",
			lessonSlugs: ["debit-checking-emergency-fund"],
			includeNextDollar: true,
			priority: goalKey === "safety-net" ? 83 : 73,
			annualUpside: missedInterest,
			monthlyCashLift: Math.round(missedInterest / 12),
		});
	}

	if (needsPct >= 58 && needsKey !== "unsure") {
		const excessNeeds = Math.max(
			150,
			needsMonthly - Math.round(monthlyIncome * 0.5),
		);
		const trimTarget = roundTo50(excessNeeds * 0.5);
		pushCandidate({
			id: "trim-fixed-needs",
			category: "spending",
			title: `Bring Fixed Needs Down Toward 50% (Currently ~${needsPct}%)`,
			impactBadge: `Target ~${fmtUSD(trimTarget)}/mo`,
			why: `Fixed bills around ${fmtUSD(needsMonthly)}/mo lock up ${needsPct}% of your paycheck before discretionary life or wealth goals even begin.`,
			nextMove:
				"Focus on the biggest levers: audit car payment + insurance deductibles, negotiate internet/phone bills, or review housing options before your next lease renewal.",
			lessonSlugs: [
				"moving-out-roommates",
				"cars-lease-vs-buy",
				"auto-insurance",
			],
			priority: goalKey === "breathing-room" ? 86 : 79,
			annualUpside: trimTarget * 12,
			monthlyCashLift: trimTarget,
		});
	}

	if (wantsPct >= 30 && wantsKey !== "unsure") {
		const trimWants = roundTo50(
			Math.max(100, wantsMonthly - Math.round(monthlyIncome * 0.22)),
		);
		pushCandidate({
			id: "trim-wants",
			category: "spending",
			title: `Right-Size Discretionary Spending (~${wantsPct}% of Take-Home)`,
			impactBadge: `Free up ~${fmtUSD(trimWants)}/mo`,
			why: `Trimming ~${fmtUSD(trimWants)}/mo of low-joy spending redirects ${fmtUSD(trimWants * 12)}/yr straight toward your goals without feeling deprived.`,
			nextMove:
				"Keep your favorite 1–2 splurges intentional, cancel dormant subscriptions, and move the freed amount out on payday automatically.",
			lessonSlugs: ["budgeting-lifestyle-creep"],
			priority: goalKey === "breathing-room" ? 85 : 78,
			annualUpside: trimWants * 12,
			monthlyCashLift: trimWants,
		});
	}

	if (hasPlaceholderEstimate) {
		const auditSave = roundTo50(monthlyIncome * 0.05);
		pushCandidate({
			id: "30-day-audit",
			category: "spending",
			title: "Run a 15-Minute Lookback on Last Month's Bank & Card Statements",
			impactBadge: "Spot 5%–10% leaks",
			why: 'Choosing "Not sure" on fixed or flexible spending is completely normal — most people underestimate recurring wants by $150–$400/mo until they check.',
			nextMove:
				"Tag last month's transactions into Needs vs. Wants once (no ongoing spreadsheet needed) to confirm your true monthly surplus.",
			lessonSlugs: ["budgeting-lifestyle-creep", "first-job-paycheck"],
			priority: 81,
			annualUpside: auditSave * 12,
			monthlyCashLift: auditSave,
		});
	}

	// Targeted spending suggestions for user-chosen Step 5 pressure areas
	for (const [idx, leakId] of answers.leaks.entries()) {
		const meta = LEAK_SUGGESTION_META[leakId];
		const estLift = roundTo50(monthlyIncome * meta.monthlyPct);
		pushCandidate({
			id: `leak-${leakId}`,
			category: "spending",
			title: meta.title,
			impactBadge: `Est. ~${fmtUSD(estLift)}/mo potential`,
			why: meta.why,
			nextMove: meta.nextMove,
			lessonSlugs: meta.lessonSlugs,
			priority: 76 - idx,
			annualUpside: estLift * 12,
			monthlyCashLift: estLift,
		});
	}

	if (debtKey === "mid-apr") {
		pushCandidate({
			id: "mid-apr-strategy",
			category: "planning",
			title: "Split Extra Cash Smartly vs. 6%–10% Moderate-APR Debt",
			impactBadge: "6%–10% guaranteed",
			why: "Paying extra on 7%–9% loans beats risk-free cash yields, though capturing your 401(k) match and tax-advantaged accounts often stays competitive.",
			nextMove:
				"Lock in your employer match and emergency fund first, then put extra dollars toward loans above ~7% APR.",
			lessonSlugs: [
				"debt-payoff-avalanche-snowball",
				"college-roi-student-loans",
			],
			priority: goalKey === "crush-debt" ? 80 : 62,
			annualUpside: 350,
			monthlyCashLift: 0,
		});
	}

	// Tax-advantaged investing & goal-specific planning plays
	const iraAnnual =
		household === "single"
			? benchmarks.retirement.ira
			: benchmarks.retirement.ira * 2;
	const hsaAnnual =
		household === "single"
			? benchmarks.hsa.selfLimit
			: benchmarks.hsa.familyLimit;
	const k401Cap = benchmarks.retirement.k401Employee;
	const foundationsStrong =
		(emergencyKey === "strong" || emergencyKey === "mid-hysa") &&
		debtKey !== "high-apr-small" &&
		debtKey !== "high-apr-large" &&
		surplusMonthly > 0;

	if (foundationsStrong || goalKey === "wealth-retire") {
		const annualCapRoom = Math.min(surplusMonthly * 12, hsaAnnual + iraAnnual);
		const estHsaUsed = Math.min(annualCapRoom, hsaAnnual);
		const estRothUsed = Math.max(0, annualCapRoom - estHsaUsed);
		// HSA saves ~29.65% upfront (22% fed + 7.65% FICA); Roth avoids ~1.1%/yr taxable drag rather than upfront deduction.
		const estTaxSavings = Math.round(estHsaUsed * 0.2965 + estRothUsed * 0.011);
		const solo401kCap = benchmarks.retirement.solo401kTotal;
		const noEmployerPlan = matchKey === "none-or-unsure";
		pushCandidate({
			id: "tax-advantaged-stack",
			category: "planning",
			title: `Put ${year} Tax-Advantaged Space First (Roth IRA ${fmtUSD(iraAnnual)} · HSA ${fmtUSD(hsaAnnual)})`,
			impactBadge: `${year} cap: ${fmtUSD(iraAnnual + hsaAnnual)}`,
			why: noEmployerPlan
				? `Before investing in a regular taxable brokerage, ${year} IRS limits let you shelter up to ${fmtUSD(iraAnnual)} in Roth IRAs, ${fmtUSD(hsaAnnual)} in an HSA (if HDHP-eligible), and—if you earn 1099/solo business income without an employer plan—up to ${fmtUSD(solo401kCap)} total in a Solo 401(k).`
				: `Before investing in a regular taxable brokerage, ${year} IRS limits let you shelter up to ${fmtUSD(iraAnnual)} in Roth IRAs, ${fmtUSD(hsaAnnual)} in an HSA (if HDHP-eligible), and ${fmtUSD(k401Cap)} per worker in a 401(k).`,
			nextMove: noEmployerPlan
				? "Automate monthly transfers into low-fee index funds inside Roth IRA / HSA (or a Solo 401(k) if you have self-employment profit) before overflow hits taxable accounts."
				: "Automate monthly transfers into low-fee index funds inside Roth IRA / HSA before overflow hits taxable accounts.",
			lessonSlugs: noEmployerPlan
				? [
						"401k-match-roth-ira",
						"health-insurance-hsa",
						"side-hustles-1099-taxes",
						"going-solo-starting-business",
						"investing-stocks-index-funds",
					]
				: [
						"401k-match-roth-ira",
						"health-insurance-hsa",
						"investing-stocks-index-funds",
					],
			includeNextDollar: true,
			priority: goalKey === "wealth-retire" ? 77 : 64,
			annualUpside: Math.max(100, estTaxSavings),
			monthlyCashLift: 0,
		});
	}

	if (goalKey === "major-purchase") {
		pushCandidate({
			id: "major-purchase-bucket",
			category: "planning",
			title: "Keep 1–5 Year Down Payment / Car Cash Out of Volatile Stocks",
			impactBadge: "Protect 1–5 yr goal",
			why: "Money needed within 5 years can drop 25%+ right before closing if parked in equities; keeping it in an HYSA or Treasury ladder locks in principal.",
			nextMove:
				"Separate your milestone fund in an HYSA, aim for 20% home down payment to skip PMI, and stress-test 5–7+ year ownership horizons.",
			lessonSlugs: [
				"rent-vs-buy-home",
				"mortgages-amortization",
				"cars-lease-vs-buy",
			],
			includeNextDollar: true,
			priority: 75,
			annualUpside: 400,
			monthlyCashLift: 0,
		});
	}

	const fallbackSuggestions: CheckupSuggestion[] = [
		{
			id: "check-fire-fees",
			category: "planning",
			title: "Audit Index Fund Fees & Model Your Savings-Rate Timeline",
			impactBadge: `Savings rate: ~${Math.max(0, savingsPct)}%`,
			why: "With core cash flow and safety nets intact, keeping fund expense ratios near 0.03%–0.10% and bumping your savings rate by 3%–5% shaves years off financial independence.",
			nextMove:
				"Check your 401(k) and IRA fund expense ratios and explore your Coast FIRE number in Minty's calculators.",
			lessonSlugs: ["investing-stocks-index-funds", "fire-savings-rate"],
			includeNextDollar: true,
			priority: 55,
			annualUpside: 500,
			monthlyCashLift: roundTo50(monthlyIncome * 0.03),
		},
		{
			id: "guard-lifestyle-creep",
			category: "spending",
			title: "Automate Raise Splits to Guard Against Future Lifestyle Creep",
			impactBadge: "Lock in your margin",
			why: "Even healthy budgets drift upward over time unless raises and bonuses are routed automatically before hitting checking.",
			nextMove:
				"Pre-commit 50%–75% of your next raise directly into savings or investments on payday.",
			lessonSlugs: ["budgeting-lifestyle-creep", "simple-vs-compound-interest"],
			priority: 50,
			annualUpside: roundTo50(monthlyIncome * 0.025) * 12,
			monthlyCashLift: roundTo50(monthlyIncome * 0.025),
		},
		{
			id: "verify-tax-strategy",
			category: "planning",
			title: `Verify ${year} W-2 Withholding & Marginal Tax Opportunities`,
			impactBadge: "Tax efficiency check",
			why: "Big tax refunds are interest-free loans to the IRS, while small pre-tax or credit tweaks keep more of every paycheck working year-round.",
			nextMove:
				"Check your last paystub withholding against your marginal bracket and confirm eligible credits or pre-tax accounts.",
			lessonSlugs: [
				"w2-withholding-tax-returns",
				"tax-brackets-and-states",
				"deductions-vs-credits",
			],
			priority: 45,
			annualUpside: 300,
			monthlyCashLift: 0,
		},
	];
	for (const fallback of fallbackSuggestions) {
		if (candidates.length >= 3) break;
		if (!candidates.some((c) => c.id === fallback.id)) {
			candidates.push(fallback);
		}
	}

	candidates.sort((a, b) => b.priority - a.priority);

	// Guarantee at least one Spending suggestion and one Planning suggestion appear in top 5 when available
	const top5 = candidates.slice(0, 5);
	if (top5.length === 5 && !top5.some((s) => s.category === "spending")) {
		const topSpending = candidates.find((s) => s.category === "spending");
		if (topSpending) {
			top5[4] = topSpending;
		}
	}
	if (top5.length === 5 && !top5.some((s) => s.category === "planning")) {
		const topPlanning = candidates.find((s) => s.category === "planning");
		if (topPlanning) {
			top5[4] = topPlanning;
		}
	}

	const spendLiftRaw = top5
		.filter((s) => s.category === "spending" || s.id === "fix-deficit")
		.reduce((sum, s) => sum + s.monthlyCashLift, 0);
	const cappedSpendLift = Math.min(
		roundTo50(monthlyIncome * 0.22),
		spendLiftRaw,
	);
	const planAnnualUpside = top5
		.filter((s) => s.category !== "spending" && s.id !== "fix-deficit")
		.reduce((sum, s) => sum + s.annualUpside, 0);
	const planMonthlyLift = top5
		.filter((s) => s.category !== "spending" && s.id !== "fix-deficit")
		.reduce((sum, s) => sum + s.monthlyCashLift, 0);

	const topAnnualUpside = cappedSpendLift * 12 + planAnnualUpside;
	const totalMonthlyLift = Math.max(
		roundTo50(monthlyIncome * 0.03),
		cappedSpendLift + planMonthlyLift,
	);

	// Verdict headline
	let verdictTone: "good" | "caution" | "warn" = "good";
	let verdictTitle = `Strong Trajectory — ${scoreTier} Financial Snapshot (${healthScore}/100)`;
	let verdictBody = `Your range choices point to ~${fmtUSD(Math.max(0, surplusMonthly))}/mo in positive cash flow (${Math.max(0, savingsPct)}% savings rate). Focus next on tax-advantaged efficiency and your top 1–5 year goal.`;

	if (surplusMonthly < 0 || debtKey === "high-apr-large" || healthScore < 45) {
		verdictTone = "warn";
		verdictTitle =
			surplusMonthly < 0
				? `Cash-Flow Pressure Detected — ~${fmtUSD(Math.abs(surplusMonthly))}/mo Estimated Gap`
				: `Urgent Foundation Wins Available (${healthScore}/100 · ${scoreTier})`;
		verdictBody =
			"Closing any monthly deficit, capturing free 401(k) match dollars, and wiping out 15%+ APR debt deliver immediate, guaranteed relief before adding complex investments.";
	} else if (
		healthScore < 75 ||
		matchKey === "missing" ||
		matchKey === "partial" ||
		needsPct >= 58 ||
		wantsPct >= 30
	) {
		verdictTone = "caution";
		verdictTitle = `Solid Base with High-Return Tweaks Ready (${healthScore}/100 · ${scoreTier})`;
		verdictBody =
			"A few targeted adjustments — like optimizing your cash yield, capturing every match dollar, or trimming one spending leak — can add thousands over the next few years.";
	}

	if (hasPlaceholderEstimate) {
		verdictBody +=
			' (Uses cautious placeholders where you selected "Not sure" — update anytime via the chips above.)';
	}

	const kpis: CheckupKpi[] = [
		{
			label: "Est. Monthly Take-Home",
			value: `~${fmtUSD(monthlyIncome)}`,
			hint: INCOME_MIDPOINTS[incomeKey].shortLabel,
			tone: "neutral",
		},
		{
			label: surplusMonthly >= 0 ? "Est. Monthly Surplus" : "Est. Monthly Gap",
			value: `${fmtSignedUSD(surplusMonthly)}/mo`,
			hint: `${savingsPct}% implied savings rate`,
			tone: surplusMonthly < 0 ? "warn" : savingsPct >= 18 ? "good" : "caution",
		},
		{
			label: "Emergency Runway",
			value: emerg.monthsLabel,
			hint: `Target: ${targetMonths} mo (~${fmtUSD(targetEmergencyDollars)})`,
			tone: emerg.tone,
		},
		{
			label: "Est. Annual Upside",
			value: `+${fmtUSD(Math.max(300, topAnnualUpside))}/yr`,
			hint: "Combined impact of top moves",
			tone: "good",
		},
	];

	const pillars: CheckupPillar[] = [
		{
			id: "needs",
			label: "Fixed Needs",
			currentLabel: `~${needsPct}% (${fmtUSD(needsMonthly)}/mo)`,
			targetLabel: "≤50% target",
			fillPct: clamp((needsTier.score / 20) * 100, 8, 100),
			tone:
				needsTier.score >= 16
					? "good"
					: needsTier.score >= 10
						? "caution"
						: "warn",
			status: needsTier.status,
		},
		{
			id: "wants",
			label: "Discretionary Wants",
			currentLabel: `~${wantsPct}% (${fmtUSD(wantsMonthly)}/mo)`,
			targetLabel: "≤30% target",
			fillPct: clamp((wantsTier.score / 20) * 100, 8, 100),
			tone:
				wantsTier.score >= 16
					? "good"
					: wantsTier.score >= 10
						? "caution"
						: "warn",
			status: wantsTier.status,
		},
		{
			id: "emergency",
			label: "Emergency Cushion",
			currentLabel: `${emerg.monthsLabel}`,
			targetLabel: `${targetMonths} mo in HYSA`,
			fillPct: clamp((emerg.score / 20) * 100, 8, 100),
			tone: emerg.tone,
			status: emerg.status,
		},
		{
			id: "debt",
			label: "Debt Health",
			currentLabel: debtInfo.label,
			targetLabel: "0% high-APR debt",
			fillPct: clamp((debtInfo.score / 20) * 100, 8, 100),
			tone: debtInfo.tone,
			status: debtInfo.status,
		},
		{
			id: "match",
			label: "401(k) Match & Saving",
			currentLabel: `${Math.max(0, savingsPct)}% saved`,
			targetLabel: "Full match + 15%–20%",
			fillPct: clamp((matchScore / 20) * 100, 8, 100),
			tone: matchTone,
			status: matchStatus,
		},
	];

	const scoreGauge: ScenarioChartSpec = {
		kind: "gauge",
		title: "Financial Health Score",
		subtitle:
			"Equal-weight snapshot across bills, wants, cash cushion, debt, and savings",
		value: healthScore,
		min: 0,
		max: 100,
		valueLabel: `${healthScore} / 100`,
		subLabel: scoreTier,
		zones: [
			{ upTo: 44, label: "Needs Focus", color: "#dc2626" },
			{ upTo: 64, label: "Building", color: "#d97706" },
			{ upTo: 82, label: "Solid", color: "#0284c7" },
			{ upTo: 100, label: "Thriving", color: "#0f766e" },
		],
	};

	const benchmarkBarChart: ScenarioChartSpec = {
		kind: "bar",
		title: "Your Cash-Flow Split vs. 50/30/20 Benchmark",
		subtitle: "Share of estimated monthly take-home pay",
		unit: "%",
		items: [
			{
				label: "Fixed Needs",
				values: [
					{ name: "Your Estimate", value: needsPct, color: "#0f766e" },
					{ name: "50/30/20 Target", value: 50, color: "#94a3b8" },
				],
			},
			{
				label: "Wants",
				values: [
					{ name: "Your Estimate", value: wantsPct, color: "#0f766e" },
					{ name: "50/30/20 Target", value: 30, color: "#94a3b8" },
				],
			},
			{
				label: "Saving / Surplus",
				values: [
					{
						name: "Your Estimate",
						value: savingsPct,
						color: savingsPct < 0 ? "#dc2626" : "#0f766e",
					},
					{ name: "50/30/20 Target", value: 20, color: "#94a3b8" },
				],
			},
		],
	};

	const cashFlowWaterfall: ScenarioChartSpec = {
		kind: "waterfall",
		title: "Estimated Monthly Cash-Flow Bridge",
		subtitle:
			"How your monthly paycheck flows from take-home to leftover surplus or gap",
		unit: "$",
		steps: [
			{
				label: "Take-Home",
				value: monthlyIncome,
				isTotal: true,
				color: "#0f766e",
			},
			{
				label: "Fixed Needs",
				value: -needsMonthly,
				color: needsPct > 55 ? "#d97706" : "#0284c7",
			},
			{
				label: "Wants",
				value: -wantsMonthly,
				color: wantsPct > 30 ? "#d97706" : "#64748b",
			},
			{
				label: surplusMonthly >= 0 ? "Monthly Surplus" : "Monthly Gap",
				value: surplusMonthly,
				isTotal: true,
				color: surplusMonthly >= 0 ? "#10b981" : "#dc2626",
			},
		],
	};

	const spendMixItems = [
		{ label: "Fixed Needs", value: needsMonthly, color: "#0284c7" },
		{ label: "Discretionary Wants", value: wantsMonthly, color: "#d97706" },
	];
	if (surplusMonthly > 0) {
		spendMixItems.push({
			label: "Monthly Saving",
			value: surplusMonthly,
			color: "#0f766e",
		});
	}
	const spendMixDonut: ScenarioChartSpec = {
		kind: "breakdown",
		title: "Monthly Outgoings & Saving Mix",
		subtitle:
			surplusMonthly >= 0
				? `How ~${fmtUSD(monthlyIncome)}/mo splits across bills, wants, and saving`
				: `Bills + wants exceed take-home by ~${fmtUSD(Math.abs(surplusMonthly))}/mo`,
		totalLabel: fmtUSD(
			surplusMonthly >= 0 ? monthlyIncome : needsMonthly + wantsMonthly,
		),
		unit: "$",
		items: spendMixItems,
	};

	const currentMonthlySave = Math.max(0, surplusMonthly);
	const improvedMonthlySave =
		surplusMonthly < 0
			? Math.max(
					roundTo50(monthlyIncome * 0.05),
					surplusMonthly + totalMonthlyLift,
				)
			: currentMonthlySave + totalMonthlyLift;

	const baselineCompound = calcCompound({
		principal: 0,
		monthly: currentMonthlySave,
		annualRate: 0.07,
		years: 10,
	});
	const improvedCompound = calcCompound({
		principal: 0,
		monthly: improvedMonthlySave,
		annualRate: 0.07,
		years: 10,
	});

	const projectionChart: ScenarioChartSpec = {
		kind: "line",
		title: "10-Year Potential Wealth Impact",
		subtitle:
			surplusMonthly < 0
				? `Illustrative 7%/yr compounding: ~${fmtUSD(currentMonthlySave)}/mo saved today vs. ~${fmtUSD(improvedMonthlySave)}/mo after closing your monthly gap`
				: `Illustrative 7%/yr compounding: ~${fmtUSD(currentMonthlySave)}/mo current path vs. ~${fmtUSD(improvedMonthlySave)}/mo (+${fmtUSD(improvedMonthlySave - currentMonthlySave)}/mo from suggested moves)`,
		xLabel: "Year",
		yFormat: "$",
		highlightSpread: true,
		series: [
			{
				name: "With Suggested Moves",
				color: "#0f766e",
				points: improvedCompound.series.map((pt) => ({
					x: pt.year,
					y: Math.round(pt.balance),
				})),
			},
			{
				name: "Current Path",
				color: "#64748b",
				points: baselineCompound.series.map((pt) => ({
					x: pt.year,
					y: Math.round(pt.balance),
				})),
			},
		],
	};

	return {
		healthScore,
		verdictTone,
		verdictTitle,
		verdictBody,
		hasPlaceholderEstimate,
		kpis,
		pillars,
		suggestions: top5,
		scoreGauge,
		benchmarkBarChart,
		cashFlowWaterfall,
		spendMixDonut,
		projectionChart,
	};
}
