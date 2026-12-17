import { type BenchmarkYear, getBenchmarks } from "../../finance/benchmarks.ts";
import {
	calcAmortizedLoan,
	calcCompound,
	calcCreditCardPayoff,
	calcCreditScore,
	calcDebtPayoffStrategies,
	calcDeferredInterestPayoff,
	calcSimpleInterest,
	clamp,
	fmtCompact,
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

export function getStage2Lessons(year: BenchmarkYear = 2026): Lesson[] {
	const b = getBenchmarks(year);
	const studentRatePct = Number((b.studentLoanRate * 100).toFixed(2));

	return [
	{
		slug: "simple-vs-compound-interest",
		number: 5,
		stageId: "stage-2",
		title: "Interest: Simple vs. Compound (APR & APY)",
		subtitle: "The same math that quietly doubles savings also doubles unpaid debt.",
		readMinutes: 3,
		sections: [
			{
				heading: "What & Why",
				body: [
					"Interest is the fee charged for borrowing money—or the reward paid to you for saving and investing it. Simple interest is calculated only on your starting amount, while compound interest adds past interest onto your balance so interest grows on itself and snowballs over time.",
					"Understanding this matters because compounding is the strongest force in personal finance. When you save early, it quietly builds wealth for you; when you carry unpaid debt, that same snowball works against you.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"Interest on interest is what bends the growth curve upward over time. [[Simple Interest|simple-interest]] pays or charges interest solely on your original [[principal|principal]]—growing in a straight line. [[Compound Interest|compound-interest]] folds prior interest back into the balance each month so tomorrow's growth earns interest on yesterday's gains.",
					"That distinction explains why banks quote [[APY|apy]] on savings (including intra-year compounding) and [[APR|apr]] on debt (the nominal base rate before compounding). Whichever side of compounding you stand on shapes your [[net worth|net-worth]] dramatically.",
				],
				analogy: {
					title: "Hiring Workers Who Hire Their Own Workers",
					body: "With [[Simple Interest|simple-interest]], your original dollars work alone—generating the exact same flat paycheck every year. With [[Compound Interest|compound-interest]], each dollar of interest stays on the payroll and hires its own helpers, bending growth upward every month—which is why a rate's compounded [[APY|apy]] outpaces its base [[APR|apr]], and why unpaid card debt snowballs faster the longer it sits.",
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Compare savings accounts by APY and loans by APR + compounding frequency so rates stay apples-to-apples.",
					"Compounding starts gently in years 1–5 and bends steeply upward in years 15–30—time matters more than timing.",
					"High-APR revolving debt uses the exact same exponential curve in reverse if balances stay unpaid.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Resetting the Curve",
				mistake: "Cashing out long-term investments early for a non-emergency upgrade or scary headline.",
				instead:
					"Keep goals under 3–5 years in cash so you never interrupt the steep back-end of [[Compound Interest|compound-interest]] where most wealth grows.",
			},
			{
				stakes: "Post-Promo Rate Jump",
				mistake: "Chasing a teaser rate without checking ongoing APR, daily compounding, or monthly fees.",
				instead:
					"Read the account disclosure for the regular [[APR|apr]] and any maintenance fee that can quietly wipe out [[APY|apy]] on smaller balances.",
			},
		],
		myths: [
			{
				myth: "8% interest means earning 8% of my starting deposit every year—basically a straight line.",
				reality:
					"With [[Compound Interest|compound-interest]], year 20 earns 8% on your entire accumulated balance, not just year 1's deposit—producing more than double what [[Simple Interest|simple-interest]] earns over 25 years.",
			},
			{
				myth: "APR and APY are just different words for the exact same annual percentage rate.",
				reality:
					"[[APR|apr]] excludes intra-year compounding while [[APY|apy]] includes it—so a credit card charging 24% APR compounded daily actually costs roughly 27.1% APY over a year.",
			},
			{
				myth: "You need tens of thousands of dollars before compound interest actually matters.",
				reality:
					"Time does the heavy lifting: $150/month compounded at 8% beats large late lump sums because early dollars get multiple doubling cycles.",
			},
		],
		faqs: [
			{
				question: "How does the Rule of 72 work with compound interest?",
				answer:
					"Divide 72 by your annual return percentage to estimate how many years it takes to double your money—at 8%, money doubles roughly every 9 years (72 ÷ 8 = 9).",
			},
			{
				question: "Why do savings accounts advertise APY while loans advertise APR?",
				answer:
					"Banks advertise [[APY|apy]] on savings because compounding makes the yield look higher, while lenders highlight [[APR|apr]] on credit cards and loans because it looks lower than the effective compounded cost.",
			},
			{
				question: "Do student loans and auto loans use simple or compound interest?",
				answer:
					"Most federal student loans and standard auto loans accrue simple daily interest on unpaid [[principal|principal]]—whereas unpaid credit card interest capitalizes into the balance and compounds rapidly.",
			},
		],
		stories: [
			{
				era: "1942–Present · Long-Term Compounding",
				title: "How Over 99% of Warren Buffett's Wealth Arrived After Age 50",
				summary:
					"Warren Buffett bought his first stock at age 11 in 1942, crossed $1 million around age 30, and held roughly $300 million at age 50—yet over 99% of his eventual $100B+ fortune arrived after his 50th birthday. That staggering late-life curve wasn't luckier investing at 70; it was eight decades of uninterrupted [[Compound Interest|compound-interest]] bending steeply upward.",
				takeaway:
					"Compounding looks slow in years 1–10 and looks magical in years 25–40—protect your early decades so time does the heavy lifting.",
			},
		],
		scenario: {
			prompt: "You put $5,000 to work (plus $150/month) at 8%. Compare simple interest vs monthly compounding:",
			choices: [
				{
					id: "compound",
					label: "Compound Monthly (Investing / HYSA)",
					summary: "Prior gains stay in the account and earn gains of their own.",
					defaults: { principal: 5_000, monthly: 150, ratePct: 8, years: 25 },
				},
				{
					id: "simple",
					label: "Simple Interest Only (Flat Principal)",
					summary: "Interest is paid out each year and never compounds.",
					defaults: { principal: 5_000, monthly: 150, ratePct: 8, years: 25 },
				},
			],
			controls: [
				{ id: "principal", kind: "range", label: "Starting Balance", min: 1_000, max: 25_000, step: 500, unit: "$" },
				{ id: "monthly", kind: "range", label: "Monthly Addition", min: 0, max: 800, step: 25, unit: "$" },
				{ id: "ratePct", kind: "range", label: "Annual Rate", min: 2, max: 14, step: 0.5, unit: "%" },
				{ id: "years", kind: "range", label: "Years", min: 5, max: 35, step: 1, unit: "yrs" },
			],
			evaluate: (choiceId, inputs) => {
				const principal = clamp(getNumInput(inputs, "principal", 5_000), 1_000, MAX_RANGE_DOLLARS);
				const monthly = clamp(getNumInput(inputs, "monthly", 150), 0, MAX_RANGE_DOLLARS);
				const rate = clamp(getNumInput(inputs, "ratePct", 8), 2, MAX_RANGE_PCT) / 100;
				const years = clamp(getNumInput(inputs, "years", 25), 5, MAX_RANGE_YEARS);

				const comp = calcCompound({ principal, monthly, annualRate: rate, years });
				const simple = calcSimpleInterest({ principal, monthly, annualRate: rate, years });
				const simpleFinal = simple.finalBalance;
				const apy = (1 + rate / 12) ** 12 - 1;
				const gap = comp.finalBalance - simpleFinal;

				return {
					verdictTitle:
						choiceId === "compound"
							? `Compounding adds +${fmtUSD(gap)} extra growth over simple interest`
							: `Simple interest leaves ${fmtUSD(gap)} on the table over ${years} years`,
					verdictBody: `At ${fmtPct(rate)} nominal rate (${fmtPct(apy, 2)} APY compounded monthly), you contribute ${fmtUSD(comp.totalContributed)}. Compounding ends at ${fmtUSD(comp.finalBalance)} vs. ${fmtUSD(simpleFinal)} with simple interest.`,
					verdictTone: choiceId === "compound" ? "good" : "caution",
					metrics: [
						{ label: "Compound Final", value: fmtUSD(comp.finalBalance), hint: `${fmtPct(apy, 2)} effective APY` },
						{ label: "Simple Final", value: fmtUSD(simpleFinal), hint: "No interest-on-interest" },
						{ label: "Compounding Bonus", value: fmtUSD(gap), hint: `Over ${years} years` },
					],
					comparisonColumns: ["Compound Monthly", "Simple Interest"],
					comparison: [
						{ label: "Total Contributed", primaryValue: fmtUSD(comp.totalContributed), secondaryValue: fmtUSD(comp.totalContributed) },
						{ label: "Total Interest Earned", primaryValue: fmtUSD(comp.totalGrowth), secondaryValue: fmtUSD(simple.totalGrowth) },
						{ label: "Ending Balance", primaryValue: fmtUSD(comp.finalBalance), secondaryValue: fmtUSD(simpleFinal), highlight: true },
					],
					chartLabel: "Compound vs. Simple",
					chart: {
						kind: "line",
						title: "Compound vs. Simple Interest Growth Curve",
						xLabel: "Years",
						yFormat: "$",
						highlightSpread: true,
						annotations: [
							{
								x: years,
								y: Math.round(comp.finalBalance),
								label: `+${fmtCompact(gap)} bonus`,
								color: "#0f766e",
							},
						],
						series: [
							{ name: "Compound Monthly", color: "#0f766e", points: comp.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })) },
							{ name: "Simple Interest", color: "#d97706", points: simple.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })) },
							{ name: "Cash Contributed", color: "#94a3b8", points: comp.series.map((p) => ({ x: p.year, y: Math.round(p.contributed) })) },
						],
					},
					alternateChart: {
						label: "Contributions vs. Growth Area",
						chart: {
							kind: "area",
							title: "Compounding Stacked Layers: Your Cash vs. Interest Earned",
							xLabel: "Years",
							yFormat: "$",
							series: [
								{
									name: "Cash Contributed",
									color: "#64748b",
									points: comp.series.map((p) => ({ x: p.year, y: Math.round(p.contributed) })),
								},
								{
									name: "Compound Growth",
									color: "#0f766e",
									points: comp.series.map((p) => ({ x: p.year, y: Math.max(0, Math.round(p.growth)) })),
								},
							],
						},
					},
				};
			},
		},
		quickCheck: [
			{
				question: "A savings account advertises 4.8% APR compounded monthly. Why is the APY slightly higher (~4.91%)?",
				options: [
					"Each month's interest earns interest during the remaining months of the year",
					"APY ignores compounding completely",
					"Banks add a 0.11% government bonus",
					"Only simple interest exceeds APR",
				],
				correctIndex: 0,
				explanation: "APY includes intra-year compounding, making it the apples-to-apples rate for savings yields.",
			},
		],
	},
	{
		slug: "credit-cards-bnpl",
		number: 6,
		stageId: "stage-2",
		title: "Credit Cards, BNPL & The APR Trap",
		subtitle: "Minimum payments, BNPL stacks, and the 0% deferred-interest catch.",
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
				mistake: "Leaving even $10 unpaid past the due date and triggering interest on every new swipe.",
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
				question: "If I pay my statement balance in full every month, do I owe any credit card interest?",
				answer:
					"No—paying your full [[Statement Balance|statement-balance]] by the due date preserves your [[grace period|grace-period]], so you pay $0 interest while keeping fraud protections and rewards.",
			},
			{
				question: "How can I tell a true 0% intro APR card apart from deferred interest?",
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
			prompt: "You buy $3,000 of furniture & gear on a 24% APR card (or a 12-month deferred-interest promo). Choose your payoff plan:",
			primerChoiceId: "min-payment",
			choices: [
				{
					id: "pay-full",
					label: "Pay Off Inside Grace Period / Promo ($275/mo)",
					summary: "Clears a $3,000 promo inside 12 months ($0 deferred penalty).",
					defaults: { balance: 3_000, aprPct: 24, monthlyPay: 275 },
				},
				{
					id: "min-payment",
					label: "Pay Near Minimum ($80/mo at 24% APR)",
					summary: "Feels affordable monthly, drags out years of compounding debt.",
					defaults: { balance: 3_000, aprPct: 24, monthlyPay: 80 },
				},
				{
					id: "deferred-miss",
					label: "Miss 12-Mo Deferred Promo by $200 ($233/mo)",
					summary: "Pays $2,800 in year 1—still owes full retroactive back-interest!",
					defaults: { balance: 3_000, aprPct: 26, monthlyPay: 233 },
				},
			],
			controls: [
				{ id: "balance", kind: "range", label: "Card / Purchase Balance", min: 500, max: 10_000, step: 250, unit: "$" },
				{ id: "aprPct", kind: "range", label: "Card APR", min: 14, max: 32, step: 1, unit: "%" },
				{ id: "monthlyPay", kind: "range", label: "Monthly Payment", min: 40, max: 600, step: 10, unit: "$" },
			],
			evaluate: (choiceId, inputs) => {
				const balance = clamp(getNumInput(inputs, "balance", 3_000), 500, MAX_RANGE_DOLLARS);
				const apr = clamp(getNumInput(inputs, "aprPct", 24), 14, MAX_RANGE_PCT) / 100;
				const monthlyPay = clamp(getNumInput(inputs, "monthlyPay", 275), 40, MAX_RANGE_DOLLARS);

				const isDeferred = choiceId === "deferred-miss" || choiceId === "pay-full";
				const deferredSim = isDeferred
					? calcDeferredInterestPayoff({ balance, apr, monthlyPayment: monthlyPay, promoMonths: 12 })
					: null;
				const sim = deferredSim ?? calcCreditCardPayoff({ balance, apr, monthlyPayment: monthlyPay });
				const fastPay = Math.max(monthlyPay, Math.ceil(balance / 11));
				const fast = isDeferred
					? calcDeferredInterestPayoff({ balance, apr, monthlyPayment: fastPay, promoMonths: 12 })
					: calcCreditCardPayoff({ balance, apr, monthlyPayment: fastPay });

				const retroactiveHit = deferredSim?.retroactiveHit ?? 0;
				const triggeredDeferred = deferredSim?.triggeredDeferred ?? false;
				const effectiveInterest = sim.totalInterest;
				const overCap = !sim.neverPaysOff && sim.payoffMonths === null;
				const payoffLabel = sim.neverPaysOff ? "Never" : overCap ? "> 600 mo" : `${sim.payoffMonths} mo`;
				const payoffText = overCap ? "over 600 months" : `${sim.payoffMonths} months`;
				const fastLabel = `${fast.payoffMonths ?? 12}-Mo Fast Payoff`;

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
					verdictTone: sim.neverPaysOff || overCap || effectiveInterest > balance * 0.25 || triggeredDeferred ? "warn" : effectiveInterest > 200 ? "caution" : "good",
					metrics: [
						{ label: "Payoff Time", value: payoffLabel, hint: sim.neverPaysOff ? "Negative amortization" : overCap ? "> 50 yrs" : `${((sim.payoffMonths ?? 0) / 12).toFixed(1)} yrs` },
						{ label: "Total Interest", value: fmtUSD(effectiveInterest), hint: triggeredDeferred ? `Includes ${fmtUSD(retroactiveHit)} cliff` : isDeferred ? "Cleared inside promo" : `${fmtPct(apr, 0)} APR` },
						{ label: isDeferred && !triggeredDeferred ? "Promo Safe Payment" : "Monthly Interest Floor", value: fmtUSD(isDeferred && !triggeredDeferred ? Math.ceil(balance / 12) : sim.firstMonthInterest, 2), hint: isDeferred && !triggeredDeferred ? "Clears balance by mo 12" : "Must exceed to shrink debt" },
					],
					comparisonColumns: ["Your Plan", fastLabel],
					comparison: [
						{ label: "Your Monthly Payment", primaryValue: fmtUSD(monthlyPay), secondaryValue: fmtUSD(fastPay) },
						{ label: "Months to Zero", primaryValue: payoffLabel, secondaryValue: `${fast.payoffMonths ?? 12} mo` },
						{ label: "Total Paid", primaryValue: fmtUSD(sim.totalPaid), secondaryValue: fmtUSD(fast.totalPaid), highlight: true },
					],
					chartLabel: "Balance Over Time",
					chart: {
						kind: "line",
						title: "Remaining Balance Over Payoff Months",
						xLabel: "Month",
						yFormat: "$",
						annotations,
						series: [
							{ name: "Your Balance", color: sim.neverPaysOff || overCap || triggeredDeferred ? "#dc2626" : "#d97706", points: sim.series.map((p) => ({ x: p.month, y: Math.round(p.balance) })) },
							{ name: fastLabel, color: "#0f766e", points: fast.series.map((p) => ({ x: p.month, y: Math.round(p.balance) })) },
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
										{ name: "Original Purchase", value: Math.round(balance), color: "#0f766e" },
										{ name: "Total Interest", value: Math.round(effectiveInterest), color: sim.neverPaysOff || overCap || triggeredDeferred ? "#dc2626" : "#d97706" },
									],
								},
								{
									label: fastLabel,
									values: [
										{ name: "Original Purchase", value: Math.round(balance), color: "#0f766e" },
										{ name: "Total Interest", value: Math.round(fast.totalInterest), color: "#10b981" },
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
				question: "You owe $4,000 on a 24% APR credit card (about $80/month in interest). What happens if you pay $75/month?",
				options: [
					"The debt shrinks in ~4 years",
					"The balance grows every single month because $75 doesn't cover the $80 monthly interest",
					"The card converts to 0% APR",
					"You receive a tax credit",
				],
				correctIndex: 1,
				explanation: "When your monthly payment is less than monthly interest, unpaid interest gets added to principal (negative amortization).",
			},
		],
	},
	{
		slug: "building-credit-score",
		number: 7,
		stageId: "stage-2",
		title: "Building Your Credit Score",
		subtitle: "The 5 FICO weights that save tens of thousands on future loans.",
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
				mistake: "Maxing out a $500 starter card—even if you pay in full by the due date.",
				instead:
					"Issuers typically report balances on the statement closing date; pay down before closing or request a no-hard-pull limit increase to keep [[Credit Utilization|credit-utilization]] low.",
			},
			{
				stakes: "100% Debt Exposure",
				mistake: "Cosigning a friend's or partner's auto loan or lease without being ready to pay it.",
				instead:
					"Cosigning puts the entire loan and any late marks directly on your [[Credit Score|credit-score]] report—only cosign if you could gladly cover it yourself.",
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
				question: "How fast can paying down card balances raise my credit score?",
				answer:
					"[[Credit Utilization|credit-utilization]] resets every billing cycle with no memory—paying a card from 80% down to under 10% before the statement date can jump your score within 30 days.",
			},
			{
				question: "Should I close my oldest credit card once I stop using it?",
				answer:
					"If it has no annual fee, keep it open with a tiny recurring bill on autopay—closing it shrinks total available credit (spiking utilization) and eventually drops your account history length.",
			},
			{
				question: "How many points matter between a 660 score and a 760 score?",
				answer:
					"On a $320,000 30-year mortgage and $24,000 auto loan, jumping from subprime/fair to the 760+ prime tier routinely saves $40,000–$80,000+ in lifetime interest.",
			},
		],
		stories: [
			{
				era: "2022–2025 High-Rate Environment",
				title: "Why Higher Interest Rates Doubled the Price of a 640 Credit Score",
				summary:
					"When auto loan and mortgage rates climbed sharply in 2022–2024, lenders widened risk spreads for sub-680 borrowers. Shoppers with a 640 [[Credit Score (FICO)|credit-score]] routinely got quoted 13%–15% auto APRs while 760+ prime borrowers qualified near 5.5%–6%—turning one missed payment or 80% card [[Credit Utilization|credit-utilization]] spike into tens of thousands in extra loan interest.",
				takeaway:
					"Autopay minimums and pay cards down below 10% utilization 30–60 days before any auto or mortgage application.",
			},
		],
		scenario: {
			prompt: "Compare how different credit habits translate into your FICO score and borrowing rates:",
			choices: [
				{
					id: "prime",
					label: "Consistent Autopay + 6% Utilization",
					summary: "100% on-time payments, low balances, minimal new inquiries.",
					defaults: { onTimePct: 100, utilizationPct: 6, historyYears: 6, inquiries: 1 },
				},
				{
					id: "maxed",
					label: "On-Time Payments, Maxed Out Cards (78% Util)",
					summary: "Never late, but high reported balances drag score down.",
					defaults: { onTimePct: 100, utilizationPct: 78, historyYears: 4, inquiries: 2 },
				},
				{
					id: "missed",
					label: "2 Missed Payments + 50% Utilization",
					summary: "Late marks plus high utilization trigger subprime loan APRs.",
					defaults: { onTimePct: 90, utilizationPct: 50, historyYears: 3, inquiries: 4 },
				},
			],
			controls: [
				{ id: "onTimePct", kind: "range", label: "On-Time Payment Rate", min: 75, max: 100, inputMax: 100, step: 1, unit: "%" },
				{ id: "utilizationPct", kind: "range", label: "Card Utilization", min: 1, max: 95, inputMax: 100, step: 1, unit: "%" },
				{ id: "historyYears", kind: "range", label: "Average Account Age", min: 0.5, max: 15, step: 0.5, unit: "yrs" },
				{ id: "inquiries", kind: "range", label: "Hard Inquiries (Last 12 Mo)", min: 0, max: 8, step: 1 },
			],
			evaluate: (_choiceId, inputs) => {
				const onTimePct = clamp(getNumInput(inputs, "onTimePct", 100), 75, 100);
				const utilizationPct = clamp(getNumInput(inputs, "utilizationPct", 6), 1, 100);
				const historyYears = clamp(getNumInput(inputs, "historyYears", 6), 0.5, MAX_RANGE_YEARS);
				const inquiries = clamp(getNumInput(inputs, "inquiries", 1), 0, MAX_RANGE_COUNT);

				const profile = calcCreditScore({ onTimePct, utilizationPct, historyYears, inquiries });
				const prime = calcCreditScore({ onTimePct: 100, utilizationPct: 5, historyYears: 8, inquiries: 0 });
				const userAuto = calcAmortizedLoan({ principal: 24_000, annualRate: profile.autoApr, months: 60 });
				const primeAuto = calcAmortizedLoan({ principal: 24_000, annualRate: prime.autoApr, months: 60 });
				const userHome = calcAmortizedLoan({ principal: 320_000, annualRate: profile.mortgageApr, months: 360 });
				const primeHome = calcAmortizedLoan({ principal: 320_000, annualRate: prime.mortgageApr, months: 360 });
				const lifetimePenalty =
					userAuto.totalInterest - primeAuto.totalInterest + (userHome.totalInterest - primeHome.totalInterest);

				return {
					verdictTitle: `Estimated Score: ${profile.score} (${profile.tier})`,
					verdictBody:
						lifetimePenalty <= 1_000
							? `Excellent habits unlock prime rates (~${fmtPct(profile.autoApr)} auto, ${fmtPct(profile.mortgageApr)} mortgage), saving tens of thousands over subprime borrowers.`
							: `Compared to a 760+ prime profile, these rates add roughly ${fmtUSD(lifetimePenalty)} in extra interest across a $24k car loan + $320k mortgage.`,
					verdictTone: profile.score >= 740 ? "good" : profile.score >= 670 ? "caution" : "warn",
					metrics: [
						{ label: "Credit Score Tier", value: `${profile.score} · ${profile.tier}`, hint: "300–850 scale" },
						{ label: "Est. Auto APR (60 mo)", value: fmtPct(profile.autoApr), hint: `${fmtUSD(userAuto.monthlyPayment)}/mo on $24k` },
						{ label: "Est. Mortgage APR (30 yr)", value: fmtPct(profile.mortgageApr), hint: `${fmtUSD(userHome.monthlyPayment)}/mo on $320k` },
					],
					comparisonColumns: ["Your Profile", "760+ Prime"],
					comparison: [
						{ label: "$24k Auto Interest", primaryValue: fmtUSD(userAuto.totalInterest), secondaryValue: fmtUSD(primeAuto.totalInterest) },
						{ label: "$320k Mortgage Interest", primaryValue: fmtUSD(userHome.totalInterest), secondaryValue: fmtUSD(primeHome.totalInterest) },
						{ label: "Extra Borrowing Cost vs Prime", primaryValue: fmtUSD(Math.max(0, lifetimePenalty)), secondaryValue: "$0", highlight: true },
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
							{ upTo: 659, label: "Subprime", color: "#dc2626" },
							{ upTo: 699, label: "Fair", color: "#d97706" },
							{ upTo: 759, label: "Good", color: "#0284c7" },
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
										color: f.scorePct >= 80 ? "#0f766e" : f.scorePct >= 55 ? "#d97706" : "#dc2626",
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
				question: "Which two habits account for roughly 65% of a FICO credit score?",
				options: [
					"Income level and checking account balance",
					"On-time payment history (35%) and credit utilization (30%)",
					"Hard inquiries and student loan balance",
					"Number of debit cards owned",
				],
				correctIndex: 1,
				explanation: "Paying on time every month and keeping card balances well below your limits drive two-thirds of your score.",
			},
		],
	},
	{
		slug: "college-roi-student-loans",
		number: 8,
		stageId: "stage-2",
		title: "Paying for College & Student Loans",
		subtitle: "Community college transfer vs. in-state vs. private—and federal vs. private loans.",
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
					"Max out scholarships, work-study, and federal subsidized loans before ever considering private cosigned debt.",
					"Check median starting salaries for your specific major rather than campus-wide averages before borrowing.",
					"Every extra $10,000 borrowed at 6.5% adds ~$114/month for 10 years right when you're trying to move out.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Accruing In-School Interest",
				mistake: "Ignoring unsubsidized interest piling up across four years of school.",
				instead:
					"Unlike a [[Subsidized Federal Loan|subsidized-loan]], unsubsidized and private loans accrue interest from day one—even $25–$50/mo during school trims graduation balances.",
			},
			{
				stakes: "Missed Grant Pools",
				mistake: "Forgetting to re-file the FAFSA every year or missing priority state deadlines.",
				instead:
					"[[FAFSA|fafsa]] isn't one-and-done—set an annual fall reminder when the form opens because state and school grants often run out first-come, first-served.",
			},
		],
		myths: [
			{
				myth: "Private student loans work just like federal student loans, so only the interest rate matters.",
				reality:
					"Federal loans include fixed rates, [[income-driven repayment|idr]] caps, and death/disability discharge—while private loans often run 9–13% APR with few hardship protections.",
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
				question: "What is a safe rule of thumb for how much to borrow for a degree?",
				answer:
					"Keep total student debt at graduation below your realistic first-year starting salary so standard 10-year loan payments stay around 10%–12% of gross pay.",
			},
			{
				question: "What's the difference between subsidized and unsubsidized federal loans?",
				answer:
					"On a [[Subsidized Federal Loan|subsidized-loan]], the government pays interest while you're enrolled at least half-time; unsubsidized loans accrue interest from the day funds disburse.",
			},
			{
				question: "Does transferring from community college show up negatively on a diploma?",
				answer:
					"No—your final bachelor's diploma comes solely from the 4-year university you graduate from, identical to classmates who paid 4 years of university tuition.",
			},
		],
		stories: [
			{
				era: "2020–2023 Student Loan Pause",
				title: "Federal Hardship Protections vs. Unforgiving Private Student Debt",
				summary:
					"During 2020–2023, federal student loan borrowers received 42 months of automatic 0% interest and payment pauses—while peers carrying 9%–12% private cosigned loans kept paying every single month or watched balances capitalize. Borrowers who kept total loans below Year-1 pay exited school with flexibility rather than crushed cash flow.",
				takeaway:
					"Exhaust grants, 2+2 in-state transfers, and federal student loans before signing high-APR private student debt with zero hardship protections.",
			},
		],
		scenario: {
			prompt: "Compare three degree paths for a bachelor's degree—plus federal vs. private loan rates:",
			primerChoiceId: "in-state",
			choices: [
				{
					id: "cc-transfer",
					label: "2-Yr Community College + 2-Yr In-State",
					summary: "Lowest tuition ($22k borrowed at 6.52% federal).",
					defaults: { debtAmount: 22_000, loanAprPct: 6.52, termYears: 10, expectedSalary: 56_000 },
				},
				{
					id: "in-state",
					label: "4-Yr In-State Public University",
					summary: "Moderate debt ($36k borrowed at 6.52% federal).",
					defaults: { debtAmount: 36_000, loanAprPct: 6.52, termYears: 10, expectedSalary: 58_000 },
				},
				{
					id: "private-high",
					label: "4-Yr Private / Out-of-State w/ Private Loans",
					summary: "Heavy debt ($85k borrowed at 10.5% blended APR).",
					defaults: { debtAmount: 85_000, loanAprPct: 10.5, termYears: 10, expectedSalary: 60_000 },
				},
			],
			controls: [
				{ id: "debtAmount", kind: "range", label: "Total Borrowed at Graduation", min: 5_000, max: 140_000, step: 2_500, unit: "$" },
				{ id: "loanAprPct", kind: "range", label: "Loan Interest Rate", min: 4, max: 13, step: 0.25, unit: "%" },
				{ id: "termYears", kind: "range", label: "Repayment Term", min: 5, max: 20, step: 1, unit: "yrs" },
				{ id: "expectedSalary", kind: "range", label: "Expected Starting Salary", min: 35_000, max: 110_000, step: 1_000, unit: "$" },
			],
			evaluate: (_choiceId, inputs) => {
				const debt = clamp(getNumInput(inputs, "debtAmount", 22_000), 5_000, MAX_RANGE_DOLLARS);
				const apr = clamp(getNumInput(inputs, "loanAprPct", b.studentLoanRate * 100), 4, MAX_RANGE_PCT) / 100;
				const termYears = clamp(getNumInput(inputs, "termYears", 10), 5, MAX_RANGE_YEARS);
				const salary = clamp(getNumInput(inputs, "expectedSalary", 56_000), 35_000, MAX_RANGE_DOLLARS);

				const userLoan = calcAmortizedLoan({ principal: debt, annualRate: apr, months: termYears * 12 });
				const ccRef = calcAmortizedLoan({ principal: 22_000, annualRate: b.studentLoanRate, months: 120 });
				const privRef = calcAmortizedLoan({ principal: 85_000, annualRate: 0.105, months: 120 });
				const debtToSalary = debt / salary;

				return {
					verdictTitle: `${fmtUSD(userLoan.monthlyPayment)}/mo for ${termYears} yrs (${fmtPct(debtToSalary, 0)} of Year-1 salary)`,
					verdictBody:
						debtToSalary <= 0.75
							? `Manageable debt-to-salary ratio: keeping total loans below your first-year paycheck leaves room to invest and live independently.`
							: `Borrowing ${fmtUSD(debt)} against a ${fmtUSD(salary)} salary consumes ${fmtUSD(userLoan.monthlyPayment)}/mo (${fmtUSD(userLoan.totalInterest)} in interest alone).`,
					verdictTone: debtToSalary <= 0.65 ? "good" : debtToSalary <= 1.0 ? "caution" : "warn",
					metrics: [
						{ label: "Monthly Payment", value: fmtUSD(userLoan.monthlyPayment), hint: `${termYears}-year standard payoff` },
						{ label: "Total Interest Paid", value: fmtUSD(userLoan.totalInterest), hint: `On ${fmtUSD(debt)} principal` },
						{ label: "Debt / Salary Ratio", value: `${debtToSalary.toFixed(2)}x`, hint: "Target < 1.0x" },
					],
					comparisonColumns: ["Your Plan", "2+2 Transfer ($22k)"],
					comparison: [
						{ label: "Monthly Payment", primaryValue: fmtUSD(userLoan.monthlyPayment), secondaryValue: fmtUSD(ccRef.monthlyPayment) },
						{ label: "Total Interest Paid", primaryValue: fmtUSD(userLoan.totalInterest), secondaryValue: fmtUSD(ccRef.totalInterest) },
						{ label: "Total Repaid", primaryValue: fmtUSD(userLoan.totalPaid), secondaryValue: fmtUSD(ccRef.totalPaid), highlight: true },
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
									{ name: "Principal", value: Math.round(debt), color: "#0f766e" },
									{ name: "Interest", value: Math.round(userLoan.totalInterest), color: "#d97706" },
								],
							},
							{
								label: "2+2 Transfer ($22k)",
								values: [
									{ name: "Principal", value: 22_000, color: "#0f766e" },
									{ name: "Interest", value: Math.round(ccRef.totalInterest), color: "#d97706" },
								],
							},
							{
								label: "Private Debt ($85k @ 10.5%)",
								values: [
									{ name: "Principal", value: 85_000, color: "#0f766e" },
									{ name: "Interest", value: Math.round(privRef.totalInterest), color: "#dc2626" },
								],
							},
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What makes a Subsidized Federal Student Loan cheaper than an unsubsidized or private loan?",
				options: [
					"The government pays accruing interest while you are enrolled at least half-time",
					"You never have to repay the principal",
					"It carries a 0% interest rate forever after graduation",
					"Payments are tax credits",
				],
				correctIndex: 0,
				explanation: "Subsidized loans pause interest accumulation during school, keeping your graduation balance identical to what you borrowed.",
			},
		],
	},
	{
		slug: "debt-payoff-avalanche-snowball",
		number: 9,
		stageId: "stage-2",
		title: "Multi-Debt Payoff: Avalanche vs. Snowball & Investing",
		subtitle: "When juggling credit cards, auto loans, and student debt—which balance gets every extra dollar first?",
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"When you owe money on more than one account—like a credit card, a car loan, and a student loan—you still pay the minimum on each, then aim any extra cash at one target debt at a time.",
					"Having a clear payoff order matters because spreading extra money randomly—or putting off high-interest debt—drains thousands in avoidable interest. Picking a strategy that fits both the math and your motivation gets you debt-free faster and shows you when to start investing too.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"Most young adults carry a mix of debt rather than one loan: perhaps a 24% credit card, a 7.5% auto loan, and a 6.52% student loan. After paying required minimums on every account, choosing a payoff order comes down to mathematically optimal interest savings versus behavioral momentum: the [[Debt Avalanche|debt-avalanche]] directs all extra cash at the highest-APR balance first (minimizing total interest), while the [[Debt Snowball|debt-snowball]] attacks the smallest dollar balance first for rapid psychological wins.",
					"Just as critical is comparing debt payoff against investing via [[Opportunity Cost|opportunity-cost]]: paying off a 24% card delivers an instant, tax-free 24% guaranteed return that stock markets cannot touch. Below ~6%–7%, investing in a 401(k) match or broad index funds often pulls ahead—above ~8%, crushing the debt wins.",
				],
				analogy: {
					title: "Plugging a Firehose Leak Before Filling the Tank",
					body: "Investing extra cash at an expected ~8% return while carrying a 24% credit card is like filling a tank with a firehose-sized hole in the bottom—the [[Opportunity Cost|opportunity-cost]] drains water three times faster than you pour it in. The [[Debt Avalanche|debt-avalanche]] patches the widest leak first to save the most cash, while the [[Debt Snowball|debt-snowball]] plugs the smallest hole first for fast visible wins.",
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Capture any 100% employer 401(k) match first, then unleash Avalanche on anything above 8% APR.",
					"Roll every freed minimum payment automatically into the next debt rather than absorbing it into lifestyle spending.",
					"If motivation is your biggest hurdle and the APR gap is tiny, Snowball beats quitting—just don't ignore a 24% card for a slightly smaller 6% loan.",
				],
			},
		],
		mistakes: [
			{
				stakes: "\"Paid Ahead\" Trap",
				mistake: "Sending extra loan payments without specifying \"apply to principal only.\"",
				instead:
					"Many servicers default to advancing next month's due date instead of shrinking balance—set extra payments to hit principal directly under [[Debt Avalanche|debt-avalanche]] or [[Debt Snowball|debt-snowball]].",
			},
			{
				stakes: "Double-Debt Rebound",
				mistake: "Consolidating credit cards with a loan or 0% transfer—then running the cleared cards back up.",
				instead:
					"Fix monthly cash flow first, remove cleared cards from saved checkouts, and factor in any 3%–5% transfer fee before moving balances.",
			},
		],
		myths: [
			{
				myth: "Splitting extra cash evenly across all three debts is faster and fairer than focusing on one debt.",
				reality:
					"Spreading extra payments evenly leaves a 24% APR credit card lingering years longer—[[Debt Avalanche|debt-avalanche]] concentrates firepower on the highest rate first and clears total debt sooner for less interest.",
			},
			{
				myth: "You should always invest extra cash in the stock market because stocks average ~8%–10%.",
				reality:
					"That ignores taxes and [[Opportunity Cost|opportunity-cost]]: an 8% expected market return comes with volatility and capital gains tax, while wiping out 24% card debt earns a guaranteed 24% risk-free return.",
			},
			{
				myth: "Debt Snowball and Debt Avalanche produce basically the exact same total cost.",
				reality:
					"When your smallest balance happens to be a 6%–7% car or student loan while a larger balance sits at 24% APR, [[Debt Snowball|debt-snowball]] can cost hundreds or thousands more in unnecessary card interest.",
			},
		],
		stories: [
			{
				era: "2023–2025 Record Card APRs",
				title: "Why 21%–24%+ Average Credit Card APRs Changed the Debt-vs-Invest Playbook",
				summary:
					"Before 2022, average US credit card APRs hovered near 16%. By 2024–2025, Federal Reserve G.19 data showed average card APRs hitting 21.5%–23%+—nearly triple historical stock returns after taxes. Household borrowers who stopped splitting small extra payments and shifted into strict [[Debt Avalanche|debt-avalanche]] mode saved thousands in compounding finance charges.",
				takeaway:
					"Once you clear high-APR cards above 8%, your cash flow unlocks instantly—never invest spare taxable dollars while 20%+ APR debt compounds against you.",
			},
		],
		faqs: [
			{
				question: "When does Debt Snowball actually make sense over Debt Avalanche?",
				answer:
					"If two debts carry similar APRs (say 6.5% vs. 7.5%) or knocking out a tiny $600 medical bill immediately frees cash-flow breathing room and keeps you committed, [[Debt Snowball|debt-snowball]] works well—just avoid letting 20%+ cards sit.",
			},
			{
				question: "Should I pause 401(k) contributions completely until all student and auto debt is $0?",
				answer:
					"Keep contributing enough to grab 100% of your [[Employer Match|employer-match]] (an instant 100% return beats even 24% card interest), then direct post-match cash at high-APR debt.",
			},
			{
				question: "Where is the rough APR cutoff between paying extra debt vs. investing?",
				answer:
					"High-APR debt (>=8%–10%) is an immediate payoff priority; moderate 5%–7% debt sits in a middle zone where funding a Roth IRA / HSA often beats or ties paying down principal.",
			},
		],
		scenario: {
			prompt: "You have $400/mo extra above minimums across a 24% Credit Card, 7.5% Auto Loan, and 6.52% Student Loan. Pick your payoff strategy:",
			primerChoiceId: "avalanche",
			choices: [
				{
					id: "avalanche",
					label: "Debt Avalanche (Highest 24% APR First)",
					summary: "Attacks the 24% credit card before lower-rate loans—lowest total interest.",
					defaults: { cardBalance: 8_500, autoBalance: 5_500, studentBalance: 16_000, extraMonthly: 400, investReturnPct: 8 },
				},
				{
					id: "snowball",
					label: "Debt Snowball (Smallest $5.5k Balance First)",
					summary: "Pays off the 7.5% auto loan first while 24% card interest keeps accruing.",
					defaults: { cardBalance: 8_500, autoBalance: 5_500, studentBalance: 16_000, extraMonthly: 400, investReturnPct: 8 },
				},
				{
					id: "invest-extra",
					label: "Pay Minimums + Invest $400/mo @ 8%",
					summary: "Keeps high-APR card debt alive while trying to out-earn it in the market.",
					defaults: { cardBalance: 8_500, autoBalance: 5_500, studentBalance: 16_000, extraMonthly: 400, investReturnPct: 8 },
				},
			],
			controls: [
				{ id: "cardBalance", kind: "range", label: "Credit Card Balance (24% APR)", min: 0, max: 20_000, step: 500, unit: "$" },
				{ id: "autoBalance", kind: "range", label: "Auto Loan Balance (7.5% APR)", min: 0, max: 25_000, step: 500, unit: "$" },
				{ id: "studentBalance", kind: "range", label: "Student Loan Balance (6.52% APR)", min: 0, max: 40_000, step: 1_000, unit: "$" },
				{ id: "extraMonthly", kind: "range", label: "Extra Monthly Cash Above Minimums", min: 50, max: 1_200, step: 50, unit: "$" },
				{ id: "investReturnPct", kind: "range", label: "Alternative Market Return", min: 4, max: 11, step: 0.5, unit: "%" },
			],
			evaluate: (choiceId, inputs) => {
				const cardBalance = clamp(getNumInput(inputs, "cardBalance", 8_500), 0, MAX_RANGE_DOLLARS);
				const autoBalance = clamp(getNumInput(inputs, "autoBalance", 5_500), 0, MAX_RANGE_DOLLARS);
				const studentBalance = clamp(getNumInput(inputs, "studentBalance", 16_000), 0, MAX_RANGE_DOLLARS);
				const extraMonthly = clamp(getNumInput(inputs, "extraMonthly", 400), 50, MAX_RANGE_DOLLARS);
				const investReturn = clamp(getNumInput(inputs, "investReturnPct", 8), 4, MAX_RANGE_PCT) / 100;

				const sim = calcDebtPayoffStrategies({
					cardBalance,
					autoBalance,
					studentBalance,
					extraMonthly,
					investReturn,
					year,
				});
				const active =
					choiceId === "snowball"
						? sim.snowball
						: choiceId === "invest-extra"
							? sim.investExtra
							: sim.avalanche;
				const activeNetWorth =
					choiceId === "snowball"
						? sim.snowballHorizonNetWorth
						: choiceId === "invest-extra"
							? sim.investHorizonNetWorth
							: sim.avalancheHorizonNetWorth;
				const plottedYearly = active.yearly.slice(0, sim.plotMaxYear + 1);
				const snowGap = active.totalInterest - sim.avalanche.totalInterest;
				const investGap = sim.avalancheHorizonNetWorth - sim.investHorizonNetWorth;
				const fmtPayoff = (s: { hitDebtFree: boolean; payoffMonths: number }) =>
					s.hitDebtFree ? `${s.payoffMonths} mo` : "> 120 mo";

				return {
					verdictTitle:
						sim.totalDebtStart === 0
							? "Debt-free! Every spare dollar can compound toward wealth"
							: choiceId === "avalanche"
								? sim.avalanche.hitDebtFree
									? `Avalanche clears ${fmtUSD(sim.totalDebtStart)} in ${sim.avalanche.payoffMonths} mo (saves ${fmtUSD(sim.avalancheInterestSavedVsSnowball)} vs. Snowball)`
									: `Avalanche cuts ${fmtUSD(sim.avalancheInterestSavedVsSnowball)} in interest vs. Snowball over 10 yrs`
								: choiceId === "snowball"
									? `Snowball pays ${fmtUSD(snowGap)} extra interest vs. Avalanche`
									: `Paying minimums + investing leaves ${fmtUSD(sim.investExtra.totalInterest)} total interest (${fmtUSD(Math.abs(investGap))} ${investGap >= 0 ? "behind" : "ahead of"} Avalanche)`,
					verdictBody:
						sim.totalDebtStart === 0
							? "With $0 consumer debt remaining, all monthly cash flow compounds unobstructed."
							: `With a ${fmtUSD(sim.totalBudget)}/mo total budget (${fmtUSD(sim.totalBaseMin)} minimums + ${fmtUSD(extraMonthly)} extra), Avalanche pays ${fmtUSD(sim.avalanche.totalInterest)} total interest vs. ${fmtUSD(sim.snowball.totalInterest)} for Snowball and ${fmtUSD(sim.investExtra.totalInterest)} if paying minimums while investing at ${fmtPct(investReturn)}.`,
					verdictTone:
						choiceId === "avalanche"
							? "good"
							: activeNetWorth >= sim.avalancheHorizonNetWorth - 100
								? "caution"
								: "warn",
					metrics: [
						{
							label: "Debt-Free Timeline",
							value: fmtPayoff(active),
							hint: active.hitDebtFree ? `${(active.payoffMonths / 12).toFixed(1)} yrs` : "> 10 yrs",
						},
						{
							label: "Total Interest Paid",
							value: fmtUSD(active.totalInterest),
							hint: `Avalanche: ${fmtUSD(sim.avalanche.totalInterest)}`,
						},
						{
							label: `Yr-${sim.plotMaxYear} Net Worth`,
							value: fmtUSD(activeNetWorth),
							hint: "Investments minus remaining debt",
						},
					],
					comparisonColumns: [
						choiceId === "snowball"
							? "Debt Snowball"
							: choiceId === "invest-extra"
								? "Minimums + Invest"
								: "Debt Avalanche",
						choiceId === "avalanche" ? "Debt Snowball" : "Debt Avalanche",
					],
					comparison: [
						{
							label: "Months to Zero Debt",
							primaryValue: fmtPayoff(active),
							secondaryValue: fmtPayoff(choiceId === "avalanche" ? sim.snowball : sim.avalanche),
						},
						{
							label: "Total Interest Paid",
							primaryValue: fmtUSD(active.totalInterest),
							secondaryValue:
								choiceId === "avalanche"
									? fmtUSD(sim.snowball.totalInterest)
									: fmtUSD(sim.avalanche.totalInterest),
						},
						{
							label: `Yr-${sim.plotMaxYear} Net Worth (Equal Budget)`,
							primaryValue: fmtUSD(activeNetWorth),
							secondaryValue:
								choiceId === "avalanche"
									? fmtUSD(sim.snowballHorizonNetWorth)
									: fmtUSD(sim.avalancheHorizonNetWorth),
							highlight: true,
						},
					],
					chartLabel: "Remaining Debt Layers",
					chart: {
						kind: "area",
						title: "Remaining Debt Balances Over Time (Stacked by Loan)",
						subtitle: `Equal ${fmtUSD(sim.totalBudget)}/mo total cash flow across strategies`,
						xLabel: "Years",
						yFormat: "$",
						series: [
							{
								name: "Student Loan (6.52%)",
								color: "#0284c7",
								points: plottedYearly.map((p) => ({ x: p.year, y: Math.round(p.studentBalance) })),
							},
							{
								name: "Auto Loan (7.5%)",
								color: "#d97706",
								points: plottedYearly.map((p) => ({ x: p.year, y: Math.round(p.autoBalance) })),
							},
							{
								name: "Credit Card (24%)",
								color: "#dc2626",
								points: plottedYearly.map((p) => ({ x: p.year, y: Math.round(p.cardBalance) })),
							},
						],
					},
					alternateChart: {
						label: "Total Interest Comparison",
						chart: {
							kind: "bar",
							title: "Total Interest Paid Across All 3 Payoff Strategies",
							unit: "$",
							items: [
								{
									label: "Debt Avalanche",
									values: [{ name: "Total Interest", value: Math.round(sim.avalanche.totalInterest), color: "#0f766e" }],
								},
								{
									label: "Debt Snowball",
									values: [{ name: "Total Interest", value: Math.round(sim.snowball.totalInterest), color: "#d97706" }],
								},
								{
									label: "Minimums + Invest",
									values: [{ name: "Total Interest", value: Math.round(sim.investExtra.totalInterest), color: "#dc2626" }],
								},
							],
						},
					},
				};
			},
		},
		quickCheck: [
			{
				question: "You owe $8,000 on a 24% APR credit card and $5,000 on a 6.5% student loan. Which payoff order saves the most money?",
				options: [
					"Debt Avalanche: put all extra cash toward the 24% credit card first after paying minimums",
					"Debt Snowball: put all extra cash toward the 6.5% student loan first",
					"Invest all extra cash in a 4.2% HYSA while paying minimums",
					"Split extra payments 50/50 forever",
				],
				correctIndex: 0,
				explanation: "Every dollar paid toward 24% APR debt saves nearly 4x the interest of a 6.5% loan—maximizing net worth and speed.",
			},
		],
	},
	];
}
