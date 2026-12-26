import {
	type BenchmarkYear,
	getBenchmarks,
	getStateSelectOptions,
	type StateId,
} from "../../finance/benchmarks.ts";
import {
	calcCompound,
	calcFireTimeline,
	calcGoingSolo,
	fmtCompact,
	fmtPct,
	fmtSignedUSD,
	fmtUSD,
} from "../../finance/math.ts";
import {
	getNumInput,
	getStateInput,
	getStrInput,
	type Lesson,
	MAX_RANGE_DOLLARS,
	MAX_RANGE_PCT,
} from "../types.ts";

export function getStage7Lessons(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): Lesson[] {
	const b = getBenchmarks(year);
	const k401Cap = fmtUSD(b.retirement.k401Employee);
	const solo401kCap = fmtUSD(b.retirement.solo401kTotal);
	const qbiThresh = fmtUSD(b.selfEmployment.qbiThresholdSingle);
	const stateOptions = getStateSelectOptions(year);

	return [
		{
			slug: "going-solo-starting-business",
			number: 1,
			stageId: "stage-7",
			title: "Going Solo: Leaving Your W-2 to Start a Business",
			subtitle:
				"Why matching your W-2 salary in gross revenue loses money—break-even pricing, ACA health, runway, and Solo 401(k)s.",
			readMinutes: 5,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Leaving a W-2 job to freelance or start a business shifts every cost onto you: healthcare, retirement savings, business overhead, and both halves of payroll tax.",
						"Replacing a $95,000 salary usually takes $125,000–$145,000+ in business revenue just to break even. Running that math and saving runway first lets you go solo from strength instead of scrambling back to a paycheck.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Compare a W-2 job against going solo by pricing four hidden gaps: business overhead, self-paid ACA health insurance (deductible above the line against earned income), full 15.3% [[Self-Employment Tax|self-employment-tax]], and any lost 401(k) match. Save 6–12 months of living costs in [[Founder Runway|business-runway]] before quitting.",
						`Past break-even, self-employment unlocks strong tax levers: the 20% [[QBI Deduction|qbi-deduction]] (below ${qbiThresh} single taxable income in ${year}) and a [[Solo 401(k)|solo-401k]] sheltering up to ${solo401kCap} (${year}) across employee (${k401Cap}) and employer slots. Use a single-member [[LLC|llc]] for liability protection, and consider an [[S-Corp Tax Election|s-corp]] only once net profit reliably clears ~$80k–$100k+.`,
					],
					analogy: {
						title:
							"Replacing the Hidden Benefits Iceberg Beneath a W-2 Paycheck",
						body: "Your W-2 salary is only the visible tip of the iceberg. Beneath the waterline sit employer health subsidies, a 401(k) match, paid time off, and the employer's 7.65% FICA share. Going solo means billing enough to rebuild the whole iceberg before matching your old lifestyle.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Prove client demand on the side and save 6–12 months of [[Founder Runway|business-runway]] in an HYSA before quitting.",
						"Target ~1.30×–1.50× your W-2 salary in gross revenue to cover overhead, health premiums, taxes, and unbilled weeks.",
						`Open a [[Solo 401(k)|solo-401k]] (${solo401kCap} max in ${year}) once profitable to shelter cash as both employee and employer.`,
					],
				},
			],
			mistakes: [
				{
					stakes: "Forced Job Hunt",
					mistake:
						"Quitting your W-2 with under 3 months of cash after landing one good client.",
					instead:
						"Build 6–12 months of [[Founder Runway|business-runway]] and steady recurring pipeline before leaving reliable pay and employer health coverage.",
				},
				{
					stakes: "Premature Payroll Fees",
					mistake:
						"Electing S-Corp status at $40,000 of profit and burning tax savings on payroll and CPA fees.",
					instead:
						"Start as a sole prop or [[LLC|llc]], and weigh an [[S-Corp Tax Election|s-corp]] only when net profits reliably top ~$80,000–$100,000+ after ~$2k–$4k/yr in admin costs.",
				},
			],
			myths: [
				{
					myth: "Earning $95,000 in business revenue matches a $95,000 W-2 salary.",
					reality:
						"Overhead, self-paid health coverage, full 15.3% SE tax, and a lost 401(k) match push true break-even revenue much higher—often ~$120k–$140k+ to match a $95k job.",
				},
				{
					myth: "Forming an LLC lowers my income or self-employment taxes.",
					reality:
						"A single-member [[LLC|llc]] separates personal assets from business liability, yet the IRS taxes it like a sole proprietorship unless you elect [[S-Corp|s-corp]] status.",
				},
				{
					myth: "Leaving a W-2 job means losing 401(k)-sized retirement limits.",
					reality: `A [[Solo 401(k)|solo-401k]] lets self-employed founders defer up to ${k401Cap} as employee plus 20% of net SE earnings as employer—up to ${solo401kCap} combined in ${year}.`,
				},
			],
			faqs: [
				{
					question:
						"What's the difference between a Sole Proprietorship, an LLC, and an S-Corp?",
					answer:
						"A sole prop is the zero-paperwork default, while an [[LLC|llc]] adds a legal shield separating business claims from personal assets. An [[S-Corp Tax Election|s-corp]] splits profit into a reasonable W-2 salary and SE-tax-free distributions. Keep in mind that the W-2 salary shrinks your 20% QBI deduction base and caps Solo 401(k) employer contributions at 25% of W-2 wages.",
				},
				{
					question: "How does health insurance work after leaving a W-2 job?",
					answer:
						"Losing job coverage opens a 60-day ACA marketplace special enrollment window (alongside COBRA), and self-employed founders deduct premiums above the line. Starting in 2026, ACA Bronze and Catastrophic plans also pair directly with an [[HSA|hsa]].",
				},
				{
					question: "Should solo founders pick a Solo 401(k) or a SEP IRA?",
					answer: `A [[Solo 401(k)|solo-401k]] lets low-to-mid-profit owners shelter far more via the ${k401Cap} (${year}) employee slot. SEP IRAs rely only on 20% employer contributions and complicate [[Backdoor Roth|backdoor-roth]] conversions.`,
				},
			],
			stories: [
				{
					era: "2021–2026 Independent Consulting Boom",
					title:
						"Why Consultants Who Priced 1.4× W-2 Rates Out-Saved Corporate Peers",
					summary:
						"Independent specialists who priced going solo like a full compensation package saved 9 months of [[Founder Runway|business-runway]] and billed ~1.4× their old W-2 rate to cover ACA insurance and downtime. Routing profitable years into [[Solo 401(k)s|solo-401k]] and the 20% [[QBI Deduction|qbi-deduction]] built six-figure retirement surpluses while keeping full schedule control.",
					takeaway:
						"Price break-even revenue with benefits and taxes before quitting, then use Solo 401(k) space as profits grow.",
				},
			],
			scenario: {
				prompt: `Compare staying at your W-2 job (with 4% 401(k) match + subsidized health) vs. launching solo under ${year} IRS rules:`,
				primerChoiceId: "same-salary-trap",
				choices: [
					{
						id: "same-salary-trap",
						label: "1:1 Revenue Trap ($95k W-2 vs. $95k Solo Revenue)",
						summary:
							"Matching salary in gross sales trails W-2 once overhead, health, and FICA hit.",
						defaults: {
							w2Salary: 95_000,
							soloRevenue: 95_000,
							expensePct: 15,
							soloHealthAnnual: 5_500,
							solo401kContrib: 10_000,
							state: defaultState,
						},
					},
					{
						id: "healthy-solo",
						label: "Healthy Solo Leap ($95k W-2 vs. $140k Revenue)",
						summary:
							"Clears break-even with overhead, ACA health, and $18k Solo 401(k) covered.",
						defaults: {
							w2Salary: 95_000,
							soloRevenue: 140_000,
							expensePct: 15,
							soloHealthAnnual: 5_500,
							solo401kContrib: 18_000,
							state: defaultState,
						},
					},
					{
						id: "scaled-solo",
						label: "Scaled Solo Business ($110k W-2 vs. $220k Revenue)",
						summary:
							"Higher net profit funds a $35k Solo 401(k), pulling well ahead of W-2 wealth.",
						defaults: {
							w2Salary: 110_000,
							soloRevenue: 220_000,
							expensePct: 15,
							soloHealthAnnual: 6_000,
							solo401kContrib: 35_000,
							state: defaultState,
						},
					},
				],
				controls: [
					{
						id: "w2Salary",
						kind: "range",
						label: "Current W-2 Base Salary",
						min: 45_000,
						max: 220_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "soloRevenue",
						kind: "range",
						label: "Projected Solo Gross Revenue",
						min: 40_000,
						max: 350_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "expensePct",
						kind: "range",
						label: "Business Expenses (% of Revenue)",
						min: 0,
						max: 45,
						inputMax: 90,
						step: 5,
						unit: "%",
					},
					{
						id: "soloHealthAnnual",
						kind: "range",
						label: "Annual Self-Paid Health Insurance",
						min: 0,
						max: 15_000,
						step: 500,
						unit: "$",
					},
					{
						id: "solo401kContrib",
						kind: "range",
						label: `Target Solo 401(k) (${year} Cap ${solo401kCap})`,
						min: 0,
						max: 50_000,
						inputMax: b.retirement.solo401kTotal,
						step: 1_000,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "Tax State",
						options: stateOptions,
					},
				],
				evaluate: (_choiceId, inputs) => {
					const w2Salary = getNumInput(
						inputs,
						"w2Salary",
						95_000,
						45_000,
						MAX_RANGE_DOLLARS,
					);
					const soloRevenue = getNumInput(
						inputs,
						"soloRevenue",
						95_000,
						40_000,
						MAX_RANGE_DOLLARS,
					);
					const expensePct = getNumInput(inputs, "expensePct", 15, 0, 90);
					const soloHealthAnnual = getNumInput(
						inputs,
						"soloHealthAnnual",
						5_500,
						0,
						MAX_RANGE_DOLLARS,
					);
					const solo401kContrib = getNumInput(
						inputs,
						"solo401kContrib",
						10_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const stateId = getStateInput(inputs, defaultState);

					const sim = calcGoingSolo({
						w2Salary,
						soloRevenue,
						expensePct,
						soloHealthAnnual,
						solo401kContrib,
						stateId,
						year,
					});
					const ahead = sim.wealthDelta >= 0;

					return {
						verdictTitle: ahead
							? `Going solo pulls +${fmtUSD(sim.wealthDelta)}/yr ahead of your W-2 (break-even: ${fmtUSD(sim.breakEvenRevenue)})`
							: `${fmtUSD(soloRevenue)} gross trails W-2 by ${fmtUSD(-sim.wealthDelta)}/yr—need ~${fmtUSD(sim.breakEvenRevenue)} to break even`,
						verdictBody: `Replacing a ${fmtUSD(w2Salary)} W-2 (plus ${fmtUSD(sim.w2RetirementAdded)} 401(k) + match and employer health) takes ~${fmtUSD(sim.breakEvenRevenue)} in gross revenue (${sim.breakEvenMultiplier.toFixed(2)}× salary) at ${expensePct}% overhead. Hold ${fmtUSD(sim.runway6Mo)}–${fmtUSD(sim.runway12Mo)} in runway (6–12 mo) before quitting.`,
						verdictTone: ahead
							? "good"
							: sim.wealthDelta > -8_000
								? "caution"
								: "warn",
						metrics: [
							{
								label: "Break-Even Revenue",
								value: fmtUSD(sim.breakEvenRevenue),
								hint: `${sim.breakEvenMultiplier.toFixed(2)}× W-2 salary`,
							},
							{
								label: "Solo Total Net Wealth",
								value: fmtUSD(sim.soloTotalWealth),
								hint: `${fmtSignedUSD(sim.wealthDelta)} vs W-2`,
							},
							{
								label: "6–12 Mo Runway Goal",
								value: `${fmtCompact(sim.runway6Mo)}–${fmtCompact(sim.runway12Mo)}`,
								hint: `Solo 401(k) cap: ${fmtUSD(sim.solo401kMax)}`,
							},
						],
						comparisonColumns: ["Your Solo Business", "W-2 Job (4% + Match)"],
						comparison: [
							{
								label: "Spendable Cash After Tax & Health",
								primaryValue: fmtUSD(sim.soloSpendableCash),
								secondaryValue: fmtUSD(sim.w2SpendableCash),
							},
							{
								label: "Retirement Added (401k / Match)",
								primaryValue: fmtUSD(sim.solo401kActual),
								secondaryValue: fmtUSD(sim.w2RetirementAdded),
							},
							{
								label: "Total Annual Net Wealth",
								primaryValue: fmtUSD(sim.soloTotalWealth),
								secondaryValue: fmtUSD(sim.w2TotalWealth),
								highlight: true,
							},
						],
						chartLabel: "W-2 vs. Solo Net Wealth",
						chart: {
							kind: "bar",
							title:
								"Total Annual Wealth: W-2 Package vs. Going Solo (Cash + Retirement)",
							unit: "$",
							stacked: true,
							items: [
								{
									label: "W-2 Job Package",
									values: [
										{
											name: "Spendable Cash",
											value: Math.round(sim.w2SpendableCash),
											color: "#0284c7",
										},
										{
											name: "401(k) + Match",
											value: Math.round(sim.w2RetirementAdded),
											color: "#10b981",
										},
									],
								},
								{
									label: "Your Solo Business",
									values: [
										{
											name: "Spendable Cash",
											value: Math.max(0, Math.round(sim.soloSpendableCash)),
											color: ahead ? "#0f766e" : "#d97706",
										},
										{
											name: "Solo 401(k)",
											value: Math.round(sim.solo401kActual),
											color: "#10b981",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "Solo Revenue Waterfall",
							chart: {
								kind: "waterfall",
								title: "Business Waterfall: Gross Revenue to Spendable Cash",
								unit: "$",
								steps: [
									{
										label: "Gross Revenue",
										value: Math.round(sim.soloRevenue),
										isTotal: true,
										color: "#0284c7",
									},
									{
										label: "Business Overhead",
										value: -Math.round(sim.businessExpenses),
										color: "#64748b",
									},
									{
										label: "Self-Paid Health",
										value: -Math.round(soloHealthAnnual),
										color: "#d97706",
									},
									{
										label: "Solo 401(k)",
										value: -Math.round(sim.solo401kActual),
										color: "#10b981",
									},
									{
										label: "SE + Income Tax",
										value: -Math.round(sim.totalTax),
										color: "#ea580c",
									},
									{
										label: "Spendable Cash",
										value: Math.round(sim.soloSpendableCash),
										isTotal: true,
										color: sim.soloSpendableCash >= 0 ? "#0f766e" : "#dc2626",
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
						"Why does matching your $95,000 W-2 salary with $95,000 in solo business revenue usually leave you worse off?",
					options: [
						"Business owners pay double the income tax brackets",
						"You must subtract business expenses, self-paid health insurance, employer-half FICA, and lost 401(k) match from revenue",
						"Banks charge 20% fees on business deposits",
						"Solo founders are barred from retirement accounts",
					],
					correctIndex: 1,
					explanation:
						"Gross business revenue must cover overhead, full 15.3% SE tax, health insurance, and lost retirement matching before matching W-2 pay.",
				},
			],
		},
		{
			slug: "fire-savings-rate",
			number: 2,
			stageId: "stage-7",
			title: "Early Retirement (FIRE) & Savings Rate Math",
			subtitle:
				"Why your savings rate—not just your salary—sets how many years remain until work is optional.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"FIRE stands for Financial Independence, Retire Early—the point where your investments cover your living costs so work becomes optional. Your savings rate is the share of take-home pay you save and invest each year.",
						"How much you keep, not just how much you earn, decides how fast you reach financial freedom. Even if you never want to retire at 40, a higher savings rate buys security and control over your time.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Your [[Savings Rate|savings-rate]] pulls two levers at once: every dollar saved grows your portfolio and permanently lowers the annual spending your nest egg must cover. Under the 4% rule, [[Financial Independence (FI)|fire]] arrives at 25× annual living expenses.",
						"Because that ratio cancels income out of the math, earning $85,000 and saving 45% reaches FI decades sooner than earning $200,000 and saving 10%. Earlier along the path, [[Coast FIRE|coast-fire]] means your existing investments will compound past 25× spending by age 65 even if you never save another dollar.",
					],
					analogy: {
						title: "Building a Bridge From Both Shores at Once",
						body: "Every dollar you save instead of spend adds a brick to your portfolio while proving you live on $1 less per year—pulling the 25× [[FIRE|fire]] finish line $25 closer at the same time. That double pull is why raising your [[Savings Rate|savings-rate]] from 15% to 45% cuts the timeline roughly in half at any salary.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Raising your savings rate from 15% to 45% cuts the starting-from-zero timeline from ~40 years to under 20.",
						"Model [[FIRE|fire]] math with [[real (inflation-adjusted) returns|real-return]] (~5%–7%) so your target reflects today's buying power.",
						"Coast FIRE unlocks career flexibility early: once hit, you only need to cover current bills with zero retirement-savings pressure.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Understated Spending",
					mistake:
						"Leaving post-employer health insurance (ACA) and withdrawal taxes out of your FIRE budget.",
					instead:
						"Build realistic ACA premiums, out-of-pocket medical costs, and taxes into annual spending before multiplying by 25×–30× for your [[FIRE|fire]] target.",
				},
				{
					stakes: "Locked Until 59½",
					mistake:
						"Putting 100% of assets in 401(k)s and IRAs with no penalty-free early-access plan.",
					instead:
						"Pair a taxable brokerage bridge, [[Roth IRA|roth-ira]] contribution withdrawals, a 5-year Roth ladder, or Rule of 55—plus 1–2 years of cash for [[Sequence-of-Returns Risk|sequence-of-returns-risk]].",
				},
			],
			myths: [
				{
					myth: "Retiring early requires a $400,000 tech or finance salary.",
					reality:
						"Years to FI hinge mostly on your [[Savings Rate|savings-rate]], not raw income. Saving 50% of $80,000 builds 25× of a $40,000 lifestyle in ~16–17 years.",
				},
				{
					myth: "If I can't retire at 40, pursuing financial independence isn't worth it.",
					reality:
						"Hitting [[Coast FIRE|coast-fire]] in your 30s lets you downshift to part-time or lower-stress work while compounding handles age-65 retirement automatically.",
				},
				{
					myth: "Using 10% nominal stock returns gives a safe early-retirement date.",
					reality:
						"Ignoring 2.5%–3% [[inflation|inflation]] overstates future buying power by hundreds of thousands. Model [[real returns|real-return]] (6%–7%) and leave room for [[sequence-of-returns risk|sequence-of-returns-risk]].",
				},
			],
			faqs: [
				{
					question: "How do I calculate my Coast FIRE number?",
					answer:
						"Discount your 25× spending FI target back from age 65 to your current age using expected real return. Once your portfolio hits that [[Coast FIRE|coast-fire]] mark, $0 more saved still reaches FI by 65.",
				},
				{
					question:
						"Is 25× annual spending (the 4% rule) safe for a 45- or 50-year retirement?",
					answer:
						"The 4% rule studied 30-year horizons. For 40–50 year retirements, many planners tighten to 3.25%–3.5% (28×–30× spending) or keep flexible spending.",
				},
				{
					question:
						"Does an employer 401(k) match count toward my savings rate?",
					answer:
						"Yes. Add employee savings plus vested employer match in the numerator, and add the match to income in the denominator if counting total compensation.",
				},
			],
			stories: [
				{
					era: "2005–Present · Early FI Movement",
					title:
						"How Saving 50%+ Turned Ordinary Engineering Salaries Into Retirement at Age 30",
					summary:
						"Pete Adeney ('Mr. Money Mustache') and his wife retired from ordinary engineering jobs around age 30. By biking instead of financing two SUVs, living near work, and investing over 50% of after-tax pay in broad index funds, they proved your [[Savings Rate|savings-rate]] drives years to FI far more than a $500k salary.",
					takeaway:
						"Raising your savings rate cuts both years to FI and the 25× target needed for [[Coast FIRE|coast-fire]].",
				},
			],
			scenario: {
				prompt:
					"See how savings rate, existing investments, and real returns shift your 25× FI and Coast FIRE milestones (modeled from age 28):",
				primerChoiceId: "fire-45",
				choices: [
					{
						id: "standard-15",
						label: "Conventional 15% Savings Rate",
						summary: "Steady default path across a ~40-year career.",
						defaults: {
							afterTaxIncome: 85_000,
							savingsRatePct: 15,
							currentPortfolio: 20_000,
							realReturnPct: 6,
						},
					},
					{
						id: "fire-45",
						label: "Aggressive 45% FIRE Savings Rate",
						summary: "Cuts both years to save and your 25× spending target.",
						defaults: {
							afterTaxIncome: 85_000,
							savingsRatePct: 45,
							currentPortfolio: 20_000,
							realReturnPct: 6,
						},
					},
					{
						id: "coast-starter",
						label: "Coast FIRE Milestone ($180k Head Start)",
						summary: "Existing capital already guarantees age-65 FI.",
						defaults: {
							afterTaxIncome: 85_000,
							savingsRatePct: 30,
							currentPortfolio: 180_000,
							realReturnPct: 6,
						},
					},
				],
				controls: [
					{
						id: "afterTaxIncome",
						kind: "range",
						label: "After-Tax Annual Income",
						min: 40_000,
						max: 220_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "savingsRatePct",
						kind: "range",
						label: "Savings Rate (% of After-Tax Pay)",
						min: 10,
						max: 70,
						inputMax: 100,
						step: 5,
						unit: "%",
					},
					{
						id: "currentPortfolio",
						kind: "range",
						label: "Current Invested Portfolio",
						min: 0,
						max: 400_000,
						step: 10_000,
						unit: "$",
					},
					{
						id: "realReturnPct",
						kind: "range",
						label: "Real Annual Return (After Inflation)",
						min: 4,
						max: 8,
						step: 0.5,
						unit: "%",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const afterTaxIncome = getNumInput(
						inputs,
						"afterTaxIncome",
						85_000,
						40_000,
						MAX_RANGE_DOLLARS,
					);
					const savingsRatePct = getNumInput(
						inputs,
						"savingsRatePct",
						45,
						10,
						100,
					);
					const currentPortfolio = getNumInput(
						inputs,
						"currentPortfolio",
						20_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const realReturnPct = getNumInput(
						inputs,
						"realReturnPct",
						6,
						4,
						MAX_RANGE_PCT,
					);

					const sim = calcFireTimeline({
						afterTaxIncome,
						savingsRatePct,
						currentPortfolio,
						realReturn: realReturnPct / 100,
						currentAge: 28,
					});

					const maxChartYear = sim.series[sim.series.length - 1]?.year ?? 40;
					const annotations =
						sim.yearsToFi !== null && sim.yearsToFi <= maxChartYear
							? [
									{
										x: sim.yearsToFi,
										y: Math.round(sim.fiTarget),
										label: `FI in ${sim.yearsToFi} yrs (Age ${sim.fiAge})`,
										color: "#0f766e",
									},
								]
							: undefined;

					return {
						verdictTitle:
							sim.yearsToFi === 0
								? `Already Financially Independent! (${fmtCompact(currentPortfolio)} clears your ${fmtCompact(sim.fiTarget)} target)`
								: sim.yearsToFi !== null
									? `Work optional in ${sim.yearsToFi} years (Age ${sim.fiAge}) at a ${savingsRatePct}% savings rate`
									: `Over 55 years to FI at ${savingsRatePct}% savings—saving more speeds up the timeline sharply`,
						verdictBody: `Saving ${fmtUSD(sim.annualSavings)}/yr leaves ${fmtUSD(sim.annualSpending)}/yr in spending, setting a 25× FI target of ${fmtCompact(sim.fiTarget)}. Your age-65 Coast FIRE mark is ${fmtUSD(sim.coastFireTarget)} (${sim.isCoastReached ? "already reached!" : `${fmtUSD(sim.coastFireTarget - currentPortfolio)} away`}).`,
						verdictTone:
							sim.yearsToFi !== null && sim.yearsToFi <= 22
								? "good"
								: sim.yearsToFi !== null && sim.yearsToFi <= 35
									? "caution"
									: "warn",
						metrics: [
							{
								label: "Years to FI (25×)",
								value:
									sim.yearsToFi !== null ? `${sim.yearsToFi} yrs` : "55+ yrs",
								hint:
									sim.fiAge !== null
										? `Age ${sim.fiAge} from age 28`
										: "Increase savings rate",
							},
							{
								label: "25× FI Target (4% Rule)",
								value: fmtCompact(sim.fiTarget),
								hint: `${fmtUSD(sim.annualSpending)}/yr spending`,
							},
							{
								label: "Coast FIRE Target (Age 65)",
								value: fmtCompact(sim.coastFireTarget),
								hint: sim.isCoastReached
									? "Reached! $0 more hits FI by 65"
									: `${fmtUSD(sim.coastFireTarget - currentPortfolio)} left`,
							},
						],
						comparisonColumns: ["Primary Metric", "Comparison / Status"],
						comparison: [
							{
								label: "Annual Savings vs. Spending",
								primaryValue: `${fmtUSD(sim.annualSavings)} saved`,
								secondaryValue: `${fmtUSD(sim.annualSpending)} spent`,
							},
							{
								label: "Coast FIRE Milestone (Age 65)",
								primaryValue: fmtUSD(sim.coastFireTarget),
								secondaryValue: sim.isCoastReached ? "Reached" : "In progress",
							},
							{
								label: "Full 25× FI Target",
								primaryValue: fmtUSD(sim.fiTarget),
								secondaryValue:
									sim.yearsToFi !== null ? `${sim.yearsToFi} yrs` : "55+ yrs",
								highlight: true,
							},
						],
						chartLabel: "Portfolio vs. FI Target",
						chart: {
							kind: "line",
							title: "Portfolio Growth vs. 25× FI Target (Today's Dollars)",
							xLabel: "Years",
							yFormat: "$",
							highlightSpread: true,
							annotations,
							series: [
								{
									name: "Your Portfolio",
									color: "#0f766e",
									points: sim.series.map((p) => ({
										x: p.year,
										y: Math.round(p.portfolio),
									})),
								},
								{
									name: "25× FI Target",
									color: "#d97706",
									points: sim.series.map((p) => ({
										x: p.year,
										y: Math.round(p.fiTarget),
									})),
								},
							],
						},
						alternateChart: {
							label: "Years by Savings Rate",
							chart: {
								kind: "bar",
								title:
									"Years to FI Across Savings Rates (Same Income & Starting Portfolio)",
								unit: "yrs",
								items: sim.rateBenchmarks.map((b) => ({
									label: `${b.savingsRatePct}% Saved`,
									values: [
										{
											name: "Years to FI",
											value: b.yearsToFi,
											color:
												b.savingsRatePct === savingsRatePct
													? "#0f766e"
													: b.savingsRatePct >= 45
														? "#10b981"
														: "#64748b",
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
						"If your annual living expenses are $44,000, what is your 4%-rule Financial Independence (FI) target?",
					options: [
						"$440,000 (10×)",
						"$660,000 (15×)",
						"$1,100,000 (25×)",
						"$2,200,000 (50×)",
					],
					correctIndex: 2,
					explanation:
						"Dividing $44,000 by 0.04 (4%) equals 25× annual expenses, or $1,100,000.",
				},
			],
		},
		{
			slug: "crypto-speculation",
			number: 3,
			stageId: "stage-7",
			title: "Cryptocurrency & High-Risk Speculation",
			subtitle:
				"Why position sizing matters when an asset can double—or plunge 75%—in a year.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Cryptocurrency is a digital asset that runs on a shared computer network (a blockchain) instead of a bank or government. Buying coins like Bitcoin or smaller tokens comes with no FDIC protection and no way to reverse mistaken transfers.",
						"Crypto prices can double or plunge in months. Treating it as a high-risk side bet—never bill or core-savings money—lets you explore it safely or skip it entirely without risking your future.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Size volatile bets so a crash can't break your plan. Unlike profitable businesses inside an [[Index Fund|index-fund]], crypto tokens, meme stocks, and leveraged trades produce no earnings or cash flows—prices swing on buyer sentiment, driving extreme [[Volatility|volatility]].",
						"If you speculate after funding your emergency cushion and employer match, [[Position Sizing|position-sizing]] caps risky bets at 0%–5% of your portfolio. At 5%, a 75% crash trims total wealth by ~3.8%; at 50%, it erases years of saving.",
					],
					analogy: {
						title: "Sealing Volatile Bets Inside a Watertight Ship Compartment",
						body: "[[Position Sizing|position-sizing]] works like a ship's watertight bulkhead: even if a severe storm floods that small [[Volatility|volatility]] compartment, the rest of your hull stays dry and sailing toward retirement. Leave the door wide open—or skip [[Rebalancing|rebalancing]] after a wild rally—and one crash can flood years of hard-won savings.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"0% speculation is a valid strategy—broad index funds already compound steadily to wealth.",
						"Never put emergency cash, rent money, or borrowed margin funds into volatile assets.",
						"[[Rebalance|rebalancing]] back to your cap after big rallies so a lucky run doesn't become 40% [[concentration risk|concentration-risk]].",
					],
				},
			],
			mistakes: [
				{
					stakes: "Surprise Tax Bill",
					mistake:
						"Swapping one token for another without realizing every trade is taxable.",
					instead:
						"Trading Coin A for Coin B or spending crypto triggers [[Capital Gains|capital-gains]] even without cashing out to USD. Log dates and [[Cost Basis|cost-basis]] as you go.",
				},
				{
					stakes: "Total Loss Risk",
					mistake:
						"Parking large balances on unregulated yield apps or falling for seed-phrase scams.",
					instead:
						"Crypto exchanges aren't [[FDIC-insured|fdic-insurance]]. Never share a recovery phrase, use app or hardware 2FA over SMS, and cap exposure via [[Position Sizing|position-sizing]].",
				},
			],
			myths: [
				{
					myth: "Building life-changing wealth quickly requires putting half your savings into crypto.",
					reality:
						"A 75% crash on a 50% bet turns $100k into $62.5k, while a 5% cap limits it to a $3.75k scratch. Steady index compounding builds real wealth without blow-up risk.",
				},
				{
					myth: "If a coin drops 80%, an 80% bounce gets me back to break-even.",
					reality:
						"Losses hurt asymmetrically: an 80% drop turns $10,000 into $2,000, which needs a +400% rebound just to reach $10,000 again.",
				},
				{
					myth: "Every dip in a speculative token or meme stock eventually bounces back.",
					reality:
						"Unlike broad stock [[Index Fund|index-fund]] baskets backed by corporate profits, individual tokens and hype stocks regularly drop 90%–99% and never recover.",
				},
			],
			faqs: [
				{
					question: "Should I buy crypto before building an emergency fund?",
					answer:
						"No. Fund your liquid [[Emergency Fund|emergency-fund]] and capture your full 401(k) [[Employer Match|employer-match]] first so [[Volatility|volatility]] never forces you to sell at a loss for rent.",
				},
				{
					question:
						"What does disciplined position sizing look like if I still want exposure?",
					answer:
						"Cap speculative bets at 0%–5% of your portfolio via [[Position Sizing|position-sizing]], treat the cash as 100% loseable, and trim back to 5% if a rally lifts it to 15%–20%.",
				},
				{
					question: "How are crypto trades taxed in the US?",
					answer:
						"The IRS taxes crypto as property. Selling for cash, swapping coins, or spending appreciated crypto all trigger taxable [[capital gains|capital-gains]] or losses.",
				},
			],
			stories: [
				{
					era: "2022 Crypto Winter & FTX Collapse",
					title:
						"From Super Bowl Crypto Ads to Terra/Luna ($0) and FTX Bankruptcy",
					summary:
						"After Bitcoin peaked near $69,000 in late 2021, 2022 brought a wipeout: Bitcoin plunged ~75%, Terra/Luna erased $40B+ to near $0 in days, and FTX went bankrupt, freezing billions in customer funds. Savers who held strict 0%–5% [[Position Sizing|position-sizing]] took a minor scratch while 50%+ speculators lost years of savings.",
					takeaway:
						"Never risk rent, emergency savings, or retirement on speculation—keep volatile bets at 0%–5%.",
				},
			],
			scenario: {
				prompt:
					"You invest $20,000 plus $400/month for 5 years. Test 0%, 5%, and 50% crypto splits across market regimes:",
				primerChoiceId: "yolo-50",
				choices: [
					{
						id: "zero-core",
						label: "0% Speculation (100% Core Index)",
						summary: "Zero crypto; steady 8% core compounding.",
						defaults: { portfolioStart: 20_000, cryptoPct: 0, regime: "crash" },
					},
					{
						id: "capped-5",
						label: "5% Capped Speculation (95% Core Index)",
						summary:
							"Captures some upside while keeping crash damage under 4%.",
						defaults: { portfolioStart: 20_000, cryptoPct: 5, regime: "crash" },
					},
					{
						id: "yolo-50",
						label: "50% Heavy Speculation (50% Core Index)",
						summary: "Wild swings—big bull win, severe crash setback.",
						defaults: {
							portfolioStart: 20_000,
							cryptoPct: 50,
							regime: "crash",
						},
					},
				],
				controls: [
					{
						id: "portfolioStart",
						kind: "range",
						label: "Starting Invested Portfolio",
						min: 5_000,
						max: 100_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "cryptoPct",
						kind: "range",
						label: "Speculative Crypto Allocation %",
						min: 0,
						max: 80,
						inputMax: 100,
						step: 5,
						unit: "%",
					},
					{
						id: "regime",
						kind: "select",
						label: "Crypto Market Regime Over 5 Years",
						options: [
							{ value: "bull", label: "2021-Style Bull Mania (+140% crypto)" },
							{ value: "flat", label: "Sideways Winter (0% cumulative)" },
							{
								value: "crash",
								label: "2022 Crypto Winter / FTX Crash (-75%)",
							},
						],
					},
				],
				evaluate: (_choiceId, inputs) => {
					const start = getNumInput(
						inputs,
						"portfolioStart",
						20_000,
						5_000,
						MAX_RANGE_DOLLARS,
					);
					const cryptoPct = getNumInput(inputs, "cryptoPct", 5, 0, 100) / 100;
					const regime = getStrInput(inputs, "regime", "crash");

					const coreAnnual = 0.08;
					const monthlyTotal = 400;
					const coreResult = calcCompound({
						principal: start * (1 - cryptoPct),
						monthly: monthlyTotal * (1 - cryptoPct),
						annualRate: coreAnnual,
						years: 5,
					});
					const cryptoContributed =
						start * cryptoPct + monthlyTotal * cryptoPct * 60;
					const cryptoMultiplier =
						regime === "bull" ? 2.4 : regime === "flat" ? 1.0 : 0.25;
					const cryptoValue = cryptoContributed * cryptoMultiplier;
					const totalPortfolio = coreResult.finalBalance + cryptoValue;

					const allCore = calcCompound({
						principal: start,
						monthly: monthlyTotal,
						annualRate: coreAnnual,
						years: 5,
					}).finalBalance;
					const totalContributed = start + monthlyTotal * 60;
					const vsCore = totalPortfolio - allCore;

					return {
						verdictTitle:
							cryptoPct === 0
								? `100% Core Index reaches ${fmtUSD(allCore)} regardless of crypto swings`
								: `${fmtUSD(totalPortfolio)} total (${fmtSignedUSD(vsCore)} vs. 100% index)`,
						verdictBody:
							regime === "crash" && cryptoPct > 0.1
								? `In a 75% crash, putting ${fmtPct(cryptoPct, 0)} into crypto drags your 5-year portfolio down by ${fmtUSD(Math.abs(vsCore))} vs. staying 100% in index funds.`
								: `Capping volatile bets at 0%–5% lets core compounding do the heavy lifting while shielding your goals from sudden crashes.`,
						verdictTone:
							cryptoPct <= 0.05
								? "good"
								: regime === "crash"
									? "warn"
									: "caution",
						metrics: [
							{
								label: "Total 5-Yr Portfolio",
								value: fmtUSD(totalPortfolio),
								hint: `Contributed ${fmtUSD(totalContributed)}`,
							},
							{
								label: "Core Index Bucket",
								value: fmtUSD(coreResult.finalBalance),
								hint: `${fmtPct(1 - cryptoPct, 0)} @ 8%/yr`,
							},
							{
								label: "Speculative Bucket",
								value: fmtUSD(cryptoValue),
								hint: `${fmtPct(cryptoPct, 0)} (${regime})`,
							},
						],
						comparisonColumns: ["Portfolio Outcome", "Comparison Note"],
						comparison: [
							{
								label: "0% Speculation (All Index)",
								primaryValue: fmtUSD(allCore),
								secondaryValue: "Steady baseline",
							},
							{
								label: "Your Selected Split",
								primaryValue: fmtUSD(totalPortfolio),
								secondaryValue: `${fmtSignedUSD(vsCore)} diff`,
							},
							{
								label: "Speculative Gain / (Loss)",
								primaryValue: fmtUSD(cryptoValue - cryptoContributed),
								secondaryValue: `${cryptoMultiplier}× multiple`,
								highlight: true,
							},
						],
						chart: {
							kind: "bar",
							title:
								"5-Year Portfolio Outcome Across Market Regimes (At Your Allocation)",
							unit: "$",
							items: [
								{
									label: "100% Core Index",
									values: [
										{
											name: "Portfolio",
											value: Math.round(allCore),
											color: "#0284c7",
										},
									],
								},
								{
									label: "If Bull (+140%)",
									values: [
										{
											name: "Portfolio",
											value: Math.round(
												coreResult.finalBalance + cryptoContributed * 2.4,
											),
											color: "#10b981",
										},
									],
								},
								{
									label: "If Flat (0%)",
									values: [
										{
											name: "Portfolio",
											value: Math.round(
												coreResult.finalBalance + cryptoContributed,
											),
											color: "#d97706",
										},
									],
								},
								{
									label: "If Crash (-75%)",
									values: [
										{
											name: "Portfolio",
											value: Math.round(
												coreResult.finalBalance + cryptoContributed * 0.25,
											),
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
						"What is the main purpose of capping high-risk speculative investments to 0%–5% of your portfolio?",
					options: [
						"It guarantees double-digit returns",
						"It ensures a severe crash in the speculative asset cannot wipe out your long-term financial security",
						"It exempts gains from taxes",
						"It eliminates stock market volatility completely",
					],
					correctIndex: 1,
					explanation:
						"Position sizing stops any single volatile asset from derailing your emergency cushion and retirement plan.",
				},
			],
		},
	];
}
