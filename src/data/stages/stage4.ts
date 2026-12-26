import {
	type BenchmarkYear,
	getBenchmarks,
	getStateSelectOptions,
	type StateId,
} from "../../finance/benchmarks.ts";
import {
	calcAmortizedLoan,
	calcHsaVsPpo,
	calcRothVsTrad,
	calcRsuVesting,
	clamp,
	fmtCompact,
	fmtPct,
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

export function getStage4Lessons(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): Lesson[] {
	const b = getBenchmarks(year);
	const k401Cap = fmtUSD(b.retirement.k401Employee);
	const iraCap = fmtUSD(b.retirement.ira);
	const rothStartK = `$${Math.round(b.retirement.rothPhaseoutSingleStart / 1_000)}k+`;
	const stateAbbr = defaultState.toUpperCase();
	const selfHsa = fmtUSD(b.hsa.selfLimit);
	const famHsa = fmtUSD(b.hsa.familyLimit);
	const selfPayrollMax = b.hsa.selfLimit - 500;
	const famPayrollMax = b.hsa.familyLimit - 1_000;
	const minDedSelf = fmtUSD(b.hsa.hdhpMinDeductibleSelf);
	const minDedFam = fmtUSD(b.hsa.hdhpMinDeductibleFamily);
	const maxOopSelf = fmtUSD(b.hsa.hdhpMaxOopSelf);
	const maxOopFam = fmtUSD(b.hsa.hdhpMaxOopFamily);
	const stateOptions = getStateSelectOptions(year);

	return [
		{
			slug: "401k-match-roth-ira",
			number: 15,
			stageId: "stage-4",
			title: "401(k), Employer Match & Roth IRA",
			subtitle:
				"Don't leave free money on the table—and learn Traditional vs. Roth tax math.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"A 401(k) is a retirement investing account through your job; an IRA is one you open yourself. Both come with special tax breaks, and many employers add free matching money when you contribute.",
						"These accounts build wealth two ways: free employer money boosts your balance right away, and tax shelters let you keep far more of your growth over decades.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Grab any employer match first, then choose Roth or Traditional based on your tax bracket. If your [[401(k) Plan|401k]] offers an [[Employer Match|employer-match]], contributing enough to get 100% of it gives you free money that can immediately double those contributions (${year} employee limit: ${k401Cap}).`,
						`Next comes tax treatment—inside your 401(k) or a personal [[Roth IRA|roth-ira]] (${iraCap} limit in ${year}). [[Traditional|traditional-retirement]] contributions skip income tax today and get taxed in retirement. Roth contributions are taxed upfront so all future growth comes out tax-free. At the same take-home cost, the winner depends on today's marginal tax rate vs. retirement's.`,
					],
					analogy: {
						title: "Taxing the Seed vs. Taxing the Harvest",
						body: "With a [[Roth IRA|roth-ira]] or Roth 401(k), the IRS takes its cut from your bag of seeds before you plant, leaving the entire harvest tax-free. With a [[Traditional|traditional-retirement]] account, you plant the full untaxed bag and share a slice at harvest—so equal tax rates leave the exact same crop.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Never skip an employer match (check both spouses' plans first if married). Free matching dollars beat paying down low-rate loans or holding idle cash.",
						"If today's combined marginal tax rate is lower than your expected retirement rate, Roth wins. If higher, Traditional (with the tax savings reinvested) wins.",
						"Employer matching usually goes in pre-tax even when your contributions are Roth. Some plans offer optional SECURE 2.0 Roth matching, which is taxed in the year added.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Lost Match Months",
					mistake:
						'Maxing out your 401(k) too early in the year when your employer lacks a "true-up" match.',
					instead: `Per-paycheck matching stops once you hit the ${year} ${k401Cap} IRS cap. Check HR's plan rules and pace contributions across all 26 paychecks to keep every dollar of [[Employer Match|employer-match]].`,
				},
				{
					stakes: "10% Penalty + Tax",
					mistake:
						"Cashing out a small 401(k) when switching jobs—or ignoring a forced sub-$7,000 rollover.",
					instead:
						"Cashing out a [[401(k)|401k]] triggers income tax plus a 10% penalty, and forced rollovers often sit in cash. Request a direct rollover into your new plan or IRA.",
				},
			],
			myths: [
				{
					myth: "I can't afford to put 5% in my 401(k) because my paycheck would drop by the full 5%.",
					reality:
						"Traditional [[401(k)|401k]] contributions come out before income tax. Putting $250/mo away in the 22% bracket lowers take-home pay by ~$195 while depositing $500 total with a full [[Employer Match|employer-match]].",
				},
				{
					myth: "Money put in a 401(k) or Roth IRA is locked away until age 59½.",
					reality:
						"With a [[Roth IRA|roth-ira]], you can withdraw your original contributions tax- and penalty-free at any age—though leaving them invested lets tax-free compounding work.",
				},
				{
					myth: "Opening a 401(k) or Roth IRA automatically invests my cash in stocks.",
					reality:
						"Depositing money is only step one. Pick an actual investment—like a low-cost [[target-date|target-date-fund]] or [[Index Fund|index-fund]]—so cash does not sit idle in a money market sweep.",
				},
			],
			faqs: [
				{
					question: "In what order should I fund a 401(k) vs. a Roth IRA?",
					answer: `First contribute enough to your [[401(k)|401k]] to grab 100% of your [[Employer Match|employer-match]]. Next consider maxing a [[Roth IRA|roth-ira]] (${iraCap} in ${year}), then come back to boost 401(k) contributions—or shelter self-employed profit in a [[Solo 401(k)|solo-401k]].`,
				},
				{
					question: "What happens to my 401(k) when I switch jobs?",
					answer:
						"Your vested balance is 100% yours. Leave it in the old plan, roll it into your new employer's 401(k), or do a direct rollover into an IRA with $0 tax.",
				},
				{
					question: "Are there income limits for a Roth IRA?",
					answer: `Yes. Above ~${rothStartK} [[modified adjusted gross income|agi]] (single in ${year}), direct [[Roth IRA|roth-ira]] contributions phase out. Workplace Roth 401(k)s have no income cap, and married couples can use a Spousal IRA if one spouse pauses paid work.`,
				},
			],
			stories: [
				{
					era: "1999–2021 Tax-Free Compounding",
					title: "How Early Low-Tax Roth Investing Built a $5 Billion Account",
					summary:
						"ProPublica reported that PayPal co-founder Peter Thiel put under $2,000 of pre-IPO shares into a [[Roth IRA|roth-ira]] in 1999 and grew it to ~$5 billion free of capital gains tax. Everyday investors buy broad index funds instead of founder stock, yet the same lesson applies: putting growth assets into Roth space early magnifies tax-free compounding.",
					takeaway:
						"Lock in tax-free Roth growth during lower-bracket years so every future dollar of compounding belongs 100% to you.",
				},
			],
			scenario: {
				prompt:
					"On a $64,000 salary with a 5% employer match, compare retirement choices over 30 years:",
				choices: [
					{
						id: "roth-match",
						label: "Contribute 5% + Grab Full Match (Roth Focus)",
						summary: "Captures $3,200/yr in free match and grows tax-free.",
						defaults: {
							salary: 64_000,
							contribPct: 5,
							matchPct: 5,
							taxType: "roth",
							retireTaxPct: 22,
						},
					},
					{
						id: "trad-match",
						label: "Contribute 5% + Grab Full Match (Traditional Pre-Tax)",
						summary:
							"Cuts today's taxable income; withdrawals taxed in retirement.",
						defaults: {
							salary: 64_000,
							contribPct: 5,
							matchPct: 5,
							taxType: "trad",
							retireTaxPct: 15,
						},
					},
					{
						id: "skip-401k",
						label: "Skip 401(k) (0% Contribution)",
						summary:
							"Biggest paycheck today, but gives up $3,200/yr in free match.",
						defaults: {
							salary: 64_000,
							contribPct: 0,
							matchPct: 5,
							taxType: "roth",
							retireTaxPct: 22,
						},
					},
				],
				controls: [
					{
						id: "salary",
						kind: "range",
						label: "Annual Gross Salary",
						min: 35_000,
						max: 160_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "contribPct",
						kind: "range",
						label: "Your Contribution %",
						min: 0,
						max: 15,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "matchPct",
						kind: "range",
						label: "Employer Match Cap %",
						min: 0,
						max: 6,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "retireTaxPct",
						kind: "range",
						label: "Expected Tax Rate in Retirement",
						min: 10,
						max: 32,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "taxType",
						kind: "select",
						label: "Tax Bucket for Your Contribution",
						options: [
							{ value: "roth", label: "Roth (Taxed Now, Tax-Free Later)" },
							{
								value: "trad",
								label: "Traditional (Pre-Tax Now, Taxed Later)",
							},
						],
					},
				],
				evaluate: (_choiceId, inputs) => {
					const salary = getNumInput(
						inputs,
						"salary",
						64_000,
						35_000,
						MAX_RANGE_DOLLARS,
					);
					const contribPct = getNumInput(inputs, "contribPct", 5, 0, 100);
					const matchPct = getNumInput(inputs, "matchPct", 5, 0, 100);
					const retireTax =
						getNumInput(inputs, "retireTaxPct", 22, 10, 100) / 100;
					const taxType = getStrInput(inputs, "taxType", "roth");

					const plan = calcRothVsTrad({
						grossAnnual: salary,
						contribPct,
						matchPct,
						retireTaxRate: retireTax,
						stateId: defaultState,
						year,
					});
					const isRoth = taxType === "roth";
					const afterTaxNestEgg = isRoth
						? plan.rothAfterTax
						: plan.tradAfterTax;
					const oppositeAfterTax = isRoth
						? plan.tradAfterTax
						: plan.rothAfterTax;
					const oppositeLabel = isRoth
						? "Traditional (After Tax)"
						: "Roth (After Tax)";
					const fullMatchAfterTax = isRoth
						? plan.fullMatchRothAfterTax
						: plan.fullMatchTradAfterTax;
					const paycheckDropAnnual = isRoth
						? plan.employeeAnnual
						: Math.max(0, plan.employeeAnnual - plan.taxSavedNow);
					const equalBudgetNote =
						plan.taxableReinvested > 0
							? ` (${fmtUSD(plan.taxableReinvested)}/yr overflows the ${k401Cap} 401(k) cap into taxable brokerage at 15% LTCG on gains)`
							: "";
					const missedMatch = Math.max(
						0,
						plan.fullMatchAnnual - plan.matchAnnual,
					);
					const bucketDiff = plan.rothAfterTax - plan.tradAfterTax;
					const isTie = Math.abs(bucketDiff) < 0.5;
					const betterBucket = bucketDiff >= 0 ? "Roth" : "Traditional";

					return {
						verdictTitle:
							contribPct === 0
								? plan.fullMatchAnnual >= 0.5
									? `0% contribution gives up ${fmtUSD(plan.fullMatchAnnual)}/yr in free match`
									: "0% contribution builds $0 in your 401(k)"
								: isTie
									? `${fmtCompact(afterTaxNestEgg)} after-tax 30-yr nest egg (Roth & Traditional tie)`
									: `${fmtCompact(afterTaxNestEgg)} after-tax 30-yr nest egg (${betterBucket} leads by ${fmtCompact(Math.abs(bucketDiff))})`,
						verdictBody:
							missedMatch >= 0.5
								? `You are leaving ${fmtUSD(missedMatch)}/yr in free matching money behind. Raising contributions to ${matchPct}% captures every dollar.`
								: contribPct === 0
									? "Even with a 0% match, starting a 401(k) or Roth IRA early unlocks decades of tax-sheltered compounding."
									: `At equal take-home cost (${fmtUSD(plan.employeeAnnual)}/yr; Traditional reinvests ${fmtUSD(plan.taxSavedNow)}/yr in upfront tax savings${equalBudgetNote}), today's ${fmtPct(plan.marginalCombinedNow, 1)} blended marginal rate (${fmtPct(plan.effectiveFedSavedRate, 1)} fed + ${fmtPct(plan.effectiveStateSavedRate, 1)} ${stateAbbr}) vs. ${fmtPct(retireTax, 0)} in retirement ${isTie ? "ties Roth and Traditional" : `favors ${betterBucket}`}.`,
						verdictTone:
							missedMatch < 0.5 && contribPct > 0
								? "good"
								: contribPct === 0
									? "warn"
									: "caution",
						metrics: [
							{
								label: "Free Employer Match / Yr",
								value: fmtUSD(plan.matchAnnual),
								hint: `Max available: ${fmtUSD(plan.fullMatchAnnual)}/yr`,
							},
							{
								label: "Monthly Paycheck Impact",
								value: fmtUSD(-plan.employeeAnnual / 12),
								hint: isRoth
									? "After-tax Roth budget"
									: `-${fmtUSD(paycheckDropAnnual / 12)} take-home + ${fmtUSD(plan.taxSavedNow / 12)} tax break reinvested`,
							},
							{
								label: "30-Yr After-Tax Value",
								value: fmtCompact(afterTaxNestEgg),
								hint: `Opposite bucket: ${fmtCompact(oppositeAfterTax)}`,
							},
						],
						comparisonColumns: ["Your Plan", "Comparison / Benchmark"],
						comparison: [
							{
								label: "Annual Invested (You + Match)",
								primaryValue: fmtUSD(plan.employeeAnnual + plan.matchAnnual),
								secondaryValue: fmtUSD(plan.fullMatchAnnual * 2),
							},
							{
								label: `Your Bucket vs ${oppositeLabel}`,
								primaryValue: fmtUSD(afterTaxNestEgg),
								secondaryValue: fmtUSD(oppositeAfterTax),
							},
							{
								label: "After-Tax Spendable (vs Full Match)",
								primaryValue: fmtUSD(afterTaxNestEgg),
								secondaryValue: fmtUSD(fullMatchAfterTax),
								highlight: true,
							},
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
									values: [
										{
											name: "After-Tax Wealth",
											value: Math.round(afterTaxNestEgg),
											color: contribPct === 0 ? "#dc2626" : "#0f766e",
										},
									],
								},
								{
									label: oppositeLabel,
									values: [
										{
											name: "After-Tax Wealth",
											value: Math.round(oppositeAfterTax),
											color: "#0284c7",
										},
									],
								},
								{
									label: `Full Match (${isRoth ? "Roth" : "Trad"})`,
									values: [
										{
											name: "After-Tax Wealth",
											value: Math.round(fullMatchAfterTax),
											color: "#10b981",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "30-Yr Growth Trajectory",
							chart: {
								kind: "line",
								title:
									"30-Year After-Tax Trajectory (Roth vs. Traditional + Reinvested Tax Break)",
								xLabel: "Year",
								yFormat: "$",
								highlightSpread: true,
								series: [
									{
										name: "Roth (After Tax)",
										color: "#0f766e",
										points: plan.series.map((p) => ({
											x: p.year,
											y: Math.round(p.rothAfterTax),
										})),
									},
									{
										name: "Traditional + Tax Break",
										color: "#0284c7",
										points: plan.series.map((p) => ({
											x: p.year,
											y: Math.round(p.tradAfterTax),
										})),
									},
									{
										name: "Full Match Benchmark",
										color: "#10b981",
										points: plan.series.map((p) => ({
											x: p.year,
											y: Math.round(
												isRoth
													? p.fullMatchRothAfterTax
													: p.fullMatchTradAfterTax,
											),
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
						"When does a Roth IRA or Roth 401(k) beat a Traditional pre-tax account on taxes?",
					options: [
						"When your tax rate in retirement is expected to be higher than your current tax bracket",
						"Only when you withdraw money before age 30",
						"Whenever your employer offers zero match",
						"Roth accounts avoid FICA payroll taxes",
					],
					correctIndex: 0,
					explanation:
						"Paying a low 12%–22% tax rate now lets decades of compounding come out 100% tax-free in a higher future bracket.",
				},
			],
		},
		{
			slug: "health-insurance-hsa",
			number: 16,
			stageId: "stage-4",
			title: "Health Insurance & The HSA Triple Tax Advantage",
			subtitle:
				"Why a higher deductible paired with an HSA often beats a pricier PPO—and doubles as a retirement account.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Health insurance shields you from huge medical bills: you pay a fixed monthly premium and share care costs up to a yearly cap. Certain lower-premium plans unlock a Health Savings Account (HSA)—a personal account you own forever and can invest.",
						"The plan with the lowest doctor co-pay is not always the cheapest overall. When an HSA fits your health needs, it skips taxes going in, while growing, and coming out for medical bills.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Compare total yearly cost, not just deductibles, because guaranteed monthly [[premiums|insurance-premium]] often dominate your spending. A [[High-Deductible Health Plan (HDHP)|hdhp]] charges much lower premiums, caps bad years at your [[Out-of-Pocket Maximum|out-of-pocket-max]] (${maxOopSelf} self max in ${year}), and unlocks a [[Health Savings Account (HSA)|hsa]].`,
						`In ${year}, you and your employer can put up to ${selfHsa} self (${famHsa} family) into an HSA. Payroll HSA dollars skip federal tax, state tax (in nearly every state), and 7.65% FICA, grow tax-free, and exit tax-free for medical care—making it the only triple-tax-free account.`,
					],
					analogy: {
						title: "A Club Fee With a Spending Floor and a Fireproof Ceiling",
						body: "Your monthly [[premium|insurance-premium]] is the club fee just to stay covered, your deductible is the floor you pay first, and coinsurance splits bills after that. Above it all sits your [[Out-of-Pocket Maximum|out-of-pocket-max]]—a fireproof ceiling where insurance pays 100% of covered in-network care.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Compare worst-case yearly cost (annual premiums + OOP max − employer HSA seed − tax savings). Use your 30-day marriage or birth window to compare spouse plans, or deduct ACA HDHP premiums above the line if self-employed.",
						"If cash flow allows, invest your HSA in index funds and save receipts digitally. There is no deadline to reimburse yourself.",
						"Unlike an [[FSA|fsa]], HSA money never expires at year-end. After age 65, non-medical withdrawals simply pay ordinary income tax like a [[Traditional IRA|traditional-retirement]].",
					],
				},
			],
			mistakes: [
				{
					stakes: "6% Excess Tax Penalty",
					mistake:
						"Enrolling in a general-purpose Healthcare FSA (even through a spouse) in an HSA year.",
					instead:
						"A standard medical [[FSA|fsa]] disqualifies [[HSA|hsa]] contributions all year. Pair an [[HDHP|hdhp]] only with a Limited-Purpose FSA (dental/vision).",
				},
				{
					stakes: "0.1% Idle Cash Trap",
					mistake:
						"Leaving HSA deposits uninvested in cash—or missing CA/NJ state tax rules.",
					instead:
						"Invest HSA balances above your custodian's cash minimum in low-cost index funds, and track state tax basis if you live in California or New Jersey.",
				},
			],
			myths: [
				{
					myth: "A low-deductible PPO always costs less once you need real medical care.",
					reality:
						"With ~$2,400/yr in lower premiums, a $500 employer seed, and payroll tax savings, an [[HDHP|hdhp]] + [[HSA|hsa]] often costs less even in a $6,000 hospital year.",
				},
				{
					myth: "Unspent HSA money disappears at the end of December.",
					reality:
						"That 'use-it-or-lose-it' rule applies to [[FSAs|fsa]], never an [[HSA|hsa]]. Unused HSA dollars roll over forever and can be invested.",
				},
				{
					myth: "You must submit medical receipts in the same year you paid the bill.",
					reality:
						"IRS rules let you pay today's care out of checking, let your [[HSA|hsa]] compound tax-free for decades, and reimburse yourself tax-free later with saved receipts.",
				},
			],
			faqs: [
				{
					question: `What makes a health plan HSA-eligible in ${year}?`,
					answer: `Under ${b.hsa.revProc}, an [[HDHP|hdhp]] must have at least a ${minDedSelf} self deductible (${minDedFam} family) and cap annual out-of-pocket costs at ${maxOopSelf} self (${maxOopFam} family). Starting in 2026, ACA Marketplace Bronze and Catastrophic plans also qualify.`,
				},
				{
					question: `Does the ${selfHsa} IRS limit include my employer's contribution?`,
					answer: `Yes. Your contributions plus any employer seed together cannot top ${selfHsa} for self-only coverage (or ${famHsa} for family coverage) in ${year}.`,
				},
				{
					question:
						"Should I pick an HDHP if I expect frequent doctor visits and have thin cash savings?",
					answer:
						"Not necessarily. If you cannot cover the deductible or [[Out-of-Pocket Maximum|out-of-pocket-max]] in cash yet, a PPO smooths bills until your emergency fund catches up.",
				},
			],
			stories: [
				{
					era: `2004–${year} · Stealth Retirement Account`,
					title:
						"How Investing HSA Dollars Turned Medical Accounts Into Six-Figure 'Stealth IRAs'",
					summary: `Created in 2003, the [[HSA|hsa]] became a favorite retirement tool once savers realized receipts never expire. Paying routine care out of checking while investing max HSA deposits in index funds—including couples scaling up to the ${famHsa} family cap in ${year}—let savers compound balances free of federal, FICA, and withdrawal taxes.`,
					takeaway:
						"Once your emergency fund covers the deductible, invest your HSA for long-term growth and archive receipts for tax-free reimbursement later.",
				},
			],
			scenario: {
				prompt: `Compare an HDHP + HSA (${selfHsa} self / ${famHsa} family in ${year}) against a lower-deductible PPO:`,
				primerChoiceId: "hdhp-healthy",
				choices: [
					{
						id: "hdhp-healthy",
						label: "Self HDHP + Max HSA (Typical $750 Care Yr)",
						summary: `Lower premiums + full ${selfHsa} IRS HSA limit invested tax-free.`,
						defaults: {
							coverage: "self",
							grossIncome: 75_000,
							expectedMedical: 750,
							hsaContrib: selfPayrollMax,
							state: defaultState,
						},
					},
					{
						id: "hdhp-surgery",
						label: "Self HDHP + Max HSA (Heavy $6,000 Care Yr)",
						summary:
							"Tests whether premium savings + HSA tax break still hold in a surgery year.",
						defaults: {
							coverage: "self",
							grossIncome: 75_000,
							expectedMedical: 6_000,
							hsaContrib: selfPayrollMax,
							state: defaultState,
						},
					},
					{
						id: "family-hdhp",
						label: `Family HDHP + Max ${famHsa} HSA (Couple / Family)`,
						summary: `Models ${year} family coverage ($1,000 seed + ${fmtUSD(famPayrollMax)} payroll HSA).`,
						defaults: {
							coverage: "family",
							grossIncome: 145_000,
							expectedMedical: 2_500,
							hsaContrib: famPayrollMax,
							state: defaultState,
						},
					},
					{
						id: "ppo-compare",
						label: "Traditional Low-Deductible PPO ($0 HSA)",
						summary:
							"Higher monthly premiums for predictable low co-pays and no HSA access.",
						defaults: {
							coverage: "self",
							grossIncome: 75_000,
							expectedMedical: 750,
							hsaContrib: 0,
							state: defaultState,
						},
					},
				],
				controls: [
					{
						id: "coverage",
						kind: "select",
						label: "Coverage Tier",
						options: [
							{ value: "self", label: `Self-Only (${year} Limit ${selfHsa})` },
							{
								value: "family",
								label: `Family / Couple (${year} Limit ${famHsa})`,
							},
						],
					},
					{
						id: "grossIncome",
						kind: "range",
						label: "Annual Gross Income",
						min: 40_000,
						max: 240_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "expectedMedical",
						kind: "range",
						label: "Annual Covered Medical Bills",
						min: 0,
						max: 14_000,
						step: 250,
						unit: "$",
					},
					{
						id: "hsaContrib",
						kind: "range",
						label: "Your HSA Contribution (incl. seed up to IRS cap)",
						min: 0,
						max: famPayrollMax,
						step: 50,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "Work State",
						options: stateOptions,
					},
				],
				evaluate: (choiceId, inputs) => {
					const coverage =
						getStrInput(inputs, "coverage", "self") === "family"
							? "family"
							: "self";
					const grossIncome = getNumInput(
						inputs,
						"grossIncome",
						75_000,
						40_000,
						MAX_RANGE_DOLLARS,
					);
					const expectedMedical = getNumInput(
						inputs,
						"expectedMedical",
						750,
						0,
						MAX_RANGE_DOLLARS,
					);
					const hsaContrib = getNumInput(
						inputs,
						"hsaContrib",
						selfPayrollMax,
						0,
						MAX_RANGE_DOLLARS,
					);
					const stateId = getStateInput(inputs, defaultState);

					const sim = calcHsaVsPpo({
						grossIncome,
						expectedMedical,
						hsaEmployeeContrib: hsaContrib,
						stateId,
						coverage,
						year,
					});
					const isPpoChoice = choiceId === "ppo-compare";
					const winnerLabel =
						sim.annualSavingsVsPpo >= 0 ? "HDHP + HSA wins" : "PPO wins";
					const hsaTotalOffset =
						sim.employerSeed -
						sim.caSeedTax +
						sim.hsaTaxSaved +
						sim.hdhpPremTaxSaved;
					const hsaWealthLead = sim.hsa20YrBalance - sim.taxable20YrAfterTax;

					return {
						verdictTitle: isPpoChoice
							? `PPO net cost is ${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)} on HDHP+HSA`
							: `${winnerLabel} Year 1 by ${fmtUSD(Math.abs(sim.annualSavingsVsPpo))} (${coverage === "family" ? "Family" : "Self"})`,
						verdictBody:
							sim.annualSavingsVsPpo >= 0
								? `With Section 125 pre-tax premiums on both plans, a ${fmtUSD(sim.employerSeed)} seed${sim.caSeedTax > 0 ? ` (less ${fmtUSD(sim.caSeedTax)} CA seed tax)` : ""}, and ${fmtUSD(sim.hsaTaxSaved)} in HSA ${stateId === "ca" ? "federal + FICA tax savings (CA taxes HSA contributions and growth; " : "payroll tax savings ("}${fmtUSD(sim.irsLimit)} HSA cap), HDHP+HSA nets ${fmtUSD(sim.hdhpNetCost)} vs. ${fmtUSD(sim.ppoNetCost)} on the PPO—while building ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`
								: `With Section 125 pre-tax premiums and ${fmtUSD(expectedMedical)} in bills, the PPO beats HDHP+HSA by ${fmtUSD(-sim.annualSavingsVsPpo)} in Year-1 cost (${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)}). Investing ${fmtUSD(sim.totalHsaContrib)}/yr in the HSA still grows to ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`,
						verdictTone:
							(!isPpoChoice && sim.annualSavingsVsPpo >= 0) ||
							(isPpoChoice && sim.annualSavingsVsPpo < 0)
								? "good"
								: "caution",
						metrics: [
							{
								label: "HDHP + HSA 1-Yr Net",
								value: fmtUSD(sim.hdhpNetCost),
								hint: `${fmtUSD(sim.hdhpOop)} OOP + ${fmtUSD(sim.hdhpPremium)} prem.`,
							},
							{
								label: "PPO 1-Yr Net Cost",
								value: fmtUSD(sim.ppoNetCost),
								hint: `${fmtUSD(sim.ppoOop)} OOP + ${fmtUSD(sim.ppoPremium)} prem.`,
							},
							{
								label: "20-Yr Tax-Free HSA",
								value: fmtCompact(sim.hsa20YrBalance),
								hint: `+${fmtUSD(hsaWealthLead)} vs taxable`,
							},
						],
						comparisonColumns: ["HDHP + HSA", "Low-Deductible PPO"],
						comparison: [
							{
								label: "Annual Premiums",
								primaryValue: fmtUSD(sim.hdhpPremium),
								secondaryValue: fmtUSD(sim.ppoPremium),
							},
							{
								label: "Out-of-Pocket Care",
								primaryValue: fmtUSD(sim.hdhpOop),
								secondaryValue: fmtUSD(sim.ppoOop),
							},
							{
								label: "Seed + Sec. 125 / HSA Tax Break",
								primaryValue: fmtUSD(-hsaTotalOffset),
								secondaryValue: fmtUSD(-sim.ppoPremTaxSaved),
							},
							{
								label: "Total 1-Yr Net Health Cost",
								primaryValue: fmtUSD(sim.hdhpNetCost),
								secondaryValue: fmtUSD(sim.ppoNetCost),
								highlight: true,
							},
						],
						chartLabel: "1-Yr Net Cost Comparison",
						chart: {
							kind: "bar",
							title:
								"1-Year Net Healthcare Cost (Premiums + Care − Seed − Tax Break)",
							unit: "$",
							items: [
								{
									label: "HDHP + HSA",
									values: [
										{
											name: "1-Yr Net Cost",
											value: Math.round(sim.hdhpNetCost),
											color: "#0f766e",
										},
									],
								},
								{
									label: "Low-Deductible PPO",
									values: [
										{
											name: "1-Yr Net Cost",
											value: Math.max(0, Math.round(sim.ppoNetCost)),
											color: "#d97706",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "20-Yr HSA vs. Taxable Growth",
							chart: {
								kind: "line",
								title:
									"20-Year Invested HSA vs. Taxable Brokerage (Equal Paycheck Cost)",
								xLabel: "Years",
								yFormat: "$",
								highlightSpread: true,
								series: [
									{
										name: "Tax-Free HSA",
										color: "#0f766e",
										points: sim.series.map((p) => ({
											x: p.year,
											y: Math.round(p.hsaBalance),
										})),
									},
									{
										name: "Taxable Brokerage",
										color: "#d97706",
										points: sim.series.map((p) => ({
											x: p.year,
											y: Math.round(p.taxableAfterTax),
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
						"What are the three distinct tax advantages of contributing to an HSA through payroll?",
					options: [
						"Tax-free contributions (federal, state, and FICA), tax-free investment growth, and tax-free qualified medical withdrawals",
						"Lower auto insurance rates, zero state sales tax, and penalty-free home purchases",
						"A 100% federal tax credit, unlimited contribution limits, and 2-year rollover expiry",
						"Exemptions from Social Security benefits later in retirement",
					],
					correctIndex: 0,
					explanation:
						"Payroll HSA dollars skip income and FICA taxes going in, compound tax-free, and exit tax-free for medical expenses.",
				},
			],
		},
		{
			slug: "equity-comp-rsus-options",
			number: 17,
			stageId: "stage-4",
			title: "Equity Comp: RSUs, Stock Options & Concentration",
			subtitle:
				"Why RSUs are taxed like a cash bonus at vest—and why selling immediately avoids April surprises and single-stock risk.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Some employers pay part of your compensation in company stock. RSUs (Restricted Stock Units) become yours on a schedule as you stay at the job; stock options give you the right to buy shares later at a set price.",
						"Equity pay brings two risks: payroll often withholds too little tax, and holding company shares ties both your paycheck and your savings to one company's fate.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Each [[Restricted Stock Unit (RSU)|rsu]] slice on your [[Vesting Schedule|vesting-schedule]] is taxed as regular W-2 wages on vest day. Your cost basis resets to that day's stock price, so selling right away owes ~$0 extra capital gains tax.",
						"Watch the withholding gap: payroll usually withholds a flat 22% federal supplemental rate (up to $1M). If salary + RSUs put you in the 24%, 32%, or 35% bracket, you owe the rest in April—and holding the shares stacks [[Concentration Risk|concentration-risk]] right on top of your job.",
					],
					analogy: {
						title: "A Cash Bonus That Auto-Buys Your Employer's Stock",
						body: "The IRS treats an [[RSU|rsu]] vest like handing you a cash bonus and immediately spending every dollar on company shares. Holding those shares is the exact same bet as taking cash and choosing to invest 100% of it back into your own employer.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Ask: 'If my employer handed me $40,000 cash today, would I spend 100% buying company stock?' If not, sell RSUs at vest and diversify.",
						"Above the 22% bracket, set aside the April tax gap (your marginal rate minus 22%) in an HYSA or pay quarterly estimated taxes.",
						"[[Stock options (ISOs/NSOs)|stock-options]] require cash to exercise and carry ordinary tax or AMT risk. Model worst-case illiquidity before exercising.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Double Taxation",
					mistake:
						"Paying tax twice on sold RSUs because your broker's Form 1099-B shows a $0 cost basis.",
					instead:
						"Your W-2 already taxed the [[RSU|rsu]] vest. Pull the supplemental equity statement and report the adjusted [[Cost Basis|cost-basis]] on Form 8949.",
				},
				{
					stakes: "Expired Election / Options",
					mistake:
						"Missing the 30-day 83(b) window on early-exercised options—or a 90-day post-departure clock.",
					instead:
						"IRS 83(b) deadlines for early-exercised [[Stock Options|stock-options]] cannot be extended. Check your plan's post-termination exercise window before resigning.",
				},
			],
			myths: [
				{
					myth: "Holding newly vested RSUs for a year saves me from ordinary income tax.",
					reality:
						"False. Ordinary W-2 tax and FICA lock in the day [[RSUs|rsu]] vest. Holding only exposes you to single-stock swings after vest.",
				},
				{
					myth: "My employer already withheld taxes on my RSU vest, so I won't owe more in April.",
					reality:
						"Default 22% flat federal withholding falls short in the 24%–37% brackets, often causing a $2,000–$10,000+ April bill unless you reserve cash or adjust your W-4.",
				},
				{
					myth: "Holding my company's stock is safe because I know the business from the inside.",
					reality:
						"That is classic [[Concentration Risk|concentration-risk]]. When an industry downturn hits, layoffs and a 50% stock drop often arrive in the exact same quarter.",
				},
			],
			faqs: [
				{
					question: "If I sell RSUs the day they vest, do I pay double taxes?",
					answer:
						"No. Your cost basis equals the vest-day price you already paid W-2 tax on, so selling right away creates roughly $0 capital gain or loss.",
				},
				{
					question:
						"How does a 4-year vesting schedule with a 1-year cliff work?",
					answer:
						"On a standard 4-year [[Vesting Schedule|vesting-schedule]], 0% vests in months 1–11, 25% vests at month 12 (the cliff), and the remaining 75% vests quarterly or monthly across years 2–4.",
				},
				{
					question:
						"What if I want to keep a small stake in my company's stock?",
					answer:
						"Cap your bet: sell 90%–95% of vested [[RSUs|rsu]] into broad index funds and keep company stock under 5%–10% of your total portfolio.",
				},
			],
			stories: [
				{
					era: "2001 Enron & 2022–2023 Tech Layoffs",
					title:
						"When Both Your Paycheck and Vested Company Stock Crash Together",
					summary:
						"In 2001, Enron workers watched company-stock retirement accounts hit $0 the same week layoffs landed. In 2022–2023, major tech stocks fell 50%–75% alongside layoffs—leaving employees who held [[RSUs|rsu]] facing job loss and large April tax bills based on higher vest-day prices.",
					takeaway:
						"Sell RSUs at vest into broad index funds and set aside any tax gap above 22% withholding right away.",
				},
			],
			scenario: {
				prompt:
					"You have RSUs vesting on top of your base salary. See your April tax withholding gap and 3-year outcomes:",
				primerChoiceId: "hold-employer",
				choices: [
					{
						id: "sell-diversify",
						label: "Sell at Vest & Diversify into Index Fund",
						summary:
							"Covers taxes cleanly and compounds at broad-market returns (~7.5%/yr).",
						defaults: {
							baseSalary: 135_000,
							vestingValue: 40_000,
							state: defaultState,
						},
					},
					{
						id: "hold-employer",
						label: "Hold 100% in Employer Stock (High Earner)",
						summary:
							"Faces a larger 22%-vs-32% April tax gap plus single-stock volatility.",
						defaults: {
							baseSalary: 185_000,
							vestingValue: 60_000,
							state: defaultState,
						},
					},
				],
				controls: [
					{
						id: "baseSalary",
						kind: "range",
						label: "Annual Base Salary",
						min: 70_000,
						max: 250_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "vestingValue",
						kind: "range",
						label: "Gross RSU Vesting Value",
						min: 10_000,
						max: 160_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "Tax State",
						options: stateOptions,
					},
				],
				evaluate: (choiceId, inputs) => {
					const baseSalary = getNumInput(
						inputs,
						"baseSalary",
						135_000,
						70_000,
						MAX_RANGE_DOLLARS,
					);
					const vestingValue = getNumInput(
						inputs,
						"vestingValue",
						40_000,
						10_000,
						MAX_RANGE_DOLLARS,
					);
					const stateId = getStateInput(inputs, defaultState);

					const sim = calcRsuVesting({
						baseSalary,
						vestingValue,
						stateId,
						year,
					});
					const hasAprilGap = sim.aprilFedGap > 50;

					return {
						verdictTitle: hasAprilGap
							? `${fmtUSD(sim.netAfterTax)} net kept—reserve ${fmtUSD(sim.aprilFedGap)} extra for April taxes`
							: `${fmtUSD(sim.netAfterTax)} net value after ${fmtPct(sim.effectiveVestTaxRate)} combined vest tax`,
						verdictBody:
							choiceId === "sell-diversify"
								? `Selling immediately locks in ${fmtUSD(sim.netAfterTax)} after-tax (growing to ~${fmtUSD(sim.diversified3Yr)} in 3 yrs at 7.5%) with zero employer crash exposure.${hasAprilGap ? ` Keep ${fmtUSD(sim.aprilFedGap)} in cash since 22% withholding trails your actual federal bracket.` : ""}`
								: `Holding concentrated employer stock leaves ${fmtUSD(sim.netAfterTax)} exposed: a -50% downturn cuts it to ${fmtUSD(sim.heldCrash3Yr)} while your career is at risk too.${hasAprilGap ? ` Plus, April taxes still owe ${fmtUSD(sim.aprilFedGap)} above 22% withholding.` : ""}`,
						verdictTone:
							hasAprilGap || choiceId === "hold-employer" ? "caution" : "good",
						metrics: [
							{
								label: "Net After-Tax Value",
								value: fmtUSD(sim.netAfterTax),
								hint: `${fmtPct(sim.effectiveVestTaxRate)} total vest tax`,
							},
							{
								label:
									sim.aprilFedGap >= 0
										? "April Fed Tax Gap"
										: "Fed Over-Withheld",
								value: fmtUSD(Math.abs(sim.aprilFedGap)),
								hint:
									sim.aprilFedGap >= 0
										? "Actual marginal vs. 22%"
										: "Refunded on Form 1040",
							},
							{
								label: "3-Yr Diversified Index",
								value: fmtUSD(sim.diversified3Yr),
								hint: `vs ${fmtUSD(sim.heldCrash3Yr)} in -50% crash`,
							},
						],
						comparisonColumns: ["Sell & Diversify", "Hold / Crash Risk"],
						comparison: [
							{
								label: "Gross Vesting Value",
								primaryValue: fmtUSD(sim.vestingValue),
								secondaryValue: fmtUSD(sim.vestingValue),
							},
							{
								label: "Total Vest Taxes (Fed + State + FICA)",
								primaryValue: fmtUSD(sim.totalTax),
								secondaryValue: fmtUSD(sim.totalTax),
							},
							{
								label: "3-Yr Value: Diversified vs. -50% Crash",
								primaryValue: fmtUSD(sim.diversified3Yr),
								secondaryValue: fmtUSD(sim.heldCrash3Yr),
								highlight: true,
							},
						],
						chartLabel: "3-Yr Scenario Regimes",
						chart: {
							kind: "bar",
							title: "3-Year After-Tax Portfolio Outcome Across Regimes",
							unit: "$",
							items: [
								{
									label: "Diversified Index (7.5%/yr)",
									values: [
										{
											name: "3-Yr Value",
											value: Math.round(sim.diversified3Yr),
											color: "#0f766e",
										},
									],
								},
								{
									label: "2022-Style Tech Crash (-50%)",
									values: [
										{
											name: "3-Yr Value",
											value: Math.round(sim.heldCrash3Yr),
											color: "#dc2626",
										},
									],
								},
								{
									label: "Held Stock: Flat (0%)",
									values: [
										{
											name: "3-Yr Value",
											value: Math.round(sim.heldFlat3Yr),
											color: "#64748b",
										},
									],
								},
								{
									label: "Held Stock: +80% Rally",
									values: [
										{
											name: "3-Yr Value",
											value: Math.round(sim.heldRally3Yr),
											color: "#10b981",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "Vesting Tax Waterfall",
							chart: {
								kind: "waterfall",
								title: "RSU Vesting Waterfall: Grant Value to Net Cash Kept",
								unit: "$",
								steps: [
									{
										label: "Gross Vest",
										value: Math.round(sim.vestingValue),
										isTotal: true,
										color: "#0284c7",
									},
									{
										label: "22% Fed Withheld",
										value: -Math.round(sim.withheldFed),
										color: "#d97706",
									},
									...(Math.round(sim.aprilFedGap) > 0
										? [
												{
													label: "April Fed Gap",
													value: -Math.round(sim.aprilFedGap),
													color: "#dc2626",
												},
											]
										: Math.round(sim.aprilFedGap) < 0
											? [
													{
														label: "April Fed Refund",
														value: Math.round(-sim.aprilFedGap),
														color: "#10b981",
													},
												]
											: []),
									{
										label: "State + FICA",
										value: -Math.round(sim.actualStateTax + sim.actualFicaTax),
										color: "#64748b",
									},
									{
										label: "Net Cash Kept",
										value: Math.round(sim.netAfterTax),
										isTotal: true,
										color: "#0f766e",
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
						"When $50,000 of RSUs vest for someone in the 32% federal marginal bracket, what typically creates a surprise April tax bill?",
					options: [
						"RSUs get taxed twice—once as wages and once as property",
						"Employers usually withhold a flat 22% federal rate, leaving a 10% ($5,000) federal gap to settle in April",
						"RSUs are taxed at 50% automatically",
						"Capital gains apply retroactively from the hire date",
					],
					correctIndex: 1,
					explanation:
						"Standard 22% supplemental withholding falls short whenever your combined income puts you in the 24%–37% brackets.",
				},
			],
		},
		{
			slug: "cars-lease-vs-buy",
			number: 18,
			stageId: "stage-4",
			title: "Cars: Leasing vs. Buying & Loan Terms",
			subtitle:
				"The 6-year net cost difference between leasing, 72-month loans, and buying used.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Leasing is a long-term rental: you pay to drive a new car for a few years, then hand it back. Buying with a loan costs more monthly, but once it is paid off, you own the car and the payments stop.",
						"Cars lose value fast and easily lock up hundreds a month. Comparing the full multi-year cost of leasing vs. buying can save $10,000 or more.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Compare 6-year net cost, not monthly payments. Dealers stretch loans to 72 or 84 months—or pitch an [[Auto Lease|auto-lease]]—to lower monthly bills while hiding total cost. Back-to-back leases leave $0 equity after six years, and new cars take their steepest [[Depreciation|depreciation]] drop in years 1–3.",
						"Buying a reliable 3-to-4-year-old used car on a 36- or 48-month loan lets the first owner absorb that initial drop and leaves you payment-free with a valuable car after year 4.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Compare cars by 6-year net cost: down payment + all payments minus estimated resale value.",
						"Keep auto loans to 36–48 months so you never end up [[upside down|negative-equity]], owing more than the car is worth.",
						"Once your loan ends, keep putting half that old payment into an HYSA so your next car is paid mostly in cash.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Hidden Add-On Padding",
					mistake:
						'Negotiating by "monthly payment" at the dealer and signing finance-office bundles.',
					instead:
						"Bring a credit-union pre-approval, negotiate strictly on itemized out-the-door price, and skip dealer add-ons like paint protection, VIN etching, and extended warranties.",
				},
				{
					stakes: "Deeper Underwater",
					mistake:
						"Rolling negative equity from a trade-in into a new loan—or ignoring lease mileage fees.",
					instead:
						"Rolling [[Negative Equity|negative-equity]] puts you upside down on day one. [[Auto Lease|auto-lease]] overages run $0.15–$0.30/mile plus turn-in fees.",
				},
			],
			myths: [
				{
					myth: "A $390/month lease is cheaper than a $540/month car loan.",
					reality:
						"Six years of back-to-back leases cost ~$31,000+ and leave you owning nothing. Buying used leaves you payment-free after year 3–4 with a $10,000+ asset.",
				},
				{
					myth: "Stretching a car loan to 72 or 84 months makes it more affordable.",
					reality:
						"Longer terms carry higher APRs and charge interest twice as long—often leaving you owing more than the car's [[Depreciation|depreciation]] value.",
				},
				{
					myth: "Buying brand-new is smarter because used cars don't hold value.",
					reality:
						"New cars suffer their sharpest [[Depreciation|depreciation]] in years 1–3. A reliable 3-year-old car lets the first owner absorb that $10k+ drop.",
				},
			],
			faqs: [
				{
					question:
						"Is there a rule of thumb for keeping car costs affordable?",
					answer:
						"Try the 20/4/10 rule: put ~20% down (or pay cash), limit loans to 3–4 years, and keep payment plus insurance under 10% of gross pay. Even with the temporary 2025–2028 federal deduction for new US-assembled auto-loan interest (up to $10k/yr under $100k/$200k MAGI), steep new-car depreciation usually makes reliable used cars cheaper over 6 years.",
				},
				{
					question: "When does an auto lease actually make sense?",
					answer:
						"Only if driving a brand-new car every 3 years is a deliberate luxury, you stay under the mileage cap (10k–12k mi/yr), and you accept paying far more over 6–10 years.",
				},
				{
					question: "What does 'being upside down' on an auto loan mean?",
					answer:
						"You owe more on the loan than the car is worth. If you sell or total it, you must pay thousands out of pocket just to close the loan.",
				},
			],
			stories: [
				{
					era: "2021–2024 Auto Loan Squeeze",
					title:
						"Pandemic Dealer Markups + 84-Month Loans Left Buyers Thousands Underwater",
					summary:
						"From 2021 to 2023, tight inventory led buyers to pay above MSRP on 72- to 84-month loans at rising rates. When used prices cooled in 2024, Edmunds found nearly 1 in 4 trade-ins carried [[negative equity|negative-equity]] averaging over $6,000, rolling old debt into the next loan.",
					takeaway:
						"Buy a 3-year-old car on a 36–48 month loan so your equity stays ahead of depreciation from day one.",
				},
			],
			scenario: {
				prompt:
					"Compare the true 6-year net cost (cash paid minus remaining car value) across four paths:",
				choices: [
					{
						id: "used-36",
						label: "Reliable 3-Yr-Old Used Car ($20k, 36-mo Loan)",
						summary: "Smallest depreciation hit, paid off in 3 years.",
						defaults: { aprPct: 6.5, downPayment: 3_000, leaseMonthly: 410 },
					},
					{
						id: "new-36",
						label: "New Car ($34k, 36-mo Loan)",
						summary:
							"High monthly payment, paid off fast with minimal interest.",
						defaults: { aprPct: 6.0, downPayment: 4_000, leaseMonthly: 410 },
					},
					{
						id: "new-72",
						label: "New Car Stretched ($34k, 72-mo Loan)",
						summary:
							"Lower monthly bill, thousands more in interest & underwater risk.",
						defaults: { aprPct: 7.5, downPayment: 2_000, leaseMonthly: 410 },
					},
					{
						id: "lease-6yr",
						label: "Back-to-Back 36-Mo Leases ($410/mo)",
						summary: "Always driving new, forever paying, $0 equity at year 6.",
						defaults: { aprPct: 6.5, downPayment: 3_000, leaseMonthly: 410 },
					},
				],
				controls: [
					{
						id: "aprPct",
						kind: "range",
						label: "Auto Loan APR",
						min: 3.5,
						max: 14,
						step: 0.5,
						unit: "%",
					},
					{
						id: "downPayment",
						kind: "range",
						label: "Cash Down (Loans Only)",
						min: 0,
						max: 8_000,
						step: 500,
						unit: "$",
					},
					{
						id: "leaseMonthly",
						kind: "range",
						label: "Comparable Lease Payment",
						min: 280,
						max: 650,
						step: 10,
						unit: "$",
					},
				],
				evaluate: (choiceId, inputs) => {
					const apr =
						getNumInput(inputs, "aprPct", 6.5, 3.5, MAX_RANGE_PCT) / 100;
					const down = getNumInput(
						inputs,
						"downPayment",
						3_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const leaseMo = getNumInput(
						inputs,
						"leaseMonthly",
						410,
						280,
						MAX_RANGE_DOLLARS,
					);

					const usedDown = Math.min(20_000, down);
					const newDown = Math.min(34_000, down);
					const usedLoan = calcAmortizedLoan({
						principal: 20_000 - usedDown,
						annualRate: apr,
						months: 36,
					});
					const new36 = calcAmortizedLoan({
						principal: 34_000 - newDown,
						annualRate: apr,
						months: 36,
					});
					const new72 = calcAmortizedLoan({
						principal: 34_000 - newDown,
						annualRate: apr + 0.01,
						months: 72,
					});

					// Approximate 6-year residual resale values (~48% on used $20k->9.5k; ~44% on new $34k->15k)
					const usedNet = usedDown + usedLoan.totalPaid - 9_500;
					const new36Net = newDown + new36.totalPaid - 15_000;
					const new72Net = newDown + new72.totalPaid - 15_000;
					// Fixed $2,500 drive-off per 36-mo lease so adjusting loan down payment never distorts lease cost.
					const leaseNet = 2_500 * 2 + leaseMo * 72 + 800;
					const usedVsLease = leaseNet - usedNet;
					const usedVsLeaseText =
						Math.abs(usedVsLease) < 0.5
							? "even with leasing"
							: usedVsLease > 0
								? `save ${fmtUSD(usedVsLease)} buying used vs leasing`
								: `leasing leads used by ${fmtUSD(-usedVsLease)}`;

					const activeNet =
						choiceId === "used-36"
							? usedNet
							: choiceId === "new-36"
								? new36Net
								: choiceId === "new-72"
									? new72Net
									: leaseNet;
					const activeMo =
						choiceId === "used-36"
							? usedLoan.monthlyPayment
							: choiceId === "new-36"
								? new36.monthlyPayment
								: choiceId === "new-72"
									? new72.monthlyPayment
									: leaseMo;

					return {
						verdictTitle: `6-Year True Net Cost: ${fmtUSD(activeNet)} (${usedVsLeaseText})`,
						verdictBody:
							usedVsLease < -0.5
								? `At ${fmtPct(apr, 1)} loan APR vs. a ${fmtUSD(leaseMo)}/mo lease ($2,500 drive-off × 2 + $800 fees), leasing costs less over 6 years here—though you finish year 6 with $0 equity while buying used leaves a ~$9,500 vehicle and zero payments in years 4–6.`
								: "After 6 years, two leases ($2,500 drive-off × 2 + $800 fees) leave you with $0 equity and another car needed. Buying a $20k used car leaves you payment-free for years 4–6 and still holding a ~$9,500 vehicle.",
						verdictTone:
							usedVsLease < -0.5
								? choiceId === "lease-6yr"
									? "caution"
									: "warn"
								: choiceId === "used-36"
									? "good"
									: choiceId === "lease-6yr"
										? "warn"
										: "caution",
						metrics: [
							{
								label: "Monthly Payment",
								value: fmtUSD(activeMo),
								hint:
									choiceId === "used-36" || choiceId === "new-36"
										? "Stops after 36 mo"
										: "Runs all 72 mo",
							},
							{
								label: "6-Yr Net Cost",
								value: fmtUSD(activeNet),
								hint: "Cash paid minus resale value",
							},
							{
								label: "Year-6 Equity Owned",
								value:
									choiceId === "lease-6yr"
										? "$0"
										: choiceId === "used-36"
											? "$9,500"
											: "$15,000",
								hint: "Estimated trade/resale value",
							},
						],
						comparisonColumns: ["Monthly Payment", "6-Yr Net Cost"],
						comparison: [
							{
								label: "Used $20k (36 mo)",
								primaryValue: `${fmtUSD(usedLoan.monthlyPayment)}/mo`,
								secondaryValue: `${fmtUSD(usedNet)} net`,
							},
							{
								label: "New $34k (36 mo)",
								primaryValue: `${fmtUSD(new36.monthlyPayment)}/mo`,
								secondaryValue: `${fmtUSD(new36Net)} net`,
							},
							{
								label: "New $34k (72 mo)",
								primaryValue: `${fmtUSD(new72.monthlyPayment)}/mo`,
								secondaryValue: `${fmtUSD(new72Net)} net`,
							},
							{
								label: "Two 36-Mo Leases",
								primaryValue: `${fmtUSD(leaseMo)}/mo`,
								secondaryValue: `${fmtUSD(leaseNet)} net`,
								highlight: true,
							},
						],
						chart: {
							kind: "bar",
							title: "6-Year True Net Cost (Cash Paid Minus Year-6 Car Value)",
							unit: "$",
							items: [
								{
									label: "Used $20k (36m)",
									values: [
										{
											name: "Net Cost",
											value: Math.round(usedNet),
											color: "#0f766e",
										},
									],
								},
								{
									label: "New $34k (36m)",
									values: [
										{
											name: "Net Cost",
											value: Math.round(new36Net),
											color: "#10b981",
										},
									],
								},
								{
									label: "New $34k (72m)",
									values: [
										{
											name: "Net Cost",
											value: Math.round(new72Net),
											color: "#d97706",
										},
									],
								},
								{
									label: "2× Leases (72m)",
									values: [
										{
											name: "Net Cost",
											value: Math.round(leaseNet),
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
						"Why does stretching a $34,000 car loan from 36 months to 72 months cost far more overall?",
					options: [
						"Longer loans carry higher APRs and charge interest on the balance for twice as many years",
						"Insurance companies waive premiums on 36-month loans",
						"You receive $0 resale value on a 72-month loan",
						"36-month loans have no sales tax",
					],
					correctIndex: 0,
					explanation:
						"72-month loans charge higher rates across double the duration—frequently putting borrowers upside down on value.",
				},
			],
		},
		{
			slug: "auto-insurance",
			number: 19,
			stageId: "stage-4",
			title: "Auto Insurance: Coverage vs. Deductibles",
			subtitle:
				"Why 'state-minimum' liability is a financial time bomb—and when a higher deductible pays.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Auto insurance protects your finances after a crash. Liability coverage pays for injuries and property damage you cause others; a deductible is what you pay out of pocket before insurance repairs your own car.",
						"One major crash can cost more than a year's salary. Strong liability limits shield your paycheck and savings from lawsuits, while the right deductible keeps premiums affordable.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Insure against lawsuits and self-insure minor scratches. Bare state-minimum [[Liability Coverage|liability-insurance]] (often $25k injury / $15k property) leaves your paycheck exposed: if you total a $48,000 SUV, you personally owe every dollar above your cap.",
						"To cut [[premiums|insurance-premium]] safely, keep strong liability limits (100/300/100) and raise your collision [[Insurance Deductible|deductible]] from $500 to $1,000 or $1,500, backed by your [[Emergency Fund|emergency-fund]].",
					],
					analogy: {
						title:
							"Building a Hurricane Wall Instead of Insuring Against Scratches",
						body: "State-minimum [[Liability Coverage|liability-insurance]] paired with a tiny $250 [[deductible|deductible]] is backward—it pays high [[premiums|insurance-premium]] to cover minor scratches while leaving your finances open to a lawsuit hurricane. Build a strong wall for major crashes and let your [[Emergency Fund|emergency-fund]] absorb small scrapes.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"State-minimum property limits ($10k–$25k) have not kept up with $45k+ average new cars.",
						"Stronger liability usually adds ~$20–$30/mo while shielding tens of thousands in savings—and check multi-car bundling if you combine households.",
						"Match your collision deductible to cash you already hold comfortably in your HYSA.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Multi-Year Surcharges",
					mistake:
						"Letting auto coverage lapse for even a few days—or skipping GAP on a low-down-payment loan.",
					instead:
						"Keep continuous coverage to avoid rate spikes, and add GAP through your insurer (not the dealer) if you put under 20% down on a newer car.",
				},
				{
					stakes: "Lost Safe-Driver Discount",
					mistake: "Filing minor scratch claims barely above your deductible.",
					instead:
						"Compare a cash repair quote to your [[Deductible|deductible]] plus 3–5 years of [[Insurance Premium|insurance-premium]] hikes, and re-shop rates every 1–2 years.",
				},
			],
			myths: [
				{
					myth: "Buying the state-minimum policy protects me as long as I'm legally insured.",
					reality:
						"State-minimum property caps ($10k–$25k) fall far short of $45k+ modern vehicles. Upgrading to 100/300/100 [[Liability Coverage|liability-insurance]] costs far less than a $33,000 personal judgment.",
				},
				{
					myth: "Picking the lowest $250 deductible saves money over time.",
					reality:
						"Low deductibles mean higher yearly [[premiums|insurance-premium]]. With an [[Emergency Fund|emergency-fund]], raising your [[Insurance Deductible|deductible]] to $1,000 usually saves far more in premiums than an occasional claim costs.",
				},
				{
					myth: "Auto insurance follows the driver, so lending my car uses my friend's policy first.",
					reality:
						"In most states, insurance follows the car first. If a friend causes a major crash in your car, your policy pays first and any shortfall can fall on you.",
				},
			],
			faqs: [
				{
					question:
						"What do the three numbers like 100/300/100 mean on an auto policy?",
					answer:
						"They stand for $100,000 bodily injury per person, $300,000 total bodily injury per crash, and $100,000 property damage [[Liability Coverage|liability-insurance]] per crash.",
				},
				{
					question:
						"When can I drop collision and comprehensive coverage on an older car?",
					answer:
						"Once a paid-off car is worth ~$3,000–$4,000 and yearly collision/comp premiums exceed ~10% of its value minus your deductible, self-insuring from your HYSA often makes sense.",
				},
				{
					question:
						"Why is uninsured/underinsured motorist (UM/UIM) coverage worth checking?",
					answer:
						"About 1 in 7 US drivers has no insurance. UM/UIM covers your medical bills and lost wages if an uninsured driver hits you.",
				},
			],
			stories: [
				{
					era: "2022–2025 Repair Inflation",
					title:
						"Why Modern Sensors Turned $15,000 State Minimums Into Instant Lawsuits",
					summary:
						"Average new car prices topped $48,000 in 2023–2025 while radar bumpers, cameras, and EV batteries pushed routine repairs to $8,000–$15,000. Drivers carrying $10k–$15k state-minimum [[Liability Coverage|liability-insurance]] blew past policy limits in ordinary crashes and faced wage garnishment for the rest.",
					takeaway:
						"Raise deductibles to $1,000 backed by your HYSA to cut premiums, and keep liability at 100/300/100 or higher.",
				},
			],
			scenario: {
				prompt:
					"You cause an accident totaling a $48,000 vehicle (plus $4,000 damage to your own car). Compare coverage choices:",
				primerChoiceId: "state-min",
				choices: [
					{
						id: "strong-1000",
						label: "100/300/100 Coverage + $1,000 Deductible",
						summary:
							"Protects paycheck/savings from lawsuits while trimming premiums.",
						defaults: {
							otherCarDamage: 48_000,
							deductible: 1_000,
							limitProp: "100000",
						},
					},
					{
						id: "state-min",
						label: "State Minimum (25/50/15) + $500 Deductible",
						summary:
							"Saves ~$15–$27/mo on premiums, caps property payout at $15,000.",
						defaults: {
							otherCarDamage: 48_000,
							deductible: 500,
							limitProp: "15000",
						},
					},
				],
				controls: [
					{
						id: "otherCarDamage",
						kind: "range",
						label: "Accident Damage Caused to Other Driver",
						min: 10_000,
						max: 90_000,
						step: 2_000,
						unit: "$",
					},
					{
						id: "limitProp",
						kind: "select",
						label: "Your Property Damage Liability Limit",
						options: [
							{ value: "15000", label: "$15,000 (Bare State Minimum)" },
							{ value: "50000", label: "$50,000 (Mid Tier)" },
							{ value: "100000", label: "$100,000 (Recommended 100/300/100)" },
						],
					},
					{
						id: "deductible",
						kind: "range",
						label: "Your Collision Deductible",
						min: 250,
						max: 2_000,
						step: 250,
						unit: "$",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const damage = getNumInput(
						inputs,
						"otherCarDamage",
						48_000,
						10_000,
						MAX_RANGE_DOLLARS,
					);
					const limitProp = clamp(
						Number(getStrInput(inputs, "limitProp", "100000")),
						15_000,
						100_000,
					);
					const deductible = getNumInput(
						inputs,
						"deductible",
						1_000,
						250,
						MAX_RANGE_DOLLARS,
					);

					const uncoveredLiability = Math.max(0, damage - limitProp);
					// Annual premium model: strong liability adds $320/yr vs min; higher deductible cuts collision $140/yr per $500 step above $500
					const baseAnnual =
						limitProp >= 100_000 ? 1_680 : limitProp >= 50_000 ? 1_540 : 1_360;
					const dedAdjust = ((500 - deductible) / 500) * 140;
					const annualPremium = Math.max(950, baseAnnual + dedAdjust);
					const threeYrPremium = annualPremium * 3;
					const ownCarHit = Math.min(deductible, 4_000);
					const totalCrashHit = uncoveredLiability + ownCarHit;

					return {
						verdictTitle:
							uncoveredLiability > 0
								? `Gap Alert! You personally owe ${fmtUSD(uncoveredLiability)} out-of-pocket above your policy limit`
								: `Fully shielded from the ${fmtUSD(damage)} liability claim (only ${fmtUSD(ownCarHit)} deductible owed)`,
						verdictBody: `Raising property coverage to $100,000 adds about $320/year (~$27/mo), while a ${fmtUSD(deductible)} deductible trims collision premiums if your emergency fund can cover it.`,
						verdictTone:
							uncoveredLiability > 0
								? "warn"
								: deductible <= 1_000
									? "good"
									: "caution",
						metrics: [
							{
								label: "Uncovered Lawsuit Debt",
								value: fmtUSD(uncoveredLiability),
								hint: `Policy limit ${fmtUSD(limitProp)}`,
							},
							{
								label: "Your Deductible Owed",
								value: fmtUSD(ownCarHit),
								hint: "For repairs on your car",
							},
							{
								label: "Est. Annual Premium",
								value: fmtUSD(annualPremium),
								hint: `${fmtUSD(annualPremium / 12)}/mo`,
							},
						],
						comparisonColumns: ["Your Policy", "State Minimum ($15k)"],
						comparison: [
							{
								label: "3-Year Insurance Premiums",
								primaryValue: fmtUSD(threeYrPremium),
								secondaryValue: fmtUSD(1_360 * 3),
							},
							{
								label: "Accident Out-of-Pocket Hit",
								primaryValue: fmtUSD(totalCrashHit),
								secondaryValue: fmtUSD(Math.max(0, damage - 15_000) + 500),
							},
							{
								label: "Total 3-Yr + Claim Cost",
								primaryValue: fmtUSD(threeYrPremium + totalCrashHit),
								secondaryValue: fmtUSD(
									1_360 * 3 + Math.max(0, damage - 15_000) + 500,
								),
								highlight: true,
							},
						],
						chart: {
							kind: "bar",
							title: "3-Year Premiums vs. Uncovered Accident Liability",
							unit: "$",
							stacked: true,
							items: [
								{
									label: "Your Policy",
									values: [
										{
											name: "3-Yr Premiums",
											value: Math.round(threeYrPremium),
											color: "#0f766e",
										},
										{
											name: "Crash Out-of-Pocket",
											value: Math.round(totalCrashHit),
											color: uncoveredLiability > 0 ? "#dc2626" : "#d97706",
										},
									],
								},
								{
									label: "100/300/100 + $1k Ded",
									values: [
										{
											name: "3-Yr Premiums",
											value: Math.round((1_680 - 140) * 3),
											color: "#0f766e",
										},
										{
											name: "Crash Out-of-Pocket",
											value: Math.round(Math.max(0, damage - 100_000) + 1_000),
											color: damage > 100_000 ? "#dc2626" : "#10b981",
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
						"What is the smartest way to lower an auto insurance premium without exposing yourself to financial ruin?",
					options: [
						"Drop liability coverage to the $10k–$15k state minimum",
						"Keep strong liability limits (e.g., 100/300/100) and raise your collision deductible if your emergency fund covers it",
						"Cancel insurance during winter months",
						"Drive without collision on a financed car",
					],
					correctIndex: 1,
					explanation:
						"Raising your deductible saves money against small predictable risks while high liability protects your future wages from major claims.",
				},
			],
		},
	];
}
