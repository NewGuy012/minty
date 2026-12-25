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
						"A 401(k) is a retirement investing account offered through your job, and an IRA is one you open yourself. Both give you special tax breaks that regular brokerage accounts don't, and many employers add free matching money when you contribute.",
						"Using these accounts matters because they supercharge your savings in two ways: free employer money boosts your balance immediately, and sheltering investments from taxes lets you keep far more of your growth over decades.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Grab any employer match first, then pick Roth vs. Traditional based on your tax bracket. If your workplace [[401(k) Plan|401k]] includes an [[Employer Match|employer-match]], contributing enough to capture 100% of that match delivers an instant, guaranteed 100% return before markets even move (${year} employee cap: ${k401Cap}).`,
						`Next comes tax treatment—whether in your 401(k) or a personal [[Roth IRA|roth-ira]] (${iraCap} limit in ${year}). [[Traditional|traditional-retirement]] contributions skip federal and state taxes today and get taxed on withdrawal; Roth contributions pay today's tax rate up front so every dollar of compounding comes out tax-free later. At equal take-home paycheck cost, the winner hinges on today's marginal tax rate versus retirement's.`,
					],
					analogy: {
						title: "Taxing the Seed vs. Taxing the Harvest",
						body: "With a [[Roth IRA|roth-ira]] or Roth 401(k), the IRS takes its slice from your bag of seeds before you plant, leaving the entire grown harvest 100% tax-free. With a [[Traditional|traditional-retirement]] account, you plant the full untaxed bag (growing a bigger field) and share the same percentage at harvest—meaning equal tax rates yield the exact same crop, so Roth wins when today's bracket is lower and Traditional wins when retirement's is lower.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Never leave employer matching dollars unclaimed (check both spouses' plans first if married)—it beats paying extra on low-rate loans or holding idle cash.",
						"If your combined marginal tax rate today is lower than your expected retirement rate, Roth wins; if higher, Traditional (with tax savings reinvested) wins.",
						"Employer matching dollars typically enter pre-tax even when your own contributions go into a Roth 401(k)—unless your plan adopts optional SECURE 2.0 Roth matching (taxable in the year allocated).",
					],
				},
			],
			mistakes: [
				{
					stakes: "Lost Match Months",
					mistake:
						'Maxing out your 401(k) too early in the year when your employer lacks a "true-up" match.',
					instead: `Per-paycheck matching stops once you hit the ${year} ${k401Cap} IRS cap—check HR's plan doc and pace deferrals across all 26 paychecks to keep every dollar of [[Employer Match|employer-match]].`,
				},
				{
					stakes: "10% Penalty + Tax",
					mistake:
						"Cashing out a small 401(k) when switching jobs—or ignoring a forced sub-$7,000 rollover.",
					instead:
						"Cashing out a [[401(k)|401k]] triggers income tax plus a 10% penalty, while forced rollovers sit in cash—initiate a direct rollover into your new plan or IRA.",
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
						"Depositing cash is only step one—you must still select an investment (such as a low-cost [[target-date|target-date-fund]] or [[Index Fund|index-fund]]) so cash doesn't sit uninvested in a money market sweep.",
				},
			],
			faqs: [
				{
					question: "In what order should I prioritize 401(k) vs. Roth IRA?",
					answer: `First contribute enough to your workplace [[401(k)|401k]] to capture 100% of your [[Employer Match|employer-match]], next consider maxing a [[Roth IRA|roth-ira]] (${iraCap} limit in ${year}), then return to boost 401(k) contributions (or shelter side-hustle and self-employed profits in a [[Solo 401(k)|solo-401k]]).`,
				},
				{
					question: "What happens to my 401(k) if I switch jobs?",
					answer:
						"Your vested balance stays 100% yours—you can leave it in the old plan, roll it into your new employer's 401(k), or do a direct rollover into an IRA without triggering taxes.",
				},
				{
					question: "Are there income limits on contributing to a Roth IRA?",
					answer: `Yes—above ~${rothStartK} [[modified adjusted gross income|agi]] (single in ${year}), direct [[Roth IRA|roth-ira]] contributions phase out, whereas workplace Roth 401(k) plans have no income cap (and married couples can use a Spousal IRA if one parent steps out of paid work).`,
				},
			],
			stories: [
				{
					era: "1999–2021 Tax-Free Compounding",
					title: "How Early Low-Tax Roth Investing Built a $5 Billion Account",
					summary:
						"ProPublica reporting revealed that PayPal co-founder Peter Thiel placed under $2,000 of early pre-IPO shares into a [[Roth IRA|roth-ira]] in 1999 and compounded that tax-free account to roughly $5 billion without owing capital gains taxes. While everyday savers invest in diversified index funds rather than founder shares, the core lesson holds: putting high-growth investments inside Roth tax-free space early multiplies compounding power.",
					takeaway:
						"Lock in tax-free Roth growth during lower-bracket years—every dollar of compounding inside a Roth belongs 100% to you in retirement.",
				},
			],
			scenario: {
				prompt:
					"On a $64,000 salary with a 5% employer match, pick your retirement strategy over 30 years:",
				choices: [
					{
						id: "roth-match",
						label: "Contribute 5% + Grab Full Match (Roth Focus)",
						summary: "Captures $3,200/yr free match and grows tax-free.",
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
							"Lowers today's taxable income; taxed later in retirement.",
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
							"Maximizes today's paycheck but forfeits $3,200/yr free match.",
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
									? `0% contribution forfeits ${fmtUSD(plan.fullMatchAnnual)}/yr in free match`
									: "0% contribution builds $0 in your 401(k) (even without an employer match)"
								: isTie
									? `${fmtCompact(afterTaxNestEgg)} after-tax 30-yr nest egg (Roth & Traditional tie)`
									: `${fmtCompact(afterTaxNestEgg)} after-tax 30-yr nest egg (${betterBucket} leads by ${fmtCompact(Math.abs(bucketDiff))})`,
						verdictBody:
							missedMatch >= 0.5
								? `You're leaving ${fmtUSD(missedMatch)}/yr of free match behind! Increasing to ${matchPct}% captures every free employer dollar.`
								: contribPct === 0
									? "Even with a 0% employer match, starting a 401(k) or Roth IRA early unlocks decades of tax-advantaged compounding."
									: `At equal take-home cost (${fmtUSD(plan.employeeAnnual)}/yr; Traditional keeps ${fmtUSD(plan.taxSavedNow)}/yr upfront tax break reinvested${equalBudgetNote}), today's ${fmtPct(plan.marginalCombinedNow, 1)} blended marginal rate (${fmtPct(plan.effectiveFedSavedRate, 1)} fed + ${fmtPct(plan.effectiveStateSavedRate, 1)} ${stateAbbr}) vs ${fmtPct(retireTax, 0)} in retirement ${isTie ? "breaks even between Roth and Traditional" : `favors ${betterBucket}`}.`,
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
				"Why a higher deductible paired with an HSA often beats a pricier low-deductible PPO—and builds stealth retirement wealth.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Health insurance protects you from huge medical bills: you pay a fixed monthly fee (a premium), and share costs up to a yearly limit if you need care. Some lower-premium plans let you open a Health Savings Account (HSA)—a personal account for medical expenses that you own forever and can even invest.",
						"Understanding how they pair matters because the plan with the lowest doctor co-pay isn't always the cheapest overall. When it fits your health needs, an HSA saves you taxes going in, while growing, and coming out for medical bills—making it one of the most powerful accounts in US finance.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Focus on total annual cost—not just deductibles—because guaranteed monthly [[premiums|insurance-premium]] often drive most of what you spend. A [[High-Deductible Health Plan (HDHP)|hdhp]] charges much lower premiums and caps catastrophic bills at your [[Out-of-Pocket Maximum|out-of-pocket-max]] (${maxOopSelf} self max in ${year}), while unlocking access to a [[Health Savings Account (HSA)|hsa]].`,
						`For ${year}, the IRS lets you and your employer contribute up to ${selfHsa} self (${famHsa} family) into an HSA. Payroll HSA dollars skip federal tax, state income tax (in nearly every state), AND 7.65% FICA—then grow tax-free and come out 100% tax-free for qualified medical care forever, making it the only triple-tax-free account.`,
					],
					analogy: {
						title: "A Club Fee With a Spending Floor and a Fireproof Ceiling",
						body: `Your monthly [[premium|insurance-premium]] is the membership fee just to stay covered, your deductible is the initial floor of bills you pay yourself, and coinsurance splits costs with the insurer after that. Above it all sits your [[Out-of-Pocket Maximum|out-of-pocket-max]]—a fireproof ceiling (${maxOopSelf} self max in ${year}) where the insurer takes over 100% of covered in-network care.`,
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Always compare worst-case exposure (annual premium + OOP max − employer HSA seed − tax savings), and use your 30-day marriage/birth life-event window to compare spouse plans (or deduct ACA HDHP premiums above the line if self-employed).",
						"If cash flow allows, invest your HSA in index funds and save medical receipts—there is no deadline to reimburse yourself.",
						"HSA dollars never expire at year-end (unlike an [[FSA|fsa]]), and after age 65 non-medical withdrawals simply pay ordinary income tax like a [[Traditional IRA|traditional-retirement]].",
					],
				},
			],
			mistakes: [
				{
					stakes: "6% Excess Tax Penalty",
					mistake:
						"Enrolling in a general-purpose Healthcare FSA (even via a spouse) in an HSA year.",
					instead:
						"A standard medical [[FSA|fsa]] legally disqualifies [[HSA|hsa]] contributions all year—pair an [[HDHP|hdhp]] only with a Limited-Purpose FSA (dental/vision).",
				},
				{
					stakes: "0.1% Idle Cash Trap",
					mistake:
						"Leaving HSA deposits uninvested in a cash sweep—or overlooking CA/NJ state tax rules.",
					instead:
						"Log in to invest HSA balances above the custodian minimum into low-cost index funds, and track state-level basis if you live in California or New Jersey.",
				},
			],
			myths: [
				{
					myth: "A low-deductible PPO always costs less when you end up needing real medical care.",
					reality:
						"Once you factor in $2,400/yr in lower premiums, a $500 employer HSA seed, and payroll tax savings, an [[HDHP|hdhp]] + [[HSA|hsa]] often costs less even in a $6,000 hospital year.",
				},
				{
					myth: "Money left in an HSA at the end of December disappears if you didn't spend it.",
					reality:
						"That 'use-it-or-lose-it' rule applies to [[FSAs|fsa]], never to an [[HSA|hsa]]. Unused HSA balances roll over permanently and can be invested like a retirement account.",
				},
				{
					myth: "You have to submit medical receipts in the same year you paid the bill.",
					reality:
						"IRS rules let you pay today's bills out of checking, let your [[HSA|hsa]] compound tax-free for 20+ years, and reimburse yourself tax-free later with saved receipts.",
				},
			],
			faqs: [
				{
					question: `What makes a health plan legally eligible for an HSA in ${year}?`,
					answer: `Under ${b.hsa.revProc}, an [[HDHP|hdhp]] must have at least a ${minDedSelf} self deductible (${minDedFam} family) and cap annual out-of-pocket costs at ${maxOopSelf} self (${maxOopFam} family). Starting in 2026 under federal law, ACA Marketplace Bronze and Catastrophic plans also qualify as HSA-eligible.`,
				},
				{
					question: `Does the ${selfHsa} IRS limit include my employer's contribution?`,
					answer: `Yes. Your payroll contributions plus any employer seed together cannot exceed ${selfHsa} for self-only coverage (or ${famHsa} for family coverage) in ${year}.`,
				},
				{
					question:
						"Should I pick an HDHP if I expect frequent specialist visits and tight cash reserves?",
					answer:
						"Not necessarily—if you cannot cover the deductible or [[Out-of-Pocket Maximum|out-of-pocket-max]] in cash yet, a PPO smooths monthly bills until your emergency fund catches up.",
				},
			],
			stories: [
				{
					era: `2004–${year} · Stealth Retirement Account`,
					title:
						"How Investing HSA Dollars Turned Medical Accounts Into Six-Figure 'Stealth IRAs'",
					summary: `Created in 2003, the [[HSA|hsa]] quickly became a favorite among retirement planners once savers realized receipts never expire. By paying routine doctor visits out of regular checking and investing maximum annual HSA limits in index funds, disciplined savers compounded balances completely free of federal, FICA, and withdrawal taxes—including newlyweds stepping up to the ${famHsa} family cap in ${year}.`,
					takeaway:
						"If your emergency fund covers the deductible, invest your HSA for long-term growth and save medical receipts digitally for tax-free reimbursement later.",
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
								? `With Section 125 pre-tax premiums on both plans, ${fmtUSD(sim.employerSeed)} seed${sim.caSeedTax > 0 ? ` (less ${fmtUSD(sim.caSeedTax)} CA tax on seed)` : ""}, and ${fmtUSD(sim.hsaTaxSaved)} HSA ${stateId === "ca" ? "federal + FICA savings (CA taxes HSA contributions & growth; " : "payroll tax savings ("}capped at ${fmtUSD(sim.irsLimit)} total HSA), HDHP+HSA costs ${fmtUSD(sim.hdhpNetCost)} net vs. ${fmtUSD(sim.ppoNetCost)} on the PPO—while building ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`
								: `With Section 125 pre-tax premiums on both plans at ${fmtUSD(expectedMedical)} in medical bills, the PPO edges ahead by ${fmtUSD(-sim.annualSavingsVsPpo)} on Year-1 cash cost (${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)}). Investing ${fmtUSD(sim.totalHsaContrib)}/yr in the HSA still builds ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`,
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
				"Why RSUs are taxed like a cash bonus at vest—and why selling on vest avoids both April tax surprises and concentration risk.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Some companies pay part of your compensation in company stock instead of cash. RSUs (Restricted Stock Units) are shares granted to you on a schedule as you stay at the job, while stock options give you the right to buy shares later at a preset price.",
						"Managing equity pay carefully matters for two big reasons: taxes can sneak up on you if too little is withheld, and keeping too much of your wealth in the same company that pays your paycheck puts both your job and your savings at risk if the company stumbles.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"[[Restricted Stock Units (RSUs)|rsu]] aren't tax-free gifts waiting for a capital gain—each slice on your [[Vesting Schedule|vesting-schedule]] is taxed as ordinary W-2 wages on the day shares land in your account. Your cost basis resets to that vesting-day market price, so selling immediately owes $0 extra capital gains tax.",
						"The hidden trap is tax withholding: most payroll systems withhold only a flat 22% federal supplemental rate (up to $1M). If your combined salary + RSUs puts you in the 24%, 32%, or 35% marginal bracket, you owe the leftover gap come April—and keeping the remaining shares stacks [[Concentration Risk|concentration-risk]] right on top of your paycheck.",
					],
					analogy: {
						title: "A Cash Bonus That Auto-Buys Your Employer's Stock",
						body: "The IRS treats an [[RSU|rsu]] vest identically to handing you a cash bonus, withholding 22% federal tax, and immediately spending the rest on your employer's shares at that morning's price. That is why selling at vest owes ~$0 extra capital gains—and why holding is the exact same bet as taking a cash bonus and choosing to buy only company stock.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Ask yourself: 'If my employer handed me $40,000 cash today, would I immediately spend 100% buying my own company's stock?' If not, sell RSUs at vest and diversify.",
						"Set aside the April tax gap (your marginal federal rate minus 22%) into an HYSA or pay quarterly estimated taxes whenever you're above the 22% bracket.",
						"[[Stock options (ISOs/NSOs)|stock-options]] require upfront cash to exercise and carry AMT or ordinary spread risk—never exercise blind without modeling worst-case illiquidity.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Double Taxation",
					mistake:
						"Paying tax twice on sold RSUs because your broker's Form 1099-B reports a $0 cost basis.",
					instead:
						"Your W-2 already taxed the [[RSU|rsu]] vest—pull the supplemental equity statement and enter the adjusted [[Cost Basis|cost-basis]] on Form 8949.",
				},
				{
					stakes: "Expired Election / Options",
					mistake:
						"Missing the 30-day 83(b) window on early-exercised options—or a 90-day post-departure clock.",
					instead:
						"IRS 83(b) deadlines for early-exercised [[Stock Options|stock-options]] cannot be extended, and verify your plan's post-termination exercise window before resigning.",
				},
			],
			myths: [
				{
					myth: "Holding newly vested RSUs for one year saves me from paying ordinary income tax on them.",
					reality:
						"False! Ordinary W-2 income tax + FICA are locked in the instant [[RSUs|rsu]] vest. Holding only changes future price moves after vest—while exposing you to single-stock drops.",
				},
				{
					myth: "My employer already withheld taxes on my RSU vest, so I won't owe anything extra at tax time.",
					reality:
						"Because payroll defaults to 22% flat federal withholding, earners in the 24%–37% brackets routinely face a surprise $2,000–$10,000+ April tax bill unless they sell shares or adjust W-4 withholding.",
				},
				{
					myth: "Working at a great company means holding all my vested stock is safe—I know the business from the inside.",
					reality:
						"Insider confidence is textbook [[Concentration Risk|concentration-risk]]. When an industry downturn hits your employer, layoffs and a 50% stock drop tend to arrive in the exact same quarter.",
				},
			],
			faqs: [
				{
					question:
						"If I sell my RSUs the same day they vest, do I owe double taxes?",
					answer:
						"No—your cost basis equals the market price at vest, which you already paid W-2 tax on. Selling immediately creates roughly $0 capital gain or loss.",
				},
				{
					question:
						"How is a 4-year vesting schedule with a 1-year cliff structured?",
					answer:
						"Under a typical 4-year [[Vesting Schedule|vesting-schedule]], 0% vests during months 1–11, 25% vests at month 12 (the 'cliff'), and the remaining 75% vests quarterly or monthly over years 2–4.",
				},
				{
					question:
						"What if I truly want to keep a small stake in my company's stock?",
					answer:
						"Use strict position sizing: sell 90%–95% of vested [[RSUs|rsu]] into a diversified index fund and cap company stock below 5%–10% of your total portfolio.",
				},
			],
			stories: [
				{
					era: "2001 Enron & 2022–2023 Tech Layoffs",
					title:
						"When Both Your Paycheck and Vested Company Stock Crash Together",
					summary:
						"In 2001, Enron employees saw retirement accounts heavy in company stock evaporate to $0 in the same week layoffs hit. In 2022–2023, major tech firms shed 50%–75% in share value alongside widespread layoffs—leaving workers who held un-diversified [[RSUs|rsu]] facing both sudden job loss and massive April tax bills tied to higher vest-day share prices.",
					takeaway:
						"Sell RSUs at vest into broad index funds and reserve any extra tax gap above 22% withholding immediately.",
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
							? `${fmtUSD(sim.netAfterTax)} net kept — reserve ${fmtUSD(sim.aprilFedGap)} extra for April taxes`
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
						"Leasing a car is basically a long-term rental: you pay to drive a new vehicle for a few years, then hand the keys back. Buying with a car loan costs more upfront or per month, but once the loan is paid off, you own the car outright and the monthly payments stop.",
						"Looking beyond the monthly payment matters because cars lose value quickly and are one of the easiest ways to lock away hundreds of dollars a month. Comparing the full multi-year cost of leasing vs. buying can easily save you $10,000 or more.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Focus on 6-year net cost, not monthly payments. Dealers stretch car loans to 72 or 84 months—or pitch an [[Auto Lease|auto-lease]]—to shrink the monthly payment while hiding total cost. Back-to-back leases leave you with $0 equity after six years of payments, while brand-new cars absorb the steepest [[Depreciation|depreciation]] drop during years 1–3.",
						"Buying a reliable 3-to-4-year-old used car on a short 36- or 48-month loan lets the first owner take the steepest depreciation hit while leaving you payment-free with a valuable asset after year 4.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Compare vehicles on 6-year net cost (down payment + all loan/lease payments minus estimated resale equity).",
						"Keep auto loan terms to 36–48 months so you never owe more than the car is worth ('[[upside down|negative-equity]]').",
						"Once your car loan ends, keep paying half of that old payment into an HYSA for your next car in cash.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Hidden Add-On Padding",
					mistake:
						'Negotiating by "monthly payment" at the dealer and signing finance-office bundles.',
					instead:
						"Bring a credit-union pre-approval, negotiate strictly on itemized out-the-door price, and decline overpriced paint protection, VIN etching, and extended warranties.",
				},
				{
					stakes: "Deeper Underwater",
					mistake:
						"Rolling negative equity from a trade-in into a new loan—or ignoring lease mileage fees.",
					instead:
						"Carrying [[Negative Equity|negative-equity]] puts you upside down on day one, and [[Auto Lease|auto-lease]] overages run $0.15–$0.30/mile plus turn-in fees.",
				},
			],
			myths: [
				{
					myth: "Leasing a new car for $390/month is cheaper than buying a car with a $540/month loan.",
					reality:
						"After 6 years of back-to-back leases, you've paid ~$31,000+ and own nothing. Buying a used car leaves you payment-free after year 3–4 with a $10,000+ asset you still own.",
				},
				{
					myth: "Financing a car for 72 or 84 months makes it more affordable.",
					reality:
						"Stretching the term shrinks the monthly bill while charging higher APRs for twice as long—often leaving you owing more than the car's [[Depreciation|depreciation]] value.",
				},
				{
					myth: "Buying brand-new is smart because used cars don't hold any value.",
					reality:
						"New cars suffer their steepest [[Depreciation|depreciation]] drop in years 1–3, whereas a reliable 3-year-old car lets the original owner absorb that initial $10k+ hit.",
				},
			],
			faqs: [
				{
					question:
						"Is there a rule of thumb for keeping car costs affordable?",
					answer:
						"Many planners suggest the 20/4/10 guideline: put ~20% down (or pay cash), limit loan terms to 3–4 years (36–48 months), and keep total car payment + insurance under 10% of gross income. Even with the temporary 2025–2028 federal deduction for new US-assembled auto-loan interest (up to $10k/yr under $100k/$200k MAGI), steep new-car depreciation usually makes reliable used cars cheaper over 6 years.",
				},
				{
					question: "When does an auto lease actually make sense?",
					answer:
						"Only if you prioritize driving a brand-new car every 3 years as a lifestyle luxury, stay strictly under the annual mileage cap (10k–12k mi/yr), and understand it costs far more over 6–10 years.",
				},
				{
					question: "What does 'being upside down' on an auto loan mean?",
					answer:
						"It means your remaining loan balance exceeds what the car is worth—so if it's totaled or you need to sell, you must pay thousands out of pocket just to close the loan.",
				},
			],
			stories: [
				{
					era: "2021–2024 Auto Loan Squeeze",
					title:
						"Pandemic Dealer Markups + 84-Month Loans Left Buyers Thousands Underwater",
					summary:
						"Between 2021 and 2023, tight inventory drove buyers to pay above-MSRP prices financed over 72 to 84 months at rising APRs. When used vehicle prices normalized in 2024, Edmunds data showed nearly 1 in 4 trade-in borrowers carrying [[negative equity|negative-equity]] averaging over $6,000—forced to roll old car debt onto their next vehicle.",
					takeaway:
						"Buy a 3-year-old car on a 36–48 month loan so equity stays ahead of depreciation from month one.",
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
									label: "2x Leases (72m)",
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
						"Auto insurance protects you financially if you cause a crash or your car is damaged. Liability coverage pays for injuries and property damage you cause to others, while a deductible is the amount you agree to pay out of pocket before insurance covers repairs to your own car.",
						"Setting these numbers wisely matters because a major accident can cost far more than most people earn in a year. Strong liability limits shield your paycheck and savings from lawsuits, while picking the right deductible keeps your monthly bill reasonable.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Insure catastrophic lawsuits and self-insure minor scratches. Buying bare state-minimum [[Liability Coverage|liability-insurance]] (often $25k bodily injury / $15k property damage) exposes your future wages and savings: if an at-fault crash totals a $48,000 SUV or injures another driver, you personally owe every dollar above your policy cap.",
						"The smart way to cut [[premiums|insurance-premium]] without risking financial ruin is keeping strong liability limits (100/300/100) while raising your collision [[Insurance Deductible|deductible]] from $500 to $1,000 or $1,500—backed by your [[Emergency Fund|emergency-fund]].",
					],
					analogy: {
						title:
							"Building a Hurricane Wall Instead of Insuring Against Scratches",
						body: "Pairing bare state-minimum [[Liability Coverage|liability-insurance]] with a tiny $250 [[deductible|deductible]] is backward—it pays steep [[premiums|insurance-premium]] to cover minor fender scratches while leaving your paycheck exposed to a $100,000 lawsuit storm. Flip the shield: keep strong liability limits for rare financial hurricanes, and raise your deductible so your [[Emergency Fund|emergency-fund]] handles the small scrapes.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Minimum property damage limits ($10k–$25k) haven't kept up with $45k+ average new vehicle prices.",
						"Higher liability coverage typically costs ~$20–$30/mo extra while shielding tens of thousands in personal or family assets—and check multi-car bundling if you combine households.",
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
						"Keep continuous coverage to avoid rate spikes, and add affordable GAP through your insurer (not the dealer) if you put under 20% down on a newer car.",
				},
				{
					stakes: "Lost Safe-Driver Discount",
					mistake: "Filing minor scratch claims just above your deductible.",
					instead:
						"Compare a cash body-shop quote against your [[Deductible|deductible]] plus 3–5 years of [[Insurance Premium|insurance-premium]] hikes, and re-shop rates every 1–2 years.",
				},
			],
			myths: [
				{
					myth: "Buying the legal state-minimum auto policy protects me financially as long as I have insurance.",
					reality:
						"State-minimum property limits ($10k–$25k) haven't kept up with $45k+ modern vehicles. Upgrading to 100/300/100 [[Liability Coverage|liability-insurance]] costs far less than a single $33,000 personal lawsuit.",
				},
				{
					myth: "Always picking the lowest $250 deductible saves me money over time.",
					reality:
						"Low deductibles carry much higher yearly [[premiums|insurance-premium]]—if you hold an [[Emergency Fund|emergency-fund]], raising your [[Insurance Deductible|deductible]] to $1,000 usually saves far more in premiums than an occasional claim costs.",
				},
				{
					myth: "Auto insurance follows the driver—so letting a friend borrow my car uses their policy first.",
					reality:
						"In most states, insurance follows the vehicle first—if your friend causes a major crash in your car, your policy pays first and any shortfall can come back on you.",
				},
			],
			faqs: [
				{
					question:
						"What do the three numbers like 100/300/100 mean on an auto policy?",
					answer:
						"They represent $100,000 bodily injury liability per person injured, $300,000 total bodily injury per accident, and $100,000 property damage [[Liability Coverage|liability-insurance]] per accident.",
				},
				{
					question:
						"When can I drop collision and comprehensive coverage on an older car?",
					answer:
						"Once a paid-off car's market value drops near $3,000–$4,000 and annual collision/comp premiums exceed ~10% of the car's value minus your deductible, self-insuring out of your HYSA often makes sense.",
				},
				{
					question:
						"Why is uninsured/underinsured motorist (UM/UIM) coverage worth checking?",
					answer:
						"Roughly 1 in 7 US drivers carries zero insurance—UM/UIM protects your medical bills and lost wages if an uninsured driver hits you.",
				},
			],
			stories: [
				{
					era: "2022–2025 Repair Inflation",
					title:
						"Why Modern Sensors Turned $15,000 State Minimums Into Instant Lawsuits",
					summary:
						"Average new vehicle prices topped $48,000 in 2023–2025 while cameras, radar bumpers, and EV battery packs pushed minor fender-bender bills past $8,000–$15,000. Drivers carrying bare state-minimum $10k–$15k property [[Liability Coverage|liability-insurance]] exhausted policy caps in routine multi-car collisions and faced wage garnishment for the rest.",
					takeaway:
						"Raise deductibles to $1,000 backed by your HYSA to trim premiums—never cut liability coverage below 100/300/100.",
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
						verdictBody: `Raising property coverage to $100,000 costs roughly ~$320/year (~$27/mo), while choosing a ${fmtUSD(deductible)} deductible trims collision premiums if you hold emergency savings.`,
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
