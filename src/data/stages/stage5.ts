import {
	calcCompound,
	calcRothVsTrad,
	clamp,
	fmtCompact,
	fmtPct,
	fmtUSD,
} from "../../finance/math.ts";
import { getNumInput, getStrInput, type Lesson } from "../types.ts";

export const STAGE_5_LESSONS: Lesson[] = [
	{
		slug: "401k-match-roth-ira",
		number: 17,
		stageId: "stage-5",
		title: "401(k), Employer Match & Roth IRA",
		subtitle: "Don't leave free money on the table—and learn Traditional vs. Roth tax math.",
		readMinutes: 4,
		sections: [
			{
				heading: "How it works: grab the match first, then pick Roth vs. Traditional",
				body: [
					"If your workplace [[401(k) Plan|401k]] includes an [[Employer Match|employer-match]], contributing enough to capture 100% of that match delivers an instant, guaranteed 100% return before markets even move (2026 employee cap: $24,500).",
					"Next comes tax treatment—whether in your 401(k) or a personal [[Roth IRA|roth-ira]] ($7,500 limit in 2026). Traditional contributions skip federal and state taxes today and get taxed on withdrawal; Roth contributions pay today's tax rate up front so every dollar of compounding comes out tax-free later. At equal take-home paycheck cost, the winner hinges on today's marginal tax rate versus retirement's.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Never leave employer matching dollars unclaimed—it beats paying extra on low-rate loans or holding idle cash.",
					"If your combined marginal tax rate today is lower than your expected retirement rate, Roth wins; if higher, Traditional (with tax savings reinvested) wins.",
					"Employer matching dollars always enter pre-tax even when your own contributions go into a Roth 401(k).",
				],
			},
		],
		myths: [
			{
				myth: "I can't afford to put 5% in my 401(k) right now because my paycheck would shrink by that exact 5%.",
				reality:
					"Traditional [[401(k)|401k]] dollars come out before federal/state income tax—so contributing $250/mo in the 22% bracket lowers your take-home pay by ~$195 while depositing $500 total with a full [[Employer Match|employer-match]]!",
			},
			{
				myth: "Putting money in a 401(k) or Roth IRA means I can never touch a dime until age 59½.",
				reality:
					"With a [[Roth IRA|roth-ira]], you can always withdraw your original *contributions* tax- and penalty-free at any age—though keeping funds invested lets tax-free compounding shine.",
			},
			{
				myth: "Opening a 401(k) or Roth IRA automatically invests my cash in the stock market.",
				reality:
					"Depositing cash is only step one—you must still select an investment (such as a low-cost target-date or [[Index Fund|index-fund]]) so cash doesn't sit uninvested in a money market sweep.",
			},
		],
		faqs: [
			{
				question: "In what order should I prioritize 401(k) vs. Roth IRA?",
				answer:
					"First contribute enough to your workplace [[401(k)|401k]] to capture 100% of your [[Employer Match|employer-match]], next consider maxing a [[Roth IRA|roth-ira]] ($7,500 limit in 2026) for low-fee flexibility, then return to boost 401(k) contributions.",
			},
			{
				question: "What happens to my 401(k) if I switch jobs?",
				answer:
					"Your vested balance stays 100% yours—you can leave it in the old plan, roll it into your new employer's 401(k), or do a direct rollover into an IRA without triggering taxes.",
			},
			{
				question: "Are there income limits on contributing to a Roth IRA?",
				answer:
					"Yes—above ~$150k+ modified adjusted gross income (single in 2026), direct [[Roth IRA|roth-ira]] contributions phase out, whereas workplace Roth 401(k) plans have no income cap.",
			},
		],
		scenario: {
			prompt: "On a $64,000 salary with a 5% employer match, pick your retirement strategy over 30 years:",
			choices: [
				{
					id: "roth-match",
					label: "Contribute 5% + Grab Full Match (Roth Focus)",
					summary: "Captures $3,200/yr free match and grows tax-free.",
					defaults: { salary: 64_000, contribPct: 5, matchPct: 5, taxType: "roth", retireTaxPct: 22 },
				},
				{
					id: "trad-match",
					label: "Contribute 5% + Grab Full Match (Traditional Pre-Tax)",
					summary: "Lowers today's taxable income; taxed later in retirement.",
					defaults: { salary: 64_000, contribPct: 5, matchPct: 5, taxType: "trad", retireTaxPct: 15 },
				},
				{
					id: "skip-401k",
					label: "Skip 401(k) (0% Contribution)",
					summary: "Maximizes today's paycheck but forfeits $3,200/yr free match.",
					defaults: { salary: 64_000, contribPct: 0, matchPct: 5, taxType: "roth", retireTaxPct: 22 },
				},
			],
			controls: [
				{ id: "salary", kind: "range", label: "Annual Gross Salary", min: 35_000, max: 160_000, step: 2_500, unit: "$" },
				{ id: "contribPct", kind: "range", label: "Your Contribution %", min: 0, max: 15, step: 1, unit: "%" },
				{ id: "matchPct", kind: "range", label: "Employer Match Cap %", min: 0, max: 6, step: 1, unit: "%" },
				{ id: "retireTaxPct", kind: "range", label: "Expected Tax Rate in Retirement", min: 10, max: 32, step: 1, unit: "%" },
				{
					id: "taxType",
					kind: "select",
					label: "Tax Bucket for Your Contribution",
					options: [
						{ value: "roth", label: "Roth (Taxed Now, Tax-Free Later)" },
						{ value: "trad", label: "Traditional (Pre-Tax Now, Taxed Later)" },
					],
				},
			],
			evaluate: (_choiceId, inputs) => {
				const salary = clamp(getNumInput(inputs, "salary", 64_000), 35_000, 160_000);
				const contribPct = clamp(getNumInput(inputs, "contribPct", 5), 0, 15);
				const matchPct = clamp(getNumInput(inputs, "matchPct", 5), 0, 6);
				const retireTax = clamp(getNumInput(inputs, "retireTaxPct", 22), 10, 32) / 100;
				const taxType = getStrInput(inputs, "taxType", "roth");

				const plan = calcRothVsTrad({
					grossAnnual: salary,
					contribPct,
					matchPct,
					retireTaxRate: retireTax,
					stateId: "ca",
				});
				const isRoth = taxType === "roth";
				const afterTaxNestEgg = isRoth ? plan.rothAfterTax : plan.tradAfterTax;
				const oppositeAfterTax = isRoth ? plan.tradAfterTax : plan.rothAfterTax;
				const oppositeLabel = isRoth ? "Traditional (After Tax)" : "Roth (After Tax)";
				const fullMatchAfterTax = isRoth ? plan.fullMatchRothAfterTax : plan.fullMatchTradAfterTax;
				const paycheckDropAnnual = isRoth
					? plan.employeeAnnual
					: Math.max(0, plan.employeeAnnual - plan.taxSavedNow);
				const betterBucket = plan.rothAfterTax >= plan.tradAfterTax ? "Roth" : "Traditional";

				return {
					verdictTitle:
						contribPct === 0
							? `0% contribution forfeits ${fmtUSD(plan.fullMatchAnnual)}/yr in free match`
							: `${fmtCompact(afterTaxNestEgg)} after-tax 30-yr nest egg (${betterBucket} leads by ${fmtCompact(Math.abs(plan.rothAfterTax - plan.tradAfterTax))})`,
					verdictBody:
						contribPct < matchPct
							? `You're leaving ${fmtUSD(plan.fullMatchAnnual - plan.matchAnnual)}/yr of free match behind! Increasing to ${matchPct}% captures every free employer dollar.`
							: `At equal take-home cost (${fmtUSD(plan.employeeAnnual)}/yr after reinvesting Traditional's ${fmtUSD(plan.taxSavedNow)}/yr tax break), today's ${fmtPct(plan.marginalCombinedNow, 1)} combined marginal rate (${fmtPct(plan.nowFederalMarginal, 0)} fed + ${fmtPct(Math.max(0, plan.marginalCombinedNow - plan.nowFederalMarginal), 1)} CA) vs ${fmtPct(retireTax, 0)} in retirement favors ${betterBucket}.`,
					verdictTone: contribPct >= matchPct && matchPct > 0 ? "good" : contribPct === 0 ? "warn" : "caution",
					metrics: [
						{ label: "Free Employer Match / Yr", value: fmtUSD(plan.matchAnnual), hint: `Max available: ${fmtUSD(plan.fullMatchAnnual)}/yr` },
						{
							label: "Monthly Paycheck Impact",
							value: `-${fmtUSD(paycheckDropAnnual / 12)}`,
							hint: isRoth ? "After-tax Roth dollars" : `Saves ${fmtUSD(plan.taxSavedNow / 12)}/mo tax now (reinvested)`,
						},
						{ label: "30-Yr After-Tax Value", value: fmtCompact(afterTaxNestEgg), hint: `Opposite bucket: ${fmtCompact(oppositeAfterTax)}` },
					],
					comparison: [
						{ label: "Annual Invested (You + Match)", primaryValue: fmtUSD(plan.employeeAnnual + plan.matchAnnual), secondaryValue: fmtUSD(plan.fullMatchAnnual * 2) },
						{ label: `Your Bucket vs ${oppositeLabel}`, primaryValue: fmtUSD(afterTaxNestEgg), secondaryValue: fmtUSD(oppositeAfterTax) },
						{ label: "After-Tax Spendable (vs Full Match)", primaryValue: fmtUSD(afterTaxNestEgg), secondaryValue: fmtUSD(fullMatchAfterTax), highlight: true },
					],
					chartLabel: "30-Yr After-Tax Comparison",
					chart: {
						kind: "bar",
						title: "30-Year After-Tax Wealth (Equal Take-Home Cost)",
						subtitle: `Today's marginal rate: ${fmtPct(plan.marginalCombinedNow, 1)} vs. ${fmtPct(retireTax, 0)} assumed in retirement`,
						unit: "$",
						items: [
							{
								label: `Your Plan (${isRoth ? "Roth" : "Trad"})`,
								values: [{ name: "After-Tax Wealth", value: Math.round(afterTaxNestEgg), color: contribPct === 0 ? "#dc2626" : "#0f766e" }],
							},
							{
								label: oppositeLabel,
								values: [{ name: "After-Tax Wealth", value: Math.round(oppositeAfterTax), color: "#0284c7" }],
							},
							{
								label: `Full Match (${isRoth ? "Roth" : "Trad"})`,
								values: [{ name: "After-Tax Wealth", value: Math.round(fullMatchAfterTax), color: "#10b981" }],
							},
						],
					},
					alternateChart: {
						label: "30-Yr Growth Trajectory",
						chart: {
							kind: "line",
							title: "30-Year After-Tax Trajectory (Roth vs. Traditional + Reinvested Tax Break)",
							xLabel: "Year",
							yFormat: "$",
							series: [
								{
									name: "Roth (After Tax)",
									color: "#0f766e",
									points: plan.series.map((p) => ({ x: p.year, y: Math.round(p.rothAfterTax) })),
								},
								{
									name: "Traditional + Tax Break",
									color: "#0284c7",
									points: plan.series.map((p) => ({ x: p.year, y: Math.round(p.tradAfterTax) })),
								},
								{
									name: "Full Match Benchmark",
									color: "#10b981",
									points: plan.series.map((p) => ({
										x: p.year,
										y: Math.round(isRoth ? p.fullMatchRothAfterTax : p.fullMatchTradAfterTax),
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
				question: "When does a Roth IRA or Roth 401(k) beat a Traditional pre-tax account on taxes?",
				options: [
					"When your tax rate in retirement is expected to be higher than your current tax bracket",
					"Only when you withdraw money before age 30",
					"Whenever your employer offers zero match",
					"Roth accounts avoid FICA payroll taxes",
				],
				correctIndex: 0,
				explanation: "Paying a low 12%–22% tax rate now lets decades of compounding come out 100% tax-free in a higher future bracket.",
			},
		],
	},
	{
		slug: "investing-stocks-index-funds",
		number: 18,
		stageId: "stage-5",
		title: "Investing Basics: Stocks & Index Funds",
		subtitle: "Why low-cost index funds beat stock-picking and 1% fee funds over 30 years.",
		readMinutes: 3,
		sections: [
			{
				heading: "How it works: own the whole haystack and cut the fee drag",
				body: [
					"Betting on one hot stock leaves your savings vulnerable if that single company falters. A broad [[Index Fund|index-fund]] delivers instant [[Diversification|diversification]] across hundreds or thousands of companies in one purchase—so rising businesses automatically offset declining ones.",
					"Just as decisive over 30 years is the fund's [[Expense Ratio|expense-ratio]]. A 1.00% annual fee looks small next to an 8% return, yet compounded across three decades it quietly syphons off nearly a fifth of your final portfolio compared to a 0.04% index ETF.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Look for broad US or Total World index funds with expense ratios under 0.10% (often 0.03%–0.05%).",
					"Single-stock losses hurt asymmetrically: a -50% drop requires a +100% rebound just to break even.",
					"Stay invested through routine market dips—missing just a few recovery months crushes long-term returns.",
				],
			},
		],
		myths: [
			{
				myth: "A 1% annual management fee is tiny—you barely notice 1% compared to an 8% market return.",
				reality:
					"Because fees compound against you every year, a 1.00% [[Expense Ratio|expense-ratio]] vs. a 0.04% [[Index Fund|index-fund]] eats roughly 18%–22% of your ending wealth over 30 years!",
			},
			{
				myth: "Investing in the stock market is basically gambling unless you watch charts every day.",
				reality:
					"Day-trading hot tickers is speculation, whereas holding a broad [[Index Fund|index-fund]] across hundreds of profitable businesses for 10–40 years has historically rewarded patient owners.",
			},
			{
				myth: "I should wait until the market dips or stops feeling 'overvalued' before investing.",
				reality:
					"Trying to time tops and bottoms usually leaves cash sitting out during big rebound days—consistent monthly investing buys more shares when prices dip and keeps compounding nonstop.",
			},
		],
		faqs: [
			{
				question: "What is the difference between an S&P 500 index fund and a Total Stock Market fund?",
				answer:
					"An S&P 500 [[Index Fund|index-fund]] holds ~500 of the largest US companies (~80% of the US market), while a Total Market fund holds ~3,500+ large, mid, and small US companies—both perform very similarly over decades.",
			},
			{
				question: "Do I pay taxes just because my index fund went up in value?",
				answer:
					"Inside a 401(k) or Roth IRA, gains aren't taxed annually; in a regular taxable brokerage account, you pay capital gains tax only when you sell (holding >1 year qualifies for lower long-term rates).",
			},
			{
				question: "How do I find a fund's expense ratio before buying?",
				answer:
					"Every ETF or mutual fund lists its [[Expense Ratio|expense-ratio]] on its quote page—aim for 0.03%–0.10% for broad equity index funds and avoid 0.75%–1.25%+ actively managed retail funds.",
			},
		],
		scenario: {
			prompt: "You invest $10,000 + $450/month for 30 years. Compare fund fees and single-stock concentration risk:",
			primerChoiceId: "high-fee-fund",
			choices: [
				{
					id: "low-cost-index",
					label: "Broad Index Fund (0.04% Expense Ratio)",
					summary: "Diversified across 500+ companies, virtually zero fee drag.",
					defaults: { principal: 10_000, monthly: 450, returnPct: 8, feePct: 0.04, years: 30 },
				},
				{
					id: "high-fee-fund",
					label: "High-Fee Active Mutual Fund (1.10% Fee)",
					summary: "Looks similar initially, quietly loses massive wealth to fees.",
					defaults: { principal: 10_000, monthly: 450, returnPct: 8, feePct: 1.1, years: 30 },
				},
				{
					id: "single-stock",
					label: "Concentrated Single-Stock Bet",
					summary: "Higher upside potential, sharp -60% company-specific crash risk.",
					defaults: { principal: 10_000, monthly: 450, returnPct: 8, feePct: 0.04, years: 30 },
				},
			],
			controls: [
				{ id: "principal", kind: "range", label: "Starting Investment", min: 1_000, max: 50_000, step: 1_000, unit: "$" },
				{ id: "monthly", kind: "range", label: "Monthly Contribution", min: 100, max: 1_500, step: 50, unit: "$" },
				{ id: "returnPct", kind: "range", label: "Gross Market Return", min: 5, max: 11, step: 0.5, unit: "%" },
				{ id: "feePct", kind: "range", label: "Annual Fund Fee (Expense Ratio)", min: 0.03, max: 1.5, step: 0.01, unit: "%" },
				{ id: "years", kind: "range", label: "Investment Horizon", min: 10, max: 40, step: 1, unit: "yrs" },
			],
			evaluate: (choiceId, inputs) => {
				const principal = clamp(getNumInput(inputs, "principal", 10_000), 1_000, 50_000);
				const monthly = clamp(getNumInput(inputs, "monthly", 450), 100, 1_500);
				const returnPct = clamp(getNumInput(inputs, "returnPct", 8), 5, 11) / 100;
				const feePct = clamp(getNumInput(inputs, "feePct", 0.04), 0.03, 1.5) / 100;
				const years = clamp(getNumInput(inputs, "years", 30), 10, 40);

				const userFund = calcCompound({ principal, monthly, annualRate: returnPct, years, feeRate: feePct });
				const lowCost = calcCompound({ principal, monthly, annualRate: returnPct, years, feeRate: 0.0004 });
				const singleStockCrash = lowCost.finalBalance * 0.42;

				return {
					verdictTitle:
						choiceId === "single-stock"
							? `Concentrated risk: a single company blow-up could cut ${fmtCompact(lowCost.finalBalance)} down to ${fmtCompact(singleStockCrash)}`
							: `A ${fmtPct(feePct, 2)} fee costs ${fmtUSD(userFund.feeDrag)} in lost compounding`,
					verdictBody:
						choiceId === "single-stock"
							? "Individual companies can go bankrupt or lag for decades even when the overall market climbs. Keeping core wealth in diversified index funds protects you from single-stock disasters."
							: `Over ${years} years, keeping fees at 0.04% grows to ${fmtUSD(lowCost.finalBalance)}, whereas your selected ${fmtPct(feePct, 2)} fee leaves ${fmtUSD(userFund.finalBalance)} (${fmtUSD(userFund.feeDrag)} lost to fees).`,
					verdictTone: choiceId === "single-stock" ? "warn" : feePct <= 0.002 ? "good" : "caution",
					metrics: [
						{ label: "Ending Portfolio", value: fmtUSD(userFund.finalBalance), hint: `Contributed ${fmtUSD(userFund.totalContributed)}` },
						{ label: "Total Fee Drag", value: fmtUSD(userFund.feeDrag), hint: `${fmtPct(feePct, 2)} annual fee` },
						{ label: "0.04% Index Benchmark", value: fmtUSD(lowCost.finalBalance), hint: "Diversified across market" },
					],
					comparison: [
						{ label: "0.04% Index Ending Value", primaryValue: fmtUSD(lowCost.finalBalance), secondaryValue: fmtUSD(userFund.finalBalance) },
						{ label: "Wealth Lost to Fees", primaryValue: fmtUSD(lowCost.feeDrag), secondaryValue: fmtUSD(userFund.feeDrag) },
						{ label: "Single-Stock -58% Drawdown", primaryValue: fmtUSD(singleStockCrash), secondaryValue: "Avoided via index", highlight: true },
					],
					chart: {
						kind: "line",
						title: "0.04% Index Fund vs. Your Selected Fee Curve",
						xLabel: "Years",
						yFormat: "$",
						annotations:
							userFund.feeDrag > 500
								? [
										{
											x: years,
											y: Math.round(userFund.finalBalance),
											label: `-${fmtCompact(userFund.feeDrag)} fee drag`,
											color: "#d97706",
										},
									]
								: undefined,
						series: [
							{ name: "0.04% Index Fund", color: "#0f766e", points: lowCost.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })) },
							{ name: `Selected (${fmtPct(feePct, 2)} fee)`, color: "#d97706", points: userFund.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })) },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "Why do most beginners hold a low-cost S&P 500 or Total Market index fund instead of picking 2–3 stocks?",
				options: [
					"Index funds guarantee you never have a down year",
					"They offer instant diversification across hundreds of firms with ~0.04% fees",
					"They pay a guaranteed 8% dividend every month",
					"They avoid capital gains taxes completely",
				],
				correctIndex: 1,
				explanation: "Broad index funds diversify away single-company failure risk while minimizing fee drag.",
			},
		],
	},
	{
		slug: "retirement-starting-early",
		number: 19,
		stageId: "stage-5",
		title: "Retirement: Why Starting Early Wins",
		subtitle: "How $300/month at age 22 crushes $1,000/month started at age 42—and the 4% rule.",
		readMinutes: 3,
		sections: [
			{
				heading: "How it works: why time in the market beats monthly dollar size",
				body: [
					"Because [[Compound Interest|compound-interest]] accelerates fastest in its final decade, waiting until age 35 or 42 sacrifices the heaviest doubling years. Putting $300/month away at age 22 gives every early dollar 43 years to compound before age 65.",
					"To turn a final nest egg into a sustainable annual retirement paycheck, planners commonly reference the [[4% Withdrawal Rule|four-percent-rule]]: dividing target annual retirement spending by 0.04 (25x annual expenses) estimates the portfolio required.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Starting at 22 with $300/mo often beats starting at 42 with $1,000/mo despite investing $120k+ less out of pocket.",
					"Automate monthly transfers right after payday so compounding works in the background without willpower.",
					"Your 4% rule target shrinks significantly if Social Security or paid-off housing covers part of fixed expenses.",
				],
			},
		],
		myths: [
			{
				myth: "I'll wait until I earn big money at 35 or 40 and catch up easily by saving triple as much.",
				reality:
					"Even saving $1,000/month starting at 42 ($276k total out-of-pocket) typically ends with less than $300/month started at 22 ($154k total out-of-pocket) at age 65!",
			},
			{
				myth: "Retirement investing only matters once I'm earning six figures.",
				reality:
					"Automating $100–$300/month in your early twenties buys the longest compounding runway of your life—habits formed at $45k scale effortlessly as raises arrive.",
			},
			{
				myth: "Social Security alone will comfortably cover my retirement lifestyle.",
				reality:
					"Social Security typically replaces ~35%–40% of pre-retirement wages for average earners—meaning personal retirement savings supply the majority of comfortable retirement spending.",
			},
		],
		faqs: [
			{
				question: "How does the 4% withdrawal rule estimate my retirement target?",
				answer:
					"The [[4% Withdrawal Rule|four-percent-rule]] multiplies your desired annual portfolio income by 25—for instance, needing $40,000/yr beyond Social Security points to a ~$1,000,000 nest egg.",
			},
			{
				question: "What if I'm already 30 or 35—is it too late to start?",
				answer:
					"Not at all! You still have 30–35 years of [[Compound Interest|compound-interest]] ahead to age 65—start automating today and raise your savings rate 1%–2% with every annual raise.",
			},
			{
				question: "Does inflation reduce what $1,000,000 buys at age 65?",
				answer:
					"Yes—which is why projections using ~7%–7.5% *real* (inflation-adjusted) stock returns already express your ending nest egg in today's purchasing power.",
			},
		],
		scenario: {
			prompt: "Compare starting early vs. waiting 10 or 20 years—and see your age-65 4% rule paycheck:",
			primerChoiceId: "start-32",
			choices: [
				{
					id: "start-22",
					label: "Start at Age 22 ($300/mo)",
					summary: "43 years of compounding with modest monthly effort.",
					defaults: { startAge: 22, monthly: 300, returnPct: 7.5 },
				},
				{
					id: "start-32",
					label: "Wait Until Age 32 ($600/mo)",
					summary: "Double the monthly savings, 10 fewer compounding years.",
					defaults: { startAge: 32, monthly: 600, returnPct: 7.5 },
				},
				{
					id: "start-42",
					label: "Wait Until Age 42 ($1,000/mo)",
					summary: "Over 3x the monthly cash required, only 23 years to grow.",
					defaults: { startAge: 42, monthly: 1_000, returnPct: 7.5 },
				},
			],
			controls: [
				{ id: "startAge", kind: "range", label: "Starting Age (Retire at 65)", min: 18, max: 50, step: 1, unit: "yrs" },
				{ id: "monthly", kind: "range", label: "Monthly Retirement Saving", min: 100, max: 2_000, step: 50, unit: "$" },
				{ id: "returnPct", kind: "range", label: "Expected Annual Return", min: 5, max: 10, step: 0.5, unit: "%" },
			],
			evaluate: (_choiceId, inputs) => {
				const startAge = clamp(getNumInput(inputs, "startAge", 22), 18, 50);
				const monthly = clamp(getNumInput(inputs, "monthly", 300), 100, 2_000);
				const rate = clamp(getNumInput(inputs, "returnPct", 7.5), 5, 10) / 100;

				const years = Math.max(1, 65 - startAge);
				const user = calcCompound({ principal: 0, monthly, annualRate: rate, years });
				const age22 = calcCompound({ principal: 0, monthly: 300, annualRate: rate, years: 43 });
				const age42 = calcCompound({ principal: 0, monthly: 1_000, annualRate: rate, years: 23 });
				const annualIncome4Pct = user.finalBalance * 0.04;

				return {
					verdictTitle: `${fmtUSD(user.finalBalance)} at age 65 -> ${fmtUSD(annualIncome4Pct)}/yr (4% rule)`,
					verdictBody: `Starting at age ${startAge} puts ${fmtUSD(user.totalContributed)} out of pocket over ${years} years and generates ${fmtUSD(user.totalGrowth)} in compound growth (${fmtPct(user.totalGrowth / Math.max(1, user.finalBalance), 0)} of the final balance).`,
					verdictTone: startAge <= 26 ? "good" : startAge <= 35 ? "caution" : "warn",
					metrics: [
						{ label: "Age 65 Nest Egg", value: fmtUSD(user.finalBalance), hint: `Over ${years} years` },
						{ label: "4% Annual Income", value: fmtUSD(annualIncome4Pct), hint: `${fmtUSD(annualIncome4Pct / 12)}/mo sustainable draw` },
						{ label: "Your Out-of-Pocket", value: fmtUSD(user.totalContributed), hint: `Growth: ${fmtUSD(user.totalGrowth)}` },
					],
					comparison: [
						{ label: "Age 22 ($300/mo, 43 yrs)", primaryValue: fmtUSD(age22.finalBalance), secondaryValue: `${fmtUSD(age22.totalContributed)} contributed` },
						{ label: "Age 42 ($1,000/mo, 23 yrs)", primaryValue: fmtUSD(age42.finalBalance), secondaryValue: `${fmtUSD(age42.totalContributed)} contributed` },
						{ label: "Your Selected Path (Age 65)", primaryValue: fmtUSD(user.finalBalance), secondaryValue: `${fmtUSD(annualIncome4Pct)}/yr draw`, highlight: true },
					],
					chartLabel: "Wealth Trajectory to Age 65",
					chart: {
						kind: "line",
						title: "Wealth Trajectory to Age 65 (Age 22 @ $300/mo vs. Age 42 @ $1,000/mo)",
						xLabel: "Age",
						yFormat: "$",
						series: [
							{ name: "Start Age 22 ($300/mo)", color: "#0f766e", points: age22.series.map((p) => ({ x: 22 + p.year, y: Math.round(p.balance) })) },
							{ name: `Your Path (Age ${startAge}, ${fmtUSD(monthly)}/mo)`, color: "#0284c7", points: user.series.map((p) => ({ x: startAge + p.year, y: Math.round(p.balance) })) },
							{ name: "Start Age 42 ($1,000/mo)", color: "#d97706", points: age42.series.map((p) => ({ x: 42 + p.year, y: Math.round(p.balance) })) },
						],
					},
					alternateChart: {
						label: "Contributions vs. Compound Growth",
						chart: {
							kind: "bar",
							title: "Age 65 Nest Egg: Cash Contributed vs. Compound Growth",
							unit: "$",
							stacked: true,
							items: [
								{
									label: "Start Age 22 ($300/mo)",
									values: [
										{ name: "Cash Contributed", value: Math.round(age22.totalContributed), color: "#64748b" },
										{ name: "Compound Growth", value: Math.round(age22.totalGrowth), color: "#0f766e" },
									],
								},
								{
									label: `Your Path (Age ${startAge})`,
									values: [
										{ name: "Cash Contributed", value: Math.round(user.totalContributed), color: "#64748b" },
										{ name: "Compound Growth", value: Math.round(user.totalGrowth), color: "#0284c7" },
									],
								},
								{
									label: "Start Age 42 ($1k/mo)",
									values: [
										{ name: "Cash Contributed", value: Math.round(age42.totalContributed), color: "#64748b" },
										{ name: "Compound Growth", value: Math.round(age42.totalGrowth), color: "#d97706" },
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
				question: "Using the 4% withdrawal rule, roughly how big a portfolio is needed to support $40,000/year in retirement?",
				options: ["$400,000", "$600,000", "$1,000,000", "$2,500,000"],
				correctIndex: 2,
				explanation: "$40,000 / 0.04 = $1,000,000 (25x your annual spending target).",
			},
		],
	},
];
