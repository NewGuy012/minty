import { type BenchmarkYear, getBenchmarks } from "../finance/benchmarks.ts";
import { fmtUSD } from "../finance/math.ts";

interface NextDollarStep {
	id: string;
	number: number;
	title: string;
	targetSummary: string;
	rule: string;
	singleTip: string;
	coupleTip: string;
	lessonSlugs: readonly string[];
}

function buildNextDollarSteps(year: BenchmarkYear): readonly NextDollarStep[] {
	const b = getBenchmarks(year);
	const selfHsa = fmtUSD(b.hsa.selfLimit);
	const famHsa = fmtUSD(b.hsa.familyLimit);
	const iraCap = fmtUSD(b.retirement.ira);
	const selfHsaMo = fmtUSD(Math.round(b.hsa.selfLimit / 12));
	const iraMo = fmtUSD(Math.round(b.retirement.ira / 12));
	const coupleTaxAdvTotal = fmtUSD(b.hsa.familyLimit + b.retirement.ira * 2);
	const dcfsaCap = fmtUSD(b.familyTax.dcfsaLimit);
	const ctcMax = fmtUSD(b.familyTax.ctcMax);
	const k401Cap = fmtUSD(b.retirement.k401Employee);
	const soloCap = fmtUSD(b.retirement.solo401kTotal);
	const rothPhaseSingle = fmtUSD(b.retirement.rothPhaseoutSingleStart);
	const rothPhaseMfj = fmtUSD(b.retirement.rothPhaseoutMfjStart);

	return [
		{
			id: "checking-buffer",
			number: 1,
			title: "Checking Buffer & Core Monthly Budget",
			targetSummary:
				"~1 month of core bills in checking and fixed needs near 50% of take-home",
			rule: "Keep a buffer in checking so autopay never triggers $35 overdraft fees, and keep housing and utilities affordable.",
			singleTip:
				"Turn off debit 'courtesy overdraft' and set up sinking funds so one irregular bill doesn't hit a credit card.",
			coupleTip:
				"Fund a shared bills account proportionally by income ('Yours / Mine / Ours') so neither partner drains checking.",
			lessonSlugs: [
				"first-job-paycheck",
				"debit-checking-emergency-fund",
				"budgeting-lifestyle-creep",
			],
		},
		{
			id: "starter-emergency",
			number: 2,
			title: "Starter Emergency Fund ($1,000–$2,000 in HYSA)",
			targetSummary:
				"Move starter cash from 0.01% checking to an FDIC-insured 4%+ HYSA",
			rule: "A starter cushion stops a $1,200 car repair or medical copay from landing on a 24% APR card.",
			singleTip:
				"Keep $1,000–$2,000 separate from checking—1–2 day ACH access without daily spending temptation.",
			coupleTip:
				"Hold $2,000–$3,000 in a joint HYSA right away for shared deductibles or sudden travel.",
			lessonSlugs: ["debit-checking-emergency-fund", "auto-insurance"],
		},
		{
			id: "employer-match",
			number: 3,
			title: "Capture 100% of Employer 401(k) Match",
			targetSummary: "Contribute at least up to your full workplace match",
			rule: "An employer 401(k) match pays an instant 50%–100% guaranteed return—beating even 24% credit card payoff.",
			singleTip:
				"Set payroll to your full match cap (typically 3%–6%) and check that funds are invested in a low-fee index or target-date fund.",
			coupleTip:
				"Check both spouses' plans. Max the higher match (say 6%) before putting extra dollars into a 0%-match plan.",
			lessonSlugs: ["401k-match-roth-ira", "first-job-paycheck"],
		},
		{
			id: "high-apr-debt",
			number: 4,
			title: "Crush High-APR Debt (8%+ Interest)",
			targetSummary:
				"Pay off credit cards, BNPL balances, and high-APR personal or private loans",
			rule: "Clearing a 24% card earns a guaranteed 24% return. Pay all minimums, then attack the highest APR first (Debt Avalanche).",
			singleTip:
				"Roll every freed minimum straight into the next highest-APR balance, and finish 0% deferred-interest promos 1 month early.",
			coupleTip:
				"Pool household cash flow to wipe out whichever partner's debt carries the highest APR first, regardless of whose name is on it.",
			lessonSlugs: ["credit-cards-bnpl", "debt-payoff-avalanche-snowball"],
		},
		{
			id: "full-emergency",
			number: 5,
			title: "Complete 3–6 Month HYSA Emergency Reserve",
			targetSummary:
				"3 months of core bills (two incomes) or 6 months (one income or variable pay)",
			rule: "State unemployment replaces only ~40%–55% of pay up to weekly caps. Your HYSA bridges layoffs and high deductibles smoothly.",
			singleTip:
				"Single earners rely on one paycheck, so target 5–6+ months of bare-bones rent, food, insurance, and minimums. Save 6–12 months before quitting a W-2 to go solo.",
			coupleTip:
				"Two stable, uncorrelated paychecks can hold 3–4 months of core bills. Step up toward 6 months if planning a baby or shifting to one income.",
			lessonSlugs: [
				"debit-checking-emergency-fund",
				"government-assistance-taxes",
				"moving-out-roommates",
				"going-solo-starting-business",
			],
		},
		{
			id: "tax-advantaged",
			number: 6,
			title: `Max HSA & Roth IRA Under ${year} IRS Caps`,
			targetSummary: `${year} HSA (${selfHsa} self / ${famHsa} family) + Roth IRA (${iraCap} per person)`,
			rule: "An HSA (if HDHP-enrolled) gives triple tax-free growth and a Roth IRA compounds tax-free for decades. In the 32%+ federal bracket, weigh pre-tax 401(k) deferrals ahead of Roth IRA.",
			singleTip: `In ${year}, maxing a ${selfHsa} self HSA (~${selfHsaMo}/mo including employer seed; skip if not HDHP-eligible) plus a ${iraCap} Roth IRA (~${iraMo}/mo) shelters ${year === 2027 ? "$1,000/mo" : "nearly $1,000/mo"}. Above ${rothPhaseSingle} MAGI, use Backdoor Roth.`,
			coupleTip: `On a family HDHP, shelter ${famHsa} in an HSA plus two ${iraCap} Roth IRAs (${coupleTaxAdvTotal}/yr total). Skip the HSA on a PPO, use a spousal IRA if one partner pauses work, and use Backdoor Roth above ${rothPhaseMfj} MAGI.`,
			lessonSlugs: ["health-insurance-hsa", "401k-match-roth-ira"],
		},
		{
			id: "near-term-goals",
			number: 7,
			title: "Fund Near-Term Milestones & Moderate Debt (5%–7%)",
			targetSummary:
				"Home down payment (20% skips PMI), used-car fund, or 529 college plan",
			rule: "Keep money needed within 1–5 years safe in an HYSA, never in stocks. Weigh 5%–7% debt payoff against long-term investing.",
			singleTip:
				"Skip 72-month car loans. Keep saving half an old payment in cash so your next car needs little or no financing.",
			coupleTip: `Stress-test a 5–7+ year stay before buying a home, claim ${year} ${dcfsaCap} DCFSA + ${ctcMax} CTC if expecting kids, and start modest 529 gifts.`,
			lessonSlugs: [
				"cars-lease-vs-buy",
				"rent-vs-buy-home",
				"mortgages-amortization",
				"having-kids-childcare-529",
			],
		},
		{
			id: "wealth-acceleration",
			number: 8,
			title: "Max 401(k), Taxable Index & Up to 5% Speculation",
			targetSummary: `Fill ${year} 401(k) (${k401Cap} cap; ${soloCap} Solo 401(k) if self-employed), low-fee taxable ETFs, and FIRE math`,
			rule: "Once cash cushions, high-APR debt, and IRA/HSA caps are covered, direct surplus into low-fee index funds and diversify RSU vests.",
			singleTip:
				"Sell RSUs at vest to cut concentration risk, hold taxable ETFs over 1 year for 0%–15% LTCG rates, and cap crypto at 0%–5%.",
			coupleTip:
				"Review combined MFJ brackets, coordinate tax-loss harvesting across household accounts, and track your shared Coast FIRE milestone.",
			lessonSlugs: [
				"investing-stocks-index-funds",
				"capital-gains-taxable-brokerage",
				"equity-comp-rsus-options",
				"side-hustles-1099-taxes",
				"going-solo-starting-business",
				"fire-savings-rate",
				"crypto-speculation",
			],
		},
	];
}

const NEXT_DOLLAR_2026 = buildNextDollarSteps(2026);
const NEXT_DOLLAR_2027 = buildNextDollarSteps(2027);

export function getNextDollarSteps(
	year: BenchmarkYear = 2026,
): readonly NextDollarStep[] {
	return year === 2027 ? NEXT_DOLLAR_2027 : NEXT_DOLLAR_2026;
}

export const NEXT_DOLLAR_STEPS: readonly NextDollarStep[] =
	getNextDollarSteps(2026);
export const NEXT_DOLLAR_STEP_IDS = new Set<string>(
	NEXT_DOLLAR_STEPS.map((s) => s.id),
);
