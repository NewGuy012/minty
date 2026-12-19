import {
	type BenchmarkYear,
	getBenchmarks,
	getStateSelectOptions,
	type StateId,
} from "../../finance/benchmarks.ts";
import {
	calcBudgetPlan,
	calcCompound,
	calcPaycheck,
	calcSimpleInterest,
	fmtCompact,
	fmtPct,
	fmtUSD,
} from "../../finance/math.ts";
import {
	getNumInput,
	getStateInput,
	type Lesson,
	MAX_RANGE_DOLLARS,
	MAX_RANGE_PCT,
	MAX_RANGE_YEARS,
} from "../types.ts";

export function getStage1Lessons(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): Lesson[] {
	const b = getBenchmarks(year);
	const ssCap = fmtUSD(b.fica.ssWageBase);
	const stdDed = fmtUSD(b.standardDeduction.single);
	const stateProfile =
		b.stateProfiles.get(defaultState) ?? b.defaultStateProfile;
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
			subtitle:
				"Why a higher salary doesn't always mean more money in your pocket.",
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
					mistake:
						"Spending a signing bonus before checking withholding and repayment clauses.",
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
					question:
						"Should I compare offers by gross salary or total compensation?",
					answer:
						"Always compare total after-tax compensation: take-home [[Net Pay|net-pay]] plus your [[Employer Match|employer-match]], health insurance cost difference, and any guaranteed cash bonus.",
				},
				{
					question:
						"Why does FICA look smaller on my paycheck than federal income tax—or vice versa?",
					answer: `[[FICA Taxes|fica]] is a flat 7.65% from dollar one up to ${ssCap}, whereas federal income tax starts at 0% on your first ${stdDed} standard deduction and climbs gradually.`,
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
				prompt:
					"You have two entry-level offers on the table. Which offer leaves you better off in year one?",
				choices: [
					{
						id: "offer-a",
						label: `Offer A: $58,000 in ${stateName} + 4% Match`,
						summary: `${stateTaxDesc} plus $2,320/yr free retirement match.`,
						defaults: {
							gross: 58_000,
							state: defaultState,
							k401Pct: 4,
							matchPct: 4,
						},
					},
					{
						id: "offer-b",
						label: `Offer B: $62,000 in ${stateName} + 0% Match`,
						summary: `$4,000 higher base salary in ${stateAbbr}, zero employer match.`,
						defaults: {
							gross: 62_000,
							state: defaultState,
							k401Pct: 4,
							matchPct: 0,
						},
					},
				],
				controls: [
					{
						id: "gross",
						kind: "range",
						label: "Annual Gross Salary",
						min: 35_000,
						max: 120_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "Work State",
						options: getStateSelectOptions(year),
					},
					{
						id: "k401Pct",
						kind: "range",
						label: "Your 401(k) Contribution",
						min: 0,
						max: 15,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "matchPct",
						kind: "range",
						label: "Employer Match",
						min: 0,
						max: 6,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
				],
				evaluate: (choiceId, inputs) => {
					const gross = getNumInput(
						inputs,
						"gross",
						58_000,
						35_000,
						MAX_RANGE_DOLLARS,
					);
					const state = getStateInput(inputs, defaultState);
					const k401Pct = getNumInput(inputs, "k401Pct", 4, 0, 100);
					const matchPct = getNumInput(inputs, "matchPct", 4, 0, 100);

					const active = calcPaycheck({
						grossAnnual: gross,
						stateId: state,
						preTax401kPct: k401Pct,
						employerMatchPct: matchPct,
						year,
					});
					const bench =
						choiceId === "offer-b"
							? calcPaycheck({
									grossAnnual: 58_000,
									stateId: defaultState,
									preTax401kPct: 4,
									employerMatchPct: 4,
									year,
								})
							: calcPaycheck({
									grossAnnual: 62_000,
									stateId: defaultState,
									preTax401kPct: 4,
									employerMatchPct: 0,
									year,
								});
					const benchLabel =
						choiceId === "offer-b"
							? `Offer A ($58k ${stateAbbr})`
							: `Offer B ($62k ${stateAbbr})`;
					const activeTotalWealth =
						active.netAnnual + active.employee401k + active.employerMatch;
					const benchTotalWealth =
						bench.netAnnual + bench.employee401k + bench.employerMatch;
					const wealthDiff = activeTotalWealth - benchTotalWealth;

					return {
						verdictTitle:
							choiceId === "offer-a"
								? `Your Offer builds ${fmtUSD(activeTotalWealth)}/yr in cash + retirement`
								: `Your Offer pays ${fmtUSD(active.netBiweekly)} biweekly (${fmtPct(active.effectiveTaxRate)} effective tax)`,
						verdictBody: `Compared against ${benchLabel} (${fmtUSD(benchTotalWealth)} total wealth), your adjusted offer lands ${Math.abs(wealthDiff) < 0.5 ? "even" : `${fmtUSD(Math.abs(wealthDiff))}/yr ${wealthDiff > 0 ? "ahead" : "behind"}`} in cash + retirement wealth (${fmtUSD(active.employerMatch)} from employer match).`,
						verdictTone: active.employerMatch > 0 ? "good" : "caution",
						metrics: [
							{
								label: "Biweekly Take-Home",
								value: fmtUSD(active.netBiweekly),
								hint: "26 paychecks / year",
							},
							{
								label: "Total Taxes",
								value: fmtUSD(active.totalTax),
								hint: fmtPct(active.effectiveTaxRate) + " effective",
							},
							{
								label: "401(k) + Match",
								value: fmtUSD(active.employee401k + active.employerMatch),
								hint: `${fmtUSD(active.employerMatch)} free match`,
							},
						],
						comparisonColumns: ["Your Offer", benchLabel],
						comparison: [
							{
								label: "Annual Net Take-Home",
								primaryValue: fmtUSD(active.netAnnual),
								secondaryValue: fmtUSD(bench.netAnnual),
							},
							{
								label: "Total Taxes / Yr",
								primaryValue: fmtUSD(active.totalTax),
								secondaryValue: fmtUSD(bench.totalTax),
							},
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
								{
									label: "Gross Pay",
									value: Math.round(active.grossAnnual),
									isTotal: true,
									color: "#0284c7",
								},
								{
									label: "401(k) Deferral",
									value: -Math.round(active.employee401k),
									color: "#10b981",
								},
								{
									label: "Federal Tax",
									value: -Math.round(active.federalTax),
									color: "#d97706",
								},
								{
									label: "State Tax",
									value: -Math.round(active.stateTax),
									color: "#ea580c",
								},
								{
									label: "FICA Tax",
									value: -Math.round(active.socialSecurity + active.medicare),
									color: "#64748b",
								},
								{
									label: "Take-Home Net",
									value: Math.round(active.netAnnual),
									isTotal: true,
									color: "#0f766e",
								},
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
											{
												name: "Take-Home Pay",
												value: Math.round(active.netAnnual),
												color: "#0f766e",
											},
											{
												name: "401(k) + Match",
												value: Math.round(
													active.employee401k + active.employerMatch,
												),
												color: "#10b981",
											},
										],
									},
									{
										label: benchLabel,
										values: [
											{
												name: "Take-Home Pay",
												value: Math.round(bench.netAnnual),
												color: "#0f766e",
											},
											{
												name: "401(k) + Match",
												value: Math.round(
													bench.employee401k + bench.employerMatch,
												),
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
						"Which item reduces your federal taxable income while still counting toward FICA payroll taxes?",
					options: [
						"Pre-tax 401(k) contributions",
						"Federal tax refund",
						"Overdraft fees",
						"Rent payments",
					],
					correctIndex: 0,
					explanation:
						"Traditional 401(k) contributions lower federal and most state income taxes, while FICA (7.65%) still applies to gross wages.",
				},
			],
		},
		{
			slug: "simple-vs-compound-interest",
			number: 2,
			stageId: "stage-1",
			title: "Interest: Simple vs. Compound (APR & APY)",
			subtitle:
				"The same math that quietly doubles savings also doubles unpaid debt.",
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
					mistake:
						"Cashing out long-term investments early for a non-emergency upgrade or scary headline.",
					instead:
						"Keep goals under 3–5 years in cash so you never interrupt the steep back-end of [[Compound Interest|compound-interest]] where most wealth grows.",
				},
				{
					stakes: "Post-Promo Rate Jump",
					mistake:
						"Chasing a teaser rate without checking ongoing APR, daily compounding, or monthly fees.",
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
					question:
						"Why do savings accounts advertise APY while loans advertise APR?",
					answer:
						"Banks advertise [[APY|apy]] on savings because compounding makes the yield look higher, while lenders highlight [[APR|apr]] on credit cards and loans because it looks lower than the effective compounded cost.",
				},
				{
					question:
						"Do student loans and auto loans use simple or compound interest?",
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
				prompt:
					"You put $5,000 to work (plus $150/month) at 8%. Compare simple interest vs monthly compounding:",
				choices: [
					{
						id: "compound",
						label: "Compound Monthly (Investing / HYSA)",
						summary:
							"Prior gains stay in the account and earn gains of their own.",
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
					{
						id: "principal",
						kind: "range",
						label: "Starting Balance",
						min: 1_000,
						max: 25_000,
						step: 500,
						unit: "$",
					},
					{
						id: "monthly",
						kind: "range",
						label: "Monthly Addition",
						min: 0,
						max: 800,
						step: 25,
						unit: "$",
					},
					{
						id: "ratePct",
						kind: "range",
						label: "Annual Rate",
						min: 2,
						max: 14,
						step: 0.5,
						unit: "%",
					},
					{
						id: "years",
						kind: "range",
						label: "Years",
						min: 5,
						max: 35,
						step: 1,
						unit: "yrs",
					},
				],
				evaluate: (choiceId, inputs) => {
					const principal = getNumInput(
						inputs,
						"principal",
						5_000,
						1_000,
						MAX_RANGE_DOLLARS,
					);
					const monthly = getNumInput(
						inputs,
						"monthly",
						150,
						0,
						MAX_RANGE_DOLLARS,
					);
					const rate =
						getNumInput(inputs, "ratePct", 8, 2, MAX_RANGE_PCT) / 100;
					const years = getNumInput(
						inputs,
						"years",
						25,
						5,
						MAX_RANGE_YEARS,
						true,
					);

					const comp = calcCompound({
						principal,
						monthly,
						annualRate: rate,
						years,
					});
					const simple = calcSimpleInterest({
						principal,
						monthly,
						annualRate: rate,
						years,
					});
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
							{
								label: "Compound Final",
								value: fmtUSD(comp.finalBalance),
								hint: `${fmtPct(apy, 2)} effective APY`,
							},
							{
								label: "Simple Final",
								value: fmtUSD(simpleFinal),
								hint: "No interest-on-interest",
							},
							{
								label: "Compounding Bonus",
								value: fmtUSD(gap),
								hint: `Over ${years} years`,
							},
						],
						comparisonColumns: ["Compound Monthly", "Simple Interest"],
						comparison: [
							{
								label: "Total Contributed",
								primaryValue: fmtUSD(comp.totalContributed),
								secondaryValue: fmtUSD(comp.totalContributed),
							},
							{
								label: "Total Interest Earned",
								primaryValue: fmtUSD(comp.totalGrowth),
								secondaryValue: fmtUSD(simple.totalGrowth),
							},
							{
								label: "Ending Balance",
								primaryValue: fmtUSD(comp.finalBalance),
								secondaryValue: fmtUSD(simpleFinal),
								highlight: true,
							},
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
								{
									name: "Compound Monthly",
									color: "#0f766e",
									points: comp.series.map((p) => ({
										x: p.year,
										y: Math.round(p.balance),
									})),
								},
								{
									name: "Simple Interest",
									color: "#d97706",
									points: simple.series.map((p) => ({
										x: p.year,
										y: Math.round(p.balance),
									})),
								},
								{
									name: "Cash Contributed",
									color: "#94a3b8",
									points: comp.series.map((p) => ({
										x: p.year,
										y: Math.round(p.contributed),
									})),
								},
							],
						},
						alternateChart: {
							label: "Contributions vs. Growth Area",
							chart: {
								kind: "area",
								title:
									"Compounding Stacked Layers: Your Cash vs. Interest Earned",
								xLabel: "Years",
								yFormat: "$",
								series: [
									{
										name: "Cash Contributed",
										color: "#64748b",
										points: comp.series.map((p) => ({
											x: p.year,
											y: Math.round(p.contributed),
										})),
									},
									{
										name: "Compound Growth",
										color: "#0f766e",
										points: comp.series.map((p) => ({
											x: p.year,
											y: Math.max(0, Math.round(p.growth)),
										})),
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
						"A savings account advertises 4.8% APR compounded monthly. Why is the APY slightly higher (~4.91%)?",
					options: [
						"Each month's interest earns interest during the remaining months of the year",
						"APY ignores compounding completely",
						"Banks add a 0.11% government bonus",
						"Only simple interest exceeds APR",
					],
					correctIndex: 0,
					explanation:
						"APY includes intra-year compounding, making it the apples-to-apples rate for savings yields.",
				},
			],
		},
		{
			slug: "budgeting-lifestyle-creep",
			number: 3,
			stageId: "stage-1",
			title: "Budgeting, Lifestyle Creep & Sinking Funds",
			subtitle:
				"How the 50/30/20 framework and banking half of every raise prevent earning more while saving $0.",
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
						"Give every paycheck dollar a job before it leaks. When living at home with low fixed expenses, the [[50/30/20 Budget|fifty-thirty-twenty]] lets you bank far more than 20% for future independence—and once bills kick in, aim to keep fixed Needs (housing, groceries, utilities, transit, minimums) near 50% of take-home pay, discretionary Wants plus [[Sinking Funds|sinking-fund]] near 30%, and at least 20% automatically routed to savings and investing on payday.",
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
					mistake:
						"Letting free trials, stacked apps, and annual renewals silently drain checking.",
					instead:
						"Audit 90 days of statements each quarter, cancel unused subscriptions immediately, and set calendar alerts 3 days before free trials convert.",
				},
				{
					stakes: "Fixed-Cost Lock-In",
					mistake:
						"Upgrading rent and car payments the week a promotion or bonus hits.",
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
					title:
						"Antoine Walker ($108M NBA Earnings) vs. Ronald Read ($8M Janitor Estate)",
					summary:
						"Former NBA All-Star Antoine Walker earned over $108 million during his career, yet luxury cars, oversized housing, and unbridled [[Lifestyle Creep|lifestyle-creep]] drove him into Chapter 7 bankruptcy just two years after retiring. In contrast, Vermont gas-station attendant and janitor Ronald Read quietly saved a high share of modest wages into diversified blue-chip stocks for decades—leaving behind an $8 million estate upon his passing in 2014.",
					takeaway:
						"[[Net Worth|net-worth]] isn't how much enters your checking account—it is the gap between what you earn and what lifestyle creep quietly consumes.",
				},
			],
			faqs: [
				{
					question:
						"What should go into a sinking fund vs. my regular emergency fund?",
					answer:
						"Keep your [[Emergency Fund|emergency-fund]] strictly for true shocks (layoffs, medical bills, major breakdowns), while a [[Sinking Fund|sinking-fund]] covers known upcoming expenses like auto maintenance, travel, weddings, future moving costs, and gifts.",
				},
				{
					question:
						"What if living in a high-cost metro pushes my Needs above 50% of take-home pay?",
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
				prompt:
					"Structure your $4,800/month take-home paycheck and test how saving 50% of annual raises beats lifestyle creep over 10 years:",
				primerChoiceId: "balanced-anti-creep",
				choices: [
					{
						id: "balanced-anti-creep",
						label: "50/30/20 + Save 50% of Raises",
						summary:
							"Locks in 20% baseline saving plus half of every 4% raise.",
						defaults: {
							monthlyTakeHome: 4_800,
							fixedNeedsPct: 50,
							sinkingMonthly: 300,
							annualRaisePct: 4,
							saveRaisePct: 50,
						},
					},
					{
						id: "lifestyle-creep",
						label: "Lifestyle Creep (Spend 100% of Raises)",
						summary:
							"Starts at 20% saving, then lets fixed upgrades eat every raise.",
						defaults: {
							monthlyTakeHome: 4_800,
							fixedNeedsPct: 50,
							sinkingMonthly: 300,
							annualRaisePct: 4,
							saveRaisePct: 0,
						},
					},
					{
						id: "fixed-squeeze",
						label: "High-Fixed Squeeze (65% Needs)",
						summary:
							"Oversized rent & car payment compress monthly investing to ~5%.",
						defaults: {
							monthlyTakeHome: 4_800,
							fixedNeedsPct: 65,
							sinkingMonthly: 300,
							annualRaisePct: 4,
							saveRaisePct: 25,
						},
					},
				],
				controls: [
					{
						id: "monthlyTakeHome",
						kind: "range",
						label: "Monthly Net Take-Home",
						min: 2_500,
						max: 10_000,
						step: 100,
						unit: "$",
					},
					{
						id: "fixedNeedsPct",
						kind: "range",
						label: "Fixed Needs % of Net Pay",
						min: 30,
						max: 75,
						inputMax: 100,
						step: 5,
						unit: "%",
					},
					{
						id: "sinkingMonthly",
						kind: "range",
						label: "Monthly Sinking Funds",
						min: 0,
						max: 900,
						step: 50,
						unit: "$",
					},
					{
						id: "annualRaisePct",
						kind: "range",
						label: "Annual Salary Raise",
						min: 0,
						max: 8,
						step: 1,
						unit: "%",
					},
					{
						id: "saveRaisePct",
						kind: "range",
						label: "% of Future Raises Saved",
						min: 0,
						max: 100,
						inputMax: 100,
						step: 5,
						unit: "%",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const monthlyTakeHome = getNumInput(
						inputs,
						"monthlyTakeHome",
						4_800,
						2_500,
						MAX_RANGE_DOLLARS,
					);
					const fixedNeedsPct = getNumInput(
						inputs,
						"fixedNeedsPct",
						50,
						30,
						100,
					);
					const sinkingMonthly = getNumInput(
						inputs,
						"sinkingMonthly",
						300,
						0,
						MAX_RANGE_DOLLARS,
					);
					const annualRaisePct = getNumInput(
						inputs,
						"annualRaisePct",
						4,
						0,
						MAX_RANGE_PCT,
					);
					const saveRaisePct = getNumInput(inputs, "saveRaisePct", 50, 0, 100);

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
							saveRaisePct === 0 || annualRaisePct === 0
								? annualRaisePct === 0
									? `At 0% annual raises, saving stays at ${fmtUSD(plan.savingsMonthly)}/mo (${fmtUSD(plan.smartEndWealth)} in 10 yrs)`
									: `Lifestyle creep leaves ${fmtUSD(plan.savingsMonthly)}/mo saving flat for 10 years`
								: `${fmtUSD(plan.savingsMonthly)}/mo Year-1 investing -> ${fmtUSD(plan.smartEndWealth)} in 10 yrs (+${fmtUSD(plan.creepOpportunityCost)})`,
						verdictBody: `After ${fmtUSD(plan.needsMonthly)}/mo Needs (${fixedNeedsPct}%) and ${fmtUSD(plan.sinkingActual)}/mo Sinking Funds, you have ${fmtUSD(plan.wantsMonthly)}/mo Wants and ${fmtUSD(plan.savingsMonthly)}/mo Savings (${plan.savingsRatePct.toFixed(0)}%). ${annualRaisePct === 0 ? `With 0% raises, monthly saving remains ${fmtUSD(plan.savingsMonthly)}/mo across all 10 years.` : `Directing ${saveRaisePct}% of ${annualRaisePct}% annual raises to investments lifts Year-10 saving to ${fmtUSD(plan.finalMonthlySmartSave)}/mo.`}`,
						verdictTone:
							plan.savingsRatePct >= 18 && saveRaisePct >= 40
								? "good"
								: plan.savingsRatePct >= 10
									? "caution"
									: "warn",
						metrics: [
							{
								label: "Year-1 Monthly Saving",
								value: fmtUSD(plan.savingsMonthly),
								hint: `${plan.savingsRatePct.toFixed(0)}% of net pay`,
							},
							{
								label: "Wants + Sinking Funds",
								value: fmtUSD(plan.wantsMonthly + plan.sinkingActual),
								hint: `${fmtUSD(plan.sinkingActual)}/mo irregular reserve`,
							},
							{
								label: "10-Yr Invested Wealth",
								value: fmtUSD(plan.smartEndWealth),
								hint: `+${fmtUSD(plan.creepOpportunityCost)} vs. 0% raises saved`,
							},
						],
						comparisonColumns: ["Your Raise Plan", "0% Raises Saved (Creep)"],
						comparison: [
							{
								label: "Year-1 Monthly Investing",
								primaryValue: fmtUSD(plan.savingsMonthly),
								secondaryValue: fmtUSD(plan.savingsMonthly),
							},
							{
								label: "Year-10 Monthly Investing",
								primaryValue: fmtUSD(plan.finalMonthlySmartSave),
								secondaryValue: fmtUSD(plan.savingsMonthly),
							},
							{
								label: "10-Yr Portfolio @ 7%",
								primaryValue: fmtUSD(plan.smartEndWealth),
								secondaryValue: fmtUSD(plan.creepEndWealth),
								highlight: true,
							},
						],
						chartLabel: "Monthly Paycheck Flow",
						chart: {
							kind: "waterfall",
							title: "Monthly Paycheck Flow: Take-Home to Invested Savings",
							unit: "$",
							steps: [
								{
									label: "Take-Home",
									value: Math.round(plan.takeHome),
									isTotal: true,
									color: "#0284c7",
								},
								{
									label: "Fixed Needs",
									value: -Math.round(plan.needsMonthly),
									color: "#64748b",
								},
								{
									label: "Sinking Funds",
									value: -Math.round(plan.sinkingActual),
									color: "#d97706",
								},
								{
									label: "Wants",
									value: -Math.round(plan.wantsMonthly),
									color: "#ea580c",
								},
								{
									label: "Invested / Saved",
									value: Math.round(plan.savingsMonthly),
									isTotal: true,
									color: "#0f766e",
								},
							],
						},
						alternateChart: {
							label: "10-Yr Raise Wealth",
							chart: {
								kind: "line",
								title:
									"10-Year Portfolio: Saving Raises vs. Spending Every Raise (7%)",
								xLabel: "Years",
								yFormat: "$",
								highlightSpread: true,
								series: [
									{
										name: `Save ${saveRaisePct}% of Raises`,
										color: "#0f766e",
										points: plan.series.map((p) => ({
											x: p.year,
											y: Math.round(p.smartWealth),
										})),
									},
									{
										name: "Lifestyle Creep (0% Raises)",
										color: "#d97706",
										points: plan.series.map((p) => ({
											x: p.year,
											y: Math.round(p.creepWealth),
										})),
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
						"What is the easiest way to prevent lifestyle creep from absorbing your career raises without feeling deprived?",
					options: [
						"Never spend a single dollar from any raise",
						"Pre-commit to automatically investing 50%+ of every raise while enjoying the other half",
						"Put annual car repairs on a 24% credit card",
						"Raise fixed housing above 65% of take-home pay",
					],
					correctIndex: 1,
					explanation:
						"Banking half of every raise upgrades your lifestyle gradually while compounding your savings rate faster every year.",
				},
			],
		},
	];
}
