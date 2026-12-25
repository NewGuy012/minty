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
				"Why matching your salary in gross revenue loses money—break-even pricing, ACA health, founder runway, and Solo 401(k)s.",
			readMinutes: 5,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Leaving a steady W-2 paycheck to freelance full-time or start your own business shifts you from collecting a reliable salary and benefits to covering every cost yourself—including healthcare, retirement contributions, business expenses, and both halves of payroll taxes.",
						"Running the break-even math before giving notice matters because replacing a $95,000 job usually takes $125,000–$145,000+ in business revenue just to break even. Building runway and pricing your true overhead upfront lets you go solo from strength instead of scrambling back to a paycheck.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"To compare a W-2 offer against launching your own business, price in the four hidden gaps: business overhead, self-paid ACA health insurance (deductible above the line against earned income), full 15.3% [[Self-Employment Tax|self-employment-tax]], and any lost employer 401(k) match. Keep 6–12 months of living expenses in [[Founder Runway|business-runway]] before quitting.",
						`Once revenue clears break-even, self-employment opens major wealth levers: the 20% [[QBI Deduction|qbi-deduction]] (below ${qbiThresh} single taxable income in ${year}) and a [[Solo 401(k)|solo-401k]] sheltering up to ${solo401kCap} (${year}) across employee (${k401Cap}) + employer profit-sharing slots. Pair a single-member [[LLC|llc]] for liability protection, and weigh an [[S-Corp Tax Election|s-corp]] only once net profit regularly clears ~$80k–$100k+.`,
					],
					analogy: {
						title:
							"Replacing the Invisible Benefits Iceberg Beneath Your W-2 Paycheck",
						body: "Your W-2 salary is just the visible tip of the iceberg—beneath the waterline sit employer health subsidies, a 401(k) match, paid time off, and the employer's 7.65% FICA half. Going solo means billing enough revenue to rebuild that whole iceberg before matching your old spendable lifestyle.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Prove client demand on the side and save 6–12 months of [[Founder Runway|business-runway]] in an HYSA before quitting your W-2.",
						"Target ~1.30×–1.50× your prior W-2 salary in gross revenue to absorb expenses, health premiums, taxes, and unbilled weeks.",
						`Use a [[Solo 401(k)|solo-401k]] (${solo401kCap} max in ${year}) once profitable to shelter cash as both employee and employer.`,
					],
				},
			],
			mistakes: [
				{
					stakes: "Forced Job Hunt",
					mistake:
						"Quitting your W-2 job with under 3 months of cash after landing one good client.",
					instead:
						"Hold 6–12 months of [[Founder Runway|business-runway]] and steady recurring pipeline before leaving reliable pay and employer health coverage.",
				},
				{
					stakes: "Premature Payroll Fees",
					mistake:
						"Electing S-Corp status at $40,000 of profit—spending tax savings on payroll & CPA bills.",
					instead:
						"Start clean as a sole prop or [[LLC|llc]], and evaluate an [[S-Corp Tax Election|s-corp]] only when net profits reliably exceed ~$80,000–$100,000+ above ~$2k–$4k/yr admin fees.",
				},
			],
			myths: [
				{
					myth: "If my business earns $95,000 in gross revenue, I make the exact same living as a $95,000 W-2 job.",
					reality:
						"Business overhead, self-paid health coverage, full 15.3% SE tax, and a lost 401(k) match push true break-even revenue far higher—often ~$120k–$140k+ to match a $95k job.",
				},
				{
					myth: "Forming an LLC automatically lowers my income or self-employment taxes.",
					reality:
						"A single-member [[LLC|llc]] separates personal assets from business liability, yet the IRS taxes it identically to a sole proprietorship unless you explicitly elect [[S-Corp|s-corp]] status.",
				},
				{
					myth: "Leaving a company job means losing access to 401(k)-sized retirement contribution caps.",
					reality: `A [[Solo 401(k)|solo-401k]] lets self-employed founders defer up to ${k401Cap} as employee *plus* 20% of net SE earnings as employer—up to ${solo401kCap} combined in ${year}.`,
				},
			],
			faqs: [
				{
					question:
						"What is the difference between a Sole Proprietorship, an LLC, and an S-Corp?",
					answer:
						"A sole prop is the zero-paperwork default; an [[LLC|llc]] adds a legal liability shield between business claims and personal savings; an [[S-Corp Tax Election|s-corp]] splits profit into a reasonable W-2 salary and SE-tax-free distributions—note the W-2 salary trims your 20% QBI deduction base and caps Solo 401(k) employer contributions at 25% of W-2 wages.",
				},
				{
					question:
						"How does health insurance work after leaving a W-2 employer?",
					answer:
						"Leaving job coverage opens a 60-day ACA marketplace special enrollment window (alongside COBRA), and self-employed founders deduct health premiums above the line—starting in 2026, ACA Bronze and Catastrophic plans also pair directly with an [[HSA|hsa]].",
				},
				{
					question: "Should solo founders pick a Solo 401(k) or a SEP IRA?",
					answer: `A [[Solo 401(k)|solo-401k]] lets lower-to-mid-profit owners shelter far more early on via the ${k401Cap} (${year}) employee slot—whereas SEP IRAs rely purely on 20% employer percentages and complicate [[Backdoor Roth|backdoor-roth]] conversions.`,
				},
			],
			stories: [
				{
					era: "2021–2026 Independent Consulting Boom",
					title:
						"Why Consultants Who Priced 1.4x W-2 Rates Out-Saved Their Corporate Peers",
					summary:
						"Independent specialists who treated going solo like pricing an entire compensation package—saving 9 months of [[Founder Runway|business-runway]], billing ~1.4x their old W-2 rate to absorb ACA insurance and downtime, and routing high-profit years into [[Solo 401(k)s|solo-401k]] plus the 20% [[QBI Deduction|qbi-deduction]]—built six-figure retirement surpluses while owning their schedule.",
					takeaway:
						"Calculate break-even revenue including benefits and taxes before quitting, then leverage Solo 401(k) space once profits scale.",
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
							"Matching salary in gross sales trails W-2 once expenses, health & FICA hit.",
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
							"High net income powers $35k Solo 401(k) compounding well past W-2 wealth.",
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
							: `${fmtUSD(soloRevenue)} gross trails W-2 by ${fmtUSD(-sim.wealthDelta)}/yr — need ~${fmtUSD(sim.breakEvenRevenue)} to break even`,
						verdictBody: `Replacing a ${fmtUSD(w2Salary)} W-2 (plus ${fmtUSD(sim.w2RetirementAdded)} 401(k)+match and employer health) takes ~${fmtUSD(sim.breakEvenRevenue)} in gross revenue (${sim.breakEvenMultiplier.toFixed(2)}x salary) at ${expensePct}% overhead. Hold ${fmtUSD(sim.runway6Mo)}–${fmtUSD(sim.runway12Mo)} in founder runway (6–12 mo) before quitting.`,
						verdictTone: ahead
							? "good"
							: sim.wealthDelta > -8_000
								? "caution"
								: "warn",
						metrics: [
							{
								label: "Break-Even Revenue",
								value: fmtUSD(sim.breakEvenRevenue),
								hint: `${sim.breakEvenMultiplier.toFixed(2)}x W-2 salary`,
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
						"Gross business revenue has to cover business expenses, full 15.3% SE tax, health insurance, and retirement matching before matching W-2 pay.",
				},
			],
		},
		{
			slug: "fire-savings-rate",
			number: 2,
			stageId: "stage-7",
			title: "Early Retirement (FIRE) & Savings Rate Math",
			subtitle:
				"Why your savings rate—not just your salary—controls how many years remain until work becomes optional.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"FIRE stands for Financial Independence, Retire Early—the point where your investments generate enough income to cover your living costs so working becomes optional. Your savings rate is simply the percentage of your take-home pay that you save and invest each year.",
						"Focusing on your savings rate matters because how much you keep—not just how big your salary is—decides how quickly you gain financial freedom. Even if you never want to retire at 40, saving a higher share buys you security, flexibility, and control over your time.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Your [[Savings Rate|savings-rate]] has double power, pulling two levers at once: every dollar you save accelerates portfolio growth AND permanently lowers the annual spending your nest egg must cover. Under the 4% rule, [[Financial Independence (FI)|fire]] arrives once your investments reach 25x annual living expenses.",
						"Because that ratio cancels income size out of the math, someone earning $85,000 and saving 45% hits FI decades sooner than someone earning $200,000 while saving 10%. Even before full FI, hitting [[Coast FIRE|coast-fire]] means your existing investments alone compound past 25x spending by age 65 even if you never save another dollar.",
					],
					analogy: {
						title: "Building a Bridge From Both Shores at Once",
						body: "Every extra dollar you save instead of spend doesn't just add another brick to your portfolio—it also proves you live on $1 less per year, pulling the 25x [[FIRE|fire]] finish line $25 closer at the same time. That double pull is why raising your [[Savings Rate|savings-rate]] from 15% to 45% cuts the timeline roughly in half regardless of salary.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Boosting savings rate from 15% to 45% shrinks the starting-from-zero timeline from ~40 years to under 20 years.",
						"Always run long-term [[FIRE|fire]] math using [[real (inflation-adjusted) returns|real-return]]—around 5%–7%—so your target reflects today's purchasing power.",
						"Coast FIRE unlocks massive career flexibility early: once reached, you only need to earn enough to cover current bills—no retirement savings pressure.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Understated Spending",
					mistake:
						"Omitting post-employer health insurance (ACA) and withdrawal taxes from your FIRE budget.",
					instead:
						"Include realistic ACA marketplace premiums, out-of-pocket medical buffers, and taxes before multiplying annual spending by 25x–30x for your [[FIRE|fire]] target.",
				},
				{
					stakes: "Locked Until 59½",
					mistake:
						"Putting 100% of assets in 401(k)/IRAs without planning a penalty-free early-access bridge.",
					instead:
						"Combine a taxable brokerage bridge, [[Roth IRA|roth-ira]] contribution withdrawals, a 5-year Roth ladder, or Rule of 55—plus 1–2 years of cash for [[Sequence-of-Returns Risk|sequence-of-returns-risk]].",
				},
			],
			myths: [
				{
					myth: "Retiring early requires earning a $400,000 tech or finance salary.",
					reality:
						"Years to FI depends primarily on your [[Savings Rate|savings-rate]] (and spending gap), not raw income—saving 50% of $80,000 builds 25x of your $40,000 lifestyle in ~16–17 years.",
				},
				{
					myth: "If I can't save enough to retire at 40, pursuing financial independence is all-or-nothing.",
					reality:
						"Reaching [[Coast FIRE|coast-fire]] in your 30s lets you downshift to part-time, passion work, or lower-stress roles while compounding handles age-65 retirement automatically.",
				},
				{
					myth: "Using 10% nominal stock returns gives a safe early-retirement date.",
					reality:
						"Ignoring 2.5%–3% [[inflation|inflation]] overstates your future buying power by hundreds of thousands—model [[real returns|real-return]] (6%–7%) and allow margin for [[sequence-of-returns risk|sequence-of-returns-risk]].",
				},
			],
			faqs: [
				{
					question: "How is the Coast FIRE number calculated?",
					answer:
						"Take your 25x spending FI target and discount it back from age 65 to your current age using expected real return. Once your portfolio equals that [[Coast FIRE|coast-fire]] mark, $0 more saved still hits FI by 65.",
				},
				{
					question:
						"Is 25x annual spending (the 4% rule) safe for a 45- or 50-year early retirement?",
					answer:
						"The classic 4% rule studied 30-year horizons; for 40–50 year retirements, many planners tighten to a 3.25%–3.5% rate (28x–30x spending) or keep flexible spending.",
				},
				{
					question: "Does employer 401(k) match count toward my savings rate?",
					answer:
						"Yes—include your employee savings plus vested employer match in total annual additions (and add that match to your denominator if counting total comp).",
				},
			],
			stories: [
				{
					era: "2005–Present · Early FI Movement",
					title:
						"How Saving 50%+ Turned Ordinary Engineering Salaries Into Retirement at Age 30",
					summary:
						"Pete Adeney ('Mr. Money Mustache') and his wife retired from regular tech engineering salaries around age 30 by biking instead of financing two new SUVs, living near work, and banking well over 50% of after-tax pay in broad index funds—demonstrating the simple math that your [[Savings Rate|savings-rate]] dictates years to FI far more than chasing a $500k executive salary.",
					takeaway:
						"Raising your savings rate cuts both years remaining to FI and the 25x lifestyle target you need to reach [[Coast FIRE|coast-fire]].",
				},
			],
			scenario: {
				prompt:
					"Explore how savings rate, existing investments, and real returns shift your Financial Independence (25x spending) and Coast FIRE milestones (modeled from age 28):",
				primerChoiceId: "fire-45",
				choices: [
					{
						id: "standard-15",
						label: "Conventional 15% Savings Rate",
						summary: "Steady standard path—relies on a full ~40-year career.",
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
						summary:
							"High savings rate cuts both years to save and 25x spending target.",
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
						summary:
							"Shows when existing capital already guarantees age-65 FI.",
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
								? `Already Financially Independent! (${fmtCompact(currentPortfolio)} >= ${fmtCompact(sim.fiTarget)} target)`
								: sim.yearsToFi !== null
									? `Work optional in ${sim.yearsToFi} years (Age ${sim.fiAge}) at a ${savingsRatePct}% savings rate`
									: `Over 55 years to FI at ${savingsRatePct}% savings rate—raising savings accelerates exponentially`,
						verdictBody: `Saving ${fmtUSD(sim.annualSavings)}/yr leaves ${fmtUSD(sim.annualSpending)}/yr in spending, setting a 25x FI target of ${fmtCompact(sim.fiTarget)}. Your age-65 Coast FIRE target is ${fmtUSD(sim.coastFireTarget)} (${sim.isCoastReached ? "already reached!" : `${fmtUSD(sim.coastFireTarget - currentPortfolio)} away`}).`,
						verdictTone:
							sim.yearsToFi !== null && sim.yearsToFi <= 22
								? "good"
								: sim.yearsToFi !== null && sim.yearsToFi <= 35
									? "caution"
									: "warn",
						metrics: [
							{
								label: "Years to FI (25x)",
								value:
									sim.yearsToFi !== null ? `${sim.yearsToFi} yrs` : "> 55 yrs",
								hint:
									sim.fiAge !== null
										? `Age ${sim.fiAge} from age 28`
										: "Increase savings rate",
							},
							{
								label: "25x FI Target (4% Rule)",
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
								label: "Full 25x FI Target",
								primaryValue: fmtUSD(sim.fiTarget),
								secondaryValue:
									sim.yearsToFi !== null ? `${sim.yearsToFi} yrs` : "> 55 yrs",
								highlight: true,
							},
						],
						chartLabel: "Portfolio vs. FI Target",
						chart: {
							kind: "line",
							title: "Portfolio Growth vs. 25x FI Target (Today's Dollars)",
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
									name: "25x FI Target",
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
						"$440,000 (10x)",
						"$660,000 (15x)",
						"$1,100,000 (25x)",
						"$2,200,000 (50x)",
					],
					correctIndex: 2,
					explanation:
						"Dividing $44,000 by 0.04 (4%) equals 25x annual expenses, or $1,100,000.",
				},
			],
		},
		{
			slug: "crypto-speculation",
			number: 3,
			stageId: "stage-7",
			title: "Cryptocurrency & High-Risk Speculation",
			subtitle:
				"Why position sizing matters when an asset can double—or drop 75%—in a year.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Cryptocurrency is digital money or a digital asset that runs on a shared network of computers—called a blockchain—rather than a bank or government. People buy coins like Bitcoin, Ethereum, or smaller tokens through apps and digital wallets, without FDIC bank protection or a way to reverse mistaken transfers.",
						"Knowing what you're buying matters because crypto prices can double or plunge dramatically in a short time. Treating it as a high-risk side bet—never money you need for bills or core savings—lets you explore it safely or skip it altogether without risking your future.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Size high-volatility bets so crashes can't break your plan. Unlike productive businesses inside a broad [[Index Fund|index-fund]], speculative crypto tokens, meme stocks, and leveraged trades produce no earnings or cash flows—their price moves purely on buyer sentiment, causing extreme [[Volatility|volatility]].",
						"If you decide to speculate after funding your emergency cushion and employer retirement match, disciplined [[Position Sizing|position-sizing]] caps risky bets at 0%–5% of your total portfolio. At 5%, a -75% crash trims total wealth by ~3.8%; at 50%, a crash erases years of saving.",
					],
					analogy: {
						title: "Sealing Volatile Bets Inside a Watertight Ship Compartment",
						body: "Capping high-[[Volatility|volatility]] bets at 0%–5% through [[Position Sizing|position-sizing]] works like a ship's watertight bulkhead: even if a -75% crash floods that compartment, over 96% of your hull stays dry and sailing toward retirement. Put 50% in one unsealed room—or skip [[Rebalancing|rebalancing]] after a wild rally—and a single storm can flood years of hard-won savings.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Treat 0% speculation as a completely valid strategy—broad index funds already compound steadily to wealth.",
						"Never put emergency cash, rent money, or borrowed margin funds into volatile assets.",
						"[[Rebalance|rebalancing]] back to your cap after big rallies so a lucky run doesn't silently turn into 40% [[concentration risk|concentration-risk]].",
					],
				},
			],
			mistakes: [
				{
					stakes: "Surprise Tax Bill",
					mistake:
						"Swapping one token for another without realizing every trade is a taxable event.",
					instead:
						"Trading Coin A for Coin B or spending crypto triggers [[Capital Gains|capital-gains]] even without cashing out to USD—log dates and [[Cost Basis|cost-basis]] as you go.",
				},
				{
					stakes: "Total Loss Risk",
					mistake:
						"Parking large balances on unregulated yield apps or falling for seed-phrase scams.",
					instead:
						"Crypto exchanges aren't [[FDIC-insured|fdic-insurance]]; never share a recovery phrase, use app/hardware 2FA over SMS, and cap exposure via [[Position Sizing|position-sizing]].",
				},
			],
			myths: [
				{
					myth: "To build life-changing money quickly, you have to put half your savings into high-upside crypto.",
					reality:
						"A -75% crash on a 50% allocation turns $100k into $62.5k while a 5% cap limits the same crash to a minor $3.75k scratch—and steady index compounding reliably builds real wealth without blow-up risk.",
				},
				{
					myth: "If a coin drops 80%, it only needs an 80% bounce to get back to break-even.",
					reality:
						"Losses hurt asymmetrically: an -80% crash turns $10,000 into $2,000, which requires a +400% gain just to get back to $10,000.",
				},
				{
					myth: "Every dip in a speculative token or meme stock is guaranteed to bounce back eventually.",
					reality:
						"Unlike broad stock [[Index Fund|index-fund]] baskets backed by corporate earnings, individual tokens and hype stocks regularly fade 90%–99% and never revisit prior highs.",
				},
			],
			faqs: [
				{
					question:
						"Should I buy any crypto or speculative assets before having an emergency fund?",
					answer:
						"No—build your liquid [[Emergency Fund|emergency-fund]] and capture your full 401(k) [[Employer Match|employer-match]] first so short-term [[Volatility|volatility]] never forces you to sell at a loss to pay rent.",
				},
				{
					question:
						"What does disciplined position sizing look like if I still want exposure?",
					answer:
						"Cap speculative assets at 0%–5% of your total portfolio using [[Position Sizing|position-sizing]], treat the money as 100% loseable, and trim back to 5% if a surge pushes it to 15%–20%.",
				},
				{
					question: "How are crypto gains and trades taxed in the US?",
					answer:
						"The IRS taxes crypto like property—selling for cash, swapping one coin for another, or spending appreciated coins triggers taxable [[capital gains|capital-gains]] or losses.",
				},
			],
			stories: [
				{
					era: "2022 Crypto Winter & FTX Collapse",
					title:
						"From Super Bowl Crypto Ads to Terra/Luna ($0) and FTX Bankruptcy",
					summary:
						"After Bitcoin peaked near $69,000 in late 2021, 2022 delivered a textbook speculation wipeout: Bitcoin fell ~75%, Terra/Luna evaporated $40B+ to near $0 in days, and major exchange FTX collapsed into bankruptcy freezing billions in customer deposits. Savers who capped crypto via strict 0%–5% [[Position Sizing|position-sizing]] absorbed a minor scratch while 50%+ speculators lost years of savings.",
					takeaway:
						"Never risk rent, emergency funds, or retirement security on high-volatility speculation—cap speculative bets at 0%–5%.",
				},
			],
			scenario: {
				prompt:
					"You have $20,000 invested plus $400/month over 5 years. Test 0%, 5%, and 50% speculative crypto allocations across market regimes:",
				primerChoiceId: "yolo-50",
				choices: [
					{
						id: "zero-core",
						label: "0% Speculation (100% Core Index)",
						summary:
							"Zero crypto exposure; steady 8% historical core compounding.",
						defaults: { portfolioStart: 20_000, cryptoPct: 0, regime: "crash" },
					},
					{
						id: "capped-5",
						label: "5% Capped Speculation (95% Core Index)",
						summary:
							"Participates in upside while capping crash damage below 4%.",
						defaults: { portfolioStart: 20_000, cryptoPct: 5, regime: "crash" },
					},
					{
						id: "yolo-50",
						label: "50% Heavy Speculation (50% Core Index)",
						summary: "Massive swings—big bull win, devastating crash setback.",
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
								? `In a -75% crash, putting ${fmtPct(cryptoPct, 0)} into speculative crypto drags your 5-year portfolio down by ${fmtUSD(Math.abs(vsCore))} compared to staying in core index funds.`
								: `Capping high-volatility bets to 0%–5% lets core compounding do the heavy lifting while protecting your life goals from sudden drawdowns.`,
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
								secondaryValue: `${cryptoMultiplier}x multiple`,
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
						"Position sizing prevents any single volatile asset from ruining your core emergency and retirement foundation.",
				},
			],
		},
	];
}
