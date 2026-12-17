import {
	type BenchmarkYear,
	getBenchmarks,
	getStateSelectOptions,
	parseStateId,
	type StateId,
} from "../../finance/benchmarks.ts";
import { calcBudgetPlan, calcCompound, calcPaycheck, clamp, fmtPct, fmtUSD } from "../../finance/math.ts";
import {
	getNumInput,
	getStrInput,
	type Lesson,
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
		remainingDebt: debt,
		netWorth: cash - debt,
		savingsInterest,
		cardInterest,
		payoffMonths,
	};
}

export function getStage1Lessons(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): Lesson[] {
	const b = getBenchmarks(year);
	const ssCap = fmtUSD(b.fica.ssWageBase);
	const stdDed = fmtUSD(b.standardDeduction.single);
	const stateProfile = b.stateProfiles.get(defaultState) ?? b.defaultStateProfile;
	const stateName = stateProfile.name;
	const stateAbbr = defaultState.toUpperCase();
	const stateTaxDesc =
		stateProfile.kind === "none"
			? "0% state tax"
			: stateProfile.kind === "flat"
				? `Flat ${stateAbbr} tax`
				: `Progressive ${stateAbbr} tax`;

	return [
	{
		slug: "first-job-paycheck",
		number: 1,
		stageId: "stage-1",
		title: "Your First Job & Paycheck",
		subtitle: "Why a higher salary doesn't always mean more money in your pocket.",
		readMinutes: 3,
		sections: [
			{
				heading: "What & Why",
				body: [
					"A job offer usually quotes your yearly salary—the total pay before anything is taken out. Your paycheck is what is left after taxes and job benefits are automatically subtracted.",
					"Knowing the difference matters because you pay rent and groceries with what lands in your bank account, not the big number on your offer letter. Comparing total take-home pay and benefits helps you pick the job that actually leaves you better off.",
				],
			},
			{
				heading: "How It Works",
				body: [
					`Your first paycheck often feels smaller than expected because of how payroll deductions stack up. If you sign a $58,000 offer, dividing by 12 gives $4,833 a month—but that is your [[Gross Pay|gross-pay]]. Before cash reaches checking, payroll withholds federal income tax, state income tax (in most states), and [[FICA Taxes|fica]] (6.2% Social Security up to ${ssCap} plus 1.45% Medicare).`,
					"What actually lands in your bank account is your [[Net Pay|net-pay]]. Meanwhile, a slightly lower salary with a 401(k) [[employer match|employer-match]] or lower state taxes often builds more first-year wealth than a flashier headline number.",
				],
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Compare total compensation (net pay + employee 401(k) + employer match), not base salary alone.",
					"FICA deducts 7.65% from every dollar of gross wages—even dollars deferred into a [[traditional 401(k)|traditional-retirement]].",
					"High-tax states reduce every paycheck immediately; leaving an employer match unclaimed forfeits an instant 100% return.",
				],
			},
		],
		mistakes: [
			{
				stakes: "22% Tax + Clawback",
				mistake: "Spending a signing bonus before checking withholding and repayment clauses.",
				instead:
					"Expect ~22% federal supplemental tax plus [[FICA|fica]] and state tax, and check whether leaving within 12–24 months triggers repayment.",
			},
			{
				stakes: "30-Day Hard Deadline",
				mistake: "Missing your new-hire benefits enrollment window.",
				instead:
					"Calendar HR's 30-day deadline on day one to enroll in health coverage and set your [[401(k)|401k]] contribution to capture the full [[Employer Match|employer-match]].",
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
					"Most salaried workers get paid 26 biweekly paychecks per year—so two months have 3 paydays—and health [[premiums|insurance-premium]], parking, and state taxes all subtract from [[Gross Pay|gross-pay]].",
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
					`[[FICA Taxes|fica]] is a flat 7.65% from dollar one up to ${ssCap}, whereas federal income tax starts at 0% on your first ${stdDed} standard deduction and climbs gradually.`,
			},
			{
				question: "What if my employer match has a vesting schedule?",
				answer:
					"Your own 401(k) contributions are 100% yours immediately, while matching dollars may vest over 1–4 years—still grab the full match unless you already plan to leave before vesting.",
			},
		],
		stories: [
			{
				era: "2022–2024 Remote Work Wave",
				title: "Why Six-Figure Tech Workers Left High-Tax Coastal Hubs",
				summary:
					"When remote work normalized in 2022–2024, engineers moving from California or New York City to 0%-income-tax states like Texas, Florida, or Washington immediately gave themselves a 7%–11% raise in [[Net Pay|net-pay]] without changing their [[Gross Pay|gross-pay]]—saving $6,000–$12,000+ per year on the exact same salary.",
				takeaway:
					"Always judge an offer by take-home pay plus employer retirement match in that specific state, never by the headline salary number alone.",
			},
		],
		scenario: {
			prompt: "You have two entry-level offers on the table. Which offer leaves you better off in year one?",
			choices: [
				{
					id: "offer-a",
					label: `Offer A: $58,000 in ${stateName} + 4% Match`,
					summary: `${stateTaxDesc} plus $2,320/yr free retirement match.`,
					defaults: { gross: 58_000, state: defaultState, k401Pct: 4, matchPct: 4 },
				},
				{
					id: "offer-b",
					label: `Offer B: $62,000 in ${stateName} + 0% Match`,
					summary: `$4,000 higher base salary in ${stateAbbr}, zero employer match.`,
					defaults: { gross: 62_000, state: defaultState, k401Pct: 4, matchPct: 0 },
				},
			],
			controls: [
				{ id: "gross", kind: "range", label: "Annual Gross Salary", min: 35_000, max: 120_000, step: 1_000, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Work State",
					options: getStateSelectOptions(year),
				},
				{ id: "k401Pct", kind: "range", label: "Your 401(k) Contribution", min: 0, max: 15, inputMax: 100, step: 1, unit: "%" },
				{ id: "matchPct", kind: "range", label: "Employer Match", min: 0, max: 6, inputMax: 100, step: 1, unit: "%" },
			],
			evaluate: (choiceId, inputs) => {
				const gross = clamp(getNumInput(inputs, "gross", 58_000), 35_000, MAX_RANGE_DOLLARS);
				const state = parseStateId(getStrInput(inputs, "state", defaultState), defaultState);
				const k401Pct = clamp(getNumInput(inputs, "k401Pct", 4), 0, 100);
				const matchPct = clamp(getNumInput(inputs, "matchPct", 4), 0, 100);

				const active = calcPaycheck({
					grossAnnual: gross,
					stateId: state,
					preTax401kPct: k401Pct,
					employerMatchPct: matchPct,
					year,
				});
				const bench =
					choiceId === "offer-b"
						? calcPaycheck({ grossAnnual: 58_000, stateId: defaultState, preTax401kPct: 4, employerMatchPct: 4, year })
						: calcPaycheck({ grossAnnual: 62_000, stateId: defaultState, preTax401kPct: 4, employerMatchPct: 0, year });
				const benchLabel = choiceId === "offer-b" ? `Offer A ($58k ${stateAbbr})` : `Offer B ($62k ${stateAbbr})`;
				const activeTotalWealth = active.netAnnual + active.employee401k + active.employerMatch;
				const benchTotalWealth = bench.netAnnual + bench.employee401k + bench.employerMatch;
				const wealthDiff = activeTotalWealth - benchTotalWealth;

				return {
					verdictTitle:
						choiceId === "offer-a"
							? `Your Offer builds ${fmtUSD(activeTotalWealth)}/yr in cash + retirement`
							: `Your Offer pays ${fmtUSD(active.netBiweekly)} biweekly (${fmtPct(active.effectiveTaxRate)} effective tax)`,
					verdictBody: `Compared against ${benchLabel} (${fmtUSD(benchTotalWealth)} total wealth), your adjusted offer lands ${wealthDiff === 0 ? "even" : `${fmtUSD(Math.abs(wealthDiff))}/yr ${wealthDiff > 0 ? "ahead" : "behind"}`} in cash + retirement wealth (${fmtUSD(active.employerMatch)} from employer match).`,
					verdictTone: active.employerMatch > 0 ? "good" : "caution",
					metrics: [
						{ label: "Biweekly Take-Home", value: fmtUSD(active.netBiweekly), hint: "26 paychecks / year" },
						{ label: "Total Taxes", value: fmtUSD(active.totalTax), hint: fmtPct(active.effectiveTaxRate) + " effective" },
						{ label: "401(k) + Match", value: fmtUSD(active.employee401k + active.employerMatch), hint: `${fmtUSD(active.employerMatch)} free match` },
					],
					comparisonColumns: ["Your Offer", benchLabel],
					comparison: [
						{ label: "Annual Net Take-Home", primaryValue: fmtUSD(active.netAnnual), secondaryValue: fmtUSD(bench.netAnnual) },
						{ label: "Total Taxes / Yr", primaryValue: fmtUSD(active.totalTax), secondaryValue: fmtUSD(bench.totalTax) },
						{
							label: "Cash + Retirement Wealth",
							primaryValue: fmtUSD(activeTotalWealth),
							secondaryValue: fmtUSD(benchTotalWealth),
							highlight: true,
						},
					],
					chartLabel: "Paycheck Waterfall",
					chart: {
						kind: "waterfall",
						title: "Annual Paycheck Waterfall: Gross Salary to Net Take-Home",
						unit: "$",
						steps: [
							{ label: "Gross Pay", value: Math.round(active.grossAnnual), isTotal: true, color: "#0284c7" },
							{ label: "401(k) Deferral", value: -Math.round(active.employee401k), color: "#10b981" },
							{ label: "Federal Tax", value: -Math.round(active.federalTax), color: "#d97706" },
							{ label: "State Tax", value: -Math.round(active.stateTax), color: "#ea580c" },
							{ label: "FICA Tax", value: -Math.round(active.socialSecurity + active.medicare), color: "#64748b" },
							{ label: "Take-Home Net", value: Math.round(active.netAnnual), isTotal: true, color: "#0f766e" },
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
					"Separate checking from HYSA so emergency reserves stay out of sight until a genuine shock hits.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Direct Checking Risk",
				mistake: "Using a debit card for hotels, rental cars, or unfamiliar online checkouts.",
				instead:
					"Holds and fraud on a [[Debit Card|debit-card]] freeze your rent checking account—use a credit card paid in full or a separate spending account.",
			},
			{
				stakes: "Market & Rate Drift",
				mistake: "Investing emergency cash in stocks—or ignoring a bank that quietly slashes your APY.",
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
					"Start with $1,000–$2,000 in an [[HYSA|hysa]] to stop minor car or medical shocks from hitting credit cards, then build up to 3–6 months of core living expenses.",
			},
			{
				question: "Are high-yield online savings accounts actually safe?",
				answer:
					"Yes—as long as the bank is [[FDIC-insured (or NCUA-insured for credit unions)|fdic-insurance]], deposits up to $250,000 per depositor carry the exact same federal backing as brick-and-mortar banks.",
			},
			{
				question: "Should I pay off 24% credit card debt before building a full 6-month HYSA?",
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
				const cash = clamp(getNumInput(inputs, "cashSaved", 4_500), 500, MAX_RANGE_DOLLARS);
				const repair = clamp(getNumInput(inputs, "repairCost", 1_800), 400, MAX_RANGE_DOLLARS);
				const hysaApy = clamp(getNumInput(inputs, "hysaApy", 4.2), 0.5, MAX_RANGE_PCT) / 100;
				const cardApr = clamp(getNumInput(inputs, "cardApr", 24), 15, MAX_RANGE_PCT) / 100;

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
					comparisonColumns: ["HYSA Cash Plan", "0.01% + Card"],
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
							{ label: "HYSA Cash Plan", values: [{ name: "5-Yr Net Worth", value: Math.round(hysaPlan.netWorth), color: "#0f766e" }] },
							{
								label: "0.01% + Card Plan",
								values: [{ name: "5-Yr Net Worth", value: Math.round(cardPlan.netWorth), color: "#d97706" }],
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
					"Sign clear roommate agreements covering lease dates, split bills, and guest/cleaning expectations.",
					"Automate the monthly rent savings directly into an HYSA or brokerage on payday so lifestyle creep never eats it.",
				],
			},
		],
		mistakes: [
			{
				stakes: "100% Joint Liability",
				mistake: "Signing a shared lease without realizing you owe the full rent if a roommate bails.",
				instead:
					"Most joint leases carry joint-and-several liability—vet roommates' income carefully, ask about individual-room leases, and hold extra buffer cash.",
			},
			{
				stakes: "Forfeited Deposit",
				mistake: "Skipping move-in photos and getting billed for pre-existing wear at move-out.",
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
				const gross = clamp(getNumInput(inputs, "grossMonthly", 4_500), 2_800, MAX_RANGE_DOLLARS);
				const solo = clamp(getNumInput(inputs, "soloCost", 1_750), 1_100, MAX_RANGE_DOLLARS);
				const split = clamp(getNumInput(inputs, "splitCost", 1_050), 600, MAX_RANGE_DOLLARS);
				const years = clamp(getNumInput(inputs, "years", 5), 1, MAX_RANGE_YEARS);

				const monthlyDiff = Math.max(0, solo - split);
				const invested = calcCompound({ principal: 0, monthly: monthlyDiff, annualRate: 0.07, years });
				const soloRatio = solo / gross;
				const splitRatio = split / gross;
				const activeRatio = choiceId === "roommates" ? splitRatio : soloRatio;
				const activePct = Math.round(activeRatio * 100);

				return {
					verdictTitle:
						choiceId === "roommates"
							? `Roommate plan frees ${fmtUSD(monthlyDiff)}/mo -> ${fmtUSD(invested.finalBalance)} in ${years} yrs`
							: `Solo studio eats ${fmtPct(soloRatio, 0)} of gross income (${fmtUSD(monthlyDiff)}/mo opportunity cost)`,
					verdictBody: `At ${fmtUSD(gross)}/mo gross, 30% is ${fmtUSD(gross * 0.3)}/mo. Splitting rent keeps housing at ${fmtPct(splitRatio, 0)} and turns ${fmtUSD(monthlyDiff)}/mo of savings into ${fmtUSD(invested.finalBalance)} at 7% annual return.`,
					verdictTone: activePct <= 30 ? "good" : activePct <= 38 ? "caution" : "warn",
					metrics: [
						{ label: "Your Housing Ratio", value: fmtPct(activeRatio, 0), hint: "Target <= 30% of gross" },
						{ label: "Monthly Cash Freed", value: fmtUSD(monthlyDiff), hint: "Solo minus split" },
						{ label: `${years}-Yr Invested Wealth`, value: fmtUSD(invested.finalBalance), hint: `${fmtUSD(invested.totalGrowth)} market growth` },
					],
					comparisonColumns: ["With Roommate", "Solo Studio"],
					comparison: [
						{ label: "Monthly Housing Cost", primaryValue: fmtUSD(split), secondaryValue: fmtUSD(solo) },
						{ label: "% of Gross Income", primaryValue: fmtPct(splitRatio, 0), secondaryValue: fmtPct(soloRatio, 0) },
						{ label: `${years}-Yr Invested Surplus`, primaryValue: fmtUSD(invested.finalBalance), secondaryValue: "$0", highlight: true },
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
								points: invested.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })),
							},
							{
								name: "Total Cash Contributed",
								color: "#64748b",
								points: invested.series.map((p) => ({ x: p.year, y: Math.round(p.contributed) })),
							},
						],
					},
					alternateChart: {
						label: "30% Rule Gauge",
						chart: {
							kind: "gauge",
							title: "Your Housing Ratio vs. 30% Rule Ceiling",
							subtitle: choiceId === "roommates" ? "Splitting a 2-bedroom" : "Renting solo studio",
							value: activePct,
							min: 10,
							max: 60,
							valueLabel: `${activePct}%`,
							subLabel: activePct <= 30 ? "Healthy Margin" : activePct <= 38 ? "Tight Fit" : "Housing Squeeze",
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
				question: "According to the 30% housing rule, what is the target ceiling for rent + utilities on a $5,000/month gross salary?",
				options: ["$1,000/mo", "$1,500/mo", "$2,250/mo", "$3,000/mo"],
				correctIndex: 1,
				explanation: "30% of $5,000 is $1,500/month—leaving room for taxes, savings, food, and transportation.",
			},
		],
	},
	{
		slug: "budgeting-lifestyle-creep",
		number: 4,
		stageId: "stage-1",
		title: "Budgeting, Lifestyle Creep & Sinking Funds",
		subtitle: "How the 50/30/20 framework and banking half of every raise prevent earning more while saving $0.",
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"A budget is simply a rough plan for where your money goes each month—covering bills, fun, upcoming irregular costs, and savings. Lifestyle creep is the slow habit of spending more every time your paycheck grows.",
					"Having a simple plan and guarding against lifestyle creep matters because without guardrails, extra income quietly vanishes into upgrades and subscriptions. A light framework lets you enjoy your money guilt-free while still moving closer to your goals.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"Give every paycheck dollar a job before it leaks. The [[50/30/20 Budget|fifty-thirty-twenty]] keeps budgeting simple without tracking every coffee: aim to keep fixed Needs (housing, groceries, utilities, transit, minimums) near 50% of take-home pay, discretionary Wants plus [[Sinking Funds|sinking-fund]] near 30%, and at least 20% automatically routed to savings and investing on payday.",
					"Most budgets break for two predictable reasons: forgetting irregular costs like car tires and annual insurance (solved by sinking funds) and [[Lifestyle Creep|lifestyle-creep]]—upgrading rent, cars, and subscriptions by 100% of every raise so your savings stays stuck at year-one levels.",
				],
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Automate savings and sinking-fund transfers the morning after payday so spending adapts to what remains.",
					"Pre-commit to banking at least 50% of every future raise or bonus—you still enjoy half the lifestyle upgrade immediately.",
					"When fixed Needs climb past 60%–65% of net pay (high rent + car payment), discretionary cuts barely move the needle—focus on big fixed costs.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Autopay Leaks",
				mistake: "Letting free trials, stacked apps, and annual renewals silently drain checking.",
				instead:
					"Audit 90 days of statements each quarter, cancel unused subscriptions immediately, and set calendar alerts 3 days before free trials convert.",
			},
			{
				stakes: "Fixed-Cost Lock-In",
				mistake: "Upgrading rent and car payments the week a promotion or bonus hits.",
				instead:
					"Wait 90 days to see your true after-tax pay before raising fixed bills so temporary [[Lifestyle Creep|lifestyle-creep]] doesn't lock in permanent stress.",
			},
		],
		myths: [
			{
				myth: "Making $95,000 instead of $55,000 automatically solves saving money—budgeting is only for tight paychecks.",
				reality:
					"Without guardrails against [[Lifestyle Creep|lifestyle-creep]], higher earners routinely upgrade apartments, leases, and dining until a $95k earner saves no more cash than they did at $55k.",
			},
			{
				myth: "Car repairs, wedding gifts, and holiday travel are 'unpredictable emergencies' that belong on a credit card.",
				reality:
					"Your car will need tires and December arrives every year—funding a dedicated [[Sinking Fund|sinking-fund]] in an HYSA turns lumpy annual spikes into smooth monthly line items.",
			},
			{
				myth: "Budgeting means banning fun spending and tracking every $4 purchase in a spreadsheet forever.",
				reality:
					"Once your 20%+ savings and sinking funds automate on payday under the [[50/30/20 Budget|fifty-thirty-twenty]], every remaining dollar in your Wants bucket is guilt-free spending.",
			},
		],
		stories: [
			{
				era: "Contrasting Real Lives",
				title: "Antoine Walker ($108M NBA Earnings) vs. Ronald Read ($8M Janitor Estate)",
				summary:
					"Former NBA All-Star Antoine Walker earned over $108 million during his career, yet luxury cars, oversized housing, and unbridled [[Lifestyle Creep|lifestyle-creep]] drove him into Chapter 7 bankruptcy just two years after retiring. In contrast, Vermont gas-station attendant and janitor Ronald Read quietly saved a high share of modest wages into diversified blue-chip stocks for decades—leaving behind an $8 million estate upon his passing in 2014.",
				takeaway:
					"[[Net Worth|net-worth]] isn't how much enters your checking account—it is the gap between what you earn and what lifestyle creep quietly consumes.",
			},
		],
		faqs: [
			{
				question: "What should go into a sinking fund vs. my regular emergency fund?",
				answer:
					"Keep your [[Emergency Fund|emergency-fund]] strictly for true shocks (layoffs, medical bills, major breakdowns), while a [[Sinking Fund|sinking-fund]] covers known upcoming expenses like auto maintenance, travel, pet vet bills, and gifts.",
			},
			{
				question: "What if living in a high-cost metro pushes my Needs above 50% of take-home pay?",
				answer:
					"Treat 50/30/20 as a compass, not an all-or-nothing rule: if rent puts Needs at 58%, trim Wants toward 22% so investing stays near 20% while you grow income or split housing.",
			},
			{
				question: "Does my 401(k) count inside the 20% savings bucket?",
				answer:
					"Yes! Include employee 401(k), HSA, Roth IRA, and extra debt principal payments when tallying your savings rate (using gross pay or adding payroll deductions back into net pay so the denominator stays consistent).",
			},
		],
		scenario: {
			prompt: "Structure your $4,800/month take-home paycheck and test how saving 50% of annual raises beats lifestyle creep over 10 years:",
			primerChoiceId: "balanced-anti-creep",
			choices: [
				{
					id: "balanced-anti-creep",
					label: "50/30/20 + Save 50% of Raises",
					summary: "Locks in 20% baseline saving plus half of every 4% raise.",
					defaults: { monthlyTakeHome: 4_800, fixedNeedsPct: 50, sinkingMonthly: 300, annualRaisePct: 4, saveRaisePct: 50 },
				},
				{
					id: "lifestyle-creep",
					label: "Lifestyle Creep (Spend 100% of Raises)",
					summary: "Starts at 20% saving, then lets fixed upgrades eat every raise.",
					defaults: { monthlyTakeHome: 4_800, fixedNeedsPct: 50, sinkingMonthly: 300, annualRaisePct: 4, saveRaisePct: 0 },
				},
				{
					id: "fixed-squeeze",
					label: "High-Fixed Squeeze (65% Needs)",
					summary: "Oversized rent & car payment compress monthly investing to ~5%.",
					defaults: { monthlyTakeHome: 4_800, fixedNeedsPct: 65, sinkingMonthly: 300, annualRaisePct: 4, saveRaisePct: 25 },
				},
			],
			controls: [
				{ id: "monthlyTakeHome", kind: "range", label: "Monthly Net Take-Home", min: 2_500, max: 10_000, step: 250, unit: "$" },
				{ id: "fixedNeedsPct", kind: "range", label: "Fixed Needs % of Net Pay", min: 30, max: 75, inputMax: 100, step: 5, unit: "%" },
				{ id: "sinkingMonthly", kind: "range", label: "Monthly Sinking Funds", min: 0, max: 900, step: 50, unit: "$" },
				{ id: "annualRaisePct", kind: "range", label: "Annual Salary Raise", min: 0, max: 8, step: 1, unit: "%" },
				{ id: "saveRaisePct", kind: "range", label: "% of Future Raises Saved", min: 0, max: 100, inputMax: 100, step: 10, unit: "%" },
			],
			evaluate: (_choiceId, inputs) => {
				const monthlyTakeHome = clamp(getNumInput(inputs, "monthlyTakeHome", 4_800), 2_500, MAX_RANGE_DOLLARS);
				const fixedNeedsPct = clamp(getNumInput(inputs, "fixedNeedsPct", 50), 30, 100);
				const sinkingMonthly = clamp(getNumInput(inputs, "sinkingMonthly", 300), 0, MAX_RANGE_DOLLARS);
				const annualRaisePct = clamp(getNumInput(inputs, "annualRaisePct", 4), 0, MAX_RANGE_PCT);
				const saveRaisePct = clamp(getNumInput(inputs, "saveRaisePct", 50), 0, 100);

				const plan = calcBudgetPlan({
					monthlyTakeHome,
					fixedNeedsPct,
					sinkingMonthly,
					annualRaisePct,
					saveRaisePct,
					years: 10,
				});

				return {
					verdictTitle:
						saveRaisePct === 0
							? `Lifestyle creep leaves ${fmtUSD(plan.savingsMonthly)}/mo saving flat for 10 years`
							: `${fmtUSD(plan.savingsMonthly)}/mo Year-1 investing -> ${fmtUSD(plan.smartEndWealth)} in 10 yrs (+${fmtUSD(plan.creepOpportunityCost)})`,
					verdictBody: `After ${fmtUSD(plan.needsMonthly)}/mo Needs (${fixedNeedsPct}%) and ${fmtUSD(plan.sinkingActual)}/mo Sinking Funds, you have ${fmtUSD(plan.wantsMonthly)}/mo Wants and ${fmtUSD(plan.savingsMonthly)}/mo Savings (${plan.savingsRatePct.toFixed(0)}%). Directing ${saveRaisePct}% of ${annualRaisePct}% annual raises to investments lifts Year-10 saving to ${fmtUSD(plan.finalMonthlySmartSave)}/mo.`,
					verdictTone: plan.savingsRatePct >= 18 && saveRaisePct >= 40 ? "good" : plan.savingsRatePct >= 10 ? "caution" : "warn",
					metrics: [
						{ label: "Year-1 Monthly Saving", value: fmtUSD(plan.savingsMonthly), hint: `${plan.savingsRatePct.toFixed(0)}% of net pay` },
						{ label: "Wants + Sinking Funds", value: fmtUSD(plan.wantsMonthly + plan.sinkingActual), hint: `${fmtUSD(plan.sinkingActual)}/mo irregular reserve` },
						{ label: "10-Yr Invested Wealth", value: fmtUSD(plan.smartEndWealth), hint: `+${fmtUSD(plan.creepOpportunityCost)} vs. 0% raises saved` },
					],
					comparisonColumns: ["Your Raise Plan", "0% Raises Saved (Creep)"],
					comparison: [
						{ label: "Year-1 Monthly Investing", primaryValue: fmtUSD(plan.savingsMonthly), secondaryValue: fmtUSD(plan.savingsMonthly) },
						{ label: "Year-10 Monthly Investing", primaryValue: fmtUSD(plan.finalMonthlySmartSave), secondaryValue: fmtUSD(plan.savingsMonthly) },
						{ label: "10-Yr Portfolio @ 7%", primaryValue: fmtUSD(plan.smartEndWealth), secondaryValue: fmtUSD(plan.creepEndWealth), highlight: true },
					],
					chartLabel: "Monthly Paycheck Flow",
					chart: {
						kind: "waterfall",
						title: "Monthly Paycheck Flow: Take-Home to Invested Savings",
						unit: "$",
						steps: [
							{ label: "Take-Home", value: Math.round(plan.takeHome), isTotal: true, color: "#0284c7" },
							{ label: "Fixed Needs", value: -Math.round(plan.needsMonthly), color: "#64748b" },
							{ label: "Sinking Funds", value: -Math.round(plan.sinkingActual), color: "#d97706" },
							{ label: "Wants", value: -Math.round(plan.wantsMonthly), color: "#ea580c" },
							{ label: "Invested / Saved", value: Math.round(plan.savingsMonthly), isTotal: true, color: "#0f766e" },
						],
					},
					alternateChart: {
						label: "10-Yr Raise Wealth",
						chart: {
							kind: "line",
							title: "10-Year Portfolio: Saving Raises vs. Spending Every Raise (7%)",
							xLabel: "Years",
							yFormat: "$",
							highlightSpread: true,
							series: [
								{
									name: `Save ${saveRaisePct}% of Raises`,
									color: "#0f766e",
									points: plan.series.map((p) => ({ x: p.year, y: Math.round(p.smartWealth) })),
								},
								{
									name: "Lifestyle Creep (0% Raises)",
									color: "#d97706",
									points: plan.series.map((p) => ({ x: p.year, y: Math.round(p.creepWealth) })),
								},
							],
						},
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What is the easiest way to prevent lifestyle creep from absorbing your career raises without feeling deprived?",
				options: [
					"Never spend a single dollar from any raise",
					"Pre-commit to automatically investing 50%+ of every raise while enjoying the other half",
					"Put annual car repairs on a 24% credit card",
					"Raise fixed housing above 65% of take-home pay",
				],
				correctIndex: 1,
				explanation: "Banking half of every raise upgrades your lifestyle gradually while compounding your savings rate faster every year.",
			},
		],
	},
	];
}
