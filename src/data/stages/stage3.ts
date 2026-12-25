import {
	type BenchmarkYear,
	getBenchmarks,
	getStateSelectOptions,
	type StateId,
} from "../../finance/benchmarks.ts";
import {
	calcCompound,
	calcDebtPayoffStrategies,
	calcDeductionVsCredit,
	calcMarginalTax,
	calcPaycheck,
	calcSafetyNet,
	calcSideHustleTax,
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

export function getStage3Lessons(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): Lesson[] {
	const b = getBenchmarks(year);
	const singleStd = fmtUSD(b.standardDeduction.single);
	const mfjStd = fmtUSD(b.standardDeduction.mfj);
	const ssCap = fmtUSD(b.fica.ssWageBase);
	const qbiThresh = fmtUSD(b.selfEmployment.qbiThresholdSingle);
	const qbiMin = fmtUSD(b.selfEmployment.qbiMinDeduction);
	const qbiMinActive = fmtUSD(b.selfEmployment.qbiMinActiveIncome);
	const form1099Nec = fmtUSD(b.selfEmployment.form1099NecThreshold);
	const saltCap = fmtUSD(b.saltCap);
	const studentRatePct = `${Number((b.studentLoanRate * 100).toFixed(2))}%`;
	const stateOptions = getStateSelectOptions(year);
	const ssCapCompact = `$${(b.fica.ssWageBase / 1_000).toFixed(1)}k`;
	const fed10Cap = b.federalBrackets.single[0]![0];
	const fed22Threshold = b.federalBrackets.single[1]![0];
	const sliceAbove22 = 60_000 - fed22Threshold;
	const eitc0 = b.eitc.single;
	const eitc1 = b.eitc.oneChild;
	const defaultProfile =
		b.stateProfiles.get(defaultState) ?? b.defaultStateProfile;
	const defaultAbbr = defaultState.toUpperCase();
	const defaultKindLabel =
		defaultProfile.kind === "none"
			? "0% State Income Tax"
			: defaultProfile.kind === "flat"
				? "Flat State Tax"
				: "Progressive State Tax";
	const contrastChoiceState: StateId = defaultState === "tx" ? "ca" : "tx";
	const contrastChoiceProfile =
		b.stateProfiles.get(contrastChoiceState) ?? b.defaultStateProfile;

	return [
		{
			slug: "w2-withholding-tax-returns",
			number: 9,
			stageId: "stage-3",
			title: "Automatic W-2 Withholding & Tax Returns",
			subtitle:
				"Why a huge tax refund isn't free money—it's your own paycheck paid back late.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Instead of asking workers for one giant tax bill every April, employers hold back an estimated slice of each paycheck and send it to the government throughout the year. Filing a tax return is simply your yearly check-in to settle up the exact amount you owed.",
						"Understanding paycheck withholding and tax returns matters so you don't treat a big refund like bonus cash—or get blindsided by an unexpected bill. Setting your withholding accurately keeps more of your own money in your pocket all year without owing a surprise lump sum in April.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Paycheck withholding is only a rough prepayment toward your actual April tax return. When you start a W-2 job, you submit [[Form W-4|w4]] so payroll estimates how much federal tax to hold back from each paycheck. Every January, your employer sends [[Form W-2|w2]] reporting your total wages and taxes already prepaid.",
						"When you file Form 1040 by April 15, the IRS calculates your real tax bill and compares it against W-2 withholding. Overpaid during the year? You get a [[Tax Refund|tax-refund]] of your own cash. Underpaid (often from two jobs or side gigs)? You owe the balance.",
					],
					analogy: {
						title: "Paying With a $100 Bill and Celebrating the Change",
						body: "Handing a grocery cashier $100 for a $60 cart gets you $40 back, but the groceries weren't discounted—you just handed over too much upfront. Your [[Form W-4|w4]] sets how much cash you hand the IRS each payday, and an April [[Tax Refund|tax-refund]] is simply your own change coming back months late at 0% interest.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Your actual annual tax liability is identical whether you get a $3,600 refund or break even—W-4 only changes cash timing.",
						"Aiming near $0 refund keeps extra cash in your paychecks all year where an HYSA or 401(k) earns returns for you.",
						"Update your W-4 whenever you get married (check Step 2 for dual incomes), start a second job, or add [[1099 freelance income|form-1099]] (Step 4(c) lets W-2 payroll cover side [[estimated taxes|estimated-taxes]]) to avoid an April surprise bill.",
					],
				},
			],
			mistakes: [
				{
					stakes: "$100–$200+ Filing Fees",
					mistake:
						'Paying steep software upsells or taking a "refund advance" loan on a simple W-2 return.',
					instead:
						"With straightforward [[Form W-2|w2]] wages, use IRS Free File or low-cost filing and wait 2–3 weeks for direct deposit of your [[Tax Refund|tax-refund]].",
				},
				{
					stakes: "Late-Payment Penalties",
					mistake:
						"Treating an April 15 filing extension as an extension to pay—or skipping quarterly 1099 taxes.",
					instead:
						"Extensions only move paperwork to Oct 15, not payment—pay estimated tax due by April 15 and set aside 25%–30% of [[Form 1099|form-1099]] net profit.",
				},
			],
			myths: [
				{
					myth: "Getting a $3,600 tax refund means the IRS gave me extra money—people who break even got a bad deal.",
					reality:
						"Your actual annual tax owed stays identical! A $3,600 [[Tax Refund|tax-refund]] simply means $300/month was unnecessarily held out of your paychecks all year at 0% interest.",
				},
				{
					myth: "If I owe $200 in April, it means I'm in trouble or messed up my taxes.",
					reality:
						"Breaking even within a few hundred dollars either way means your [[Form W-4|w4]] was dialed in accurately—you kept your paycheck cash working for you all year instead of lending it interest-free.",
				},
				{
					myth: "Side-gig or 1099 freelance cash automatically has taxes taken out just like my W-2 job.",
					reality:
						"Clients send [[1099s|form-1099]] without withholding federal, state, or self-employment taxes—you must set aside ~25%–30% or increase W-4 withholding to avoid an April surprise bill.",
				},
			],
			faqs: [
				{
					question: "What is the difference between a W-4 and a W-2?",
					answer:
						"You fill out [[Form W-4|w4]] when starting a job so payroll estimates tax withholding each payday; your employer sends [[Form W-2|w2]] in January summarizing what you earned and prepaid.",
				},
				{
					question: "When does working two W-2 jobs cause a surprise tax bill?",
					answer: `Each employer withholds taxes as if that job is your only income—giving you the ${singleStd} standard deduction twice unless you check the 'Multiple Jobs or Spouse Works' box in Step 2 on [[Form W-4|w4]].`,
				},
				{
					question: "Do I pay a penalty if I owe money in April?",
					answer:
						"Generally no underpayment penalty applies if you owe under $1,000 at filing or prepaid at least 90% of this year's tax—or 100% of last year's tax (110% if prior-year AGI exceeded $150,000; $75,000 if married filing separately).",
				},
			],
			stories: [
				{
					era: "2018–2019 TCJA Refund Shock",
					title:
						"Why Smaller Refunds Made Workers Feel Taxed More Even When Taxes Fell",
					summary:
						"After the 2018 tax overhaul updated IRS payroll tables, millions of W-2 workers received roughly $80–$150 more per paycheck all year—shrinking their April [[Tax Refund|tax-refund]] by ~$1,000–$1,800. Headlines filled with frustration from filers who felt penalized even though their actual total tax bill went down, purely because fewer dollars were over-withheld.",
					takeaway:
						"Always check your total annual tax on Form 1040 (not the size of your April refund check) to judge what you actually paid.",
				},
			],
			scenario: {
				prompt:
					"On a $62,000 W-2 salary, how should you set your W-4 withholding?",
				primerChoiceId: "big-refund",
				choices: [
					{
						id: "accurate",
						label: "Accurate W-4 (~$0 Refund / $0 Owed)",
						summary:
							"Keep all take-home cash in your paychecks and invest extra monthly.",
						defaults: { gross: 62_000, withholdingDelta: 0 },
					},
					{
						id: "big-refund",
						label: "Over-Withhold ($3,600 April Refund)",
						summary:
							"$300/mo less per paycheck all year, refunded as one lump sum in April.",
						defaults: { gross: 62_000, withholdingDelta: 3_600 },
					},
					{
						id: "under-withheld",
						label: "Under-Withhold (Owe $2,400 in April)",
						summary:
							"Higher paychecks all year, surprise $2,400 IRS bill in spring.",
						defaults: { gross: 62_000, withholdingDelta: -2_400 },
					},
				],
				controls: [
					{
						id: "gross",
						kind: "range",
						label: "W-2 Annual Salary",
						min: 30_000,
						max: 130_000,
						step: 2_000,
						unit: "$",
					},
					{
						id: "withholdingDelta",
						kind: "range",
						label: "Annual Over/Under Withholding",
						min: -3_600,
						max: 4_800,
						step: 300,
						unit: "$",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const gross = getNumInput(
						inputs,
						"gross",
						62_000,
						30_000,
						MAX_RANGE_DOLLARS,
					);
					const delta = getNumInput(
						inputs,
						"withholdingDelta",
						0,
						-3_600,
						MAX_RANGE_DOLLARS,
					);

					const pay = calcPaycheck({
						grossAnnual: gross,
						stateId: defaultState,
						year,
					});
					const actualFedTax = pay.federalTax;
					const withheldFed = Math.max(0, actualFedTax + delta);
					const refundOrOwed = withheldFed - actualFedTax;
					const annualTakeHomeBeforeApril = pay.netAnnual - refundOrOwed;
					const monthlyPaycheckShift = -refundOrOwed / 12;
					const hysaEarned =
						refundOrOwed > 0
							? calcCompound({
									principal: 0,
									monthly: refundOrOwed / 12,
									annualRate: 0.042,
									years: 1,
								}).totalGrowth
							: 0;

					return {
						verdictTitle:
							refundOrOwed > 250
								? `${fmtUSD(refundOrOwed)} refund = lending ${fmtUSD(refundOrOwed / 12)}/mo to the IRS at 0%`
								: refundOrOwed < -250
									? `Surprise ${fmtUSD(Math.abs(refundOrOwed))} tax bill due in April`
									: `Dialed-in W-4: your real tax bill (${fmtUSD(actualFedTax)}) matches withholding`,
						verdictBody: `Notice your true federal tax (${fmtUSD(actualFedTax)}) never changes when you adjust your W-4—only the timing changes. Over-withholding locks away ${fmtUSD(Math.max(0, refundOrOwed))} you could have kept in an HYSA earning ~${fmtUSD(hysaEarned)}/yr.`,
						verdictTone:
							Math.abs(refundOrOwed) <= 400
								? "good"
								: refundOrOwed > 0
									? "caution"
									: "warn",
						metrics: [
							{
								label: "True Federal Tax Bill",
								value: fmtUSD(actualFedTax),
								hint: "Unchanged by W-4 tweaks",
							},
							{
								label: "Withheld From Paychecks",
								value: fmtUSD(withheldFed),
								hint: "Shown on Form W-2 Box 2",
							},
							{
								label: refundOrOwed >= 0 ? "April Tax Refund" : "Owed in April",
								value: fmtUSD(Math.abs(refundOrOwed)),
								hint: `${fmtSignedUSD(monthlyPaycheckShift)}/mo paycheck effect`,
							},
						],
						comparisonColumns: ["Accurate W-4", "Your W-4"],
						comparison: [
							{
								label: "Monthly Take-Home (During Yr)",
								primaryValue: fmtUSD(pay.netMonthly),
								secondaryValue: fmtUSD(annualTakeHomeBeforeApril / 12),
							},
							{
								label: "April Refund / (Bill)",
								primaryValue: "$0",
								secondaryValue:
									refundOrOwed >= 0
										? fmtUSD(refundOrOwed)
										: `(${fmtUSD(Math.abs(refundOrOwed))})`,
							},
							{
								label: "Total Net Cash After Filing",
								primaryValue: fmtUSD(pay.netAnnual),
								secondaryValue: fmtUSD(pay.netAnnual),
								highlight: true,
							},
						],
						chartLabel: "Tax Bill vs. Withheld",
						chart: {
							kind: "bar",
							title: "True Tax Owed vs. What Payroll Withheld",
							unit: "$",
							items: [
								{
									label: "Actual Fed Tax",
									values: [
										{
											name: "True IRS Tax",
											value: Math.round(actualFedTax),
											color: "#0f766e",
										},
									],
								},
								{
									label: "W-2 Withheld",
									values: [
										{
											name: "Withheld All Year",
											value: Math.round(withheldFed),
											color:
												refundOrOwed > 500
													? "#d97706"
													: refundOrOwed < -500
														? "#dc2626"
														: "#10b981",
										},
									],
								},
								{
									label: "Net Pay (Total Yr)",
									values: [
										{
											name: "Final Net Pay",
											value: Math.round(pay.netAnnual),
											color: "#0284c7",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "Refund / Owed Cash Shift",
							chart: {
								kind: "bar",
								title:
									"Annual Refund (+) vs. April Tax Bill (−) & Monthly Paycheck Shift",
								unit: "$",
								items: [
									{
										label: "April Settlement",
										values: [
											{
												name:
													refundOrOwed >= 0
														? "Refund Received"
														: "Balance Owed",
												value: Math.round(refundOrOwed),
												color: refundOrOwed >= 0 ? "#d97706" : "#dc2626",
											},
										],
									},
									{
										label: "Annual Paycheck Cash Shift",
										values: [
											{
												name: "During-Year Shift",
												value: Math.round(-refundOrOwed),
												color: -refundOrOwed >= 0 ? "#0f766e" : "#64748b",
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
						"If your W-2 shows $6,200 of federal income tax withheld and your Form 1040 calculates $5,400 total tax owed, what happens?",
					options: [
						"You receive an $800 tax refund",
						"You owe the IRS $800",
						"You lose the extra $800 permanently",
						"Your tax rate rises to 22%",
					],
					correctIndex: 0,
					explanation:
						"Because $6,200 was already prepaid via paychecks against a $5,400 bill, the $800 difference is refunded.",
				},
			],
		},
		{
			slug: "tax-brackets-and-states",
			number: 10,
			stageId: "stage-3",
			title: "Tax Brackets & Federal vs. State Taxes",
			subtitle:
				"How progressive buckets, state rates, and FICA payroll taxes stack together.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"In the US, income taxes work in layers called brackets—meaning higher tax rates apply only to the top portion of your income, not every dollar you earned. On top of federal income tax, workers also pay payroll taxes for Social Security and Medicare, plus state income tax in most states.",
						"Knowing how brackets work matters because a raise never makes you take home less money. It also helps you compare job offers in different states honestly, since where you live can change your take-home pay by thousands a year.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Federal tax brackets apply in progressive layers—so crossing from the 12% bracket into the 22% bracket never retroactively raises the tax rate on your earlier dollars. Only income above the threshold hits your [[Marginal Tax Rate|marginal-tax-rate]], keeping your overall [[Effective Tax Rate|effective-tax-rate]] substantially lower.",
						`Alongside federal income tax, workers pay [[FICA Taxes|fica]]—6.2% Social Security (capped at ${ssCap} wages in ${year}) and 1.45% Medicare (+0.9% over $200k)—plus state income tax ranging from 0% (Texas, Florida) to ${year === 2027 ? "flat (Illinois 4.95%) or progressive (California, Colorado, New York)" : "flat (Colorado 4.4%, Illinois 4.95%) or progressive (California, New York)"}.`,
					],
					analogy: {
						title: "Filling a Row of Buckets in Order",
						body: `Picture your income pouring into buckets labeled 0% (${singleStd} standard deduction), 10%, 12%, and 22%. Each bucket must fill to the brim before the overflow spills into the next one—so a raise that reaches the 22% bucket only taxes the spilled-over top dollars at your [[Marginal Tax Rate|marginal-tax-rate]], never the lower buckets already filled.`,
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Never turn down a raise or overtime out of fear of 'entering a higher tax bracket'—you always net more money.",
						`In ${year}, a single filer's first ${singleStd} of wages is shielded completely at 0% by the standard deduction—and filing [[Married Filing Jointly|mfj]] later doubles brackets up through the 32% tier.`,
						"Evaluate job relocations using combined federal + state + FICA after-tax pay alongside local housing costs.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Withholding Confusion",
					mistake:
						"Mistaking higher paycheck withholding on a bonus or overtime week for a permanent tax hike.",
					instead:
						"Payroll often withholds bonuses at 22% supplemental or extrapolates one big check—excess withholding refunds at filing since bonuses use your regular [[Marginal Tax Rate|marginal-tax-rate]].",
				},
				{
					stakes: "Two-State Tax Surprises",
					mistake:
						"Working remotely across state lines or moving mid-year without tracking residency dates.",
					instead:
						"Update HR's physical work address promptly, log exact move dates, and check part-year returns and credits for taxes paid to another state.",
				},
			],
			myths: [
				{
					myth: "Getting a raise that pushes me into the 22% tax bracket can actually make my take-home paycheck go down.",
					reality:
						"Impossible under progressive brackets! Only the extra dollars above the bracket threshold are taxed at 22%, so earning $1 more always leaves you with more [[Net Pay|net-pay]].",
				},
				{
					myth: "If my marginal tax bracket is 22%, then 22% of my entire paycheck goes to the IRS.",
					reality: `Because your ${singleStd} standard deduction is taxed at 0% and lower slices fill the 10% and 12% buckets, your [[Effective Tax Rate|effective-tax-rate]] is much lower than your [[Marginal Tax Rate|marginal-tax-rate]].`,
				},
				{
					myth: "Moving to a 0% income tax state always lowers my total tax burden automatically.",
					reality:
						"States with 0% wage tax (like Texas or Florida) often rely on higher property taxes and sales taxes—always compare combined income + housing + local taxes.",
				},
			],
			faqs: [
				{
					question: `Why does the Social Security tax stop at ${ssCap} in ${year}?`,
					answer: `By law, the 6.2% Social Security portion of [[FICA Taxes|fica]] applies only up to the annual wage cap (${ssCap} in ${year}), while 1.45% Medicare applies to all wages (+0.9% above $200,000).`,
				},
				{
					question: "What does marginal tax rate actually tell me?",
					answer:
						"Your [[Marginal Tax Rate|marginal-tax-rate]] tells you the tax rate on your *next* dollar of income—or how many cents you save per dollar contributed to a [[Traditional 401(k)|traditional-retirement]] or HSA.",
				},
				{
					question: "Do overtime wages get taxed at a permanently higher rate?",
					answer:
						"No—excess paycheck withholding comes back at filing. Under temporary 2025–2028 federal rules, eligible workers can also deduct up to $12,500 ($25,000 joint) of FLSA overtime premium pay (phasing out above $150k/$300k MAGI), though FICA and state taxes still apply.",
				},
			],
			stories: [
				{
					era: "State Tax Competition & Athletes",
					title:
						"Why Free Agents and Tech Founders Track State Marginal Brackets",
					summary:
						"When NBA and MLB free agents sign identical $30M contracts in Texas or Florida (0% state income tax) versus California (up to 12.3%+), state brackets alone create millions in [[Net Pay|net-pay]] difference—even though federal brackets treat both players identically and only tax the top dollars at the highest [[Marginal Tax Rate|marginal-tax-rate]].",
					takeaway:
						"Never fear a federal raise crossing a bracket line, and always evaluate interstate moves using combined federal, state, and local taxes.",
				},
			],
			scenario: {
				prompt:
					"Test a raise crossing the 12% -> 22% line and compare federal, state, and FICA taxes across states:",
				choices: [
					{
						id: "ca-bracket",
						label: `$78,000 in ${defaultProfile.name} (${defaultKindLabel})`,
						summary:
							defaultProfile.kind === "none"
								? "Enters the 22% federal bracket with 0% state income tax."
								: `Enters the 22% federal bracket alongside ${defaultProfile.kind} ${defaultAbbr} brackets.`,
						defaults: { gross: 78_000, state: defaultState },
					},
					{
						id: "tx-zero",
						label: `$78,000 in ${contrastChoiceProfile.name} (${contrastChoiceState === "tx" ? "0% State Income Tax" : "Progressive State Tax"})`,
						summary:
							contrastChoiceState === "tx"
								? "Zero state income tax, identical federal & FICA rules."
								: "Progressive state brackets compared against 0%-tax states.",
						defaults: { gross: 78_000, state: contrastChoiceState },
					},
					{
						id: "ca-prog",
						label: `$195,000 in ${defaultProfile.name} (Hits SS Cap + High Bracket)`,
						summary:
							defaultProfile.kind === "none"
								? `Crosses Social Security wage cap (${ssCapCompact}) with 0% state tax.`
								: `Crosses Social Security wage cap (${ssCapCompact}) and ${defaultAbbr} brackets.`,
						defaults: { gross: 195_000, state: defaultState },
					},
				],
				controls: [
					{
						id: "gross",
						kind: "range",
						label: "Gross Annual Income",
						min: 25_000,
						max: 250_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "State of Residence",
						options: stateOptions,
					},
				],
				evaluate: (_choiceId, inputs) => {
					const gross = getNumInput(
						inputs,
						"gross",
						78_000,
						25_000,
						MAX_RANGE_DOLLARS,
					);
					const state = getStateInput(inputs, defaultState);

					const pay = calcPaycheck({
						grossAnnual: gross,
						stateId: state,
						year,
					});
					const activeProfile =
						b.stateProfiles.get(state) ?? b.defaultStateProfile;
					const fedTaxable = Math.max(0, gross - b.standardDeduction.single);
					const fedDetail = calcMarginalTax(fedTaxable, "single", year);
					const activeBuckets = fedDetail.buckets.filter(
						(bucket) => bucket.taxableInBucket > 0 || bucket.rate <= 0.24,
					);
					const compareStateId: StateId =
						state === "tx" || state === "fl" ? "ca" : "tx";
					const compareProfile =
						b.stateProfiles.get(compareStateId) ?? b.defaultStateProfile;
					const comparePay = calcPaycheck({
						grossAnnual: gross,
						stateId: compareStateId,
						year,
					});

					return {
						verdictTitle: `${fmtPct(pay.marginalFederalRate, 0)} marginal bracket -> ${fmtPct(fedDetail.totalTax / gross)} effective federal rate`,
						verdictBody: `After the ${singleStd} standard deduction, your taxable income is ${fmtUSD(fedTaxable)}. Only the top dollars hit ${fmtPct(pay.marginalFederalRate, 0)}, while Social Security stops taxing wages above ${ssCap}.`,
						verdictTone: "good",
						metrics: [
							{
								label: "Federal Tax",
								value: fmtUSD(pay.federalTax),
								hint: `Marginal ${fmtPct(pay.marginalFederalRate, 0)}`,
							},
							{
								label: "State + FICA",
								value: fmtUSD(pay.stateTax + pay.socialSecurity + pay.medicare),
								hint: `State ${fmtUSD(pay.stateTax)} · FICA ${fmtUSD(pay.socialSecurity + pay.medicare)}`,
							},
							{
								label: "Take-Home Pay",
								value: fmtUSD(pay.netAnnual),
								hint: `${fmtPct(pay.effectiveTaxRate)} total effective tax`,
							},
						],
						comparisonColumns: [
							activeProfile.kind === "none"
								? `${activeProfile.name} (0%)`
								: activeProfile.name,
							compareProfile.kind === "none"
								? `${compareProfile.name} (0%)`
								: compareProfile.name,
						],
						comparison: [
							{
								label: "State Income Tax",
								primaryValue: fmtUSD(pay.stateTax),
								secondaryValue: fmtUSD(comparePay.stateTax),
							},
							{
								label: "FICA Payroll Tax",
								primaryValue: fmtUSD(pay.socialSecurity + pay.medicare),
								secondaryValue: fmtUSD(
									comparePay.socialSecurity + comparePay.medicare,
								),
							},
							{
								label: "Net Take-Home",
								primaryValue: fmtUSD(pay.netAnnual),
								secondaryValue: fmtUSD(comparePay.netAnnual),
								highlight: true,
							},
						],
						chartLabel: "Federal Bracket Buckets",
						chart: {
							kind: "buckets",
							title: `${year} Federal Progressive Brackets Filling Up`,
							subtitle:
								"Lower buckets stay locked at 10% and 12%—only overflow fills higher buckets",
							taxableIncome: Math.round(fedTaxable),
							marginalRate: pay.marginalFederalRate,
							buckets: activeBuckets.map((b) => ({
								label: b.label,
								rate: b.rate,
								capacity: Number.isFinite(b.max) ? b.max - b.min : null,
								filled: Math.round(b.taxableInBucket),
								tax: Math.round(b.tax),
							})),
						},
						alternateChart: {
							label: "Full Paycheck Split",
							chart: {
								kind: "breakdown",
								title:
									"Full Annual Paycheck Breakdown (Take-Home vs. All Taxes)",
								totalLabel: fmtUSD(pay.grossAnnual),
								unit: "$",
								items: [
									{
										label: "Take-Home Pay",
										value: Math.round(pay.netAnnual),
										color: "#0f766e",
									},
									{
										label: "Federal Income Tax",
										value: Math.round(pay.federalTax),
										color: "#d97706",
									},
									{
										label: "State Income Tax",
										value: Math.round(pay.stateTax),
										color: "#ea580c",
									},
									{
										label: "FICA (Social Security & Medicare)",
										value: Math.round(pay.socialSecurity + pay.medicare),
										color: "#475569",
									},
								],
							},
						},
					};
				},
			},
			quickCheck: [
				{
					question: `In ${year}, a single filer has $60,000 of taxable income (into the 22% bracket starting at ${fmtUSD(fed22Threshold)}). How much is taxed at 22%?`,
					options: [
						"All $60,000",
						`Only the ${fmtUSD(sliceAbove22)} above ${fmtUSD(fed22Threshold)}`,
						"Half of $60,000",
						fmtUSD(fed10Cap),
					],
					correctIndex: 1,
					explanation: `Earlier slices stay in the 10% and 12% buckets; only the ${fmtUSD(sliceAbove22)} top slice is taxed at 22%.`,
				},
			],
		},
		{
			slug: "deductions-vs-credits",
			number: 11,
			stageId: "stage-3",
			title: "Tax Deductions vs. Tax Credits",
			subtitle:
				"Why a $2,000 tax credit beats a $2,000 deduction every single time.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Tax deductions and tax credits are the two main ways the tax code lowers what you owe—but they work very differently. A deduction shrinks the portion of your income that gets taxed, while a credit shrinks your actual tax bill dollar for dollar.",
						"Knowing the difference matters because two breaks with the exact same dollar label can have wildly different values. Spotting real credits—and knowing when the automatic standard deduction already beats itemizing—keeps you from overpaying or chasing bad tax tips.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Deductions work by lowering your taxable income, whereas credits cut your tax bill directly. Every filer starts with the ${year} [[Standard Deduction|standard-deduction]] (${singleStd} single / ${mfjStd} married). An itemized [[Tax Deduction|tax-deduction]] only saves taxes once your combined itemized expenses top ${singleStd}—and even then, each dollar saves only your marginal bracket rate (such as 22¢).`,
						"By contrast, a [[Tax Credit|tax-credit]]—like education credits, the [[Child Tax Credit|child-tax-credit]], or saver credits—subtracts straight from your final IRS bill dollar-for-dollar whether you itemize or not, while pre-tax accounts like a [[Dependent Care FSA|dependent-care-fsa]] trim taxable wages upfront.",
					],
					analogy: {
						title: "A Checkout Gift Card vs. a Pre-Tax Subtotal Coupon",
						body: `A [[Tax Credit|tax-credit]] works like a $2,000 gift card handed straight to the cashier—it cuts your final IRS bill dollar-for-dollar. A [[Tax Deduction|tax-deduction]] only trims the subtotal before your tax rate applies (saving 22¢ per dollar in the 22% bracket), and itemized receipts only beat the free automatic ${singleStd} [[Standard Deduction|standard-deduction]] coupon if your stack adds up higher than it.`,
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"A $1,000 credit saves up to $1,000 in cash taxes; a $1,000 deduction saves at most $100–$370 (or $0 if under the standard deduction).",
						"Never spend $1 just to get a 'tax deduction'—paying $1 to save 22¢ still leaves you 78¢ poorer.",
						"Above-the-line deductions like [[Traditional 401(k)|traditional-retirement]] and HSA contributions lower taxable pay on top of your standard deduction.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Up to $2,500 Missed",
					mistake:
						"Skipping education or saver's credits because you assume you \"don't itemize.\"",
					instead:
						"[[Tax Credits|tax-credit]] like the American Opportunity Tax Credit stack right on top of the [[Standard Deduction|standard-deduction]]—save Form 1098-T and course receipts.",
				},
				{
					stakes: "Phaseout Cliffs",
					mistake:
						"Losing credit or IRA deduction eligibility from a small bump in AGI.",
					instead:
						"Track your [[Adjusted Gross Income (AGI)|agi]] near phaseout cutoffs; pre-tax 401(k) or HSA contributions directly lower AGI to preserve eligibility.",
				},
			],
			myths: [
				{
					myth: "Spending $2,000 on something 'tax-deductible' means I get $2,000 back on my taxes.",
					reality: `If you take the ${singleStd} [[Standard Deduction|standard-deduction]], a small itemized deduction saves $0! Even if you itemize in the 22% bracket, a $2,000 deduction only cuts taxes by $440—never $2,000.`,
				},
				{
					myth: "Donating to charity gives you zero federal tax break unless you itemize.",
					reality: `Starting in 2026, non-itemizers can claim an above-the-line cash charity deduction up to $1,000 single ($2,000 MFJ; DAFs excluded). Most other itemized costs—like mortgage interest and state/local taxes (SALT cap ${saltCap} in ${year}, sunsetting after 2029)—still only save tax once they beat the ${singleStd} [[Standard Deduction|standard-deduction]].`,
				},
				{
					myth: "Tax credits and tax deductions affect my refund in basically the same way.",
					reality:
						"A [[Tax Credit|tax-credit]] cuts your tax bill dollar-for-dollar, while a [[Tax Deduction|tax-deduction]] only trims taxable income—making a $1,000 credit roughly 4x–8x stronger than a $1,000 deduction.",
				},
			],
			faqs: [
				{
					question: `Can I claim both the ${singleStd} standard deduction and my Traditional 401(k) or HSA contributions?`,
					answer:
						"Yes! [[Pre-tax 401(k)|traditional-retirement]], HSA, and traditional IRA/student-loan-interest adjustments lower your [[adjusted gross income|agi]] *before* the [[Standard Deduction|standard-deduction]] applies.",
				},
				{
					question:
						"What makes a tax credit 'refundable' vs. 'non-refundable'?",
					answer:
						"A non-refundable credit can zero out your IRS tax bill but no further, while a refundable credit (like parts of the EITC or Child Tax Credit) pays the leftover excess to you in cash.",
				},
				{
					question:
						"Do most young adults itemize deductions or take the standard deduction?",
					answer: `Most filers take the [[Standard Deduction|standard-deduction]] (${singleStd} single / ${mfjStd} married in ${year}) because rent is never federally deductible and student-loan interest is claimed above the line—though the temporary ${saltCap} SALT cap (expiring after 2029) lets more homeowners in high-tax states itemize.`,
				},
			],
			scenario: {
				prompt:
					"Compare $2,000 as a tax deduction vs. $2,000 as a tax credit on a $70,000 income:",
				choices: [
					{
						id: "credit",
						label: "$2,000 Tax Credit (Dollar-for-Dollar)",
						summary:
							"Subtracts straight from the IRS tax bill even if using Standard Deduction.",
						defaults: {
							grossIncome: 70_000,
							amount: 2_000,
							alreadyItemizing: "no",
						},
					},
					{
						id: "deduction-std",
						label: "$2,000 Deduction (Using Standard Deduction)",
						summary: `Below the ${singleStd} threshold—saves $0!`,
						defaults: {
							grossIncome: 70_000,
							amount: 2_000,
							alreadyItemizing: "no",
						},
					},
					{
						id: "deduction-itemized",
						label: `$2,000 Deduction (Already Itemizing Above ${singleStd})`,
						summary: "Saves only your marginal tax bracket percentage.",
						defaults: {
							grossIncome: 70_000,
							amount: 2_000,
							alreadyItemizing: "yes",
						},
					},
				],
				controls: [
					{
						id: "grossIncome",
						kind: "range",
						label: "Annual Gross Income",
						min: 25_000,
						max: 200_000,
						step: 2_500,
						unit: "$",
					},
					{
						id: "amount",
						kind: "range",
						label: "Deduction / Credit Amount",
						min: 500,
						max: 10_000,
						step: 500,
						unit: "$",
					},
					{
						id: "alreadyItemizing",
						kind: "select",
						label: `Already Exceeding ${singleStd} Standard Deduction?`,
						options: [
							{
								value: "no",
								label: `No (Taking ${singleStd} Standard Deduction)`,
							},
							{ value: "yes", label: `Yes (Itemizing Above ${singleStd})` },
						],
					},
				],
				evaluate: (choiceId, inputs) => {
					const gross = getNumInput(
						inputs,
						"grossIncome",
						70_000,
						25_000,
						MAX_RANGE_DOLLARS,
					);
					const amount = getNumInput(
						inputs,
						"amount",
						2_000,
						500,
						MAX_RANGE_DOLLARS,
					);
					const alreadyItemizing =
						getStrInput(inputs, "alreadyItemizing", "no") === "yes";

					const res = calcDeductionVsCredit({
						grossIncome: gross,
						extraDeduction: amount,
						taxCredit: amount,
						alreadyItemizing,
						year,
					});
					const activeSavings =
						choiceId === "credit" ? res.creditSavings : res.deductionSavings;

					return {
						verdictTitle:
							choiceId === "credit"
								? `Credit saves ${fmtUSD(res.creditSavings)} vs. ${fmtUSD(res.deductionSavings)} for the same deduction`
								: `Same ${fmtUSD(amount)} deduction saves only ${fmtUSD(res.deductionSavings)}`,
						verdictBody: alreadyItemizing
							? `At a ${fmtPct(res.marginalRate, 0)} marginal bracket, a ${fmtUSD(amount)} deduction trims taxes by ${fmtUSD(res.deductionSavings)}, while the ${fmtUSD(amount)} credit drops your bill by ${fmtUSD(res.creditSavings)}.`
							: amount > b.standardDeduction.single
								? `Because ${fmtUSD(amount)} clears the ${singleStd} standard deduction by ${fmtUSD(amount - b.standardDeduction.single)}, only that excess lowers taxable income (saving ${fmtUSD(res.deductionSavings)})—whereas a ${fmtUSD(amount)} credit saves ${fmtUSD(res.creditSavings)}.`
								: `Because ${fmtUSD(amount)} doesn't clear the ${singleStd} standard deduction, an itemized deduction saves ${fmtUSD(res.deductionSavings)}—whereas a ${fmtUSD(amount)} credit saves ${fmtUSD(res.creditSavings)}.`,
						verdictTone:
							choiceId === "credit"
								? "good"
								: activeSavings === 0
									? "warn"
									: "caution",
						metrics: [
							{
								label: "Baseline Federal Tax",
								value: fmtUSD(res.baselineTax),
								hint: `${fmtPct(res.marginalRate, 0)} marginal bracket`,
							},
							{
								label: "Deduction Savings",
								value: fmtUSD(res.deductionSavings),
								hint: alreadyItemizing
									? "Marginal rate x amount"
									: `Needs > ${singleStd} to count`,
							},
							{
								label: "Credit Savings",
								value: fmtUSD(res.creditSavings),
								hint: "Dollar-for-dollar cut",
							},
						],
						comparisonColumns: ["Tax Credit", "Tax Deduction"],
						comparison: [
							{
								label: "Tax Bill Before Benefit",
								primaryValue: fmtUSD(res.baselineTax),
								secondaryValue: fmtUSD(res.baselineTax),
							},
							{
								label: "Tax Savings (Credit vs Deduction)",
								primaryValue: fmtUSD(res.creditSavings),
								secondaryValue: fmtUSD(res.deductionSavings),
							},
							{
								label: "Final Tax Owed",
								primaryValue: fmtUSD(res.baselineTax - res.creditSavings),
								secondaryValue: fmtUSD(res.baselineTax - res.deductionSavings),
								highlight: true,
							},
						],
						chart: {
							kind: "bar",
							title: "Actual Dollars Saved on Your Tax Bill",
							unit: "$",
							items: [
								{
									label: `${fmtUSD(amount)} Credit`,
									values: [
										{
											name: "Tax Saved",
											value: Math.round(res.creditSavings),
											color: "#0f766e",
										},
									],
								},
								{
									label: `${fmtUSD(amount)} Deduction`,
									values: [
										{
											name: "Tax Saved",
											value: Math.round(res.deductionSavings),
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
					question: `You're in the 12% tax bracket and claim the ${singleStd} standard deduction. How much does a $1,000 tax credit save you?`,
					options: [
						"$120",
						"$1,000 (assuming you owe at least $1,000 in tax)",
						"$0",
						fmtUSD(Math.round(b.standardDeduction.single / 100)),
					],
					correctIndex: 1,
					explanation:
						"Credits subtract dollar-for-dollar from your tax owed regardless of bracket or standard deduction.",
				},
			],
		},
		{
			slug: "side-hustles-1099-taxes",
			number: 12,
			stageId: "stage-3",
			title: "Side Hustles, 1099 Income & Business Deductions",
			subtitle:
				"Why side-hustle profit owes 15.3% self-employment tax on top of your W-2 bracket—and how Schedule C + QBI cut the bill.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Starting a side hustle—freelancing, tutoring, consulting, reselling, or gig work—alongside a full-time W-2 job pays you directly with zero taxes withheld upfront. Instead of a W-2, clients and platforms report those payments on Form 1099.",
						"Understanding 1099 taxes before spending your side earnings matters because independent income adds both Social Security/Medicare payroll taxes and your top income-tax bracket. Tracking real business costs and setting aside the tax slice per deposit turns side work into real wealth instead of an April shock.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`When you earn side profit, it stacks right on top of your W-2 wages at your [[Marginal Tax Rate|marginal-tax-rate]] plus 15.3% [[Self-Employment Tax|self-employment-tax]] (12.4% Social Security up to ${ssCap} combined with W-2 pay in ${year}, plus 2.9% Medicare on 92.35% of profit). Fortunately, you can deduct half of regular SE tax before income tax applies.`,
						`To shrink what gets taxed, track legitimate [[Schedule C|schedule-c]] expenses (equipment, software, supplies, business mileage) in a separate account, and claim the permanent 20% [[QBI Deduction (Section 199A)|qbi-deduction]] on eligible profit (below ${qbiThresh} single taxable income in ${year}). Once side taxes top $1,000/yr, pay [[Quarterly Estimated Taxes|estimated-taxes]] or raise W-4 Step 4(c) withholding.`,
					],
					analogy: {
						title: "Being Both the Employee and the Boss at the FICA Counter",
						body: "On a W-2 paycheck, payroll takes 7.65% from you and your employer quietly pays the matching 7.65% behind the scenes. On 1099 side income, you play both roles—paying both halves (15.3% [[Self-Employment Tax|self-employment-tax]] on 92.35% of net profit) before subtracting the 'boss half' from taxable income.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Move ~25%–35% of side-hustle net profit into an HYSA tax bucket on every deposit—or raise W-4 Step 4(c) withholding at your day job.",
						"Every $1,000 of valid [[Schedule C|schedule-c]] business deductions cuts self-employment, federal, and state taxes simultaneously.",
						`Once W-2 wages already exceed ${ssCap} (${year}), side-hustle profits skip the 12.4% Social Security portion of SE tax.`,
					],
				},
			],
			mistakes: [
				{
					stakes: "Missed Write-Offs & Audit Mess",
					mistake:
						"Mixing side-hustle deposits and gear receipts inside your personal checking account.",
					instead:
						"Open a separate checking account and log receipts monthly so every legitimate [[Schedule C|schedule-c]] expense stays clean and verifiable.",
				},
				{
					stakes: "Underpayment Penalties",
					mistake:
						"Spending 100% of gross 1099 payments and ignoring quarterly estimated taxes.",
					instead:
						"Hold a dedicated tax reserve and pay [[Quarterly Estimated Taxes|estimated-taxes]] by April 15, June 15, Sept 15, and Jan 15—or boost [[Form W-4|w4]] withholding.",
				},
			],
			myths: [
				{
					myth: `Clients only send a federal Form 1099-NEC above ${form1099Nec}, so side income under ${form1099Nec} is tax-free.`,
					reality:
						"Every dollar of business profit is reportable income, and [[Self-Employment Tax|self-employment-tax]] kicks in as soon as annual net side earnings reach $400—with or without a 1099 form.",
				},
				{
					myth: "Buying a $2,000 laptop as a 'business write-off' basically makes it free.",
					reality:
						"A [[Schedule C|schedule-c]] deduction saves your combined marginal + SE rate (~30%–42%), so a $2,000 purchase still costs ~$1,160–$1,400 net—only buy tools that genuinely earn revenue.",
				},
				{
					myth: "Side-hustle income gets taxed at a flat 15% rate separate from my regular salary.",
					reality:
						"Side-hustle profit stacks on top of your W-2 wages at your top federal + state bracket *plus* 15.3% [[Self-Employment Tax|self-employment-tax]], eased by the 20% [[QBI Deduction|qbi-deduction]].",
				},
			],
			faqs: [
				{
					question:
						"Can I cover side-hustle taxes through my W-2 paycheck instead of quarterly IRS payments?",
					answer:
						"Yes! Adding extra withholding on [[Form W-4|w4]] Step 4(c) counts as paid evenly all year by the IRS—eliminating [[Quarterly Estimated Taxes|estimated-taxes]] forms for modest side income.",
				},
				{
					question: "How does the 20% QBI deduction help side hustlers?",
					answer: `Below ${qbiThresh} single taxable income in ${year}, the [[QBI Deduction|qbi-deduction]] lets eligible sole proprietors deduct 20% of net business income—with a ${qbiMin} minimum for ${qbiMinActive}+ active QBI—from federal income tax (though SE tax still applies).`,
				},
				{
					question:
						"Can I contribute side-hustle profits to a retirement account?",
					answer:
						"Yes—once your side income grows, you can shelter profits inside a [[Solo 401(k)|solo-401k]] or Roth IRA, cutting current income taxes even further.",
				},
			],
			stories: [
				{
					era: "2020–2025 Gig & Creator Economy",
					title: "Why First-Time Freelancers Faced $4,000+ April Tax Bills",
					summary:
						"Millions of W-2 workers added $10,000–$20,000 in weekend consulting, tutoring, or delivery work—only to spend 100% of gross [[Form 1099|form-1099]] payouts without saving receipts or paying [[Quarterly Estimated Taxes|estimated-taxes]]. Come April, combined 15.3% [[Self-Employment Tax|self-employment-tax]], 22% federal bracket, and state taxes triggered painful lump-sum bills plus penalties.",
					takeaway:
						"Auto-sweep 25%–35% of side profit into an HYSA tax bucket and track Schedule C costs from client number one.",
				},
			],
			scenario: {
				prompt: `Stack a side hustle onto a W-2 salary under ${year} tax rules to see SE tax, Schedule C savings, QBI, and quarterly targets:`,
				primerChoiceId: "typical-gig",
				choices: [
					{
						id: "typical-gig",
						label: "W-2 ($70k) + Side Gig ($15k Gross / $3k Expenses)",
						summary:
							"$12,000 net profit after Schedule C deductions + 20% QBI relief.",
						defaults: {
							w2Salary: 70_000,
							sideRevenue: 15_000,
							sideExpenses: 3_000,
							state: defaultState,
						},
					},
					{
						id: "no-deductions",
						label: "Untracked Expenses ($70k W-2 + $15k / $0 Expenses)",
						summary:
							"Shows how forgetting $3k of valid business costs raises every tax layer.",
						defaults: {
							w2Salary: 70_000,
							sideRevenue: 15_000,
							sideExpenses: 0,
							state: defaultState,
						},
					},
					{
						id: "above-ss-cap",
						label: "High-Earner Consulting ($195k W-2 · Above SS Cap)",
						summary: `W-2 already passed ${ssCap}, so side income skips 12.4% Social Security tax.`,
						defaults: {
							w2Salary: 195_000,
							sideRevenue: 25_000,
							sideExpenses: 4_000,
							state: defaultState,
						},
					},
				],
				controls: [
					{
						id: "w2Salary",
						kind: "range",
						label: "Day-Job W-2 Salary",
						min: 0,
						max: 250_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "sideRevenue",
						kind: "range",
						label: "Gross Side-Hustle Revenue",
						min: 1_000,
						max: 80_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "sideExpenses",
						kind: "range",
						label: "Deductible Schedule C Expenses",
						min: 0,
						max: 30_000,
						step: 500,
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
						70_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const sideRevenue = getNumInput(
						inputs,
						"sideRevenue",
						15_000,
						1_000,
						MAX_RANGE_DOLLARS,
					);
					const sideExpenses = getNumInput(
						inputs,
						"sideExpenses",
						3_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const stateId = getStateInput(inputs, defaultState);

					const sim = calcSideHustleTax({
						w2Salary,
						sideRevenue,
						sideExpenses,
						stateId,
						year,
					});
					const incomeTax = sim.incrementalFedTax + sim.incrementalStateTax;
					const hitSsCap = sim.netProfit > 0 && sim.ssTax < 0.5;

					return {
						verdictTitle:
							sim.netProfit === 0
								? sim.netCashKept < 0
									? `Net operating loss of ${fmtUSD(-sim.netCashKept)} — $0 side-hustle tax owed`
									: "Break-even side hustle ($0 profit, $0 tax owed)"
								: `Keep ${fmtUSD(sim.netCashKept)} after ${fmtUSD(sim.totalSideTax)} tax (${fmtPct(sim.effectiveSideTaxRate)} of profit)`,
						verdictBody:
							sim.netProfit === 0
								? "Because business expenses match or exceed gross receipts, taxable net profit is $0 and no self-employment or income tax applies."
								: `${hitSsCap ? `Because W-2 wages already hit the ${year} ${ssCap} Social Security cap, 12.4% SS SE tax drops to $0. ` : ""}Set aside ${fmtUSD(sim.quarterlyEstimate)} per quarter (or +${fmtUSD(sim.monthlyW4Extra)}/mo on W-4 Step 4(c)); ${sim.expenseTaxSaved > 0 ? `Schedule C deductions saved ${fmtUSD(sim.expenseTaxSaved)} in tax` : "logging valid business expenses cuts SE and income taxes together"}.`,
						verdictTone:
							sim.netProfit === 0
								? "caution"
								: sim.effectiveSideTaxRate <= 0.34
									? "good"
									: "caution",
						metrics: [
							{
								label: "Net Cash Kept",
								value: fmtUSD(sim.netCashKept),
								hint: `Out of ${fmtUSD(sim.netProfit)} net profit`,
							},
							{
								label: "Quarterly Set-Aside",
								value: fmtUSD(sim.quarterlyEstimate),
								hint: `Or +${fmtUSD(sim.monthlyW4Extra)}/mo W-4`,
							},
							{
								label: "Total Side Tax",
								value: fmtUSD(sim.totalSideTax),
								hint: `${fmtPct(sim.effectiveSideTaxRate)} effective rate`,
							},
						],
						comparisonColumns: ["Your Side Hustle", "Tax Note / Impact"],
						comparison: [
							{
								label: "SE Tax (SS + Medicare)",
								primaryValue: fmtUSD(sim.seTax),
								secondaryValue: hitSsCap ? "Medicare only" : "15.3% of 92.35%",
							},
							{
								label: "Fed + State Income Tax (incl. QBI)",
								primaryValue: fmtUSD(incomeTax),
								secondaryValue:
									sim.qbiDeduction > 0
										? `QBI -${fmtUSD(sim.qbiDeduction)} base`
										: "$0 QBI deduction",
							},
							{
								label: "Net Cash Kept",
								primaryValue: fmtUSD(sim.netCashKept),
								secondaryValue:
									sim.expenseTaxSaved > 0
										? `Saved ${fmtUSD(sim.expenseTaxSaved)} tax`
										: "$0 expense savings",
								highlight: true,
							},
						],
						chartLabel: "Gross to Net Cash Waterfall",
						chart: {
							kind: "waterfall",
							title:
								"Side-Hustle Waterfall: Gross 1099 Revenue to Net Cash Kept",
							unit: "$",
							steps: [
								{
									label: "Gross Revenue",
									value: Math.round(sim.sideRevenue),
									isTotal: true,
									color: "#0284c7",
								},
								{
									label: "Schedule C Costs",
									value: -Math.round(sim.sideExpenses),
									color: "#64748b",
								},
								{
									label: "SE Tax (FICA)",
									value: -Math.round(sim.seTax),
									color: "#d97706",
								},
								{
									label: "Fed + State Tax",
									value: -Math.round(incomeTax),
									color: "#ea580c",
								},
								{
									label: "Net Cash Kept",
									value: Math.round(sim.netCashKept),
									isTotal: true,
									color: sim.netCashKept >= 0 ? "#0f766e" : "#dc2626",
								},
							],
						},
						alternateChart: {
							label: "Tax & Deduction Split",
							chart: {
								kind: "bar",
								title: "Tax Breakdown & Schedule C Savings on Your Side Income",
								unit: "$",
								items: [
									{
										label: "SE Tax (15.3% Base)",
										values: [
											{
												name: "Amount",
												value: Math.round(sim.seTax),
												color: "#d97706",
											},
										],
									},
									{
										label: "Federal Income Tax",
										values: [
											{
												name: "Amount",
												value: Math.round(sim.incrementalFedTax),
												color: "#ea580c",
											},
										],
									},
									{
										label: "State Income Tax",
										values: [
											{
												name: "Amount",
												value: Math.round(sim.incrementalStateTax),
												color: "#64748b",
											},
										],
									},
									{
										label: "Tax Saved by Expenses",
										values: [
											{
												name: "Amount",
												value: Math.round(sim.expenseTaxSaved),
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
						"If you earn $10,000 net profit from a side hustle while making $70,000 at a W-2 job, what taxes apply to that side profit?",
					options: [
						"Only your federal income tax bracket, because W-2 already covered FICA",
						"Both 15.3% self-employment tax (on 92.35% of profit) AND your marginal federal/state income tax rates",
						"A flat 10% side-gig fee",
						"Zero taxes unless revenue tops $20,000",
					],
					correctIndex: 1,
					explanation:
						"1099 profits owe both employer + employee FICA (15.3% SE tax below the wage cap) and ordinary income tax stacked above W-2 pay, eased by half-SE and 20% QBI deductions.",
				},
			],
		},
		{
			slug: "government-assistance-taxes",
			number: 13,
			stageId: "stage-3",
			title: "Government Assistance & Where Your Taxes Go",
			subtitle:
				"Where federal & payroll dollars actually go—and how the safety net cushions income shocks.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Every payday, a share of your paycheck helps fund public services and safety-net programs—like retirement benefits, healthcare coverage, unemployment pay after a layoff, and tax credits for lower-wage workers.",
						"Knowing where your tax dollars go and what public safety nets exist matters because you already pay into them every week. If you ever face a layoff or a lean income year, understanding what support exists can help you bridge the gap without draining retirement savings or taking on high-interest debt.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Your federal income and payroll withholdings pool into major national programs—including the social safety net you fund every payday—rather than sitting in one giant welfare pot. Nearly half of federal outlays (FY2025–26 CBO) fund Healthcare via Medicare and Medicaid (26%) and Social Security (22%), alongside safety-net programs, defense, and debt interest.",
						"When layoffs hit or wages drop, state [[unemployment insurance (UI)|unemployment-insurance]] temporarily replaces part of lost paychecks (note: taxable UI counts toward AGI for credit phase-outs), while refundable tax credits like the [[Earned Income Tax Credit (EITC)|eitc]] boost working households—paying out even if you owe $0 in federal income tax.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Roughly 48¢ of every federal dollar (FY2025–26 CBO) funds Healthcare & Medicare (26%) and Social Security (22%).",
						"Another ~26¢ supports safety-net programs, veterans, education, and other agencies; ~14¢ pays Net Interest—now exceeding ~12¢ for Defense.",
						"UI benefits are temporary, capped weekly by each state, and count as taxable income (affecting EITC AGI phase-outs)—making an HYSA emergency fund essential.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Lost Benefit Weeks",
					mistake:
						"Waiting weeks after a layoff to file for Unemployment Insurance—or missing weekly certifications.",
					instead:
						"[[Unemployment Insurance|unemployment-insurance]] rarely pays retroactively for delayed weeks; apply immediately after job loss and submit weekly logs on time.",
				},
				{
					stakes: "Unclaimed Refunds",
					mistake:
						"Skipping a tax return in a low-income year because wages fell below the filing threshold.",
					instead:
						"You only get back withheld paycheck taxes or refundable credits like the [[EITC|eitc]] if you file—use IRS Free File or VITA to claim cash you earned.",
				},
			],
			myths: [
				{
					myth: "Almost half of every federal tax dollar goes to cash welfare checks for people who don't work.",
					reality:
						"Over half of federal + payroll spending funds Social Security and Healthcare (Medicare/Medicaid), and major work supports like the [[EITC|eitc]] specifically reward earned wages.",
				},
				{
					myth: "Unemployment insurance replaces 100% of my salary if I ever get laid off.",
					reality:
						"[[State UI|unemployment-insurance]] usually covers ~40%–55% of prior wages up to a strict weekly state cap (often $400–$850/wk) and typically runs up to 26 weeks—never full paycheck replacement.",
				},
				{
					myth: "Unemployment benefits and refundable tax credits are never taxed or tied to work.",
					reality:
						"Unemployment checks count as taxable federal income on your return, while the [[EITC|eitc]] strictly requires earned wages from work to qualify.",
				},
			],
			faqs: [
				{
					question:
						"Do I lose Unemployment Insurance eligibility if I quit voluntarily?",
					answer:
						"In most cases yes—state UI covers workers laid off through no fault of their own, not voluntary quits or terminations for serious misconduct.",
				},
				{
					question: "Should I have taxes withheld from unemployment checks?",
					answer:
						"Electing 10% federal withholding on UI payments avoids a surprise tax bill the following April if you return to work later in the year.",
				},
				{
					question:
						"Why can a low-earning worker still qualify for the EITC with $0 federal tax owed?",
					answer:
						"The [[EITC|eitc]] is fully refundable—meaning even if your standard deduction wipes out all income tax owed, the credit pays out directly as part of your refund.",
				},
			],
			stories: [
				{
					era: "2020 COVID-19 Layoff Wave",
					title: "When 20+ Million Job Losses Tested State Unemployment Caps",
					summary:
						"In spring 2020, weekly state unemployment offices faced historic claim spikes—and workers discovered standard state UI caps (often $275–$550/week before temporary federal supplements) replaced under half of prior wages for many earners and ran dry after ~26 weeks, while also generating unexpected 1099-G tax bills the next April.",
					takeaway:
						"Treat [[unemployment insurance|unemployment-insurance]] and credits like the [[EITC|eitc]] as a partial bridge—not a substitute for your own 3–6 month HYSA reserve.",
				},
			],
			scenario: {
				prompt: `Explore where every tax dollar goes—and test how Unemployment Insurance + ${year} EITC cushion a job loss:`,
				choices: [
					{
						id: "layoff-3mo",
						label: "3-Month Layoff Cushion ($42k Base Pay)",
						summary:
							"Shows partial UI wage replacement plus potential EITC phase-in.",
						defaults: { annualIncome: 42_000, monthsOff: 3, hasChild: "no" },
					},
					{
						id: "low-wage-parent",
						label: "Working Parent Experiencing 4-Month Drop ($36k Base)",
						summary: `1-child ${year} EITC + UI replaces a much higher share of lost income.`,
						defaults: { annualIncome: 36_000, monthsOff: 4, hasChild: "yes" },
					},
				],
				controls: [
					{
						id: "annualIncome",
						kind: "range",
						label: "Normal Annual Wage",
						min: 18_000,
						max: 90_000,
						step: 2_000,
						unit: "$",
					},
					{
						id: "monthsOff",
						kind: "range",
						label: "Months Unemployed",
						min: 0,
						max: 6,
						inputMax: 12,
						step: 1,
						unit: "mo",
					},
					{
						id: "hasChild",
						kind: "select",
						label: "Qualifying Child for EITC?",
						options: [
							{
								value: "no",
								label: `No Qualifying Child (Max ${fmtUSD(eitc0.maxCredit)})`,
							},
							{
								value: "yes",
								label: `1 Qualifying Child (Max ~${fmtUSD(eitc1.maxCredit)})`,
							},
						],
					},
				],
				evaluate: (_choiceId, inputs) => {
					const annualIncome = getNumInput(
						inputs,
						"annualIncome",
						42_000,
						18_000,
						MAX_RANGE_DOLLARS,
					);
					const monthsOff = getNumInput(inputs, "monthsOff", 3, 0, 12, true);
					const hasChild = getStrInput(inputs, "hasChild", "no") === "yes";

					const net = calcSafetyNet({
						annualIncome,
						monthsUnemployed: monthsOff,
						hasChild,
						year,
					});
					const withoutAid = net.earnedIncome;

					return {
						verdictTitle:
							monthsOff === 0
								? `Full-year earner (${fmtUSD(annualIncome)}): funds the safety net via FICA & income taxes`
								: `UI + EITC cushions ${fmtPct(net.replacementPct, 0)} of normal income (${fmtUSD(net.uiBenefit + net.eitcCredit)} support)`,
						verdictBody:
							"Your payroll and income taxes pool into Social Security, healthcare, and stabilization programs. During a temporary job gap, state unemployment insurance plus refundable credits soften the drop—though an emergency fund still bridges deductibles and gaps.",
						verdictTone: monthsOff > 0 ? "caution" : "good",
						metrics: [
							{
								label: "Wages Earned",
								value: fmtUSD(net.earnedIncome),
								hint: `${12 - monthsOff} working months`,
							},
							{
								label: "Est. UI Benefit",
								value: fmtUSD(net.uiBenefit),
								hint: "Capped state weekly max",
							},
							{
								label: `${year} EITC Credit`,
								value: fmtUSD(net.eitcCredit),
								hint: hasChild
									? "1-child scale"
									: `Phases out at ${fmtUSD(eitc0.phaseoutEnd)}`,
							},
						],
						comparisonColumns: ["With UI + EITC", "No Support"],
						comparison: [
							{
								label: "Earned Wages",
								primaryValue: fmtUSD(withoutAid),
								secondaryValue: fmtUSD(withoutAid),
							},
							{
								label: "UI + EITC Cushion",
								primaryValue: fmtUSD(net.uiBenefit + net.eitcCredit),
								secondaryValue: "$0",
							},
							{
								label: "Total Annual Resources",
								primaryValue: fmtUSD(net.totalResources),
								secondaryValue: fmtUSD(withoutAid),
								highlight: true,
							},
						],
						chartLabel: "Income Cushion Comparison",
						chart: {
							kind: "bar",
							title: `Income Cushion: Normal Year vs. Unemployment + ${year} EITC`,
							unit: "$",
							stacked: true,
							items: [
								{
									label: "Normal Full-Year Wage",
									values: [
										{
											name: "Earned Wages",
											value: Math.round(annualIncome),
											color: "#0284c7",
										},
									],
								},
								{
									label: "Your Cushioned Year",
									values: [
										{
											name: "Earned Wages",
											value: Math.round(net.earnedIncome),
											color: "#0f766e",
										},
										{
											name: "UI Benefit",
											value: Math.round(net.uiBenefit),
											color: "#10b981",
										},
										{
											name: `${year} EITC Credit`,
											value: Math.round(net.eitcCredit),
											color: "#d97706",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "Where $1 of Federal Tax Goes",
							chart: {
								kind: "breakdown",
								title:
									"Where One Representative Federal + Payroll Tax Dollar Goes",
								totalLabel: "$1.00",
								unit: "%",
								items: net.taxDollarSplit.map((item, idx) => ({
									label: item.label,
									value: item.pct,
									color:
										["#0f766e", "#10b981", "#0284c7", "#64748b", "#d97706"][
											idx
										] ?? "#0f766e",
								})),
							},
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"Which two categories make up nearly half of total federal spending?",
					options: [
						"Foreign aid and national parks",
						"Healthcare (Medicare/Medicaid) and Social Security",
						"Student loan forgiveness and NASA",
						"Unemployment insurance alone",
					],
					correctIndex: 1,
					explanation:
						"Healthcare programs (26%) and Social Security (22%) together represent roughly 48 cents of every federal dollar under FY2025–26 CBO data.",
				},
			],
		},
		{
			slug: "debt-payoff-avalanche-snowball",
			number: 14,
			stageId: "stage-3",
			title: "Multi-Debt Payoff: Avalanche vs. Snowball & Investing",
			subtitle:
				"When juggling credit cards, auto loans, and student debt—which balance gets every extra dollar first?",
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
						`Most young adults carry a mix of debt rather than one loan: perhaps a 24% credit card, a 7.5% auto loan, and a ${studentRatePct} student loan. After paying required minimums on every account, choosing a payoff order comes down to mathematically optimal interest savings versus behavioral momentum: the [[Debt Avalanche|debt-avalanche]] directs all extra cash at the highest-APR balance first (minimizing total interest), while the [[Debt Snowball|debt-snowball]] attacks the smallest dollar balance first for rapid psychological wins.`,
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
						"After graduation or combining finances with a partner, capture any 100% employer 401(k) match first, then unleash Avalanche on whichever balance carries the highest APR above 8%.",
						"Roll every freed minimum payment automatically into the next debt rather than absorbing it into lifestyle spending.",
						"If motivation is your biggest hurdle and the APR gap is tiny, Snowball beats quitting—just don't ignore a 24% card for a slightly smaller 6% loan.",
					],
				},
			],
			mistakes: [
				{
					stakes: '"Paid Ahead" Trap',
					mistake:
						'Sending extra loan payments without specifying "apply to principal only."',
					instead:
						"Many servicers default to advancing next month's due date instead of shrinking balance—set extra payments to hit principal directly under [[Debt Avalanche|debt-avalanche]] or [[Debt Snowball|debt-snowball]].",
				},
				{
					stakes: "Double-Debt Rebound",
					mistake:
						"Consolidating credit cards with a loan or 0% transfer—then running the cleared cards back up.",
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
					title:
						"Why 21%–24%+ Average Credit Card APRs Changed the Debt-vs-Invest Playbook",
					summary:
						"Before 2022, average US credit card APRs hovered near 16%. By 2024–2025, Federal Reserve G.19 data showed average card APRs hitting 21.5%–23%+—nearly triple historical stock returns after taxes. Household borrowers who stopped splitting small extra payments and shifted into strict [[Debt Avalanche|debt-avalanche]] mode saved thousands in compounding finance charges.",
					takeaway:
						"Once you clear high-APR cards above 8%, your cash flow unlocks instantly—never invest spare taxable dollars while 20%+ APR debt compounds against you.",
				},
			],
			faqs: [
				{
					question:
						"When does Debt Snowball actually make sense over Debt Avalanche?",
					answer:
						"If two debts carry similar APRs (say 6.5% vs. 7.5%) or knocking out a tiny $600 medical bill immediately frees cash-flow breathing room and keeps you committed, [[Debt Snowball|debt-snowball]] works well—just avoid letting 20%+ cards sit.",
				},
				{
					question:
						"Should I pause 401(k) contributions completely until all student and auto debt is $0?",
					answer:
						"Keep contributing enough to grab 100% of your [[Employer Match|employer-match]] (an instant 100% return beats even 24% card interest), then direct post-match cash at high-APR debt.",
				},
				{
					question:
						"Where is the rough APR cutoff between paying extra debt vs. investing?",
					answer:
						"High-APR debt (>=8%–10%) is an immediate payoff priority; moderate 5%–7% debt sits in a middle zone where funding a Roth IRA / HSA often beats or ties paying down principal.",
				},
			],
			scenario: {
				prompt:
					"You have $400/mo extra above minimums across a 24% Credit Card, 7.5% Auto Loan, and 6.52% Student Loan. Pick your payoff strategy:",
				primerChoiceId: "avalanche",
				choices: [
					{
						id: "avalanche",
						label: "Debt Avalanche (Highest 24% APR First)",
						summary:
							"Attacks the 24% credit card before lower-rate loans—lowest total interest.",
						defaults: {
							cardBalance: 8_500,
							autoBalance: 5_500,
							studentBalance: 16_000,
							extraMonthly: 400,
							investReturnPct: 8,
						},
					},
					{
						id: "snowball",
						label: "Debt Snowball (Smallest $5.5k Balance First)",
						summary:
							"Pays off the 7.5% auto loan first while 24% card interest keeps accruing.",
						defaults: {
							cardBalance: 8_500,
							autoBalance: 5_500,
							studentBalance: 16_000,
							extraMonthly: 400,
							investReturnPct: 8,
						},
					},
					{
						id: "invest-extra",
						label: "Pay Minimums + Invest $400/mo @ 8%",
						summary:
							"Keeps high-APR card debt alive while trying to out-earn it in the market.",
						defaults: {
							cardBalance: 8_500,
							autoBalance: 5_500,
							studentBalance: 16_000,
							extraMonthly: 400,
							investReturnPct: 8,
						},
					},
				],
				controls: [
					{
						id: "cardBalance",
						kind: "range",
						label: "Credit Card Balance (24% APR)",
						min: 0,
						max: 20_000,
						step: 500,
						unit: "$",
					},
					{
						id: "autoBalance",
						kind: "range",
						label: "Auto Loan Balance (7.5% APR)",
						min: 0,
						max: 25_000,
						step: 500,
						unit: "$",
					},
					{
						id: "studentBalance",
						kind: "range",
						label: "Student Loan Balance (6.52% APR)",
						min: 0,
						max: 40_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "extraMonthly",
						kind: "range",
						label: "Extra Monthly Cash Above Minimums",
						min: 50,
						max: 1_200,
						step: 50,
						unit: "$",
					},
					{
						id: "investReturnPct",
						kind: "range",
						label: "Alternative Market Return",
						min: 4,
						max: 11,
						step: 0.5,
						unit: "%",
					},
				],
				evaluate: (choiceId, inputs) => {
					const cardBalance = getNumInput(
						inputs,
						"cardBalance",
						8_500,
						0,
						MAX_RANGE_DOLLARS,
					);
					const autoBalance = getNumInput(
						inputs,
						"autoBalance",
						5_500,
						0,
						MAX_RANGE_DOLLARS,
					);
					const studentBalance = getNumInput(
						inputs,
						"studentBalance",
						16_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const extraMonthly = getNumInput(
						inputs,
						"extraMonthly",
						400,
						50,
						MAX_RANGE_DOLLARS,
					);
					const investReturn =
						getNumInput(inputs, "investReturnPct", 8, 4, MAX_RANGE_PCT) / 100;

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
					const investGap =
						sim.avalancheHorizonNetWorth - sim.investHorizonNetWorth;
					const fmtPayoff = (s: {
						hitDebtFree: boolean;
						payoffMonths: number;
					}) => (s.hitDebtFree ? `${s.payoffMonths} mo` : "> 120 mo");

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
								: `With a ${fmtUSD(sim.totalBudget)}/mo total budget (${fmtUSD(sim.totalBaseMin)} minimums + ${fmtUSD(extraMonthly)} extra), Avalanche pays ${fmtUSD(sim.avalanche.totalInterest)} total interest vs. ${fmtUSD(sim.snowball.totalInterest)} for Snowball and ${fmtUSD(sim.investExtra.totalInterest)} if paying minimums while investing at ${fmtPct(investReturn)} (net worth reflects 15% LTCG on taxable investment gains).`,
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
								hint: active.hitDebtFree
									? `${(active.payoffMonths / 12).toFixed(1)} yrs`
									: "> 10 yrs",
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
								secondaryValue: fmtPayoff(
									choiceId === "avalanche" ? sim.snowball : sim.avalanche,
								),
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
									name: `Student Loan (${studentRatePct})`,
									color: "#0284c7",
									points: plottedYearly.map((p) => ({
										x: p.year,
										y: Math.round(p.studentBalance),
									})),
								},
								{
									name: "Auto Loan (7.5%)",
									color: "#d97706",
									points: plottedYearly.map((p) => ({
										x: p.year,
										y: Math.round(p.autoBalance),
									})),
								},
								{
									name: "Credit Card (24%)",
									color: "#dc2626",
									points: plottedYearly.map((p) => ({
										x: p.year,
										y: Math.round(p.cardBalance),
									})),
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
										values: [
											{
												name: "Total Interest",
												value: Math.round(sim.avalanche.totalInterest),
												color: "#0f766e",
											},
										],
									},
									{
										label: "Debt Snowball",
										values: [
											{
												name: "Total Interest",
												value: Math.round(sim.snowball.totalInterest),
												color: "#d97706",
											},
										],
									},
									{
										label: "Minimums + Invest",
										values: [
											{
												name: "Total Interest",
												value: Math.round(sim.investExtra.totalInterest),
												color: "#dc2626",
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
						"You owe $8,000 on a 24% APR credit card and $5,000 on a 6.5% student loan. Which payoff order saves the most money?",
					options: [
						"Debt Avalanche: put all extra cash toward the 24% credit card first after paying minimums",
						"Debt Snowball: put all extra cash toward the 6.5% student loan first",
						"Invest all extra cash in a 4.2% HYSA while paying minimums",
						"Split extra payments 50/50 forever",
					],
					correctIndex: 0,
					explanation:
						"Every dollar paid toward 24% APR debt saves nearly 4x the interest of a 6.5% loan—maximizing net worth and speed.",
				},
			],
		},
	];
}
