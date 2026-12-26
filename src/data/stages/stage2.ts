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
						"Moving out locks in a lease for monthly rent, utilities, internet, and move-in fees. Deciding whether to live alone or split a place with roommates is the biggest budget choice you will make.",
						"Rent is due every single month, good month or bad. Keeping housing affordable leaves room to save, enjoy life, and handle surprises without stress.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Before signing a lease, add up the refundable [[Security Deposit|security-deposit]], first month's rent, utilities, Wi-Fi, and renters insurance—not just the listed rent. The [[30% Housing Rule|thirty-percent-rule]] aims to keep total housing under 30% of gross pay.",
						"A solo studio early in your career often eats 40%–50% of take-home pay. Splitting a 2-bedroom cuts rent, power, and internet together, freeing $500–$800 every month to save and invest.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Save ~2× monthly rent upfront for month one, your security deposit, and utility setup.",
						"Put roommate or partner expectations in writing: lease dates, proportional splits when pay differs, guests, and chores.",
						"Auto-transfer your monthly rent savings into an HYSA or brokerage on payday so lifestyle creep never eats it.",
					],
				},
			],
			mistakes: [
				{
					stakes: "100% Joint Liability",
					mistake:
						"Signing a shared lease without realizing you owe the full rent if a roommate bails.",
					instead:
						"Most shared leases carry joint-and-several liability. Vet roommates' income, ask about individual-room leases, and keep extra cash on hand.",
				},
				{
					stakes: "Forfeited Deposit",
					mistake:
						"Skipping move-in photos and getting billed for prior wear at move-out.",
					instead:
						"Film a timestamped walkthrough on day one and email existing defects to your landlord to protect your [[Security Deposit|security-deposit]].",
				},
			],
			myths: [
				{
					myth: "Saving $550/month with a roommate is tiny compared to earning more later.",
					reality:
						"Investing $550/month for 5 years grows past $39,000 at 7%. Left invested until retirement, that early head start compounds past $300,000.",
				},
				{
					myth: "If a landlord approves me for a studio, I can comfortably afford it.",
					reality:
						"Landlords often approve applicants earning 3× rent (~33% of gross pay before utilities), which can still consume 45%+ of your actual [[Net Pay|net-pay]] once taxes and bills hit.",
				},
				{
					myth: "My monthly housing cost is just the rent printed on the listing.",
					reality:
						"Power, gas, water, Wi-Fi, parking, pet fees, and renters insurance routinely add $180–$350/month—and roommates cut those bills in half too.",
				},
			],
			faqs: [
				{
					question:
						"Is the 30% housing rule based on gross pay or take-home pay?",
					answer:
						"The classic [[30% Housing Rule|thirty-percent-rule]] uses gross pay including utilities. In high-tax states or with heavy debt, aiming for 30%–35% of take-home pay keeps your budget much healthier.",
				},
				{
					question:
						"How much cash should I save before moving out for the first time?",
					answer:
						"Plan for first month's rent, your [[Security Deposit|security-deposit]], and ~$500 for setup and basics—usually 2×–2.5× monthly rent on top of your emergency fund.",
				},
				{
					question: "How do I protect myself financially on a shared lease?",
					answer:
						"Check if the lease is 'joint and several' (meaning any tenant can be billed if someone skips out), share utility logins openly, and agree on move-out notice in writing.",
				},
			],
			stories: [
				{
					era: "2021–2024 Metro Rent Surge",
					title: "When Solo Studios Crossed 40%–50% of Starting Take-Home Pay",
					summary:
						"From 2021 to 2024, asking rents in major US cities jumped 20%–30% while starting wages lagged. Grads renting solo 1-bedrooms routinely spent over 45% of take-home pay, while peers splitting 2- or 3-bedrooms stayed under the [[30% Housing Rule|thirty-percent-rule]] and saved $7,000–$10,000/year.",
					takeaway:
						"Sharing an apartment for 2–4 years after school is the fastest way to protect your savings rate in expensive cities.",
				},
			],
			scenario: {
				prompt:
					"You earn $4,500/month gross (~$3,450 take-home). Rent a solo studio or split a 2-bedroom?",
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
								? `Splitting costs ${fmtUSD(-rawDiff)}/mo more here—solo is cheaper`
								: choiceId === "roommates"
									? `Roommate plan frees ${fmtUSD(monthlyDiff)}/mo → ${fmtUSD(invested.finalBalance)} in ${years} yrs`
									: `Solo studio takes ${fmtPct(soloRatio, 0)} of gross pay (${fmtUSD(monthlyDiff)}/mo cost vs. splitting)`,
						verdictBody:
							rawDiff < 0
								? `At ${fmtUSD(gross)}/mo gross, 30% is ${fmtUSD(gross * 0.3)}/mo. Your 2-bed share (${fmtUSD(split)}/mo) costs more than the solo studio (${fmtUSD(solo)}/mo), so solo saves ${fmtUSD(-rawDiff)}/mo.`
								: `At ${fmtUSD(gross)}/mo gross, 30% is ${fmtUSD(gross * 0.3)}/mo. Splitting rent keeps housing at ${fmtPct(splitRatio, 0)} and turns ${fmtUSD(monthlyDiff)}/mo of savings into ${fmtUSD(invested.finalBalance)} at 7% annual return.`,
						verdictTone:
							activePct <= 30 ? "good" : activePct <= 38 ? "caution" : "warn",
						metrics: [
							{
								label: "Your Housing Ratio",
								value: fmtPct(activeRatio, 0),
								hint: "Target 30% or less of gross",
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
									{ upTo: 30, label: "Up to 30% Target", color: "#0f766e" },
									{ upTo: 38, label: "31%–38% Tight", color: "#d97706" },
									{ upTo: 60, label: "Over 38% Squeeze", color: "#dc2626" },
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
						"30% of $5,000 is $1,500/month, leaving room for taxes, savings, food, and transit.",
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
						"Checking is your everyday account for paychecks, bills, and debit purchases. An emergency fund is a separate pool of safe cash reserved strictly for surprises like car repairs, medical bills, or job loss.",
						"Backup cash in regular checking earns almost nothing and is too easy to spend by mistake. Keeping it in a high-yield savings account earns real interest and keeps surprises off high-interest credit cards.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Your [[Debit Card|debit-card]] pulls straight from checking, so a surprise bill can trigger a $35 [[Overdraft Fee|overdraft-fee]]. Keeping ~1 month of expenses in checking prevents bounced payments while limiting losses if your card is stolen.",
						"Keep your [[Emergency Fund|emergency-fund]] in a [[High-Yield Savings Account (HYSA)|hysa]]. Big banks often pay 0.01% APY, while online HYSAs pay around 4%+ APY with the exact same [[FDIC protection|fdic-insurance]]—turning a $1,800 repair into a quick transfer instead of 24% card debt.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Paying emergencies in cash beats 24% APR debt: every $1 on a card costs 24¢/yr while checking earns 0.01¢.",
						"Turn off 'courtesy overdraft' on debit cards. A declined swipe costs $0 instead of a $35 fee.",
						"Keep personal checking, any side-hustle checking, and your HYSA separate. Aim for 6–12 months of [[founder runway|business-runway]] if your income is variable or self-employed.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Direct Checking Risk",
					mistake:
						"Using a debit card for hotels, rental cars, or unfamiliar online sites.",
					instead:
						"Holds and fraud on a [[Debit Card|debit-card]] freeze your rent money. Use a credit card paid in full or a separate spending account.",
				},
				{
					stakes: "Market & Rate Drift",
					mistake:
						"Investing emergency cash in stocks—or missing a bank quietly cutting your APY.",
					instead:
						"Keep your [[Emergency Fund|emergency-fund]] in an [[FDIC-insured|fdic-insurance]] [[HYSA|hysa]] and check once a year that your rate stays competitive.",
				},
			],
			myths: [
				{
					myth: "Leaving $6,000 in my regular checking account is safest and costs nothing.",
					reality:
						"At 0.01%, $6,000 earns 60¢ a year while [[inflation|inflation]] shrinks it, and one stolen [[Debit Card|debit-card]] exposes the whole pile. Moving $4,000+ to a 4.2% [[HYSA|hysa]] earns real interest and separates your cushion.",
				},
				{
					myth: "Getting emergency cash out of an online HYSA takes weeks.",
					reality:
						"FDIC-insured online HYSAs transfer to checking via ACH in 1–2 business days. You can cover an urgent bill on a card and pay it off as soon as the transfer lands.",
				},
				{
					myth: "Debit card overdraft protection is a helpful free perk.",
					reality:
						"Opting in lets your bank approve a $6 coffee when checking hits $0 and charge a $35 [[Overdraft Fee|overdraft-fee]]. Declining at the register costs $0.",
				},
			],
			faqs: [
				{
					question: "How big should my starter emergency fund be?",
					answer:
						"Start with $1,000–$2,000 in an [[HYSA|hysa]] to keep small shocks off credit cards. Then build to 3–4 months of core bills for stable two-income households, or 6 months on one paycheck or when planning for kids.",
				},
				{
					question: "Are online high-yield savings accounts actually safe?",
					answer:
						"Yes. As long as the bank is [[FDIC-insured (or NCUA-insured for credit unions)|fdic-insurance]], up to $250,000 per depositor has the exact same federal backing as a major branch bank.",
				},
				{
					question:
						"Should I pay off 24% credit card debt before building a full 6-month HYSA?",
					answer:
						"Keep a starter buffer in your [[Emergency Fund|emergency-fund]] so surprises do not push you deeper into debt, then attack 20%+ APR balances aggressively.",
				},
			],
			stories: [
				{
					era: "2022–2024 Rate Surge & SVB",
					title: "0.01% Big-Bank Inertia & The $250,000 FDIC Limit Lesson",
					summary:
						"When the Fed raised rates past 5% in 2022–2023, online [[HYSAs|hysa]] jumped to 4%–5% APY while big branch banks left savings at 0.01%, costing savers $400+ a year per $10,000. Silicon Valley Bank's 2023 collapse also proved why keeping cash under $250,000 per [[FDIC-insured|fdic-insurance]] bank protects your [[principal|principal]].",
					takeaway:
						"Move emergency cash out of 0.01% accounts into an FDIC-insured 4%+ HYSA, and stay within insured limits.",
				},
			],
			scenario: {
				prompt:
					"You have $4,500 saved, then a $1,800 transmission repair hits. How do you handle your cash?",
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
									? `With the same $120/mo budget over 5 years, paying cash leaves ${fmtUSD(remainingCash)} earning ${fmtPct(hysaApy)} APY and reaches ${fmtUSD(hysaPlan.netWorth)} net cash (${fmtUSD(hysaPlan.savingsInterest)} in interest).`
									: `Paying ${fmtUSD(cash)} in cash leaves ${fmtUSD(shortfall)} on the ${fmtPct(cardApr, 0)} card. That costs ${fmtUSD(hysaPlan.cardInterest)} in interest${hysaPlan.payoffMonths === null ? ` (${fmtUSD(hysaPlan.remainingDebt)} still unpaid after 60 months)` : ` over ${hysaPlan.payoffMonths} months`} and ends at ${fmtUSD(hysaPlan.netWorth)} net cash.`
								: `Putting $120/mo toward the ${fmtPct(cardApr, 0)} card ${cardPlan.payoffMonths === null ? `still leaves ${fmtUSD(cardPlan.remainingDebt)} unpaid after 60 months` : `takes ${cardPlan.payoffMonths} months`} and burns ${fmtUSD(cardPlan.cardInterest)} in interest${cardPlan.payoffMonths === null ? "" : " before savings resume"}. You end at ${fmtUSD(cardPlan.netWorth)} net cash vs. ${fmtUSD(hysaPlan.netWorth)} with the HYSA plan.`,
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
											? `60+ mo (${fmtUSD(activePlan.remainingDebt)} left)`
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
						"A credit card lets you borrow for everyday purchases and repay once a month. Buy Now, Pay Later (BNPL) apps split one checkout into smaller installments over weeks or months.",
						"Borrowing feels painless at checkout, yet unpaid balances quickly pile on steep interest and fees. Paid in full every month, a credit card is a useful tool; carried month to month, it becomes one of the costliest debts you can hold.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Pay your full [[Statement Balance|statement-balance]] by the due date and you owe $0 interest while keeping fraud protection. Drop to the [[Minimum Payment|minimum-payment]] at 24% APR, and almost every dollar pays interest while [[principal|principal]] barely shrinks.",
						"Retail '0% for 12 months' [[Deferred Interest|deferred-interest]] offers and stacked [[Buy Now, Pay Later (BNPL)|bnpl]] plans hide a second trap. Unlike true 0% intro APR cards, deferred interest tracks interest from day one and adds the whole year's bill at once if even $1 is left unpaid past the deadline.",
					],
					analogy: {
						title: "A Hidden Taxi Meter Running Behind a Curtain",
						body: "On a true 0% intro APR card, the meter is unplugged for the promo window. On store [[Deferred Interest|deferred-interest]], the meter ticks silently behind a curtain from day one: hit $0 on time and the driver tears up the tab; leave even $1 past midnight and the whole ride drops onto your bill.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Set autopay to 'Statement Balance' so a busy week never triggers 24%–29% APR interest.",
						"If your payment does not cover monthly interest, negative amortization makes your balance grow every month.",
						"Divide any 12-month deferred-interest purchase by 11 months so you clear it before the deadline.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Revokes Grace Period",
					mistake:
						"Leaving even $10 unpaid past the due date and triggering interest on every new swipe.",
					instead:
						"Carrying any balance kills your [[Grace Period|grace-period]] right away. Pay the full [[Statement Balance|statement-balance]] for two straight cycles to get it back.",
				},
				{
					stakes: "~30% Instant APR",
					mistake: "Funding P2P apps, crypto, or ATM cash with a credit card.",
					instead:
						"Cash advances charge a 3%–5% upfront fee and accrue daily interest with no grace period. Fund transfers and ATM cash from checking.",
				},
			],
			myths: [
				{
					myth: "Store '0% for 12 months' cards only charge interest on whatever is left at month 13.",
					reality:
						"Most store promos use [[Deferred Interest|deferred-interest]]. Miss the deadline by $1 or one day and the lender bills retroactive interest from day one on the original purchase.",
				},
				{
					myth: "Making the minimum payment on time keeps my debt under control.",
					reality:
						"Paying only the [[Minimum Payment|minimum-payment]] stretches a $3,000 balance over nearly 6 years and adds ~$2,600+ in interest. If the payment is below monthly interest, the debt actually grows.",
				},
				{
					myth: "Using four Buy Now, Pay Later plans instead of a credit card is risk-free.",
					reality:
						"Stacking [[BNPL|bnpl]] plans hides what you owe each month, risks autopay overdrafts and late fees, and gives weaker dispute protection than a credit card paid in full.",
				},
			],
			faqs: [
				{
					question:
						"If I pay my statement balance in full every month, do I owe any interest?",
					answer:
						"No. Paying the full [[Statement Balance|statement-balance]] by the due date keeps your [[grace period|grace-period]] active, so you pay $0 interest while keeping rewards and fraud protection.",
				},
				{
					question:
						"How can I tell a true 0% intro APR card apart from deferred interest?",
					answer:
						"Watch for the phrase 'if not paid in full within X months, interest will be charged from the purchase date.' That wording means [[Deferred Interest|deferred-interest]].",
				},
				{
					question: "What happens if I miss one payment on a 0% promo?",
					answer:
						"Many issuers immediately cancel the promo rate, switch you to a ~29% penalty APR, and—on store deferred-interest plans—add all back-interest accrued since day one.",
				},
			],
			stories: [
				{
					era: "2021–2025 BNPL Wave",
					title: "How '4 Easy Interest-Free Payments' Became Phantom Debt",
					summary:
						"Federal Reserve and CFPB studies in 2023–2025 found shoppers splitting groceries, tickets, and electronics across 3–5 [[BNPL|bnpl]] apps at once. With biweekly autopay hitting from separate logins, many triggered overdrafts and rolled balances onto 24%–30% [[APR|apr]] credit cards.",
					takeaway:
						"Do not stack installment plans or store promos. Treat BNPL and credit cards like debit: buy only what checking can cover today.",
				},
			],
			scenario: {
				prompt:
					"You buy $3,000 of furniture on a 24% APR card (or a 12-month deferred-interest promo). Pick your payoff plan:",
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
							? "600+ mo"
							: `${sim.payoffMonths} mo`;
					const payoffText = overCap
						? "over 600 months"
						: `${sim.payoffMonths} months`;
					const fastMonthsLabel = fast.neverPaysOff
						? "Never"
						: fast.payoffMonths === null
							? "600+ mo"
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
								? `Leaving a balance past month 12 added ${fmtUSD(retroactiveHit)} of promo interest all at once, stretching payoff to ${payoffText} and ${fmtUSD(effectiveInterest)} in total interest.`
								: `Paying ${fmtUSD(monthlyPay)}/mo costs ${fmtUSD(effectiveInterest)} in interest over ${payoffText}. Paying statement balances in full (or clearing promos early) keeps interest at $0.`,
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
										? "50+ yrs"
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
						"A credit score is a 300–850 report card showing how reliably you repay debt. Lenders, landlords, and some insurers check it before setting approvals and rates.",
						"A strong score works like a lifelong discount pass. It makes renting easier and can save tens of thousands in interest on future car loans and mortgages.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Five weighted factors drive your [[Credit Score (FICO)|credit-score]], and two control 65% of it: paying every bill on time (35%) and keeping [[Credit Utilization|credit-utilization]] well under 10%–30% of your card limits (30%).",
						"Account age (15%), credit mix (10%), and recent [[Hard Inquiry|hard-inquiry]] checks (10%) make up the rest. Jumping from 640 to 760+ often cuts auto APRs in half and unlocks prime mortgage rates.",
					],
					analogy: {
						title: "A Monthly Photo of How Packed Your Backpack Is",
						body: "[[Credit Utilization|credit-utilization]] is a snapshot your card issuer takes on the statement closing date—not the due date. Looking 85% stuffed makes lenders nervous even if you pay $0 a week later, but paying early makes next month's photo look clean right away.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Utilization has no memory. Paying a card down before the statement closes lifts your score within ~30 days.",
						"One 30-day late payment stays on your report for up to 7 years. Put minimums on autopay as a safety net.",
						"Keep your oldest no-fee credit card open so your average account age keeps growing.",
					],
				},
			],
			mistakes: [
				{
					stakes: "90% Reported Utilization",
					mistake:
						"Maxing out a $500 starter card—even if you pay in full by the due date.",
					instead:
						"Issuers usually report your balance on the statement closing date. Pay early or ask for a soft-pull limit increase to keep [[Credit Utilization|credit-utilization]] low.",
				},
				{
					stakes: "100% Debt Exposure",
					mistake:
						"Cosigning a friend's or partner's loan or lease without being ready to pay it yourself.",
					instead:
						"Cosigning puts the full balance and any late marks on your [[Credit Score|credit-score]]. Even after marriage, spouses keep separate scores—and joint mortgages price off the lower middle score.",
				},
			],
			myths: [
				{
					myth: "Carrying a small unpaid card balance builds credit faster.",
					reality:
						"False. Paying your full statement balance on time every month builds top credit for $0 interest. Carrying a balance only wastes money and raises [[Credit Utilization|credit-utilization]].",
				},
				{
					myth: "Checking my own credit score lowers it.",
					reality:
						"Checking your own score or report is a soft pull with zero impact. Only applying for new loans or cards creates a [[Hard Inquiry|hard-inquiry]].",
				},
				{
					myth: "A high salary automatically gives you an 800 credit score.",
					reality:
						"Income is not in the [[Credit Score (FICO)|credit-score]] formula. A high earner with late bills or maxed cards can sit below 620 while a frugal grad hits 780+.",
				},
			],
			faqs: [
				{
					question:
						"How fast can paying down card balances raise my credit score?",
					answer:
						"[[Credit Utilization|credit-utilization]] resets every billing cycle. Dropping a card from 80% to under 10% before the statement date can lift your score within 30 days.",
				},
				{
					question:
						"Should I close my oldest credit card once I stop using it?",
					answer:
						"If it has no annual fee, keep it open with a tiny recurring bill on autopay. Closing it cuts your available credit (raising utilization) and eventually lowers account age.",
				},
				{
					question:
						"How much money is at stake between a 660 score and a 760 score?",
					answer:
						"Across a $320,000 30-year mortgage and a $24,000 auto loan, reaching the 760+ prime tier routinely saves $40,000–$80,000+ in lifetime interest.",
				},
			],
			stories: [
				{
					era: "2022–2025 High-Rate Environment",
					title:
						"Why Higher Interest Rates Doubled the Price of a 640 Credit Score",
					summary:
						"When loan rates climbed in 2022–2024, lenders widened the gap for sub-680 borrowers. Drivers with a 640 [[Credit Score (FICO)|credit-score]] saw 13%–15% auto APRs while 760+ borrowers got ~5.5%–6%, turning a missed payment or 80% [[Credit Utilization|credit-utilization]] into tens of thousands in extra interest.",
					takeaway:
						"Autopay minimums and pay cards under 10% utilization 30–60 days before applying for any car loan or mortgage.",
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
						"Student loans cover college tuition and living costs, to be repaid with interest after you leave school. Federal loans come with built-in borrower protections; private bank loans offer far fewer safety nets.",
						"The exact same career path can cost tens of thousands more depending on where you enroll. Keeping debt realistic compared to your expected pay lets you graduate with freedom instead of crushing monthly bills.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Aim to keep total graduation debt below your realistic first-year salary. Filing the [[FAFSA|fafsa]] early unlocks Pell Grants and [[Subsidized Federal Loan|subsidized-loan]] options (${studentRatePct}% undergrad rate ${year === 2027 ? "for 2026–27" : "in 2026"}) where the government pays interest while you are in school.`,
						"Spending two years at a community college before transferring to an in-state public university earns the exact same bachelor's diploma at a fraction of out-of-state or private tuition—helping you skip expensive private loans.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Exhaust scholarships, work-study, [[529 plans|529-plan]], and federal subsidized loans before considering private cosigned debt.",
						"Check median starting pay for your specific major, not school-wide averages, before borrowing.",
						"Every extra $10,000 borrowed at 6.5% adds ~$114/month for 10 years right as you are starting out.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Accruing In-School Interest",
					mistake:
						"Ignoring unsubsidized interest piling up across four years of school.",
					instead:
						"Unlike a [[Subsidized Federal Loan|subsidized-loan]], unsubsidized and private loans charge interest from day one. Even $25–$50/mo during school shrinks your balance at graduation.",
				},
				{
					stakes: "Missed Grant Pools",
					mistake:
						"Forgetting to re-file the FAFSA every year or missing priority state deadlines.",
					instead:
						"The [[FAFSA|fafsa]] is annual, not one-and-done. Set a fall reminder when it opens because state and school grants often run out first-come, first-served.",
				},
			],
			myths: [
				{
					myth: "Private student loans work just like federal ones, so only the rate matters.",
					reality:
						"Federal loans come with fixed rates, death/disability discharge, and [[income-driven repayment|idr]]—new post-July 2026 loans use RAP at 1%–10% of AGI alongside legacy IBR (note that filing [[Married Filing Jointly|mfj]] raises joint payments). Private loans often run 9%–13% APR with few hardship options.",
				},
				{
					myth: "Employers care more about a brand-name private school than your major or skills.",
					reality:
						"Outside a small slice of Wall Street or elite consulting, starting pay tracks your field, internships, and portfolio far more than whether you started at community college.",
				},
				{
					myth: "Filing the FAFSA is pointless unless your family has very low income.",
					reality:
						"Many schools require the [[FAFSA|fafsa]] for merit aid, work-study, and low-rate federal loans. Skipping it automatically leaves aid on the table.",
				},
			],
			faqs: [
				{
					question: "How much student debt is safe to take on for a degree?",
					answer:
						"Keep total debt at graduation below your realistic first-year salary. That keeps standard 10-year payments near 10%–12% of gross pay.",
				},
				{
					question:
						"What is the difference between subsidized and unsubsidized federal loans?",
					answer:
						"On a [[Subsidized Federal Loan|subsidized-loan]], the government pays interest while you are enrolled at least half-time. Unsubsidized loans start charging interest the day funds disburse.",
				},
				{
					question:
						"Does transferring from community college show up negatively on a diploma?",
					answer:
						"No. Your bachelor's diploma comes solely from the 4-year university you graduate from, identical to classmates who paid all four years there.",
				},
			],
			stories: [
				{
					era: "2020–2023 Student Loan Pause",
					title:
						"Federal Hardship Protections vs. Unforgiving Private Student Debt",
					summary:
						"From 2020 to 2023, federal borrowers got 42 months of 0% interest and paused payments, while borrowers with 9%–12% private cosigned loans kept paying every month or watched balances grow. Grads who kept total loans under Year-1 pay left school with breathing room.",
					takeaway:
						"Exhaust grants, 2+2 in-state transfers, and federal loans before signing high-APR private student debt with no safety nets.",
				},
			],
			scenario: {
				prompt:
					"Compare three bachelor's degree paths and federal vs. private loan rates:",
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
								value: `${debtToSalary.toFixed(2)}×`,
								hint: "Target under 1.0×",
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
