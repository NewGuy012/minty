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
				"~1 month of core bills in checking + fixed needs near 50% of net pay",
			rule: "Keep enough buffer in checking so autopay never triggers $35 overdraft fees, and keep fixed housing + utilities sustainable.",
			singleTip:
				"Turn off debit 'courtesy overdraft' and automate rent, groceries, and sinking funds so one irregular bill doesn't hit a card.",
			coupleTip:
				"Set up a shared bills account funded proportionally by income ('Yours / Mine / Ours') so neither partner drains checking.",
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
				"Move starter cash out of 0.01% checking into an FDIC-insured 4%+ HYSA",
			rule: "A starter cash cushion stops a $1,200 car repair or medical copay from landing on a 24% APR credit card.",
			singleTip:
				"Keep at least $1,000–$2,000 separate from checking—fast 1–2 day ACH access without daily spending temptation.",
			coupleTip:
				"Hold at least $2,000–$3,000 liquid in a joint HYSA right away to cover shared auto deductibles or sudden travel.",
			lessonSlugs: ["debit-checking-emergency-fund", "auto-insurance"],
		},
		{
			id: "employer-match",
			number: 3,
			title: "Capture 100% of Employer 401(k) Match",
			targetSummary:
				"Contribute at least up to your full workplace match percentage",
			rule: "An employer 401(k) match is an immediate 50%–100% guaranteed return—outperforming even paying off 24% credit card debt.",
			singleTip:
				"Confirm payroll is set to your full match cap (typically 3%–6%) and verify contributions are invested in a low-fee index or target-date fund.",
			coupleTip:
				"Check BOTH spouses' employer plans—one partner's higher match (say 6%) should be maxed before putting extra cash into a partner's 0%-match plan.",
			lessonSlugs: ["401k-match-roth-ira", "first-job-paycheck"],
		},
		{
			id: "high-apr-debt",
			number: 4,
			title: "Crush High-APR Debt (8%+ Interest)",
			targetSummary:
				"Wipe out credit cards, BNPL stacks, and high-APR personal/private loans",
			rule: "Paying off a 24% card earns a guaranteed, risk-free 24% return—use the Debt Avalanche (highest APR first) after paying minimums.",
			singleTip:
				"Roll every freed minimum payment straight into the next highest-APR balance and clear any 0% deferred-interest promo 1 month early.",
			coupleTip:
				"Coordinate household cash flow to wipe out whichever partner's debt carries the highest APR first, regardless of whose name is on the statement.",
			lessonSlugs: ["credit-cards-bnpl", "debt-payoff-avalanche-snowball"],
		},
		{
			id: "full-emergency",
			number: 5,
			title: "Complete 3–6 Month HYSA Emergency Reserve",
			targetSummary:
				"3 months core bills (dual-income) or 6 months (single-income / variable pay)",
			rule: "State unemployment replaces only ~40%–55% of pay up to weekly caps—your HYSA bridges layoffs and high deductibles smoothly.",
			singleTip:
				"Single earners or solo founders face 100% household income concentration—aim for 5–6+ months of bare-bones rent, food, insurance, and minimums (6–12 months before quitting a W-2).",
			coupleTip:
				"Two stable uncorrelated paychecks can hold 3–4 months of core bills; step up toward 6 months if planning a baby or living on one income.",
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
			rule: "Triple-tax-free HSA investing (if enrolled in an HDHP) and tax-free Roth compounding shield decades of growth; in the 32%+ federal bracket, weigh pre-tax 401(k) deferrals ahead of Roth IRA.",
			singleTip: `In ${year}, maxing a ${selfHsa} self HSA (~${selfHsaMo}/mo incl. seed; skip if not HDHP-eligible) + ${iraCap} Roth IRA (~${iraMo}/mo) shelters ${year === 2027 ? "$1,000/mo" : "nearly $1,000/mo"}—above ${rothPhaseSingle} MAGI, use Backdoor Roth.`,
			coupleTip: `On a family HDHP, shelter ${famHsa} HSA + two ${iraCap} Roth IRAs (${coupleTaxAdvTotal}/yr total; skip HSA if PPO-covered, use spousal IRA if one spouse pauses work, and Backdoor Roth above ${rothPhaseMfj} MAGI).`,
			lessonSlugs: ["health-insurance-hsa", "401k-match-roth-ira"],
		},
		{
			id: "near-term-goals",
			number: 7,
			title: "Fund Near-Term Milestones & Moderate Debt (5%–7%)",
			targetSummary:
				"Home down payment (20% to skip PMI), reliable used car fund, or 529 college plan",
			rule: "Keep cash needed within 1–5 years safe in an HYSA (never volatile stocks), and balance 5%–7% debt payoff against long-term investing.",
			singleTip:
				"Avoid stretching car loans to 72 months—keep saving half an old payment in cash so your next vehicle avoids high APRs.",
			coupleTip: `Model 5–7+ year homeownership horizons honestly before buying, claim ${year} ${dcfsaCap} DCFSA + ${ctcMax} CTC if expecting kids, and start modest 529 gifts.`,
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
			title: "Max 401(k), Taxable Index & Optional <=5% Speculation",
			targetSummary: `Fill ${year} 401(k) (${k401Cap} cap; ${soloCap} Solo 401(k) if self-employed), taxable low-fee ETFs, and Coast FIRE / FI math`,
			rule: "Once foundation, high-APR debt, and tax-advantaged accounts are covered, direct surplus to low-fee index funds and diversify RSU vests.",
			singleTip:
				"Sell vested RSUs at vest to eliminate concentration risk, hold taxable ETFs more than 1 year for 0%–15% LTCG rates, and cap crypto at 0%–5%.",
			coupleTip:
				"Check combined MFJ tax brackets, coordinate tax-loss harvesting across household accounts, and track your shared Coast FIRE milestone.",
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
