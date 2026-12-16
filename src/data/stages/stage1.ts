import {
	calcCompound,
	calcCreditCardPayoff,
	calcPaycheck,
	clamp,
	fmtPct,
	fmtUSD,
	type StateId,
} from "../../finance/math.ts";
import { getNumInput, getStrInput, type Lesson } from "../types.ts";

const VALID_STATES = new Set<StateId>(["tx", "fl", "co", "il", "ca", "ny"]);
const asStateId = (v: string): StateId => (VALID_STATES.has(v as StateId) ? (v as StateId) : "co");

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
				heading: "Why your first paycheck feels smaller than expected",
				body: [
					"If you sign a $58,000 job offer, dividing by 12 gives $4,833 a month—but that number is your [[Gross Pay|gross-pay]]. Before a cent reaches your checking account, payroll withholds federal income tax, state income tax (in most states), and [[FICA Taxes|fica]].",
					"What actually lands in your bank account is your [[Net Pay|net-pay]]. Meanwhile, a job with a slightly lower headline salary can easily beat a flashier offer if it includes a 401(k) [[employer match|employer-match]] or lives in a lower-tax state.",
				],
				bullets: [
					"Federal & state income taxes withhold money toward your annual tax bill.",
					"FICA takes 7.65% from every paycheck (6.2% Social Security + 1.45% Medicare).",
					"Employer benefits like a 401(k) match add real compensation that never appears in take-home cash.",
				],
			},
		],
		myth: {
			myth: "The job with the highest base salary always leaves you wealthiest.",
			reality:
				"A $62,000 job in a high-tax state with zero match can leave you with less total wealth and nearly the same [[Net Pay|net-pay]] as a $58,000 offer in a lower-tax state with a 4% [[401(k)|401k]] match.",
		},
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
				const state = asStateId(getStrInput(inputs, "state", "co"));
				const k401Pct = clamp(getNumInput(inputs, "k401Pct", 4), 0, 15);
				const matchPct = clamp(getNumInput(inputs, "matchPct", 4), 0, 6);

				const active = calcPaycheck({
					grossAnnual: gross,
					stateId: state,
					preTax401kPct: k401Pct,
					employerMatchPct: matchPct,
				});
				const altA = calcPaycheck({ grossAnnual: 58_000, stateId: "co", preTax401kPct: 4, employerMatchPct: 4 });
				const altB = calcPaycheck({ grossAnnual: 62_000, stateId: "ca", preTax401kPct: 4, employerMatchPct: 0 });
				const activeTotalWealth = active.netAnnual + active.employee401k + active.employerMatch;

				return {
					verdictTitle:
						choiceId === "offer-a"
							? `Offer A builds ${fmtUSD(activeTotalWealth)}/yr in cash + retirement`
							: `Offer B pays ${fmtUSD(active.netBiweekly)} biweekly (${fmtPct(active.effectiveTaxRate)} effective tax)`,
					verdictBody:
						"Compare the baseline offers side-by-side: Offer A ($58k CO + 4% match) delivers nearly identical total wealth to Offer B ($62k CA, no match) before even counting California's higher living costs. Adjust the sliders to inspect your own job offer.",
					verdictTone: active.employerMatch > 0 ? "good" : "caution",
					metrics: [
						{ label: "Biweekly Take-Home", value: fmtUSD(active.netBiweekly), hint: "26 paychecks / year" },
						{ label: "Total Taxes", value: fmtUSD(active.totalTax), hint: fmtPct(active.effectiveTaxRate) + " effective" },
						{ label: "401(k) + Match", value: fmtUSD(active.employee401k + active.employerMatch), hint: `${fmtUSD(active.employerMatch)} free match` },
					],
					comparison: [
						{ label: "Net Take-Home / Yr", primaryValue: fmtUSD(altA.netAnnual), secondaryValue: fmtUSD(altB.netAnnual) },
						{ label: "Total Taxes / Yr", primaryValue: fmtUSD(altA.totalTax), secondaryValue: fmtUSD(altB.totalTax) },
						{
							label: "Cash + Retirement Wealth",
							primaryValue: fmtUSD(altA.netAnnual + altA.employee401k + altA.employerMatch),
							secondaryValue: fmtUSD(altB.netAnnual + altB.employee401k + altB.employerMatch),
							highlight: true,
						},
					],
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
				heading: "Checking is for bills; HYSA is for backup cash",
				body: [
					"Your [[Debit Card|debit-card]] pulls straight from checking, making it great for daily budgeting—unless a surprise charge triggers a $35 [[Overdraft Fee|overdraft-fee]]. Keep ~1 month of expenses as a checking buffer, then move your [[Emergency Fund|emergency-fund]] to a [[High-Yield Savings Account (HYSA)|hysa]].",
					"Traditional big-bank savings accounts often pay 0.01% APY, while online HYSAs pay around 4%+ APY with the exact same FDIC insurance. When a $1,800 car repair hits, cash in an HYSA solves it in one day instead of trapping you at 24% APR.",
				],
			},
		],
		myth: {
			myth: "Leaving $6,000 in my regular checking account is safest and doesn't cost me anything.",
			reality:
				"At 0.01%, $6,000 earns $0.60 a year while inflation erodes it—plus one lost [[Debit Card|debit-card]] exposes your whole cushion. Putting $4,000+ into a 4.2% [[HYSA|hysa]] earns real interest and shields your emergency cash.",
		},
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
					defaults: { cashSaved: 4_500, repairCost: 1_800, hysaApy: 0.01, cardApr: 24 },
				},
			],
			controls: [
				{ id: "cashSaved", kind: "range", label: "Starting Emergency Savings", min: 500, max: 12_000, step: 250, unit: "$" },
				{ id: "repairCost", kind: "range", label: "Unexpected Car Repair", min: 400, max: 4_000, step: 100, unit: "$" },
				{ id: "hysaApy", kind: "range", label: "HYSA APY", min: 0.1, max: 5.5, step: 0.1, unit: "%" },
				{ id: "cardApr", kind: "range", label: "Credit Card APR (if financed)", min: 15, max: 30, step: 1, unit: "%" },
			],
			evaluate: (choiceId, inputs) => {
				const cash = clamp(getNumInput(inputs, "cashSaved", 4_500), 500, 12_000);
				const repair = clamp(getNumInput(inputs, "repairCost", 1_800), 400, 4_000);
				const hysaApy = clamp(getNumInput(inputs, "hysaApy", 4.2), 0.1, 5.5) / 100;
				const cardApr = clamp(getNumInput(inputs, "cardApr", 24), 15, 30) / 100;

				const remainingCash = Math.max(0, cash - repair);
				const shortfall = Math.max(0, repair - cash);
				const hysa5Yr = calcCompound({ principal: remainingCash, monthly: 100, annualRate: hysaApy, years: 5 });
				const cardPayoff = calcCreditCardPayoff({
					balance: choiceId === "checking-plus-card" ? repair : shortfall,
					apr: cardApr,
					monthlyPayment: 120,
				});
				const idle5Yr = calcCompound({ principal: cash, monthly: 100, annualRate: 0.0001, years: 5 });

				const netWithHysa = hysa5Yr.finalBalance - (choiceId === "hysa-buffer" ? cardPayoff.totalInterest : 0);
				const netWithCard = idle5Yr.finalBalance - repair - cardPayoff.totalInterest;

				return {
					verdictTitle:
						choiceId === "hysa-buffer"
							? `Cash cushion absorbs the ${fmtUSD(repair)} shock cleanly`
							: `Financing the repair adds ${fmtUSD(cardPayoff.totalInterest)} in card interest`,
					verdictBody:
						choiceId === "hysa-buffer"
							? `Paying in cash leaves ${fmtUSD(remainingCash)} earning ${fmtPct(hysaApy)} APY. Adding $100/mo rebuilds your emergency fund to ${fmtUSD(hysa5Yr.finalBalance)} in 5 years.`
							: `Putting ${fmtUSD(repair)} on a ${fmtPct(cardApr, 0)} card at $120/mo takes ${cardPayoff.payoffMonths ?? 60} months and wastes ${fmtUSD(cardPayoff.totalInterest)} on interest while idle checking earns pennies.`,
					verdictTone: choiceId === "hysa-buffer" && shortfall === 0 ? "good" : "warn",
					metrics: [
						{ label: "Repair Interest Cost", value: fmtUSD(cardPayoff.totalInterest), hint: choiceId === "hysa-buffer" && shortfall === 0 ? "Paid in cash" : "Card APR drag" },
						{ label: "5-Yr HYSA Balance", value: fmtUSD(hysa5Yr.finalBalance), hint: `${fmtUSD(hysa5Yr.totalGrowth)} interest earned` },
						{ label: "Cash Left After Shock", value: fmtUSD(remainingCash), hint: shortfall > 0 ? `${fmtUSD(shortfall)} financed` : "Zero debt" },
					],
					comparison: [
						{ label: "Interest Earned (5 yrs)", primaryValue: fmtUSD(hysa5Yr.totalGrowth), secondaryValue: fmtUSD(idle5Yr.totalGrowth) },
						{ label: "Repair Interest Lost", primaryValue: "$0", secondaryValue: fmtUSD(calcCreditCardPayoff({ balance: repair, apr: cardApr, monthlyPayment: 120 }).totalInterest) },
						{ label: "5-Yr Net Cash Advantage", primaryValue: fmtUSD(netWithHysa), secondaryValue: fmtUSD(netWithCard), highlight: true },
					],
					chart: {
						kind: "bar",
						title: "5-Year Net Cash vs. Interest Drag",
						unit: "$",
						items: [
							{ label: "HYSA Cash Plan", values: [{ name: "Net Cash", value: Math.round(hysa5Yr.finalBalance), color: "#0f766e" }] },
							{
								label: "0.01% + Card Plan",
								values: [{ name: "Net Cash After Debt", value: Math.max(0, Math.round(netWithCard)), color: "#d97706" }],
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
				heading: "Housing sets the ceiling on everything else",
				body: [
					"Before signing your first lease, factor in the [[Security Deposit|security-deposit]], utilities, internet, and renters insurance—not just base rent. A classic guideline is the [[30% Housing Rule|thirty-percent-rule]]: keeping total housing costs under 30% of gross income.",
					"Living alone in a studio often stretches early-career budgets to 40–50% of take-home pay. Splitting a 2-bedroom apartment with a roommate cuts rent, internet, and utilities sharply, freeing hundreds every month to invest.",
				],
			},
		],
		myth: {
			myth: "Saving $550/month with a roommate is tiny compared to making more money later.",
			reality:
				"Investing $550/month saved from splitting rent for just 5 years grows to over $39,000 at 7%—and if left invested until retirement, compounds into well over $300,000.",
		},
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
