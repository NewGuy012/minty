import { parseStateId } from "../../finance/benchmarks.ts";
import { calcCompound, calcPaycheck, clamp, fmtPct, fmtUSD } from "../../finance/math.ts";
import { getNumInput, getStrInput, type Lesson } from "../types.ts";

interface CashPlanSim {
	finalCash: number;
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

	for (let m = 1; m <= months; m++) {
		const interestEarned = cash * (savingsApy / 12);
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
		finalCash: cash,
		remainingDebt: debt,
		netWorth: cash - debt,
		savingsInterest,
		cardInterest,
		payoffMonths,
	};
}

export const STAGE_1_LESSONS: Lesson[] = [
	{
		slug: "first-job-paycheck",
		number: 1,
		stageId: "stage-1",
		title: "Your First Job & Paycheck",
		subtitle: "Why a higher salary doesn't always mean more money in your pocket.",
		readMinutes: 3,
		sections: [
			{
				heading: "How it works: why your first paycheck feels smaller than expected",
				body: [
					"If you sign a $58,000 offer, dividing by 12 gives $4,833 a month—but that is your [[Gross Pay|gross-pay]]. Before cash reaches checking, payroll withholds federal income tax, state income tax (in most states), and [[FICA Taxes|fica]] (6.2% Social Security up to $184,500 plus 1.45% Medicare).",
					"What actually lands in your bank account is your [[Net Pay|net-pay]]. Meanwhile, a slightly lower salary with a 401(k) [[employer match|employer-match]] or lower state taxes often builds more first-year wealth than a flashier headline number.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Compare total compensation (net pay + employee 401(k) + employer match), not base salary alone.",
					"FICA deducts 7.65% from every dollar of gross wages—even dollars deferred into a traditional 401(k).",
					"High-tax states reduce every paycheck immediately; leaving an employer match unclaimed forfeits an instant 100% return.",
				],
			},
		],
		myths: [
			{
				myth: "The job with the highest base salary always leaves you wealthiest.",
				reality:
					"A $62,000 job in a high-tax state with zero match can leave you with less total wealth and nearly the same [[Net Pay|net-pay]] as a $58,000 offer in a lower-tax state with a 4% [[401(k)|401k]] match.",
			},
			{
				myth: "Pre-tax 401(k) contributions exempt those wages from every tax on your pay stub.",
				reality:
					"Traditional 401(k) dollars skip federal and most state income taxes right now, but [[FICA Taxes|fica]] (6.2% Social Security + 1.45% Medicare) still apply to your full gross salary.",
			},
			{
				myth: "Every job offer's hourly or monthly value equals annual salary divided by 12.",
				reality:
					"Most salaried workers get paid 26 biweekly paychecks per year—so two months have 3 paydays—and health premiums, parking, and state taxes all subtract from [[Gross Pay|gross-pay]].",
			},
		],
		faqs: [
			{
				question: "Should I compare offers by gross salary or total compensation?",
				answer:
					"Always compare total after-tax compensation: take-home [[Net Pay|net-pay]] plus your [[Employer Match|employer-match]], health insurance cost difference, and any guaranteed cash bonus.",
			},
			{
				question: "Why does FICA look smaller on my paycheck than federal income tax—or vice versa?",
				answer:
					"[[FICA Taxes|fica]] is a flat 7.65% from dollar one up to $184,500, whereas federal income tax starts at 0% on your first $16,100 standard deduction and climbs gradually.",
			},
			{
				question: "What if my employer match has a vesting schedule?",
				answer:
					"Your own 401(k) contributions are 100% yours immediately, while matching dollars may vest over 1–4 years—still grab the full match unless you already plan to leave before vesting.",
			},
		],
		scenario: {
			prompt: "You have two entry-level offers on the table. Which offer leaves you better off in year one?",
			choices: [
				{
					id: "offer-a",
					label: "Offer A: $58,000 in Colorado + 4% Match",
					summary: "Moderate state tax (4.4%) plus $2,320/yr free retirement match.",
					defaults: { gross: 58_000, state: "co", k401Pct: 4, matchPct: 4 },
				},
				{
					id: "offer-b",
					label: "Offer B: $62,000 in California + 0% Match",
					summary: "$4,000 higher base salary, higher state tax, no employer match.",
					defaults: { gross: 62_000, state: "ca", k401Pct: 4, matchPct: 0 },
				},
			],
			controls: [
				{ id: "gross", kind: "range", label: "Annual Gross Salary", min: 35_000, max: 120_000, step: 1_000, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Work State",
					options: [
						{ value: "tx", label: "Texas (0% state tax)" },
						{ value: "co", label: "Colorado (4.4% flat)" },
						{ value: "il", label: "Illinois (4.95% flat)" },
						{ value: "ca", label: "California (progressive)" },
						{ value: "ny", label: "New York (progressive)" },
					],
				},
				{ id: "k401Pct", kind: "range", label: "Your 401(k) Contribution", min: 0, max: 15, step: 1, unit: "%" },
				{ id: "matchPct", kind: "range", label: "Employer Match", min: 0, max: 6, step: 1, unit: "%" },
			],
			evaluate: (choiceId, inputs) => {
				const gross = clamp(getNumInput(inputs, "gross", 58_000), 35_000, 120_000);
				const state = parseStateId(getStrInput(inputs, "state", "co"));
				const k401Pct = clamp(getNumInput(inputs, "k401Pct", 4), 0, 15);
				const matchPct = clamp(getNumInput(inputs, "matchPct", 4), 0, 6);

				const active = calcPaycheck({
					grossAnnual: gross,
					stateId: state,
					preTax401kPct: k401Pct,
					employerMatchPct: matchPct,
				});
				const bench =
					choiceId === "offer-b"
						? calcPaycheck({ grossAnnual: 58_000, stateId: "co", preTax401kPct: 4, employerMatchPct: 4 })
						: calcPaycheck({ grossAnnual: 62_000, stateId: "ca", preTax401kPct: 4, employerMatchPct: 0 });
				const benchLabel = choiceId === "offer-b" ? "Offer A ($58k CO)" : "Offer B ($62k CA)";
				const activeTotalWealth = active.netAnnual + active.employee401k + active.employerMatch;
				const benchTotalWealth = bench.netAnnual + bench.employee401k + bench.employerMatch;
				const wealthDiff = activeTotalWealth - benchTotalWealth;

				return {
					verdictTitle:
						choiceId === "offer-a"
							? `Your Offer builds ${fmtUSD(activeTotalWealth)}/yr in cash + retirement`
							: `Your Offer pays ${fmtUSD(active.netBiweekly)} biweekly (${fmtPct(active.effectiveTaxRate)} effective tax)`,
					verdictBody: `Compared against ${benchLabel} (${fmtUSD(benchTotalWealth)} total wealth), your adjusted offer lands ${wealthDiff >= 0 ? "+" : ""}${fmtUSD(wealthDiff)}/yr ahead in cash + retirement wealth (${fmtUSD(active.employerMatch)} from employer match).`,
					verdictTone: active.employerMatch > 0 ? "good" : "caution",
					metrics: [
						{ label: "Biweekly Take-Home", value: fmtUSD(active.netBiweekly), hint: "26 paychecks / year" },
						{ label: "Total Taxes", value: fmtUSD(active.totalTax), hint: fmtPct(active.effectiveTaxRate) + " effective" },
						{ label: "401(k) + Match", value: fmtUSD(active.employee401k + active.employerMatch), hint: `${fmtUSD(active.employerMatch)} free match` },
					],
					comparison: [
						{ label: `Net Take-Home (You vs ${benchLabel})`, primaryValue: fmtUSD(active.netAnnual), secondaryValue: fmtUSD(bench.netAnnual) },
						{ label: "Total Taxes / Yr", primaryValue: fmtUSD(active.totalTax), secondaryValue: fmtUSD(bench.totalTax) },
						{
							label: "Cash + Retirement Wealth",
							primaryValue: fmtUSD(activeTotalWealth),
							secondaryValue: fmtUSD(benchTotalWealth),
							highlight: true,
						},
					],
					chartLabel: "Paycheck Dollar Split",
					chart: {
						kind: "breakdown",
						title: "Where every dollar of your gross paycheck goes",
						totalLabel: fmtUSD(active.grossAnnual),
						unit: "$",
						items: [
							{ label: "Take-Home Pay", value: Math.round(active.netAnnual), color: "#0f766e" },
							{ label: "Federal Tax", value: Math.round(active.federalTax), color: "#d97706" },
							{ label: "State Tax", value: Math.round(active.stateTax), color: "#ea580c" },
							{ label: "Social Security & Medicare", value: Math.round(active.socialSecurity + active.medicare), color: "#475569" },
							{ label: "Your 401(k)", value: Math.round(active.employee401k), color: "#10b981" },
						],
					},
					alternateChart: {
						label: "Your Offer vs. Baseline",
						chart: {
							kind: "bar",
							title: `Annual Cash + Retirement: Your Offer vs. ${benchLabel}`,
							unit: "$",
							stacked: true,
							items: [
								{
									label: "Your Adjusted Offer",
									values: [
										{ name: "Take-Home Pay", value: Math.round(active.netAnnual), color: "#0f766e" },
										{ name: "401(k) + Match", value: Math.round(active.employee401k + active.employerMatch), color: "#10b981" },
									],
								},
								{
									label: benchLabel,
									values: [
										{ name: "Take-Home Pay", value: Math.round(bench.netAnnual), color: "#0f766e" },
										{ name: "401(k) + Match", value: Math.round(bench.employee401k + bench.employerMatch), color: "#10b981" },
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
				question: "Which item reduces your federal taxable income while still counting toward FICA payroll taxes?",
				options: ["Pre-tax 401(k) contributions", "Federal tax refund", "Overdraft fees", "Rent payments"],
				correctIndex: 0,
				explanation: "Traditional 401(k) contributions lower federal and most state income taxes, while FICA (7.65%) still applies to gross wages.",
			},
		],
	},
	{
		slug: "debit-checking-emergency-fund",
		number: 2,
		stageId: "stage-1",
		title: "Debit Cards, Checking & Your Emergency Fund",
		subtitle: "Why keeping extra cash in a 0.01% checking account costs you twice.",
		readMinutes: 3,
		sections: [
			{
				heading: "How it works: checking is for bills; HYSA is for backup cash",
				body: [
					"Your [[Debit Card|debit-card]] pulls straight from checking, making it simple for daily bills—unless a surprise charge triggers a $35 [[Overdraft Fee|overdraft-fee]]. Keeping ~1 month of expenses as a checking buffer prevents bounced payments while capping exposure if your card is lost.",
					"Your [[Emergency Fund|emergency-fund]] belongs in a [[High-Yield Savings Account (HYSA)|hysa]]. Big-bank savings often pay 0.01% APY, while online HYSAs pay around 4%+ APY with the exact same FDIC protection—turning a $1,800 repair into a quick transfer instead of 24% credit card debt.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Using idle cash beats carrying 24% APR debt—every $1 left on a card costs 24¢/yr while checking earns 0.01¢.",
					"Turn off 'courtesy overdraft' on debit cards so declining at the register replaces $35 bank fees.",
					"Separate checking from HYSA so emergency reserves stay out of sight until a genuine shock hits.",
				],
			},
		],
		myths: [
			{
				myth: "Leaving $6,000 in my regular checking account is safest and doesn't cost me anything.",
				reality:
					"At 0.01%, $6,000 earns $0.60 a year while inflation erodes it—plus one lost [[Debit Card|debit-card]] exposes your whole cushion. Putting $4,000+ into a 4.2% [[HYSA|hysa]] earns real interest and shields your emergency cash.",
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
					"Start with $1,000–$2,000 in an [[HYSA|hysa]] to stop minor car or medical shocks from hitting credit cards, then build up to 3–6 months of core living expenses.",
			},
			{
				question: "Are high-yield online savings accounts actually safe?",
				answer:
					"Yes—as long as the bank is FDIC-insured (or NCUA-insured for credit unions), deposits up to $250,000 per depositor carry the exact same federal backing as brick-and-mortar banks.",
			},
			{
				question: "Should I pay off 24% credit card debt before building a full 6-month HYSA?",
				answer:
					"Keep a small 1-month buffer in your [[Emergency Fund|emergency-fund]] so surprises don't push you deeper into debt, then attack 20%+ APR balances aggressively.",
			},
		],
		scenario: {
			prompt: "You've saved $4,500 after starting work. Then a $1,800 transmission repair hits. How do you structure your cash?",
			choices: [
				{
					id: "hysa-buffer",
					label: "Keep $1,000 in Checking + $3,500 in 4.2% HYSA",
					summary: "Pay the $1,800 repair in cash from HYSA and keep compounding.",
					defaults: { cashSaved: 4_500, repairCost: 1_800, hysaApy: 4.2, cardApr: 24 },
				},
				{
					id: "checking-plus-card",
					label: "Leave cash in 0.01% Checking & put repair on 24% Card",
					summary: "Keep cash idle at 0.01% and pay $120/mo toward the repair card.",
					defaults: { cashSaved: 4_500, repairCost: 1_800, hysaApy: 4.2, cardApr: 24 },
				},
			],
			controls: [
				{ id: "cashSaved", kind: "range", label: "Starting Emergency Savings", min: 500, max: 12_000, step: 250, unit: "$" },
				{ id: "repairCost", kind: "range", label: "Unexpected Car Repair", min: 400, max: 4_000, step: 100, unit: "$" },
				{ id: "hysaApy", kind: "range", label: "HYSA APY", min: 0.5, max: 5.5, step: 0.1, unit: "%" },
				{ id: "cardApr", kind: "range", label: "Credit Card APR (if financed)", min: 15, max: 30, step: 1, unit: "%" },
			],
			evaluate: (choiceId, inputs) => {
				const cash = clamp(getNumInput(inputs, "cashSaved", 4_500), 500, 12_000);
				const repair = clamp(getNumInput(inputs, "repairCost", 1_800), 400, 4_000);
				const hysaApy = clamp(getNumInput(inputs, "hysaApy", 4.2), 0.5, 5.5) / 100;
				const cardApr = clamp(getNumInput(inputs, "cardApr", 24), 15, 30) / 100;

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
							? `With the same $120/mo budget over 5 years, paying cash leaves ${fmtUSD(remainingCash)} earning ${fmtPct(hysaApy)} APY and reaches ${fmtUSD(hysaPlan.netWorth)} net cash (${fmtUSD(hysaPlan.savingsInterest)} interest earned).`
							: `Directing $120/mo to the ${fmtPct(cardApr, 0)} card ${cardPlan.payoffMonths === null ? `still leaves ${fmtUSD(cardPlan.remainingDebt)} unpaid after 60 months` : `takes ${cardPlan.payoffMonths} months`} and burns ${fmtUSD(cardPlan.cardInterest)} in interest${cardPlan.payoffMonths === null ? "" : " before savings resume"}—leaving ${fmtUSD(cardPlan.netWorth)} net cash vs ${fmtUSD(hysaPlan.netWorth)} in the HYSA plan.`,
					verdictTone: choiceId === "hysa-buffer" && shortfall === 0 ? "good" : "warn",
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
						{ label: "5-Yr Net Cash Worth", value: fmtUSD(activePlan.netWorth), hint: `${fmtUSD(activePlan.savingsInterest)} interest earned` },
						{ label: "Cash Left Day 1", value: fmtUSD(choiceId === "hysa-buffer" ? remainingCash : cash), hint: choiceId === "hysa-buffer" && shortfall > 0 ? `${fmtUSD(shortfall)} financed` : choiceId === "hysa-buffer" ? "Zero debt" : `${fmtUSD(repair)} put on card` },
					],
					comparison: [
						{ label: "5-Yr Savings Interest Earned", primaryValue: fmtUSD(hysaPlan.savingsInterest), secondaryValue: fmtUSD(cardPlan.savingsInterest) },
						{ label: "Card Interest Lost", primaryValue: fmtUSD(hysaPlan.cardInterest), secondaryValue: fmtUSD(cardPlan.cardInterest) },
						{ label: "5-Yr Net Worth ($120/mo Budget)", primaryValue: fmtUSD(hysaPlan.netWorth), secondaryValue: fmtUSD(cardPlan.netWorth), highlight: true },
					],
					chart: {
						kind: "bar",
						title: "5-Year Net Cash Worth (Equal $120/mo Cash Flow)",
						unit: "$",
						items: [
							{ label: "HYSA Cash Plan", values: [{ name: "5-Yr Net Worth", value: Math.max(0, Math.round(hysaPlan.netWorth)), color: "#0f766e" }] },
							{
								label: "0.01% + Card Plan",
								values: [{ name: "5-Yr Net Worth", value: Math.max(0, Math.round(cardPlan.netWorth)), color: "#d97706" }],
							},
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "Why do most planners keep ~1 month of bills in checking and the rest of their emergency fund in an HYSA?",
				options: [
					"Checks clear easily while the HYSA earns 4%+ APY and separates emergency cash from daily spending",
					"HYSAs let you spend with zero overdraft risk even when empty",
					"Checking accounts are never FDIC insured",
					"HYSAs lock your money for 10 years",
				],
				correctIndex: 0,
				explanation: "Splitting checking and HYSA prevents accidental spending and earns meaningful interest while staying liquid.",
			},
		],
	},
	{
		slug: "moving-out-roommates",
		number: 3,
		stageId: "stage-1",
		title: "Moving Out: Living Alone vs. Roommates",
		subtitle: "The single biggest fixed expense decision of your twenties.",
		readMinutes: 3,
		sections: [
			{
				heading: "How it works: housing sets the ceiling on everything else",
				body: [
					"Before signing a lease, tally the refundable [[Security Deposit|security-deposit]], first-month rent, utilities, internet, and renters insurance—not just the sticker rent. The [[30% Housing Rule|thirty-percent-rule]] targets keeping total housing under 30% of gross income.",
					"Renting a solo studio early in your career often consumes 40%–50% of take-home pay. Splitting a 2-bedroom apartment cuts rent, power, and internet simultaneously, freeing $500–$800 every month for emergency savings and retirement.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Budget ~2x monthly rent upfront to cover first month plus your security deposit and utility hookups.",
					"Sign clear roommate agreements covering lease dates, split bills, and guest/cleaning expectations.",
					"Automate the monthly rent savings directly into an HYSA or brokerage on payday so lifestyle creep never eats it.",
				],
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
				question: "Is the 30% housing rule based on gross pay or take-home pay?",
				answer:
					"The traditional [[30% Housing Rule|thirty-percent-rule]] uses gross pay including utilities, though in high-tax or high-debt budgets aiming for 30%–35% of take-home pay keeps cash flow much healthier.",
			},
			{
				question: "How much cash should I save before moving out for the first time?",
				answer:
					"Aim for first month's rent + [[Security Deposit|security-deposit]] + ~$500 for utility hookups and basics—typically 2x–2.5x monthly rent before touching your emergency fund.",
			},
			{
				question: "What protects me financially when signing a joint lease with roommates?",
				answer:
					"Check whether your lease is 'joint and several' (meaning anyone can be billed if a roommate skips out), confirm utility accounts are shared transparently, and write down move-out rules upfront.",
			},
		],
		scenario: {
			prompt: "You earn $4,500/month gross (~$3,450 take-home). Do you rent a solo studio or split a 2-bedroom?",
			choices: [
				{
					id: "roommates",
					label: "Split a 2-Bedroom ($1,050/mo total housing)",
					summary: "Stays within the 30% rule and invests the monthly savings.",
					defaults: { grossMonthly: 4_500, soloCost: 1_750, splitCost: 1_050, years: 5 },
				},
				{
					id: "solo",
					label: "Rent a Solo Studio ($1,750/mo total housing)",
					summary: "Full privacy, 39% of gross pay, nearly zero leftover margin.",
					defaults: { grossMonthly: 4_500, soloCost: 1_750, splitCost: 1_050, years: 5 },
				},
			],
			controls: [
				{ id: "grossMonthly", kind: "range", label: "Monthly Gross Pay", min: 2_800, max: 9_000, step: 100, unit: "$" },
				{ id: "soloCost", kind: "range", label: "Solo Studio + Utilities", min: 1_100, max: 3_000, step: 50, unit: "$" },
				{ id: "splitCost", kind: "range", label: "Your Share of 2-Bed + Utilities", min: 600, max: 2_000, step: 50, unit: "$" },
				{ id: "years", kind: "range", label: "Years Investing the Difference", min: 1, max: 15, step: 1, unit: "yrs" },
			],
			evaluate: (choiceId, inputs) => {
				const gross = clamp(getNumInput(inputs, "grossMonthly", 4_500), 2_800, 9_000);
				const solo = clamp(getNumInput(inputs, "soloCost", 1_750), 1_100, 3_000);
				const split = clamp(getNumInput(inputs, "splitCost", 1_050), 600, 2_000);
				const years = clamp(getNumInput(inputs, "years", 5), 1, 15);

				const monthlyDiff = Math.max(0, solo - split);
				const invested = calcCompound({ principal: 0, monthly: monthlyDiff, annualRate: 0.07, years });
				const soloRatio = solo / gross;
				const splitRatio = split / gross;
				const activeRatio = choiceId === "roommates" ? splitRatio : soloRatio;

				return {
					verdictTitle:
						choiceId === "roommates"
							? `Roommate plan frees ${fmtUSD(monthlyDiff)}/mo -> ${fmtUSD(invested.finalBalance)} in ${years} yrs`
							: `Solo studio eats ${fmtPct(soloRatio, 0)} of gross income (${fmtUSD(monthlyDiff)}/mo opportunity cost)`,
					verdictBody: `At ${fmtUSD(gross)}/mo gross, 30% is ${fmtUSD(gross * 0.3)}/mo. Splitting rent keeps housing at ${fmtPct(splitRatio, 0)} and turns ${fmtUSD(monthlyDiff)}/mo of savings into ${fmtUSD(invested.finalBalance)} at 7% annual return.`,
					verdictTone: activeRatio <= 0.3 ? "good" : activeRatio <= 0.36 ? "caution" : "warn",
					metrics: [
						{ label: "Your Housing Ratio", value: fmtPct(activeRatio, 0), hint: "Target <= 30% of gross" },
						{ label: "Monthly Cash Freed", value: fmtUSD(monthlyDiff), hint: "Solo minus split" },
						{ label: `${years}-Yr Invested Wealth`, value: fmtUSD(invested.finalBalance), hint: `${fmtUSD(invested.totalGrowth)} market growth` },
					],
					comparison: [
						{ label: "Monthly Housing Cost", primaryValue: fmtUSD(split), secondaryValue: fmtUSD(solo) },
						{ label: "% of Gross Income", primaryValue: fmtPct(splitRatio, 0), secondaryValue: fmtPct(soloRatio, 0) },
						{ label: `${years}-Yr Invested Surplus`, primaryValue: fmtUSD(invested.finalBalance), secondaryValue: "$0", highlight: true },
					],
					chart: {
						kind: "line",
						title: "Invested Rent Savings Over Time (7% return)",
						xLabel: "Years",
						yFormat: "$",
						series: [
							{
								name: "Roommate Savings Portfolio",
								color: "#0f766e",
								points: invested.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })),
							},
							{
								name: "Total Cash Contributed",
								color: "#64748b",
								points: invested.series.map((p) => ({ x: p.year, y: Math.round(p.contributed) })),
							},
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "According to the 30% housing rule, what is the target ceiling for rent + utilities on a $5,000/month gross salary?",
				options: ["$1,000/mo", "$1,500/mo", "$2,250/mo", "$3,000/mo"],
				correctIndex: 1,
				explanation: "30% of $5,000 is $1,500/month—leaving room for taxes, savings, food, and transportation.",
			},
		],
	},
];
