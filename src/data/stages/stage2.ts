import { type BenchmarkYear, getBenchmarks } from "../../finance/benchmarks.ts";
import {
	calcAmortizedLoan,
	calcCompound,
	calcCreditCardPayoff,
	calcCreditScore,
	calcDeferredInterestPayoff,
	fmtPct,
	fmtUSD,
} from "../../finance/math.ts";
import {
	getNumInput,
	type Lesson,
	MAX_RANGE_COUNT,
	MAX_RANGE_DOLLARS,
	MAX_RANGE_PCT,
	MAX_RANGE_YEARS,
} from "../types.ts";

interface CashPlanSim {
	remainingDebt: number;
	netWorth: number;
	savingsInterest: number;
	cardInterest: number;
	payoffMonths: number | null;
}

function simulateEmergencyCashPlan({
	initialCash,
	initialDebt,
	savingsApy,
	cardApr,
	monthlyBudget = 120,
	months = 60,
}: {
	initialCash: number;
	initialDebt: number;
	savingsApy: number;
	cardApr: number;
	monthlyBudget?: number;
	months?: number;
}): CashPlanSim {
	let cash = initialCash;
	let debt = initialDebt;
	let savingsInterest = 0;
	let cardInterest = 0;
	let payoffMonths: number | null = initialDebt <= 0.01 ? 0 : null;

	const monthlySavingsRate = (1 + Math.max(0, savingsApy)) ** (1 / 12) - 1;

	for (let m = 1; m <= months; m++) {
		const interestEarned = cash * monthlySavingsRate;
		cash += interestEarned;
		savingsInterest += interestEarned;

		if (debt > 0.01) {
			const interestOwed = debt * (cardApr / 12);
			cardInterest += interestOwed;
			const pay = Math.min(debt + interestOwed, monthlyBudget);
			debt = Math.max(0, debt + interestOwed - pay);
			cash += monthlyBudget - pay;
			if (debt <= 0.01) {
				payoffMonths = m;
			}
		} else {
			cash += monthlyBudget;
		}
	}

	return {
		remainingDebt: debt,
		netWorth: cash - debt,
		savingsInterest,
		cardInterest,
		payoffMonths,
	};
}

export function getStage2Lessons(year: BenchmarkYear = 2026): Lesson[] {
	const b = getBenchmarks(year);
	const studentRatePct = Number((b.studentLoanRate * 100).toFixed(2));

	return [
		{
			slug: "moving-out-roommates",
			number: 4,
			stageId: "stage-2",
			title: "Moving Out: Living Alone vs. Roommates",
			subtitle: "The single biggest fixed expense decision of your twenties.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"When you move out, you sign a lease agreeing to pay monthly rent plus shared living costs like electricity, internet, and upfront move-in fees. Choosing whether to live alone or split a place with roommates is the biggest decision in that budget.",
						"This choice matters because rent is a locked-in bill you owe every single month, good month or bad. Keeping housing affordable gives you room to save, enjoy life, and handle surprises without feeling stretched thin.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Housing sets the ceiling on everything else in your budget. Before signing a lease, tally the refundable [[Security Deposit|security-deposit]], first-month rent, utilities, internet, and renters insurance—not just the sticker rent. The [[30% Housing Rule|thirty-percent-rule]] targets keeping total housing under 30% of gross income.",
						"Renting a solo studio early in your career often consumes 40%–50% of take-home pay. Splitting a 2-bedroom apartment cuts rent, power, and internet simultaneously, freeing $500–$800 every month for emergency savings and retirement.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Budget ~2x monthly rent upfront to cover first month plus your security deposit and utility hookups.",
						"Sign clear roommate or partner agreements covering lease dates, proportional bill splits when incomes differ, and guest/cleaning expectations.",
						"Automate the monthly rent savings directly into an HYSA or brokerage on payday so lifestyle creep never eats it.",
					],
				},
			],
			mistakes: [
				{
					stakes: "100% Joint Liability",
					mistake:
						"Signing a shared lease without realizing you owe the full rent if a roommate bails.",
					instead:
						"Most joint leases carry joint-and-several liability—vet roommates' income carefully, ask about individual-room leases, and hold extra buffer cash.",
				},
				{
					stakes: "Forfeited Deposit",
					mistake:
						"Skipping move-in photos and getting billed for pre-existing wear at move-out.",
					instead:
						"Record a timestamped video walkthrough on day one and email existing defects to your landlord to protect your [[Security Deposit|security-deposit]].",
				},
			],
			myths: [
				{
					myth: "Saving $550/month with a roommate is tiny compared to making more money later.",
					reality:
						"Investing $550/month saved from splitting rent for just 5 years grows to over $39,000 at 7%—and if left invested until retirement, compounds into well over $300,000.",
				},
				{
					myth: "If my landlord approves me for a studio, that means I can comfortably afford it.",
					reality:
						"Many landlords approve applicants earning 3x rent (~33% of gross pay before utilities), which can still eat 45%+ of your actual take-home [[Net Pay|net-pay]] once taxes and bills hit.",
				},
				{
					myth: "My monthly housing cost is just the base rent printed on the apartment listing.",
					reality:
						"Electric, gas, water, Wi-Fi, parking, pet fees, and renters insurance routinely add $180–$350/month on top of base rent—all of which drop in half with roommates.",
				},
			],
			faqs: [
				{
					question:
						"Is the 30% housing rule based on gross pay or take-home pay?",
					answer:
						"The traditional [[30% Housing Rule|thirty-percent-rule]] uses gross pay including utilities, though in high-tax or high-debt budgets aiming for 30%–35% of take-home pay keeps cash flow much healthier.",
				},
				{
					question:
						"How much cash should I save before moving out for the first time?",
					answer:
						"Aim for first month's rent + [[Security Deposit|security-deposit]] + ~$500 for utility hookups and basics—typically 2x–2.5x monthly rent before touching your emergency fund.",
				},
				{
					question:
						"What protects me financially when signing a joint lease with roommates?",
					answer:
						"Check whether your lease is 'joint and several' (meaning anyone can be billed if a roommate skips out), confirm utility accounts are shared transparently, and write down move-out rules upfront.",
				},
			],
			stories: [
				{
					era: "2021–2024 Metro Rent Surge",
					title: "When Solo Studios Crossed 40%–50% of Starting Take-Home Pay",
					summary:
						"Between 2021 and 2024, asking rents in major US cities rose roughly 20%–30% while entry-level wages lagged. Young grads insisting on solo 1-bedroom apartments routinely crossed 45% of net pay—while peers splitting 2- or 3-bedroom apartments stayed comfortably below the [[30% Housing Rule|thirty-percent-rule]] and saved $7,000–$10,000/yr toward retirement and home down payments.",
					takeaway:
						"Sharing space for 2–4 years out of school is the single fastest way to protect your savings rate when metro rents surge.",
				},
			],
			scenario: {
				prompt:
					"You earn $4,500/month gross (~$3,450 take-home). Do you rent a solo studio or split a 2-bedroom?",
				choices: [
					{
						id: "roommates",
						label: "Split a 2-Bedroom ($1,050/mo total housing)",
						summary:
							"Stays within the 30% rule and invests the monthly savings.",
						defaults: {
							grossMonthly: 4_500,
							soloCost: 1_750,
							splitCost: 1_050,
							years: 5,
						},
					},
					{
						id: "solo",
						label: "Rent a Solo Studio ($1,750/mo total housing)",
						summary:
							"Full privacy, 39% of gross pay, nearly zero leftover margin.",
						defaults: {
							grossMonthly: 4_500,
							soloCost: 1_750,
							splitCost: 1_050,
							years: 5,
						},
					},
				],
				controls: [
					{
						id: "grossMonthly",
						kind: "range",
						label: "Monthly Gross Pay",
						min: 2_800,
						max: 9_000,
						step: 100,
						unit: "$",
					},
					{
						id: "soloCost",
						kind: "range",
						label: "Solo Studio + Utilities",
						min: 1_100,
						max: 3_000,
						step: 50,
						unit: "$",
					},
					{
						id: "splitCost",
						kind: "range",
						label: "Your Share of 2-Bed + Utilities",
						min: 600,
						max: 2_000,
						step: 50,
						unit: "$",
					},
					{
						id: "years",
						kind: "range",
						label: "Years Investing the Difference",
						min: 1,
						max: 15,
						step: 1,
						unit: "yrs",
					},
				],
				evaluate: (choiceId, inputs) => {
					const gross = getNumInput(
						inputs,
						"grossMonthly",
						4_500,
						2_800,
						MAX_RANGE_DOLLARS,
					);
					const solo = getNumInput(
						inputs,
						"soloCost",
						1_750,
						1_100,
						MAX_RANGE_DOLLARS,
					);
					const split = getNumInput(
						inputs,
						"splitCost",
						1_050,
						600,
						MAX_RANGE_DOLLARS,
					);
					const years = getNumInput(
						inputs,
						"years",
						5,
						1,
						MAX_RANGE_YEARS,
						true,
					);

					const rawDiff = solo - split;
					const monthlyDiff = Math.max(0, rawDiff);
					const invested = calcCompound({
						principal: 0,
						monthly: monthlyDiff,
						annualRate: 0.07,
						years,
					});
					const soloRatio = solo / gross;
					const splitRatio = split / gross;
					const activeRatio = choiceId === "roommates" ? splitRatio : soloRatio;
					const activePct = Math.round(activeRatio * 100);

					return {
						verdictTitle:
							rawDiff < 0
								? `Splitting costs ${fmtUSD(-rawDiff)}/mo more than solo here—solo is cheaper`
								: choiceId === "roommates"
									? `Roommate plan frees ${fmtUSD(monthlyDiff)}/mo -> ${fmtUSD(invested.finalBalance)} in ${years} yrs`
									: `Solo studio eats ${fmtPct(soloRatio, 0)} of gross income (${fmtUSD(monthlyDiff)}/mo opportunity cost)`,
						verdictBody:
							rawDiff < 0
								? `At ${fmtUSD(gross)}/mo gross, 30% is ${fmtUSD(gross * 0.3)}/mo. Because your shared 2-bed cost (${fmtUSD(split)}/mo) exceeds the solo studio (${fmtUSD(solo)}/mo), living solo actually saves ${fmtUSD(-rawDiff)}/mo.`
								: `At ${fmtUSD(gross)}/mo gross, 30% is ${fmtUSD(gross * 0.3)}/mo. Splitting rent keeps housing at ${fmtPct(splitRatio, 0)} and turns ${fmtUSD(monthlyDiff)}/mo of savings into ${fmtUSD(invested.finalBalance)} at 7% annual return.`,
						verdictTone:
							activePct <= 30 ? "good" : activePct <= 38 ? "caution" : "warn",
						metrics: [
							{
								label: "Your Housing Ratio",
								value: fmtPct(activeRatio, 0),
								hint: "Target <= 30% of gross",
							},
							{
								label: "Monthly Cash Freed",
								value: fmtUSD(monthlyDiff),
								hint: "Solo minus split",
							},
							{
								label: `${years}-Yr Invested Wealth`,
								value: fmtUSD(invested.finalBalance),
								hint: `${fmtUSD(invested.totalGrowth)} market growth`,
							},
						],
						comparisonColumns: ["With Roommate", "Solo Studio"],
						comparison: [
							{
								label: "Monthly Housing Cost",
								primaryValue: fmtUSD(split),
								secondaryValue: fmtUSD(solo),
							},
							{
								label: "% of Gross Income",
								primaryValue: fmtPct(splitRatio, 0),
								secondaryValue: fmtPct(soloRatio, 0),
							},
							{
								label: `${years}-Yr Invested Surplus`,
								primaryValue: fmtUSD(invested.finalBalance),
								secondaryValue: "$0",
								highlight: true,
							},
						],
						chartLabel: "Invested Rent Savings",
						chart: {
							kind: "line",
							title: "Invested Rent Savings Over Time (7% return)",
							xLabel: "Years",
							yFormat: "$",
							highlightSpread: true,
							series: [
								{
									name: "Roommate Savings Portfolio",
									color: "#0f766e",
									points: invested.series.map((p) => ({
										x: p.year,
										y: Math.round(p.balance),
									})),
								},
								{
									name: "Total Cash Contributed",
									color: "#64748b",
									points: invested.series.map((p) => ({
										x: p.year,
										y: Math.round(p.contributed),
									})),
								},
							],
						},
						alternateChart: {
							label: "30% Rule Gauge",
							chart: {
								kind: "gauge",
								title: "Your Housing Ratio vs. 30% Rule Ceiling",
								subtitle:
									choiceId === "roommates"
										? "Splitting a 2-bedroom"
										: "Renting solo studio",
								value: activePct,
								min: 0,
								max: 60,
								valueLabel: `${activePct}%`,
								subLabel:
									activePct <= 30
										? "Healthy Margin"
										: activePct <= 38
											? "Tight Fit"
											: "Housing Squeeze",
								zones: [
									{ upTo: 30, label: "<= 30% Target", color: "#0f766e" },
									{ upTo: 38, label: "31–38% Tight", color: "#d97706" },
									{ upTo: 60, label: "> 38% Squeeze", color: "#dc2626" },
								],
							},
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"According to the 30% housing rule, what is the target ceiling for rent + utilities on a $5,000/month gross salary?",
					options: ["$1,000/mo", "$1,500/mo", "$2,250/mo", "$3,000/mo"],
					correctIndex: 1,
					explanation:
						"30% of $5,000 is $1,500/month—leaving room for taxes, savings, food, and transportation.",
				},
			],
		},
		{
			slug: "debit-checking-emergency-fund",
			number: 5,
			stageId: "stage-2",
			title: "Debit Cards, Checking & Your Emergency Fund",
			subtitle:
				"Why keeping extra cash in a 0.01% checking account costs you twice.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"A checking account is your everyday spending hub for paychecks, bills, and debit card purchases. An emergency fund is a separate pile of safe cash set aside strictly for real surprises like a car repair, medical bill, or sudden job loss.",
						"Separating the two matters because backup cash sitting in regular checking earns almost nothing and is too easy to accidentally spend. Keeping an emergency cushion in a high-yield savings account lets your cash earn real interest while protecting you from expensive debt when life happens.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Checking is for daily bills; an HYSA is for backup cash. Your [[Debit Card|debit-card]] pulls straight from checking, making it simple for everyday spending—unless a surprise charge triggers a $35 [[Overdraft Fee|overdraft-fee]]. Keeping ~1 month of expenses as a checking buffer prevents bounced payments while capping exposure if your card is lost.",
						"Your [[Emergency Fund|emergency-fund]] belongs in a [[High-Yield Savings Account (HYSA)|hysa]]. Big-bank savings often pay 0.01% APY, while online HYSAs pay around 4%+ APY with the exact same [[FDIC protection|fdic-insurance]]—turning a $1,800 repair into a quick transfer instead of 24% credit card debt.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Using idle cash beats carrying 24% APR debt—every $1 left on a card costs 24¢/yr while checking earns 0.01¢.",
						"Turn off 'courtesy overdraft' on debit cards so declining at the register replaces $35 bank fees.",
						"Separate personal checking, any side-hustle business checking, and your HYSA so emergency reserves stay out of sight—aiming for 6–12 months of [[founder runway|business-runway]] if relying on variable or self-employed income.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Direct Checking Risk",
					mistake:
						"Using a debit card for hotels, rental cars, or unfamiliar online checkouts.",
					instead:
						"Holds and fraud on a [[Debit Card|debit-card]] freeze your rent checking account—use a credit card paid in full or a separate spending account.",
				},
				{
					stakes: "Market & Rate Drift",
					mistake:
						"Investing emergency cash in stocks—or ignoring a bank that quietly slashes your APY.",
					instead:
						"Keep your [[Emergency Fund|emergency-fund]] in an [[FDIC-insured|fdic-insurance]] [[HYSA|hysa]] and verify once a year that your rate hasn't dropped after a promo.",
				},
			],
			myths: [
				{
					myth: "Leaving $6,000 in my regular checking account is safest and doesn't cost me anything.",
					reality:
						"At 0.01%, $6,000 earns $0.60 a year while [[inflation|inflation]] erodes it—plus one lost [[Debit Card|debit-card]] exposes your whole cushion. Putting $4,000+ into a 4.2% [[HYSA|hysa]] earns real interest and shields your emergency cash.",
				},
				{
					myth: "If I need emergency cash from an online HYSA, I'll have to wait weeks to access it.",
					reality:
						"FDIC-insured online HYSAs transfer to your checking account via ACH in 1–2 business days (and you can bridge urgent repairs on a card until the transfer clears).",
				},
				{
					myth: "Overdraft protection on a debit card is a helpful free perk from my bank.",
					reality:
						"Opting into debit card overdraft lets the bank approve a $6 coffee when checking hits $0 and tack on a $35 [[Overdraft Fee|overdraft-fee]]—declining at the terminal costs $0.",
				},
			],
			faqs: [
				{
					question: "How big should my starter emergency fund be?",
					answer:
						"Start with $1,000–$2,000 in an [[HYSA|hysa]] to stop minor car or medical shocks from hitting credit cards, then build up to 3–4 months of core expenses for stable dual-income couples—or 6 months if relying on one paycheck or planning for kids.",
				},
				{
					question: "Are high-yield online savings accounts actually safe?",
					answer:
						"Yes—as long as the bank is [[FDIC-insured (or NCUA-insured for credit unions)|fdic-insurance]], deposits up to $250,000 per depositor carry the exact same federal backing as brick-and-mortar banks.",
				},
				{
					question:
						"Should I pay off 24% credit card debt before building a full 6-month HYSA?",
					answer:
						"Keep a small 1-month buffer in your [[Emergency Fund|emergency-fund]] so surprises don't push you deeper into debt, then attack 20%+ APR balances aggressively.",
				},
			],
			stories: [
				{
					era: "2022–2024 Rate Surge & SVB",
					title: "0.01% Big-Bank Inertia & The $250,000 FDIC Limit Lesson",
					summary:
						"As the Federal Reserve hiked interest rates past 5% in 2022–2023, online [[HYSAs|hysa]] jumped to 4%–5% APY while major brick-and-mortar banks kept savings accounts at 0.01%—costing idle savers $400+ a year per $10,000. Meanwhile, Silicon Valley Bank's March 2023 collapse reminded savers that keeping cash inside [[FDIC-insured|fdic-insurance]] banks under $250,000 per depositor protects [[principal|principal]] through bank failures.",
					takeaway:
						"Move emergency reserves out of 0.01% big-bank accounts into an FDIC-insured 4%+ HYSA, and never leave uninsured deposits sitting in one place.",
				},
			],
			scenario: {
				prompt:
					"You've saved $4,500 after starting work. Then a $1,800 transmission repair hits. How do you structure your cash?",
				choices: [
					{
						id: "hysa-buffer",
						label: "Keep $1,000 in Checking + $3,500 in 4.2% HYSA",
						summary:
							"Pay the $1,800 repair in cash from HYSA and keep compounding.",
						defaults: {
							cashSaved: 4_500,
							repairCost: 1_800,
							hysaApy: 4.2,
							cardApr: 24,
						},
					},
					{
						id: "checking-plus-card",
						label: "Leave cash in 0.01% Checking & put repair on 24% Card",
						summary:
							"Keep cash idle at 0.01% and pay $120/mo toward the repair card.",
						defaults: {
							cashSaved: 4_500,
							repairCost: 1_800,
							hysaApy: 4.2,
							cardApr: 24,
						},
					},
				],
				controls: [
					{
						id: "cashSaved",
						kind: "range",
						label: "Starting Emergency Savings",
						min: 500,
						max: 12_000,
						step: 250,
						unit: "$",
					},
					{
						id: "repairCost",
						kind: "range",
						label: "Unexpected Car Repair",
						min: 400,
						max: 4_000,
						step: 100,
						unit: "$",
					},
					{
						id: "hysaApy",
						kind: "range",
						label: "HYSA APY",
						min: 0.5,
						max: 5.5,
						step: 0.1,
						unit: "%",
					},
					{
						id: "cardApr",
						kind: "range",
						label: "Credit Card APR (if financed)",
						min: 15,
						max: 30,
						step: 1,
						unit: "%",
					},
				],
				evaluate: (choiceId, inputs) => {
					const cash = getNumInput(
						inputs,
						"cashSaved",
						4_500,
						500,
						MAX_RANGE_DOLLARS,
					);
					const repair = getNumInput(
						inputs,
						"repairCost",
						1_800,
						400,
						MAX_RANGE_DOLLARS,
					);
					const hysaApy =
						getNumInput(inputs, "hysaApy", 4.2, 0.5, MAX_RANGE_PCT) / 100;
					const cardApr =
						getNumInput(inputs, "cardApr", 24, 15, MAX_RANGE_PCT) / 100;

					const remainingCash = Math.max(0, cash - repair);
					const shortfall = Math.max(0, repair - cash);

					const hysaPlan = simulateEmergencyCashPlan({
						initialCash: remainingCash,
						initialDebt: shortfall,
						savingsApy: hysaApy,
						cardApr,
					});
					const cardPlan = simulateEmergencyCashPlan({
						initialCash: cash,
						initialDebt: repair,
						savingsApy: 0.0001,
						cardApr,
					});

					const activePlan = choiceId === "hysa-buffer" ? hysaPlan : cardPlan;
					const advantage = hysaPlan.netWorth - cardPlan.netWorth;

					return {
						verdictTitle:
							choiceId === "hysa-buffer"
								? shortfall === 0
									? `Cash cushion absorbs the ${fmtUSD(repair)} shock cleanly (+${fmtUSD(advantage)} ahead in 5 yrs)`
									: `Cash covers ${fmtUSD(cash)} immediately, limiting card debt to ${fmtUSD(shortfall)}`
								: `Financing the repair wastes ${fmtUSD(cardPlan.cardInterest)} on interest and trails by ${fmtUSD(advantage)}`,
						verdictBody:
							choiceId === "hysa-buffer"
								? shortfall === 0
									? `With the same $120/mo budget over 5 years, paying cash leaves ${fmtUSD(remainingCash)} earning ${fmtPct(hysaApy)} APY and reaches ${fmtUSD(hysaPlan.netWorth)} net cash (${fmtUSD(hysaPlan.savingsInterest)} interest earned).`
									: `Paying ${fmtUSD(cash)} in cash leaves a ${fmtUSD(shortfall)} shortfall on the ${fmtPct(cardApr, 0)} card—burning ${fmtUSD(hysaPlan.cardInterest)} in interest${hysaPlan.payoffMonths === null ? ` (${fmtUSD(hysaPlan.remainingDebt)} still unpaid after 60 months)` : ` over ${hysaPlan.payoffMonths} months`} and ending at ${fmtUSD(hysaPlan.netWorth)} net cash.`
								: `Directing $120/mo to the ${fmtPct(cardApr, 0)} card ${cardPlan.payoffMonths === null ? `still leaves ${fmtUSD(cardPlan.remainingDebt)} unpaid after 60 months` : `takes ${cardPlan.payoffMonths} months`} and burns ${fmtUSD(cardPlan.cardInterest)} in interest${cardPlan.payoffMonths === null ? "" : " before savings resume"}—leaving ${fmtUSD(cardPlan.netWorth)} net cash vs ${fmtUSD(hysaPlan.netWorth)} in the HYSA plan.`,
						verdictTone:
							choiceId === "hysa-buffer" && shortfall === 0 ? "good" : "warn",
						metrics: [
							{
								label: "Card Interest Paid",
								value: fmtUSD(activePlan.cardInterest),
								hint:
									activePlan.cardInterest === 0
										? "Paid in cash"
										: activePlan.payoffMonths === null
											? `> 60 mo (${fmtUSD(activePlan.remainingDebt)} left)`
											: `${activePlan.payoffMonths} mo to clear`,
							},
							{
								label: "5-Yr Net Cash Worth",
								value: fmtUSD(activePlan.netWorth),
								hint: `${fmtUSD(activePlan.savingsInterest)} interest earned`,
							},
							{
								label: "Cash Left Day 1",
								value: fmtUSD(
									choiceId === "hysa-buffer" ? remainingCash : cash,
								),
								hint:
									choiceId === "hysa-buffer" && shortfall > 0
										? `${fmtUSD(shortfall)} financed`
										: choiceId === "hysa-buffer"
											? "Zero debt"
											: `${fmtUSD(repair)} put on card`,
							},
						],
						comparisonColumns: ["HYSA Cash Plan", "0.01% + Card"],
						comparison: [
							{
								label: "5-Yr Savings Interest Earned",
								primaryValue: fmtUSD(hysaPlan.savingsInterest),
								secondaryValue: fmtUSD(cardPlan.savingsInterest),
							},
							{
								label: "Card Interest Lost",
								primaryValue: fmtUSD(hysaPlan.cardInterest),
								secondaryValue: fmtUSD(cardPlan.cardInterest),
							},
							{
								label: "5-Yr Net Worth ($120/mo Budget)",
								primaryValue: fmtUSD(hysaPlan.netWorth),
								secondaryValue: fmtUSD(cardPlan.netWorth),
								highlight: true,
							},
						],
						chart: {
							kind: "bar",
							title: "5-Year Net Cash Worth (Equal $120/mo Cash Flow)",
							unit: "$",
							items: [
								{
									label: "HYSA Cash Plan",
									values: [
										{
											name: "5-Yr Net Worth",
											value: Math.round(hysaPlan.netWorth),
											color: "#0f766e",
										},
									],
								},
								{
									label: "0.01% + Card Plan",
									values: [
										{
											name: "5-Yr Net Worth",
											value: Math.round(cardPlan.netWorth),
											color: "#d97706",
										},
									],
								},
							],
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"Why do most planners keep ~1 month of bills in checking and the rest of their emergency fund in an HYSA?",
					options: [
						"Checks clear easily while the HYSA earns 4%+ APY and separates emergency cash from daily spending",
						"HYSAs let you spend with zero overdraft risk even when empty",
						"Checking accounts are never FDIC insured",
						"HYSAs lock your money for 10 years",
					],
					correctIndex: 0,
					explanation:
						"Splitting checking and HYSA prevents accidental spending and earns meaningful interest while staying liquid.",
				},
			],
		},
		{
			slug: "credit-cards-bnpl",
			number: 6,
			stageId: "stage-2",
			title: "Credit Cards, BNPL & The APR Trap",
			subtitle:
				"Minimum payments, BNPL stacks, and the 0% deferred-interest catch.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"A credit card lets you borrow money for everyday purchases and pay it back once a month. Buy Now, Pay Later (BNPL) apps split a single checkout into smaller payments over a few weeks or months.",
						"Using them carefully matters because borrowing feels painless at the register, yet unpaid balances can snowball with steep interest or surprise fees. Paid on time and in full, a credit card is a helpful tool—carried month to month, it becomes one of the costliest debts you can hold.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Credit cards turn into silent traps in two main ways. They work cleanly when you pay the full [[Statement Balance|statement-balance]] by the due date—you owe $0 interest and keep fraud protection. Drop to the [[Minimum Payment|minimum-payment]] at 24% APR, however, and almost every dollar goes straight toward interest while [[principal|principal]] barely moves.",
						"The second trap comes from retail '0% for 12 months' [[Deferred Interest|deferred-interest]] promos and stacked [[Buy Now, Pay Later (BNPL)|bnpl]] plans. Unlike true 0% APR cards, deferred-interest financing tracks interest from day one and dumps the entire year's accrued bill onto your balance if $1 remains past the deadline.",
					],
					analogy: {
						title: "A Hidden Taxi Meter Running Behind a Curtain",
						body: "Unlike a true 0% intro APR card—where the meter is unplugged for a year—retail [[Deferred Interest|deferred-interest]] keeps a 26% meter ticking silently from day one. Clear the balance to $0 before the deadline and the driver tears up the tab; leave even $1 unpaid past midnight and the entire year's meter dumps onto your bill at once.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Set autopay to 'Statement Balance' so a busy week never triggers 24%–29% APR charges.",
						"If a payment fails to cover month 1's interest charge, negative amortization causes your balance to climb.",
						"Divide any deferred-interest balance by 11 months (never 12) so the promo clears before the cliff date.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Revokes Grace Period",
					mistake:
						"Leaving even $10 unpaid past the due date and triggering interest on every new swipe.",
					instead:
						"Carrying any balance usually kills your [[Grace Period|grace-period]] immediately—pay the full [[Statement Balance|statement-balance]] two consecutive cycles to restore it.",
				},
				{
					stakes: "~30% Instant APR",
					mistake: "Funding P2P apps, crypto, or ATM cash with a credit card.",
					instead:
						"Cash advances charge a 3%–5% upfront fee and compound daily with zero grace period—fund bank transfers and ATM withdrawals from checking.",
				},
			],
			myths: [
				{
					myth: "Store '0% interest for 12 months' cards only charge interest on whatever tiny balance is left at month 13.",
					reality:
						"Most retail promo cards use [[Deferred Interest|deferred-interest]]: miss the payoff deadline by $1 or one late day and the lender adds retroactive interest from day one on the original purchase amount.",
				},
				{
					myth: "Making the minimum payment on time protects me from building bigger debt.",
					reality:
						"Paying only the [[Minimum Payment|minimum-payment]] stretches a $3,000 furniture purchase over nearly 6 years and adds ~$2,600+ in interest—and if the payment doesn't cover monthly interest, the balance actually grows.",
				},
				{
					myth: "Using four Buy Now, Pay Later plans instead of a credit card has zero financial risk.",
					reality:
						"Stacking multiple [[BNPL|bnpl]] schedules hides total monthly obligations, triggers late fees or overdrafts on autopay, and offers weaker dispute protection than paying a credit card in full.",
				},
			],
			faqs: [
				{
					question:
						"If I pay my statement balance in full every month, do I owe any credit card interest?",
					answer:
						"No—paying your full [[Statement Balance|statement-balance]] by the due date preserves your [[grace period|grace-period]], so you pay $0 interest while keeping fraud protections and rewards.",
				},
				{
					question:
						"How can I tell a true 0% intro APR card apart from deferred interest?",
					answer:
						"Look for the words 'if not paid in full within X months, interest will be charged from the purchase date'—that phrase signals [[Deferred Interest|deferred-interest]].",
				},
				{
					question: "What happens if I miss one payment on a 0% promo?",
					answer:
						"Many card issuers immediately cancel the promo rate, apply a ~29% penalty APR, and—on store deferred-interest promos—bill every cent of back-interest accrued since day one.",
				},
			],
			stories: [
				{
					era: "2021–2025 BNPL Wave",
					title: "How '4 Easy Interest-Free Payments' Became Phantom Debt",
					summary:
						"Federal Reserve and CFPB consumer studies in 2023–2025 documented shoppers splitting groceries, concert tickets, and electronics across 3–5 concurrent [[BNPL|bnpl]] apps simultaneously. Because installments drafted every two weeks across separate logins, borrowers hit overdraft spirals and ended up rolling retail balances onto 24%–30% [[APR|apr]] cards.",
					takeaway:
						"Never stack multiple installment plans or retail 0% promos—treat BNPL and credit cards like debit by buying only what cash in checking already covers.",
				},
			],
			scenario: {
				prompt:
					"You buy $3,000 of furniture & gear on a 24% APR card (or a 12-month deferred-interest promo). Choose your payoff plan:",
				primerChoiceId: "min-payment",
				choices: [
					{
						id: "pay-full",
						label: "Pay Off Inside Grace Period / Promo ($275/mo)",
						summary:
							"Clears a $3,000 promo inside 12 months ($0 deferred penalty).",
						defaults: { balance: 3_000, aprPct: 24, monthlyPay: 275 },
					},
					{
						id: "min-payment",
						label: "Pay Near Minimum ($80/mo at 24% APR)",
						summary:
							"Feels affordable monthly, drags out years of compounding debt.",
						defaults: { balance: 3_000, aprPct: 24, monthlyPay: 80 },
					},
					{
						id: "deferred-miss",
						label: "Miss 12-Mo Deferred Promo by $180 ($235/mo)",
						summary:
							"Pays $2,820 in year 1—still owes full retroactive back-interest!",
						defaults: { balance: 3_000, aprPct: 26, monthlyPay: 235 },
					},
				],
				controls: [
					{
						id: "balance",
						kind: "range",
						label: "Card / Purchase Balance",
						min: 500,
						max: 10_000,
						step: 250,
						unit: "$",
					},
					{
						id: "aprPct",
						kind: "range",
						label: "Card APR",
						min: 14,
						max: 32,
						step: 1,
						unit: "%",
					},
					{
						id: "monthlyPay",
						kind: "range",
						label: "Monthly Payment",
						min: 40,
						max: 600,
						step: 5,
						unit: "$",
					},
				],
				evaluate: (choiceId, inputs) => {
					const balance = getNumInput(
						inputs,
						"balance",
						3_000,
						500,
						MAX_RANGE_DOLLARS,
					);
					const apr =
						getNumInput(inputs, "aprPct", 24, 14, MAX_RANGE_PCT) / 100;
					const monthlyPay = getNumInput(
						inputs,
						"monthlyPay",
						275,
						40,
						MAX_RANGE_DOLLARS,
					);

					const isDeferred =
						choiceId === "deferred-miss" || choiceId === "pay-full";
					const deferredSim = isDeferred
						? calcDeferredInterestPayoff({
								balance,
								apr,
								monthlyPayment: monthlyPay,
								promoMonths: 12,
							})
						: null;
					const sim =
						deferredSim ??
						calcCreditCardPayoff({ balance, apr, monthlyPayment: monthlyPay });
					const fastPay = isDeferred
						? Math.max(monthlyPay, Math.ceil(balance / 11))
						: Math.max(
								monthlyPay,
								Math.ceil(
									calcAmortizedLoan({
										principal: balance,
										annualRate: apr,
										months: 11,
									}).monthlyPayment,
								),
							);
					const fast = isDeferred
						? calcDeferredInterestPayoff({
								balance,
								apr,
								monthlyPayment: fastPay,
								promoMonths: 12,
							})
						: calcCreditCardPayoff({ balance, apr, monthlyPayment: fastPay });

					const retroactiveHit = deferredSim?.retroactiveHit ?? 0;
					const triggeredDeferred = deferredSim?.triggeredDeferred ?? false;
					const effectiveInterest = sim.totalInterest;
					const overCap = !sim.neverPaysOff && sim.payoffMonths === null;
					const payoffLabel = sim.neverPaysOff
						? "Never"
						: overCap
							? "> 600 mo"
							: `${sim.payoffMonths} mo`;
					const payoffText = overCap
						? "over 600 months"
						: `${sim.payoffMonths} months`;
					const fastMonthsLabel = fast.neverPaysOff
						? "Never"
						: fast.payoffMonths === null
							? "> 600 mo"
							: `${fast.payoffMonths} mo`;
					const fastLabel =
						fast.payoffMonths !== null
							? `${fast.payoffMonths}-Mo Fast Payoff`
							: "Fast Payoff";

					const annotations =
						deferredSim && triggeredDeferred
							? [
									{
										x: 12,
										y: Math.round(deferredSim.cliffBalance),
										label: `Mo 12 cliff (+${fmtUSD(retroactiveHit)})`,
										color: "#dc2626",
									},
								]
							: sim.payoffMonths !== null
								? [
										{
											x: sim.payoffMonths,
											y: 0,
											label: `Paid off (${sim.payoffMonths} mo)`,
											color: "#0f766e",
										},
									]
								: undefined;

					return {
						verdictTitle: sim.neverPaysOff
							? `Trap! ${fmtUSD(monthlyPay)}/mo never covers ${fmtUSD(sim.firstMonthInterest)}/mo interest`
							: triggeredDeferred
								? `Missed 12-mo deadline triggers ${fmtUSD(retroactiveHit)} retroactive back-interest!`
								: isDeferred
									? `Cleared inside 12-mo promo with $0 deferred interest!`
									: overCap
										? `Over 50 yrs (600+ mo) to pay off (${fmtUSD(effectiveInterest)}+ interest)`
										: `Paid off in ${sim.payoffMonths} months (${fmtUSD(effectiveInterest)} total interest)`,
						verdictBody: sim.neverPaysOff
							? `${triggeredDeferred ? "After the month-12 deferred cliff, monthly" : "First-month"} interest reaches ${fmtUSD(sim.firstMonthInterest, 2)}. Paying ${fmtUSD(monthlyPay)}/mo causes your balance to grow forever.`
							: triggeredDeferred
								? `Leaving a balance past month 12 added ${fmtUSD(retroactiveHit)} of accrued promo interest at month 12, stretching payoff to ${payoffText} and ${fmtUSD(effectiveInterest)} total interest.`
								: `Paying ${fmtUSD(monthlyPay)}/mo costs ${fmtUSD(effectiveInterest)} in interest across ${payoffText}. Paying statement balances in full—or clearing promos early—keeps interest at zero.`,
						verdictTone:
							sim.neverPaysOff ||
							overCap ||
							effectiveInterest > balance * 0.25 ||
							triggeredDeferred
								? "warn"
								: effectiveInterest > 200
									? "caution"
									: "good",
						metrics: [
							{
								label: "Payoff Time",
								value: payoffLabel,
								hint: sim.neverPaysOff
									? "Negative amortization"
									: overCap
										? "> 50 yrs"
										: `${((sim.payoffMonths ?? 0) / 12).toFixed(1)} yrs`,
							},
							{
								label: "Total Interest",
								value: fmtUSD(effectiveInterest),
								hint: triggeredDeferred
									? `Includes ${fmtUSD(retroactiveHit)} cliff`
									: isDeferred
										? "Cleared inside promo"
										: `${fmtPct(apr, 0)} APR`,
							},
							{
								label:
									isDeferred && !triggeredDeferred
										? "Promo Safe Payment"
										: "Monthly Interest Floor",
								value: fmtUSD(
									isDeferred && !triggeredDeferred
										? Math.ceil(balance / 12)
										: sim.firstMonthInterest,
									2,
								),
								hint:
									isDeferred && !triggeredDeferred
										? "Clears balance by mo 12"
										: "Must exceed to shrink debt",
							},
						],
						comparisonColumns: ["Your Plan", fastLabel],
						comparison: [
							{
								label: "Your Monthly Payment",
								primaryValue: fmtUSD(monthlyPay),
								secondaryValue: fmtUSD(fastPay),
							},
							{
								label: "Months to Zero",
								primaryValue: payoffLabel,
								secondaryValue: fastMonthsLabel,
							},
							{
								label: "Total Paid",
								primaryValue: fmtUSD(sim.totalPaid),
								secondaryValue: fmtUSD(fast.totalPaid),
								highlight: true,
							},
						],
						chartLabel: "Balance Over Time",
						chart: {
							kind: "line",
							title: "Remaining Balance Over Payoff Months",
							xLabel: "Month",
							yFormat: "$",
							annotations,
							series: [
								{
									name: "Your Balance",
									color:
										sim.neverPaysOff || overCap || triggeredDeferred
											? "#dc2626"
											: "#d97706",
									points: sim.series.map((p) => ({
										x: p.month,
										y: Math.round(p.balance),
									})),
								},
								{
									name: fastLabel,
									color: "#0f766e",
									points: fast.series.map((p) => ({
										x: p.month,
										y: Math.round(p.balance),
									})),
								},
							],
						},
						alternateChart: {
							label: "Total Paid: Principal vs. Interest",
							chart: {
								kind: "bar",
								title: "Total Cost Breakdown: Principal vs. Interest",
								subtitle: sim.neverPaysOff
									? "60-month snapshot (balance still growing)"
									: overCap
										? "600-month snapshot (balance still unpaid)"
										: undefined,
								unit: "$",
								stacked: true,
								items: [
									{
										label: "Your Plan",
										values: [
											{
												name: "Original Purchase",
												value: Math.round(balance),
												color: "#0f766e",
											},
											{
												name: "Total Interest",
												value: Math.round(effectiveInterest),
												color:
													sim.neverPaysOff || overCap || triggeredDeferred
														? "#dc2626"
														: "#d97706",
											},
										],
									},
									{
										label: fastLabel,
										values: [
											{
												name: "Original Purchase",
												value: Math.round(balance),
												color: "#0f766e",
											},
											{
												name: "Total Interest",
												value: Math.round(fast.totalInterest),
												color: "#10b981",
											},
										],
									},
								],
							},
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"You owe $4,000 on a 24% APR credit card (about $80/month in interest). What happens if you pay $75/month?",
					options: [
						"The debt shrinks in ~4 years",
						"The balance grows every single month because $75 doesn't cover the $80 monthly interest",
						"The card converts to 0% APR",
						"You receive a tax credit",
					],
					correctIndex: 1,
					explanation:
						"When your monthly payment is less than monthly interest, unpaid interest gets added to principal (negative amortization).",
				},
			],
		},
		{
			slug: "building-credit-score",
			number: 7,
			stageId: "stage-2",
			title: "Building Your Credit Score",
			subtitle:
				"The 5 FICO weights that save tens of thousands on future loans.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"A credit score is a three-digit report card—usually from 300 to 850—that tells lenders how reliably you pay back borrowed money. Banks, landlords, and even some insurers check it before deciding whether to approve you and what rate to charge.",
						"Building a strong score matters because it acts like a lifelong discount pass. A higher score can save you tens of thousands of dollars in lower interest on future car loans and mortgages, and makes renting an apartment much easier.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Your 300–850 [[Credit Score (FICO)|credit-score]] is driven by five weighted buckets, with two habits controlling 65% of the score: paying every bill on time (35%) and keeping [[Credit Utilization|credit-utilization]] well under 10%–30% of your total card limits (30%).",
						"Length of credit history (15%), credit mix (10%), and recent [[Hard Inquiry|hard-inquiry]] checks (10%) fill in the rest. Crossing from 640 into the 760+ tier cuts auto loan APRs roughly in half and saves tens of thousands on a mortgage.",
					],
					analogy: {
						title: "A Monthly Photo of How Packed Your Backpack Is",
						body: "[[Credit Utilization|credit-utilization]] works like a snapshot your card issuer takes on the statement closing date—not the payment due date—showing how stuffed your credit limit looks. Showing 85% full makes lenders nervous even if you pay it to $0 a week later, yet because utilization keeps no long-term memory, paying the balance down before next month's photo resets that 30% slice of your [[Credit Score|credit-score]] right away.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Utilization has no long-term memory—paying down a high card balance before the statement closes boosts scores within ~30 days.",
						"Even one 30-day late payment lingers for up to 7 years; put minimums on autopay as a safety net.",
						"Keep your oldest zero-fee credit card open so your average account age keeps climbing.",
					],
				},
			],
			mistakes: [
				{
					stakes: "90% Reported Utilization",
					mistake:
						"Maxing out a $500 starter card—even if you pay in full by the due date.",
					instead:
						"Issuers typically report balances on the statement closing date; pay down before closing or request a no-hard-pull limit increase to keep [[Credit Utilization|credit-utilization]] low.",
				},
				{
					stakes: "100% Debt Exposure",
					mistake:
						"Cosigning a friend's or partner's auto loan or lease without being ready to pay it.",
					instead:
						"Cosigning puts the entire loan and any late marks directly on your [[Credit Score|credit-score]] report—and even after marriage, partners keep separate individual scores (though joint mortgages price off the lower middle score).",
				},
			],
			myths: [
				{
					myth: "Carrying a small unpaid balance on my credit card each month helps build my credit score faster.",
					reality:
						"False! Paying the full statement balance on time every month builds maximum score with $0 interest—carrying a balance only burns money and raises [[Credit Utilization|credit-utilization]].",
				},
				{
					myth: "Checking my own credit score lowers it because it counts as a hard inquiry.",
					reality:
						"Checking your own credit report or score is a soft pull with zero score impact; only applying for new loans or credit cards creates a [[Hard Inquiry|hard-inquiry]].",
				},
				{
					myth: "Earning a high salary automatically gives you an 800 credit score.",
					reality:
						"Income is not even part of the [[Credit Score (FICO)|credit-score]] formula—a high earner with missed payments or maxed-out cards can sit below 620 while a frugal grad hits 780+.",
				},
			],
			faqs: [
				{
					question:
						"How fast can paying down card balances raise my credit score?",
					answer:
						"[[Credit Utilization|credit-utilization]] resets every billing cycle with no memory—paying a card from 80% down to under 10% before the statement date can jump your score within 30 days.",
				},
				{
					question:
						"Should I close my oldest credit card once I stop using it?",
					answer:
						"If it has no annual fee, keep it open with a tiny recurring bill on autopay—closing it shrinks total available credit (spiking utilization) and eventually drops your account history length.",
				},
				{
					question:
						"How many points matter between a 660 score and a 760 score?",
					answer:
						"On a $320,000 30-year mortgage and $24,000 auto loan, jumping from subprime/fair to the 760+ prime tier routinely saves $40,000–$80,000+ in lifetime interest.",
				},
			],
			stories: [
				{
					era: "2022–2025 High-Rate Environment",
					title:
						"Why Higher Interest Rates Doubled the Price of a 640 Credit Score",
					summary:
						"When auto loan and mortgage rates climbed sharply in 2022–2024, lenders widened risk spreads for sub-680 borrowers. Shoppers with a 640 [[Credit Score (FICO)|credit-score]] routinely got quoted 13%–15% auto APRs while 760+ prime borrowers qualified near 5.5%–6%—turning one missed payment or 80% card [[Credit Utilization|credit-utilization]] spike into tens of thousands in extra loan interest.",
					takeaway:
						"Autopay minimums and pay cards down below 10% utilization 30–60 days before any auto or mortgage application.",
				},
			],
			scenario: {
				prompt:
					"Compare how different credit habits translate into your FICO score and borrowing rates:",
				choices: [
					{
						id: "prime",
						label: "Consistent Autopay + 6% Utilization",
						summary:
							"100% on-time payments, low balances, minimal new inquiries.",
						defaults: {
							onTimePct: 100,
							utilizationPct: 6,
							historyYears: 6,
							inquiries: 1,
						},
					},
					{
						id: "maxed",
						label: "On-Time Payments, Maxed Out Cards (78% Util)",
						summary: "Never late, but high reported balances drag score down.",
						defaults: {
							onTimePct: 100,
							utilizationPct: 78,
							historyYears: 4,
							inquiries: 2,
						},
					},
					{
						id: "missed",
						label: "2 Missed Payments + 50% Utilization",
						summary:
							"Late marks plus high utilization trigger subprime loan APRs.",
						defaults: {
							onTimePct: 90,
							utilizationPct: 50,
							historyYears: 3,
							inquiries: 4,
						},
					},
				],
				controls: [
					{
						id: "onTimePct",
						kind: "range",
						label: "On-Time Payment Rate",
						min: 75,
						max: 100,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "utilizationPct",
						kind: "range",
						label: "Card Utilization",
						min: 1,
						max: 95,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "historyYears",
						kind: "range",
						label: "Average Account Age",
						min: 0.5,
						max: 15,
						step: 0.5,
						unit: "yrs",
					},
					{
						id: "inquiries",
						kind: "range",
						label: "Hard Inquiries (Last 12 Mo)",
						min: 0,
						max: 8,
						step: 1,
					},
				],
				evaluate: (_choiceId, inputs) => {
					const onTimePct = getNumInput(inputs, "onTimePct", 100, 75, 100);
					const utilizationPct = getNumInput(
						inputs,
						"utilizationPct",
						6,
						1,
						100,
					);
					const historyYears = getNumInput(
						inputs,
						"historyYears",
						6,
						0.5,
						MAX_RANGE_YEARS,
					);
					const inquiries = getNumInput(
						inputs,
						"inquiries",
						1,
						0,
						MAX_RANGE_COUNT,
					);

					const profile = calcCreditScore({
						onTimePct,
						utilizationPct,
						historyYears,
						inquiries,
					});
					const prime = calcCreditScore({
						onTimePct: 100,
						utilizationPct: 5,
						historyYears: 8,
						inquiries: 0,
					});
					const userAuto = calcAmortizedLoan({
						principal: 24_000,
						annualRate: profile.autoApr,
						months: 60,
					});
					const primeAuto = calcAmortizedLoan({
						principal: 24_000,
						annualRate: prime.autoApr,
						months: 60,
					});
					const userHome = calcAmortizedLoan({
						principal: 320_000,
						annualRate: profile.mortgageApr,
						months: 360,
					});
					const primeHome = calcAmortizedLoan({
						principal: 320_000,
						annualRate: prime.mortgageApr,
						months: 360,
					});
					const lifetimePenalty =
						userAuto.totalInterest -
						primeAuto.totalInterest +
						(userHome.totalInterest - primeHome.totalInterest);

					return {
						verdictTitle: `Estimated Score: ${profile.score} (${profile.tier})`,
						verdictBody:
							lifetimePenalty <= 1_000
								? `Excellent habits unlock prime rates (~${fmtPct(profile.autoApr)} auto, ${fmtPct(profile.mortgageApr)} mortgage), saving tens of thousands over subprime borrowers.`
								: `Compared to a 740+ prime profile, these rates add roughly ${fmtUSD(lifetimePenalty)} in extra interest across a $24k car loan + $320k mortgage.`,
						verdictTone:
							profile.score >= 740
								? "good"
								: profile.score >= 670
									? "caution"
									: "warn",
						metrics: [
							{
								label: "Credit Score Tier",
								value: `${profile.score} · ${profile.tier}`,
								hint: "300–850 scale",
							},
							{
								label: "Est. Auto APR (60 mo)",
								value: fmtPct(profile.autoApr),
								hint: `${fmtUSD(userAuto.monthlyPayment)}/mo on $24k`,
							},
							{
								label: "Est. Mortgage APR (30 yr)",
								value: fmtPct(profile.mortgageApr),
								hint: `${fmtUSD(userHome.monthlyPayment)}/mo on $320k`,
							},
						],
						comparisonColumns: ["Your Profile", "740+ Prime"],
						comparison: [
							{
								label: "$24k Auto Interest",
								primaryValue: fmtUSD(userAuto.totalInterest),
								secondaryValue: fmtUSD(primeAuto.totalInterest),
							},
							{
								label: "$320k Mortgage Interest",
								primaryValue: fmtUSD(userHome.totalInterest),
								secondaryValue: fmtUSD(primeHome.totalInterest),
							},
							{
								label: "Extra Borrowing Cost vs Prime",
								primaryValue: fmtUSD(Math.max(0, lifetimePenalty)),
								secondaryValue: "$0",
								highlight: true,
							},
						],
						chartLabel: "FICO Score Meter",
						chart: {
							kind: "gauge",
							title: "Your Estimated FICO Score Tier (300–850 Scale)",
							subtitle: `${profile.factors[0]?.scorePct}% payment · ${profile.factors[1]?.scorePct}% utilization strength`,
							value: profile.score,
							min: 300,
							max: 850,
							valueLabel: `${profile.score}`,
							subLabel: `${profile.tier} Tier`,
							zones: [
								{ upTo: 579, label: "Poor", color: "#dc2626" },
								{ upTo: 669, label: "Fair", color: "#d97706" },
								{ upTo: 739, label: "Good", color: "#0284c7" },
								{ upTo: 799, label: "Very Good", color: "#0891b2" },
								{ upTo: 850, label: "Exceptional", color: "#0f766e" },
							],
						},
						alternateChart: {
							label: "5 FICO Factor Weights",
							chart: {
								kind: "bar",
								title: "Your Live FICO Factor Scores (0–100% Strength)",
								subtitle: `Weighted into your ${profile.score} (${profile.tier}) FICO score`,
								unit: "%",
								items: profile.factors.map((f) => ({
									label: f.label,
									values: [
										{
											name: "Factor Strength",
											value: f.scorePct,
											color:
												f.scorePct >= 80
													? "#0f766e"
													: f.scorePct >= 55
														? "#d97706"
														: "#dc2626",
										},
									],
								})),
							},
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"Which two habits account for roughly 65% of a FICO credit score?",
					options: [
						"Income level and checking account balance",
						"On-time payment history (35%) and credit utilization (30%)",
						"Hard inquiries and student loan balance",
						"Number of debit cards owned",
					],
					correctIndex: 1,
					explanation:
						"Paying on time every month and keeping card balances well below your limits drive two-thirds of your score.",
				},
			],
		},
		{
			slug: "college-roi-student-loans",
			number: 8,
			stageId: "stage-2",
			title: "Paying for College & Student Loans",
			subtitle:
				"Community college transfer vs. in-state vs. private—and federal vs. private loans.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Student loans let you borrow money to pay for college tuition and living costs, then pay it back with interest after you leave school. Federal loans come from the government with built-in protections, while private loans come from banks with fewer safety nets.",
						"Comparing your options upfront matters because the price of the exact same career path can vary by tens of thousands of dollars depending on where you enroll. Keeping debt realistic compared to your expected pay lets you graduate with freedom instead of decades of heavy monthly payments.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Price a degree against your expected starting pay: a reliable ceiling is keeping total graduation debt below your realistic first-year salary. Submitting the [[FAFSA|fafsa]] early unlocks Pell Grants and [[Subsidized Federal Loan|subsidized-loan]] funding (${studentRatePct}% undergrad rate ${year === 2027 ? "for 2026–27" : "in 2026"}) where the government covers interest while you're enrolled.`,
						"Starting at a community college for two years before transferring to an in-state public university delivers the exact same bachelor's diploma at a fraction of out-of-state or private tuition—while avoiding expensive private student loans.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Max out scholarships, work-study, [[529 plans|529-plan]], and federal subsidized loans before ever considering private cosigned debt.",
						"Check median starting salaries for your specific major rather than campus-wide averages before borrowing.",
						"Every extra $10,000 borrowed at 6.5% adds ~$114/month for 10 years right when you're trying to move out.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Accruing In-School Interest",
					mistake:
						"Ignoring unsubsidized interest piling up across four years of school.",
					instead:
						"Unlike a [[Subsidized Federal Loan|subsidized-loan]], unsubsidized and private loans accrue interest from day one—even $25–$50/mo during school trims graduation balances.",
				},
				{
					stakes: "Missed Grant Pools",
					mistake:
						"Forgetting to re-file the FAFSA every year or missing priority state deadlines.",
					instead:
						"[[FAFSA|fafsa]] isn't one-and-done—set an annual fall reminder when the form opens because state and school grants often run out first-come, first-served.",
				},
			],
			myths: [
				{
					myth: "Private student loans work just like federal student loans, so only the interest rate matters.",
					reality:
						"Federal loans include fixed rates, [[income-driven repayment|idr]] (new post-July 2026 loans use RAP at 1%–10% of AGI alongside legacy IBR; filing [[Married Filing Jointly|mfj]] raises joint payments), and death/disability discharge—while private loans often run 9–13% APR with few hardship protections.",
				},
				{
					myth: "Employers care way more about which name-brand private school you attended than your major or skills.",
					reality:
						"Beyond a tiny slice of Wall Street or elite consulting pipelines, starting pay tracks your field, internships, and portfolio far more than whether your degree started at community college.",
				},
				{
					myth: "Submitting the FAFSA is pointless unless your family makes very low income.",
					reality:
						"Many colleges require the [[FAFSA|fafsa]] even for merit aid, work-study, and low-rate federal student loans—leaving it blank forfeits options automatically.",
				},
			],
			faqs: [
				{
					question:
						"What is a safe rule of thumb for how much to borrow for a degree?",
					answer:
						"Keep total student debt at graduation below your realistic first-year starting salary so standard 10-year loan payments stay around 10%–12% of gross pay.",
				},
				{
					question:
						"What's the difference between subsidized and unsubsidized federal loans?",
					answer:
						"On a [[Subsidized Federal Loan|subsidized-loan]], the government pays interest while you're enrolled at least half-time; unsubsidized loans accrue interest from the day funds disburse.",
				},
				{
					question:
						"Does transferring from community college show up negatively on a diploma?",
					answer:
						"No—your final bachelor's diploma comes solely from the 4-year university you graduate from, identical to classmates who paid 4 years of university tuition.",
				},
			],
			stories: [
				{
					era: "2020–2023 Student Loan Pause",
					title:
						"Federal Hardship Protections vs. Unforgiving Private Student Debt",
					summary:
						"During 2020–2023, federal student loan borrowers received 42 months of automatic 0% interest and payment pauses—while peers carrying 9%–12% private cosigned loans kept paying every single month or watched balances capitalize. Borrowers who kept total loans below Year-1 pay exited school with flexibility rather than crushed cash flow.",
					takeaway:
						"Exhaust grants, 2+2 in-state transfers, and federal student loans before signing high-APR private student debt with zero hardship protections.",
				},
			],
			scenario: {
				prompt:
					"Compare three degree paths for a bachelor's degree—plus federal vs. private loan rates:",
				primerChoiceId: "in-state",
				choices: [
					{
						id: "cc-transfer",
						label: "2-Yr Community College + 2-Yr In-State",
						summary: `Lowest tuition ($22k borrowed at ${studentRatePct}% federal).`,
						defaults: {
							debtAmount: 22_000,
							loanAprPct: studentRatePct,
							termYears: 10,
							expectedSalary: 56_000,
						},
					},
					{
						id: "in-state",
						label: "4-Yr In-State Public University",
						summary: `Moderate debt ($36k borrowed at ${studentRatePct}% federal).`,
						defaults: {
							debtAmount: 36_000,
							loanAprPct: studentRatePct,
							termYears: 10,
							expectedSalary: 58_000,
						},
					},
					{
						id: "private-high",
						label: "4-Yr Private / Out-of-State w/ Private Loans",
						summary: "Heavy debt ($85k borrowed at 10.5% blended APR).",
						defaults: {
							debtAmount: 85_000,
							loanAprPct: 10.5,
							termYears: 10,
							expectedSalary: 60_000,
						},
					},
				],
				controls: [
					{
						id: "debtAmount",
						kind: "range",
						label: "Total Borrowed at Graduation",
						min: 5_000,
						max: 140_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "loanAprPct",
						kind: "range",
						label: "Loan Interest Rate",
						min: 4,
						max: 13,
						step: 0.01,
						unit: "%",
					},
					{
						id: "termYears",
						kind: "range",
						label: "Repayment Term",
						min: 5,
						max: 20,
						step: 1,
						unit: "yrs",
					},
					{
						id: "expectedSalary",
						kind: "range",
						label: "Expected Starting Salary",
						min: 35_000,
						max: 110_000,
						step: 1_000,
						unit: "$",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const debt = getNumInput(
						inputs,
						"debtAmount",
						22_000,
						5_000,
						MAX_RANGE_DOLLARS,
					);
					const apr =
						getNumInput(
							inputs,
							"loanAprPct",
							b.studentLoanRate * 100,
							4,
							MAX_RANGE_PCT,
						) / 100;
					const termYears = getNumInput(
						inputs,
						"termYears",
						10,
						5,
						MAX_RANGE_YEARS,
						true,
					);
					const salary = getNumInput(
						inputs,
						"expectedSalary",
						56_000,
						35_000,
						MAX_RANGE_DOLLARS,
					);

					const userLoan = calcAmortizedLoan({
						principal: debt,
						annualRate: apr,
						months: termYears * 12,
					});
					const ccRef = calcAmortizedLoan({
						principal: 22_000,
						annualRate: b.studentLoanRate,
						months: 120,
					});
					const privRef = calcAmortizedLoan({
						principal: 85_000,
						annualRate: 0.105,
						months: 120,
					});
					const debtToSalary = debt / salary;

					return {
						verdictTitle: `${fmtUSD(userLoan.monthlyPayment)}/mo for ${termYears} yrs (${fmtPct(debtToSalary, 0)} of Year-1 salary)`,
						verdictBody:
							debtToSalary <= 0.75
								? `Manageable debt-to-salary ratio: keeping total loans below your first-year paycheck leaves room to invest and live independently.`
								: `Borrowing ${fmtUSD(debt)} against a ${fmtUSD(salary)} salary consumes ${fmtUSD(userLoan.monthlyPayment)}/mo (${fmtUSD(userLoan.totalInterest)} in interest alone).`,
						verdictTone:
							debtToSalary <= 0.65
								? "good"
								: debtToSalary <= 1.0
									? "caution"
									: "warn",
						metrics: [
							{
								label: "Monthly Payment",
								value: fmtUSD(userLoan.monthlyPayment),
								hint: `${termYears}-year standard payoff`,
							},
							{
								label: "Total Interest Paid",
								value: fmtUSD(userLoan.totalInterest),
								hint: `On ${fmtUSD(debt)} principal`,
							},
							{
								label: "Debt / Salary Ratio",
								value: `${debtToSalary.toFixed(2)}x`,
								hint: "Target < 1.0x",
							},
						],
						comparisonColumns: ["Your Plan", "2+2 Transfer ($22k)"],
						comparison: [
							{
								label: "Monthly Payment",
								primaryValue: fmtUSD(userLoan.monthlyPayment),
								secondaryValue: fmtUSD(ccRef.monthlyPayment),
							},
							{
								label: "Total Interest Paid",
								primaryValue: fmtUSD(userLoan.totalInterest),
								secondaryValue: fmtUSD(ccRef.totalInterest),
							},
							{
								label: "Total Repaid",
								primaryValue: fmtUSD(userLoan.totalPaid),
								secondaryValue: fmtUSD(ccRef.totalPaid),
								highlight: true,
							},
						],
						chart: {
							kind: "bar",
							title: "Principal vs. Total Interest Over Loan Term",
							unit: "$",
							stacked: true,
							items: [
								{
									label: "Your Plan",
									values: [
										{
											name: "Principal",
											value: Math.round(debt),
											color: "#0f766e",
										},
										{
											name: "Interest",
											value: Math.round(userLoan.totalInterest),
											color: "#d97706",
										},
									],
								},
								{
									label: "2+2 Transfer ($22k)",
									values: [
										{ name: "Principal", value: 22_000, color: "#0f766e" },
										{
											name: "Interest",
											value: Math.round(ccRef.totalInterest),
											color: "#d97706",
										},
									],
								},
								{
									label: "Private Debt ($85k @ 10.5%)",
									values: [
										{ name: "Principal", value: 85_000, color: "#0f766e" },
										{
											name: "Interest",
											value: Math.round(privRef.totalInterest),
											color: "#dc2626",
										},
									],
								},
							],
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"What makes a Subsidized Federal Student Loan cheaper than an unsubsidized or private loan?",
					options: [
						"The government pays accruing interest while you are enrolled at least half-time",
						"You never have to repay the principal",
						"It carries a 0% interest rate forever after graduation",
						"Payments are tax credits",
					],
					correctIndex: 0,
					explanation:
						"Subsidized loans pause interest accumulation during school, keeping your graduation balance identical to what you borrowed.",
				},
			],
		},
	];
}
