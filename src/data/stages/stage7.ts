import {
	type BenchmarkYear,
	getBenchmarks,
	getStateSelectOptions,
	parseStateId,
	type StateId,
} from "../../finance/benchmarks.ts";
import {
	calcCapitalGains,
	calcChildcareAnd529,
	calcFireTimeline,
	calcHsaVsPpo,
	calcMarriageTaxes,
	calcRsuVesting,
	clamp,
	fmtCompact,
	fmtPct,
	fmtUSD,
} from "../../finance/math.ts";
import {
	getNumInput,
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
	const selfHsa = fmtUSD(b.hsa.selfLimit);
	const famHsa = fmtUSD(b.hsa.familyLimit);
	const selfPayrollMax = b.hsa.selfLimit - 500;
	const famPayrollMax = b.hsa.familyLimit - 1_000;
	const minDedSelf = fmtUSD(b.hsa.hdhpMinDeductibleSelf);
	const minDedFam = fmtUSD(b.hsa.hdhpMinDeductibleFamily);
	const maxOopSelf = fmtUSD(b.hsa.hdhpMaxOopSelf);
	const maxOopFam = fmtUSD(b.hsa.hdhpMaxOopFamily);

	const singleStd = fmtUSD(b.standardDeduction.single);
	const mfjStd = fmtUSD(b.standardDeduction.mfj);
	const ltcg0Single = fmtUSD(b.ltcgBrackets.single[0]![0]);
	const ltcg0Mfj = fmtUSD(b.ltcgBrackets.mfj[0]![0]);
	const ltcg15Single = fmtUSD(b.ltcgBrackets.single[1]![0]);
	const ltcg15Mfj = fmtUSD(b.ltcgBrackets.mfj[1]![0]);
	const grossZeroLtcg = fmtUSD(b.ltcgBrackets.single[0]![0] + b.standardDeduction.single);

	const mfj24Cap = fmtUSD(b.federalBrackets.mfj[3]![0]);
	const mfj35Cap = fmtUSD(b.federalBrackets.mfj[5]![0]);
	const single35Cap = fmtUSD(b.federalBrackets.single[5]![0]);

	const dcfsa = fmtUSD(b.familyTax.dcfsaLimit);
	const ctc = fmtUSD(b.familyTax.ctcMax);
	const iraCap = fmtUSD(b.retirement.ira);
	const stateOptions = getStateSelectOptions(year);

	return [
	{
		slug: "health-insurance-hsa",
		number: 1,
		stageId: "stage-7",
		title: "Health Insurance & The HSA Triple Tax Advantage",
		subtitle: "Why a higher deductible paired with an HSA often beats a pricier low-deductible PPO—and builds stealth retirement wealth.",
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
					"Always compare worst-case exposure (annual premium + OOP max − employer HSA seed − tax savings), not just co-pays.",
					"If cash flow allows, invest your HSA in index funds and save medical receipts—there is no deadline to reimburse yourself.",
					"HSA dollars never expire at year-end (unlike an [[FSA|fsa]]), and after age 65 non-medical withdrawals simply pay ordinary income tax like a [[Traditional IRA|traditional-retirement]].",
				],
			},
		],
		mistakes: [
			{
				stakes: "6% Excess Tax Penalty",
				mistake: "Enrolling in a general-purpose Healthcare FSA (even via a spouse) in an HSA year.",
				instead:
					"A standard medical [[FSA|fsa]] legally disqualifies [[HSA|hsa]] contributions all year—pair an [[HDHP|hdhp]] only with a Limited-Purpose FSA (dental/vision).",
			},
			{
				stakes: "0.1% Idle Cash Trap",
				mistake: "Leaving HSA deposits uninvested in a cash sweep—or overlooking CA/NJ state tax rules.",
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
				answer:
					`Under ${b.hsa.revProc}, an [[HDHP|hdhp]] must have at least a ${minDedSelf} self deductible (${minDedFam} family) and cap annual out-of-pocket costs at ${maxOopSelf} self (${maxOopFam} family).`,
			},
			{
				question: `Does the ${selfHsa} IRS limit include my employer's contribution?`,
				answer:
					`Yes. Your payroll contributions plus any employer seed together cannot exceed ${selfHsa} for self-only coverage (or ${famHsa} for family coverage) in ${year}.`,
			},
			{
				question: "Should I pick an HDHP if I expect frequent specialist visits and tight cash reserves?",
				answer:
					"Not necessarily—if you cannot cover the deductible or [[Out-of-Pocket Maximum|out-of-pocket-max]] in cash yet, a PPO smooths monthly bills until your emergency fund catches up.",
			},
		],
		stories: [
			{
				era: `2004–${year} · Stealth Retirement Account`,
				title: "How Investing HSA Dollars Turned Medical Accounts Into Six-Figure 'Stealth IRAs'",
				summary:
					`Created in 2003, the [[HSA|hsa]] quickly became a favorite among retirement planners once savers realized receipts never expire. By paying routine doctor visits out of regular checking and investing maximum annual HSA limits in index funds, disciplined savers compounded balances completely free of federal, FICA, and withdrawal taxes—including newlyweds stepping up to the ${famHsa} family cap in ${year}.`,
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
					defaults: { coverage: "self", grossIncome: 75_000, expectedMedical: 750, hsaContrib: selfPayrollMax, state: defaultState },
				},
				{
					id: "hdhp-surgery",
					label: "Self HDHP + Max HSA (Heavy $6,000 Care Yr)",
					summary: "Tests whether premium savings + HSA tax break still hold in a surgery year.",
					defaults: { coverage: "self", grossIncome: 75_000, expectedMedical: 6_000, hsaContrib: selfPayrollMax, state: defaultState },
				},
				{
					id: "family-hdhp",
					label: `Family HDHP + Max ${famHsa} HSA (Couple / Family)`,
					summary: `Models ${year} family coverage ($1,000 seed + ${fmtUSD(famPayrollMax)} payroll HSA).`,
					defaults: { coverage: "family", grossIncome: 145_000, expectedMedical: 2_500, hsaContrib: famPayrollMax, state: defaultState },
				},
				{
					id: "ppo-compare",
					label: "Traditional Low-Deductible PPO ($0 HSA)",
					summary: "Higher monthly premiums for predictable low co-pays and no HSA access.",
					defaults: { coverage: "self", grossIncome: 75_000, expectedMedical: 750, hsaContrib: 0, state: defaultState },
				},
			],
			controls: [
				{
					id: "coverage",
					kind: "select",
					label: "Coverage Tier",
					options: [
						{ value: "self", label: `Self-Only (${year} Limit ${selfHsa})` },
						{ value: "family", label: `Family / Couple (${year} Limit ${famHsa})` },
					],
				},
				{ id: "grossIncome", kind: "range", label: "Annual Gross Income", min: 40_000, max: 240_000, step: 5_000, unit: "$" },
				{ id: "expectedMedical", kind: "range", label: "Annual Covered Medical Bills", min: 0, max: 14_000, step: 250, unit: "$" },
				{ id: "hsaContrib", kind: "range", label: "Your HSA Contribution (incl. seed up to IRS cap)", min: 0, max: famPayrollMax, step: 50, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Work State",
					options: stateOptions,
				},
			],
			evaluate: (choiceId, inputs) => {
				const coverage = getStrInput(inputs, "coverage", "self") === "family" ? "family" : "self";
				const grossIncome = clamp(getNumInput(inputs, "grossIncome", 75_000), 40_000, MAX_RANGE_DOLLARS);
				const expectedMedical = clamp(getNumInput(inputs, "expectedMedical", 750), 0, MAX_RANGE_DOLLARS);
				const hsaContrib = clamp(getNumInput(inputs, "hsaContrib", selfPayrollMax), 0, MAX_RANGE_DOLLARS);
				const stateId = parseStateId(getStrInput(inputs, "state", defaultState), defaultState);

				const sim = calcHsaVsPpo({
					grossIncome,
					expectedMedical,
					hsaEmployeeContrib: hsaContrib,
					stateId,
					coverage,
					year,
				});
				const isPpoChoice = choiceId === "ppo-compare";
				const winnerLabel = sim.annualSavingsVsPpo >= 0 ? "HDHP + HSA wins" : "PPO wins";
				const hsaWealthLead = sim.hsa20YrBalance - sim.taxable20YrAfterTax;

				return {
					verdictTitle: isPpoChoice
						? `PPO net cost is ${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)} on HDHP+HSA`
						: `${winnerLabel} Year 1 by ${fmtUSD(Math.abs(sim.annualSavingsVsPpo))} (${coverage === "family" ? "Family" : "Self"})`,
					verdictBody:
						sim.annualSavingsVsPpo >= 0
							? `After ${fmtUSD(sim.employerSeed)} employer seed and ${fmtUSD(sim.hsaTaxSaved)} immediate ${stateId === "ca" ? "federal + FICA payroll tax savings (CA taxes HSA contributions; " : "payroll tax savings ("}capped at ${fmtUSD(sim.irsLimit)} total HSA), HDHP+HSA costs ${fmtUSD(sim.hdhpNetCost)} net vs. ${fmtUSD(sim.ppoNetCost)} on the PPO—while building ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`
							: `At ${fmtUSD(expectedMedical)} in medical bills, the PPO edges ahead by ${fmtUSD(-sim.annualSavingsVsPpo)} on Year-1 cash cost (${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)}). Investing ${fmtUSD(sim.totalHsaContrib)}/yr in the HSA still builds ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`,
					verdictTone: (!isPpoChoice && sim.annualSavingsVsPpo >= 0) || (isPpoChoice && sim.annualSavingsVsPpo < 0) ? "good" : "caution",
					metrics: [
						{ label: "HDHP + HSA 1-Yr Net", value: fmtUSD(sim.hdhpNetCost), hint: `${fmtUSD(sim.hdhpOop)} OOP + ${fmtUSD(sim.hdhpPremium)} prem.` },
						{ label: "PPO 1-Yr Net Cost", value: fmtUSD(sim.ppoNetCost), hint: `${fmtUSD(sim.ppoOop)} OOP + ${fmtUSD(sim.ppoPremium)} prem.` },
						{ label: "20-Yr Tax-Free HSA", value: fmtCompact(sim.hsa20YrBalance), hint: `+${fmtUSD(hsaWealthLead)} vs taxable` },
					],
					comparisonColumns: ["HDHP + HSA", "Low-Deductible PPO"],
					comparison: [
						{ label: "Annual Premiums", primaryValue: fmtUSD(sim.hdhpPremium), secondaryValue: fmtUSD(sim.ppoPremium) },
						{ label: "Out-of-Pocket Care", primaryValue: fmtUSD(sim.hdhpOop), secondaryValue: fmtUSD(sim.ppoOop) },
						{ label: "Employer Seed + Tax Break", primaryValue: fmtUSD(-(sim.employerSeed + sim.hsaTaxSaved)), secondaryValue: "$0" },
						{ label: "Total 1-Yr Net Health Cost", primaryValue: fmtUSD(sim.hdhpNetCost), secondaryValue: fmtUSD(sim.ppoNetCost), highlight: true },
					],
					chartLabel: "1-Yr Net Cost Comparison",
					chart: {
						kind: "bar",
						title: "1-Year Net Healthcare Cost (Premiums + Care − Seed − Tax Break)",
						unit: "$",
						items: [
							{
								label: "HDHP + HSA",
								values: [{ name: "1-Yr Net Cost", value: Math.max(0, Math.round(sim.hdhpNetCost)), color: "#0f766e" }],
							},
							{
								label: "Low-Deductible PPO",
								values: [{ name: "1-Yr Net Cost", value: Math.max(0, Math.round(sim.ppoNetCost)), color: "#d97706" }],
							},
						],
					},
					alternateChart: {
						label: "20-Yr HSA vs. Taxable Growth",
						chart: {
							kind: "line",
							title: "20-Year Invested HSA vs. Taxable Brokerage (Equal Paycheck Cost)",
							xLabel: "Years",
							yFormat: "$",
							highlightSpread: true,
							series: [
								{
									name: "Tax-Free HSA",
									color: "#0f766e",
									points: sim.series.map((p) => ({ x: p.year, y: Math.round(p.hsaBalance) })),
								},
								{
									name: "Taxable Brokerage",
									color: "#d97706",
									points: sim.series.map((p) => ({ x: p.year, y: Math.round(p.taxableAfterTax) })),
								},
							],
						},
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What are the three distinct tax advantages of contributing to an HSA through payroll?",
				options: [
					"Tax-free contributions (federal, state, and FICA), tax-free investment growth, and tax-free qualified medical withdrawals",
					"Lower auto insurance rates, zero state sales tax, and penalty-free home purchases",
					"A 100% federal tax credit, unlimited contribution limits, and 2-year rollover expiry",
					"Exemptions from Social Security benefits later in retirement",
				],
				correctIndex: 0,
				explanation: "Payroll HSA dollars skip income and FICA taxes going in, compound tax-free, and exit tax-free for medical expenses.",
			},
		],
	},
	{
		slug: "capital-gains-taxable-brokerage",
		number: 2,
		stageId: "stage-7",
		title: "Capital Gains, Dividends & Taxable Brokerage",
		subtitle: "Holding 366+ days unlocks 0%–15% federal tax brackets—and harvesting losses softens market dips.",
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"A taxable brokerage account is a regular investing account with no yearly contribution limit and no age restriction on taking your money out. When you sell an investment for more than you paid, the profit is called a capital gain and gets taxed.",
					"Learning the rules matters because simple timing—like waiting just over a year before selling—can dramatically cut the tax rate on your profits. Knowing how dividends, holding periods, and market losses work lets you keep more of what you invest outside retirement accounts.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"When you sell an investment in a taxable brokerage account, you only owe tax on the profit above your [[Cost Basis|cost-basis]]—never on your original [[principal|principal]]—with those capital gains stacking on top of your paycheck income. If you held the shares for 1 year or less, short-term [[Capital Gains|capital-gains]] are taxed at your full ordinary income bracket (10%–37%).",
					`Hold for 366 days or longer, and ${year} long-term rates drop sharply: 0% up to ${ltcg0Single} taxable income (${ltcg0Mfj} joint), 15% up to ${ltcg15Single} (${ltcg15Mfj} joint), and 20% above—plus a 3.8% [[Net Investment Income Tax (NIIT)|niit]] once income clears $200,000 ($250,000 joint). During dips, [[Tax-Loss Harvesting|tax-loss-harvesting]] locks in losses to cancel gains dollar-for-dollar.`,
				],
				analogy: {
					title: "Trading a Temporarily Dented Camry for an Accord",
					body: "[[Tax-Loss Harvesting|tax-loss-harvesting]] an S&P 500 ETF during a dip and immediately buying a Total US Market ETF is like swapping a dipped Camry for an Accord at the exact same price: you stay on the road for the recovery while locking in the paper loss to cut your taxes. The 30-day [[Wash-Sale Rule|wash-sale-rule]] simply blocks the write-off if you buy back the exact same car within 30 days.",
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Waiting until day 366 before selling a winning stock routinely slashes your tax bill by 7–17 percentage points.",
					"If harvested losses exceed your realized gains, you can deduct up to $3,000/yr against ordinary salary and carry extra losses forward forever.",
					"Watch the 30-day [[Wash-Sale Rule|wash-sale-rule]]: wait 31 days—or swap into a non-identical index [[ETF|etf]]—when harvesting a loss.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Disallowed Tax Loss",
				mistake: "Triggering accidental wash sales via DRIP—or buying mutual funds right before December payouts.",
				instead:
					"Pause automatic dividend reinvestment before [[Tax-Loss Harvesting|tax-loss-harvesting]] to avoid the 30-day [[Wash-Sale Rule|wash-sale-rule]], and check year-end distribution dates before buying mutual funds.",
			},
			{
				stakes: "Higher Taxed Gain",
				mistake: "Selling shares under default FIFO (\"First-In, First-Out\") instead of Specific Identification.",
				instead:
					"FIFO sells your oldest, lowest-[[Cost Basis|cost-basis]] lots first—switch your brokerage method to Specific Identification (SpecID) to select high-basis or long-term lots.",
			},
		],
		myths: [
			{
				myth: "Selling $15,000 of stock means paying capital gains tax on all $15,000.",
				reality:
					"Tax only applies to the profit above your [[Cost Basis|cost-basis]]. If you bought those shares for $11,000, only the $4,000 gain is taxable.",
			},
			{
				myth: "Everyone pays 15% or 20% on long-term stock gains regardless of income.",
				reality:
					`Under ${year} IRS brackets, single filers with taxable income under ${ltcg0Single} (roughly ${grossZeroLtcg} gross after the ${singleStd} standard deduction) pay 0% federal tax on [[Long-Term Capital Gains|capital-gains]].`,
			},
			{
				myth: "Harvesting an investment loss erases my portfolio forever—it's just locking in failure.",
				reality:
					"Smart [[Tax-Loss Harvesting|tax-loss-harvesting]] immediately reinvests the sale proceeds into a similar (not 'substantially identical') broad ETF—keeping you invested while harvesting the tax deduction.",
			},
		],
		faqs: [
			{
				question: "How do dividends get taxed in a taxable brokerage account?",
				answer:
					"[[Qualified dividends|qualified-dividends]] from US and major international index [[ETFs|etf]] receive the same favorable 0%/15%/20% [[Long-Term Capital Gains|capital-gains]] tax brackets as long-term stock sales.",
			},
			{
				question: "What happens if I realize $12,000 in losses and only $5,000 in gains this year?",
				answer:
					"The first $5,000 cancels your gains completely, up to $3,000 offsets ordinary wages this year, and the remaining $4,000 carries forward indefinitely to future years.",
			},
			{
				question: "Does buying the exact same ETF in my IRA within 30 days trigger a wash sale?",
				answer:
					"Yes—the IRS [[wash-sale rule|wash-sale-rule]] spans all accounts you (or your spouse) control, including IRAs, permanently disallowing the loss if triggered inside an IRA.",
			},
		],
		stories: [
			{
				era: "2022 Stock & Bond Sell-Off",
				title: "Turning Temporary -18% Drawdowns Into Future Tax Shields",
				summary:
					"During 2022, both US stocks and bonds fell sharply together, leaving recent taxable brokerage buyers sitting on paper losses. Investors who practiced [[Tax-Loss Harvesting|tax-loss-harvesting]]—selling losing shares and immediately buying a non-identical broad index ETF—kept 100% market exposure for the 2023–2024 rebound while banking thousands in tax deductions against future [[Capital Gains|capital-gains]] and wages.",
				takeaway:
					"Wait 366+ days on winners to claim 0%–15% LTCG rates, and harvest temporary market dips cleanly into similar ETFs.",
			},
		],
		scenario: {
			prompt: "Compare selling a winning taxable investment inside 1 year (short-term) vs. holding >1 year (long-term) vs. harvesting losses:",
			primerChoiceId: "mid-ltcg",
			choices: [
				{
					id: "ltcg-zero",
					label: "0% LTCG Sweet Spot ($55k Income)",
					summary: "Shows how lower-income gap years let you realize gains at 0% federal tax.",
					defaults: { ordinaryIncome: 55_000, realizedGain: 12_000, harvestedLoss: 0, status: "single" },
				},
				{
					id: "mid-ltcg",
					label: "Hold >1 Yr vs. Short-Term ($110k Income)",
					summary: "15% LTCG vs. 22%–24% ordinary rates on a $20,000 gain.",
					defaults: { ordinaryIncome: 110_000, realizedGain: 20_000, harvestedLoss: 0, status: "single" },
				},
				{
					id: "high-niit-harvest",
					label: "High Earner + $10k Loss Harvest ($230k)",
					summary: "Crosses the $200k NIIT line and offsets gains with harvested losses.",
					defaults: { ordinaryIncome: 230_000, realizedGain: 30_000, harvestedLoss: 10_000, status: "single" },
				},
			],
			controls: [
				{ id: "ordinaryIncome", kind: "range", label: "Annual Salary / Ordinary Income", min: 30_000, max: 300_000, step: 5_000, unit: "$" },
				{ id: "realizedGain", kind: "range", label: "Realized Profit (Above Cost Basis)", min: 2_000, max: 60_000, step: 2_000, unit: "$" },
				{ id: "harvestedLoss", kind: "range", label: "Capital Losses Harvested This Year", min: 0, max: 30_000, step: 1_000, unit: "$" },
				{
					id: "status",
					kind: "select",
					label: "Filing Status",
					options: [
						{ value: "single", label: "Single" },
						{ value: "mfj", label: "Married Filing Jointly" },
					],
				},
			],
			evaluate: (_choiceId, inputs) => {
				const ordinaryIncome = clamp(getNumInput(inputs, "ordinaryIncome", 110_000), 30_000, MAX_RANGE_DOLLARS);
				const realizedGain = clamp(getNumInput(inputs, "realizedGain", 20_000), 2_000, MAX_RANGE_DOLLARS);
				const harvestedLoss = clamp(getNumInput(inputs, "harvestedLoss", 0), 0, MAX_RANGE_DOLLARS);
				const status = getStrInput(inputs, "status", "single") === "mfj" ? "mfj" : "single";

				const sim = calcCapitalGains({ ordinaryIncome, realizedGain, harvestedLoss, status, year });
				const hasHarvest = harvestedLoss > 0;

				return {
					verdictTitle: hasHarvest
						? `Holding >1 yr + harvesting saves ${fmtUSD(sim.holdingSavings + sim.harvestingSavings)} in federal tax`
						: `Holding >1 year cuts gain tax from ${fmtUSD(sim.shortTermTotalTax)} to ${fmtUSD(sim.longTermTotalTax)} (-${fmtUSD(sim.holdingSavings)})`,
					verdictBody:
						sim.longTermTotalTax === 0
							? `Because your taxable ordinary income sits below the ${year} 0% LTCG ceiling, holding past 1 year drops federal gain tax to $0 (saving ${fmtUSD(sim.holdingSavings)} vs. selling short-term).`
							: `Long-term treatment drops your effective federal tax on the ${fmtUSD(realizedGain)} gain to ${fmtPct(sim.effectiveLtcgRate)}${sim.longTermNiit > 0 ? ` (including ${fmtUSD(sim.longTermNiit)} in 3.8% NIIT)` : ""}.${sim.ordinaryLossOffset > 0 ? ` Extra harvested losses also trimmed ${fmtUSD(sim.ordinaryLossOffset)} of ordinary wages (up to $${b.niit.capitalLossOrdinaryCap.toLocaleString()} cap).` : ""}`,
					verdictTone: sim.longTermTotalTax === 0 || sim.holdingSavings + sim.harvestingSavings > 1_000 ? "good" : "caution",
					metrics: [
						{ label: "Short-Term Tax", value: fmtUSD(sim.shortTermTotalTax), hint: "Sold <= 1 year" },
						{ label: "Long-Term Tax", value: fmtUSD(sim.longTermTotalTax), hint: `${fmtPct(sim.effectiveLtcgRate)} effective` },
						{
							label: hasHarvest ? "After Loss Harvest" : "Waiting 366+ Days Saves",
							value: hasHarvest
								? sim.harvestedTax <= -0.5
									? `-${fmtUSD(-sim.harvestedTax)}`
									: fmtUSD(Math.max(0, sim.harvestedTax))
								: fmtUSD(sim.holdingSavings),
							hint: hasHarvest ? `Saves ${fmtUSD(sim.harvestingSavings)} vs. unharvested` : "Guaranteed tax alpha",
						},
					],
					comparisonColumns: ["Federal Tax", "Net Profit Kept"],
					comparison: [
						{ label: "Tax If Sold Short-Term (<=1 yr)", primaryValue: fmtUSD(sim.shortTermTotalTax), secondaryValue: `${fmtUSD(sim.netProceedsShortTerm)} kept` },
						{ label: "Tax If Held Long-Term (>1 yr)", primaryValue: fmtUSD(sim.longTermTotalTax), secondaryValue: `${fmtUSD(sim.netProceedsLongTerm)} kept` },
						{
							label: "Long-Term + Harvested Losses",
							primaryValue: sim.harvestedTax < 0 ? `Tax credit: ${fmtUSD(-sim.harvestedTax)}` : fmtUSD(sim.harvestedTax),
							secondaryValue: `${fmtUSD(sim.netProceedsHarvested)} kept`,
							highlight: true,
						},
					],
					chartLabel: "Tax Owed Comparison",
					chart: {
						kind: "bar",
						title: "Federal Tax Owed on Gain: Short-Term vs. Long-Term vs. Harvested",
						unit: "$",
						items: [
							{ label: "Short-Term (<=1 yr)", values: [{ name: "Tax Owed", value: Math.round(sim.shortTermTotalTax), color: "#dc2626" }] },
							{ label: "Long-Term (>1 yr)", values: [{ name: "Tax Owed", value: Math.round(sim.longTermTotalTax), color: "#d97706" }] },
							{ label: "With Harvested Losses", values: [{ name: "Tax Owed", value: Math.max(0, Math.round(sim.harvestedTax)), color: "#0f766e" }] },
						],
					},
					alternateChart: {
						label: "Net Proceeds vs. Tax Split",
						chart: {
							kind: "bar",
							title: "Proceeds Kept vs. Federal Tax Owed on Realized Gain",
							unit: "$",
							stacked: true,
							items: [
								{
									label: "Short-Term",
									values: [
										{ name: "Net Profit Kept", value: Math.round(sim.netProceedsShortTerm), color: "#0f766e" },
										{ name: "Federal Tax", value: Math.round(sim.shortTermTotalTax), color: "#dc2626" },
									],
								},
								{
									label: "Long-Term",
									values: [
										{ name: "Net Profit Kept", value: Math.round(sim.netProceedsLongTerm), color: "#0f766e" },
										{ name: "Federal Tax", value: Math.round(sim.longTermTotalTax), color: "#d97706" },
									],
								},
								{
									label: "Harvested LTCG",
									values: [
										{ name: "Net Profit Kept", value: Math.round(sim.netProceedsHarvested), color: "#10b981" },
										{ name: "Federal Tax", value: Math.max(0, Math.round(sim.harvestedTax)), color: "#64748b" },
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
				question: "Up to how much in net capital losses can you deduct against ordinary salary income each year?",
				options: ["$0—losses only offset stock gains", "$3,000 per year (with excess carrying forward)", "$25,000 per year", "Unlimited in the first year"],
				correctIndex: 1,
				explanation: "Net capital losses offset gains dollar-for-dollar first, then deduct up to $3,000/yr against ordinary wages and carry forward indefinitely.",
			},
		],
	},
	{
		slug: "equity-comp-rsus-options",
		number: 3,
		stageId: "stage-7",
		title: "Equity Comp: RSUs, Stock Options & Concentration",
		subtitle: "Why RSUs are taxed like a cash bonus at vest—and why selling on vest avoids both April tax surprises and concentration risk.",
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
				mistake: "Paying tax twice on sold RSUs because your broker's Form 1099-B reports a $0 cost basis.",
				instead:
					"Your W-2 already taxed the [[RSU|rsu]] vest—pull the supplemental equity statement and enter the adjusted [[Cost Basis|cost-basis]] on Form 8949.",
			},
			{
				stakes: "Expired Election / Options",
				mistake: "Missing the 30-day 83(b) window on early-exercised options—or a 90-day post-departure clock.",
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
				question: "If I sell my RSUs the same day they vest, do I owe double taxes?",
				answer:
					"No—your cost basis equals the market price at vest, which you already paid W-2 tax on. Selling immediately creates roughly $0 capital gain or loss.",
			},
			{
				question: "How is a 4-year vesting schedule with a 1-year cliff structured?",
				answer:
					"Under a typical 4-year [[Vesting Schedule|vesting-schedule]], 0% vests during months 1–11, 25% vests at month 12 (the 'cliff'), and the remaining 75% vests quarterly or monthly over years 2–4.",
			},
			{
				question: "What if I truly want to keep a small stake in my company's stock?",
				answer:
					"Use strict position sizing: sell 90%–95% of vested [[RSUs|rsu]] into a diversified index fund and cap company stock below 5%–10% of your total portfolio.",
			},
		],
		stories: [
			{
				era: "2001 Enron & 2022–2023 Tech Layoffs",
				title: "When Both Your Paycheck and Vested Company Stock Crash Together",
				summary:
					"In 2001, Enron employees saw retirement accounts heavy in company stock evaporate to $0 in the same week layoffs hit. In 2022–2023, major tech firms shed 50%–75% in share value alongside widespread layoffs—leaving workers who held un-diversified [[RSUs|rsu]] facing both sudden job loss and massive April tax bills tied to higher vest-day share prices.",
				takeaway:
					"Sell RSUs at vest into broad index funds and reserve any extra tax gap above 22% withholding immediately.",
			},
		],
		scenario: {
			prompt: "You have RSUs vesting on top of your base salary. See your April tax withholding gap and 3-year outcomes:",
			primerChoiceId: "hold-employer",
			choices: [
				{
					id: "sell-diversify",
					label: "Sell at Vest & Diversify into Index Fund",
					summary: "Covers taxes cleanly and compounds at broad-market returns (~7.5%/yr).",
					defaults: { baseSalary: 135_000, vestingValue: 40_000, state: defaultState },
				},
				{
					id: "hold-employer",
					label: "Hold 100% in Employer Stock (High Earner)",
					summary: "Faces a larger 22%-vs-32% April tax gap plus single-stock volatility.",
					defaults: { baseSalary: 185_000, vestingValue: 60_000, state: defaultState },
				},
			],
			controls: [
				{ id: "baseSalary", kind: "range", label: "Annual Base Salary", min: 70_000, max: 250_000, step: 5_000, unit: "$" },
				{ id: "vestingValue", kind: "range", label: "Gross RSU Vesting Value", min: 10_000, max: 160_000, step: 5_000, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Tax State",
					options: stateOptions,
				},
			],
			evaluate: (choiceId, inputs) => {
				const baseSalary = clamp(getNumInput(inputs, "baseSalary", 135_000), 70_000, MAX_RANGE_DOLLARS);
				const vestingValue = clamp(getNumInput(inputs, "vestingValue", 40_000), 10_000, MAX_RANGE_DOLLARS);
				const stateId = parseStateId(getStrInput(inputs, "state", defaultState), defaultState);

				const sim = calcRsuVesting({ baseSalary, vestingValue, stateId, year });
				const hasAprilGap = sim.aprilFedGap > 50;

				return {
					verdictTitle: hasAprilGap
						? `${fmtUSD(sim.netAfterTax)} net kept — reserve ${fmtUSD(sim.aprilFedGap)} extra for April taxes`
						: `${fmtUSD(sim.netAfterTax)} net value after ${fmtPct(sim.effectiveVestTaxRate)} combined vest tax`,
					verdictBody:
						choiceId === "sell-diversify"
							? `Selling immediately locks in ${fmtUSD(sim.netAfterTax)} after-tax (growing to ~${fmtUSD(sim.diversified3Yr)} in 3 yrs at 7.5%) with zero employer crash exposure.${hasAprilGap ? ` Keep ${fmtUSD(sim.aprilFedGap)} in cash since 22% withholding trails your actual federal bracket.` : ""}`
							: `Holding concentrated employer stock leaves ${fmtUSD(sim.netAfterTax)} exposed: a -50% downturn cuts it to ${fmtUSD(sim.heldCrash3Yr)} while your career is at risk too.${hasAprilGap ? ` Plus, April taxes still owe ${fmtUSD(sim.aprilFedGap)} above 22% withholding.` : ""}`,
					verdictTone: choiceId === "sell-diversify" && !hasAprilGap ? "good" : hasAprilGap || choiceId === "hold-employer" ? "caution" : "good",
					metrics: [
						{ label: "Net After-Tax Value", value: fmtUSD(sim.netAfterTax), hint: `${fmtPct(sim.effectiveVestTaxRate)} total vest tax` },
						{
							label: sim.aprilFedGap >= 0 ? "April Fed Tax Gap" : "Fed Over-Withheld",
							value: fmtUSD(Math.abs(sim.aprilFedGap)),
							hint: sim.aprilFedGap >= 0 ? "Actual marginal vs. 22%" : "Refunded on Form 1040",
						},
						{ label: "3-Yr Diversified Index", value: fmtUSD(sim.diversified3Yr), hint: `vs ${fmtUSD(sim.heldCrash3Yr)} in -50% crash` },
					],
					comparisonColumns: ["Sell & Diversify", "Hold / Crash Risk"],
					comparison: [
						{ label: "Gross Vesting Value", primaryValue: fmtUSD(sim.vestingValue), secondaryValue: fmtUSD(sim.vestingValue) },
						{ label: "Total Vest Taxes (Fed + State + FICA)", primaryValue: fmtUSD(sim.totalTax), secondaryValue: fmtUSD(sim.totalTax) },
						{ label: "3-Yr Value: Diversified vs. -50% Crash", primaryValue: fmtUSD(sim.diversified3Yr), secondaryValue: fmtUSD(sim.heldCrash3Yr), highlight: true },
					],
					chartLabel: "3-Yr Scenario Regimes",
					chart: {
						kind: "bar",
						title: "3-Year After-Tax Portfolio Outcome Across Regimes",
						unit: "$",
						items: [
							{ label: "Diversified Index (7.5%/yr)", values: [{ name: "3-Yr Value", value: Math.round(sim.diversified3Yr), color: "#0f766e" }] },
							{ label: "2022-Style Tech Crash (-50%)", values: [{ name: "3-Yr Value", value: Math.round(sim.heldCrash3Yr), color: "#dc2626" }] },
							{ label: "Held Stock: Flat (0%)", values: [{ name: "3-Yr Value", value: Math.round(sim.heldFlat3Yr), color: "#64748b" }] },
							{ label: "Held Stock: +80% Rally", values: [{ name: "3-Yr Value", value: Math.round(sim.heldRally3Yr), color: "#10b981" }] },
						],
					},
					alternateChart: {
						label: "Vesting Tax Waterfall",
						chart: {
							kind: "waterfall",
							title: "RSU Vesting Waterfall: Grant Value to Net Cash Kept",
							unit: "$",
							steps: [
								{ label: "Gross Vest", value: Math.round(sim.vestingValue), isTotal: true, color: "#0284c7" },
								{ label: "22% Fed Withheld", value: -Math.round(sim.withheldFed), color: "#d97706" },
								...(sim.aprilFedGap > 50
									? [{ label: "April Fed Gap", value: -Math.round(sim.aprilFedGap), color: "#dc2626" }]
									: sim.aprilFedGap < -50
										? [{ label: "April Fed Refund", value: Math.round(-sim.aprilFedGap), color: "#10b981" }]
										: []),
								{ label: "State + FICA", value: -Math.round(sim.actualStateTax + sim.actualFicaTax), color: "#64748b" },
								{ label: "Net Cash Kept", value: Math.round(sim.netAfterTax), isTotal: true, color: "#0f766e" },
							],
						},
					},
				};
			},
		},
		quickCheck: [
			{
				question: "When $50,000 of RSUs vest for someone in the 32% federal marginal bracket, what typically creates a surprise April tax bill?",
				options: [
					"RSUs get taxed twice—once as wages and once as property",
					"Employers usually withhold a flat 22% federal rate, leaving a 10% ($5,000) federal gap to settle in April",
					"RSUs are taxed at 50% automatically",
					"Capital gains apply retroactively from the hire date",
				],
				correctIndex: 1,
				explanation: "Standard 22% supplemental withholding falls short whenever your combined income puts you in the 24%–37% brackets.",
			},
		],
	},
	{
		slug: "marriage-joint-taxes-finances",
		number: 4,
		stageId: "stage-7",
		title: "Marriage, Joint Taxes (MFJ) & Splitting Finances",
		subtitle: "When filing jointly delivers a multi-thousand-dollar tax bonus—and why proportional bill splitting beats 50/50 when incomes differ.",
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"Getting married lets two people file one combined tax return—called Married Filing Jointly—which pools both incomes and uses wider tax brackets. It also means deciding how to split rent, groceries, and savings goals as a team.",
					"Talking through both matters because marriage can change your tax bill by thousands of dollars, and money habits are one of the biggest sources of relationship stress. A clear, fair plan for taxes and shared expenses keeps both partners secure and on the same page.",
				],
			},
			{
				heading: "How It Works",
				body: [
					`Filing [[Married Filing Jointly (MFJ)|mfj]] in ${year} doubles the standard deduction from ${singleStd} to ${mfjStd} and doubles federal brackets up through the 24% bracket (${mfj24Cap} taxable). That creates a sizable [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]]: when one spouse earns far more than the other, their combined income drops into wider joint brackets and saves thousands.`,
					"Inside the household, how you divide rent and shared bills shapes daily fairness just as much. When incomes differ ($120,000 vs. $40,000), a strict 50/50 split can leave the lower earner paycheck-to-paycheck while the higher earner piles up cash; splitting bills proportionally by income keeps both partners' breathing room balanced.",
				],
				analogy: {
					title: "Pouring Overflow Into Your Spouse's Empty Lower Buckets",
					body: "Remember how single tax brackets fill up like sequential buckets? When a $120,000 earner and a $40,000 earner file [[Married Filing Jointly|mfj]], their buckets merge to double width—letting the higher earner's top dollars spill out of the 22%–24% buckets down into the lower earner's unused 10% and 12% space.",
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					`Middle-income equal earners are largely tax-neutral under ${year} MFJ brackets; a federal marriage penalty mainly appears once combined taxable income crosses ${mfj35Cap} into the compressed 37% top bracket.`,
					"If either spouse has student loans on [[Income-Driven Repayment (IDR)|idr]], compare Married Filing Separately before defaulting to MFJ—joint [[AGI|agi]] raises IDR payments.",
					"Many couples combine both peace of mind and autonomy with a 'Yours / Mine / Ours' system: one shared account funded proportionally for bills, plus personal discretionary accounts.",
				],
			},
		],
		mistakes: [
			{
				stakes: "April Tax Shock",
				mistake: "Switching both spouses' W-4s to \"Married Filing Jointly\" without checking Step 2 (\"Multiple Jobs\").",
				instead:
					"Omitting Step 2 on [[Form W-4|w4]] tells each payroll system your spouse earns $0—keep both set to Single/MFJ-with-Step-2 or run the IRS Withholding Estimator.",
			},
			{
				stakes: "Pro-Rata Tax Bill",
				mistake: "Attempting a Backdoor Roth IRA while holding pre-tax Traditional or Rollover IRA balances.",
				instead:
					"Roll pre-tax IRAs into a workplace 401(k) before using a [[Backdoor Roth IRA|backdoor-roth]], and use your 30-day wedding window to compare both employers' health plans.",
			},
		],
		myths: [
			{
				myth: "Getting married automatically triggers a 'marriage tax penalty' for most dual-income couples.",
				reality:
					`In ${year}, [[MFJ|mfj]] brackets are an exact 2x multiple of Single brackets all the way through ${mfj24Cap} taxable income—most couples experience zero penalty or a big tax bonus.`,
			},
			{
				myth: "Splitting shared bills 50/50 is always the fairest financial arrangement between partners.",
				reality:
					"When one partner earns 2–3x more, a 50/50 split forces the lower earner to spend most of their paycheck on fixed bills while an income-proportional split preserves equal savings rates.",
			},
			{
				myth: "Filing jointly means both spouses must close every personal bank account and merge every dollar.",
				reality:
					"Tax filing status and household banking are completely separate choices—many married couples file [[MFJ|mfj]] for the tax savings while keeping joint bills + personal spending accounts.",
			},
		],
		faqs: [
			{
				question: `When does a genuine federal marriage penalty still happen in ${year}?`,
				answer:
					`A true [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]] penalty mostly hits two high earners whose combined taxable income crosses ${mfj35Cap} into the 37% MFJ bracket (while single filers don't hit 37% until ${single35Cap} each).`,
			},
			{
				question: "How does an income-proportional bill split actually work each month?",
				answer:
					"Add both gross (or net) incomes together—if Partner A earns 75% of the household total and Partner B earns 25%, Partner A covers 75% of shared bills and Partner B covers 25%.",
			},
			{
				question: "Does marriage affect Roth IRA income phaseouts or student loan repayment?",
				answer:
					"Yes—joint income can push high earners over Roth IRA limits (requiring [[Backdoor Roth|backdoor-roth]]) or raise [[IDR|idr]] student loan payments, which is worth checking before choosing MFJ vs. MFS.",
			},
		],
		stories: [
			{
				era: `2018–${year} Joint Bracket Alignment`,
				title: "Why Most Couples Save Money on Taxes—Even When Household Splits Feel Tight",
				summary:
					`Before 2018, dual-earner couples often hit federal 'marriage penalties' right inside middle-class brackets. Today, [[MFJ|mfj]] doubles single brackets up to ${mfj24Cap} taxable, creating widespread tax bonuses—yet relationship surveys still show money fights spike when unequal-income couples split rent 50/50 instead of proportionally.`,
				takeaway:
					"Claim the MFJ tax bonus where it saves money, and adopt an income-proportional shared bill split so neither partner runs a monthly deficit.",
			},
		],
		scenario: {
			prompt: `Test how combined partner incomes affect ${year} joint taxes (MFJ vs. 2 Single returns) and monthly leftover cash under 50/50 vs. proportional bill splits:`,
			primerChoiceId: "unequal-bonus",
			choices: [
				{
					id: "unequal-bonus",
					label: "Unequal Earners ($120k + $40k · Tax Bonus)",
					summary: "Wider MFJ brackets create a federal tax bonus and proportional splitting protects Partner B.",
					defaults: { incomeA: 120_000, incomeB: 40_000, sharedBills: 3_250, state: defaultState },
				},
				{
					id: "high-dual-penalty",
					label: "Two Top Earners ($450k + $450k · Penalty Zone)",
					summary: `Combined income crosses ${mfj35Cap} taxable into the compressed 37% MFJ bracket.`,
					defaults: { incomeA: 450_000, incomeB: 450_000, sharedBills: 4_500, state: defaultState },
				},
			],
			controls: [
				{ id: "incomeA", kind: "range", label: "Partner A Gross Income", min: 30_000, max: 450_000, step: 10_000, unit: "$" },
				{ id: "incomeB", kind: "range", label: "Partner B Gross Income", min: 0, max: 450_000, step: 10_000, unit: "$" },
				{ id: "sharedBills", kind: "range", label: "Shared Monthly Bills (Rent, Food, Utilities)", min: 1_000, max: 7_000, step: 250, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Residence State",
					options: stateOptions,
				},
			],
			evaluate: (_choiceId, inputs) => {
				const incomeA = clamp(getNumInput(inputs, "incomeA", 120_000), 30_000, MAX_RANGE_DOLLARS);
				const incomeB = clamp(getNumInput(inputs, "incomeB", 40_000), 0, MAX_RANGE_DOLLARS);
				const sharedBills = clamp(getNumInput(inputs, "sharedBills", 3_250), 1_000, MAX_RANGE_DOLLARS);
				const stateId = parseStateId(getStrInput(inputs, "state", defaultState), defaultState);

				const sim = calcMarriageTaxes({ incomeA, incomeB, sharedMonthlyBills: sharedBills, stateId, year });
				const isBonus = sim.marriageDelta > 50;
				const isPenalty = sim.marriageDelta < -50;
				const taxHeadline = isBonus
					? `Marriage Bonus: MFJ saves ${fmtUSD(sim.marriageDelta)}/yr in federal tax`
					: isPenalty
						? `Marriage Penalty: MFJ adds ${fmtUSD(-sim.marriageDelta)}/yr in top brackets`
						: "Tax Neutral: MFJ matches 2 Single federal returns";

				return {
					verdictTitle: taxHeadline,
					verdictBody: `Combined federal tax moves from ${fmtUSD(sim.combinedSingleFedTax)} (2 Single) to ${fmtUSD(sim.mfjFedTax)} (MFJ). Splitting ${fmtUSD(sharedBills)}/mo proportionally (${Math.round(sim.shareA * 100)}% / ${Math.round((1 - sim.shareA) * 100)}%) leaves Partner B ${fmtUSD(sim.leftoverPropB)}/mo vs. ${fmtUSD(sim.leftover50B)}/mo under 50/50.`,
					verdictTone: isPenalty ? "caution" : "good",
					metrics: [
						{ label: "MFJ vs. 2 Single Tax", value: `${sim.marriageDelta >= 0 ? "-" : "+"}${fmtUSD(Math.abs(sim.marriageDelta))}`, hint: isBonus ? "Annual tax bonus" : isPenalty ? "Annual tax penalty" : "Exact 2x brackets" },
						{ label: "50/50 Leftover (A / B)", value: `${fmtUSD(sim.leftover50A)} / ${fmtUSD(sim.leftover50B)}`, hint: `${fmtUSD(sharedBills / 2)} each` },
						{ label: "Proportional Leftover (A / B)", value: `${fmtUSD(sim.leftoverPropA)} / ${fmtUSD(sim.leftoverPropB)}`, hint: `${fmtUSD(sim.propBillA)} / ${fmtUSD(sim.propBillB)} bills` },
					],
					comparisonColumns: ["MFJ / Proportional", "2 Single / 50-50"],
					comparison: [
						{ label: "Combined Federal Tax (MFJ vs. 2 Single)", primaryValue: fmtUSD(sim.mfjFedTax), secondaryValue: fmtUSD(sim.combinedSingleFedTax) },
						{ label: "Partner A Monthly Cash After Bills", primaryValue: fmtUSD(sim.leftoverPropA), secondaryValue: fmtUSD(sim.leftover50A) },
						{ label: "Partner B Monthly Cash After Bills", primaryValue: fmtUSD(sim.leftoverPropB), secondaryValue: fmtUSD(sim.leftover50B), highlight: true },
					],
					chartLabel: "Federal Tax: Single vs. MFJ",
					chart: {
						kind: "bar",
						title: "Combined Annual Federal Income Tax: 2 Single Filers vs. MFJ",
						unit: "$",
						items: [
							{ label: "2 Single Filers", values: [{ name: "Federal Tax", value: Math.round(sim.combinedSingleFedTax), color: "#d97706" }] },
							{ label: "Married Filing Jointly", values: [{ name: "Federal Tax", value: Math.round(sim.mfjFedTax), color: "#0f766e" }] },
						],
					},
					alternateChart: {
						label: "50/50 vs. Proportional Cash",
						chart: {
							kind: "bar",
							title: "Monthly Post-Bill Leftover Cash (Signed Surplus / Deficit)",
							unit: "$",
							items: [
								{
									label: "50/50 Split",
									values: [
										{ name: "Partner A", value: Math.round(sim.leftover50A), color: "#0f766e" },
										{
											name: "Partner B",
											value: Math.round(sim.leftover50B),
											color: sim.leftover50B >= 0 ? "#10b981" : "#dc2626",
										},
									],
								},
								{
									label: "Proportional Split",
									values: [
										{ name: "Partner A", value: Math.round(sim.leftoverPropA), color: "#0f766e" },
										{
											name: "Partner B",
											value: Math.round(sim.leftoverPropB),
											color: sim.leftoverPropB >= 0 ? "#0284c7" : "#dc2626",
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
				question: `Under ${year} federal tax rules, which couple receives the largest MFJ tax bonus compared to filing as two single taxpayers?`,
				options: [
					"Two earners making identical $90,000 salaries",
					"One partner earning $140,000 and the other earning $25,000, because extra income fills unused lower joint brackets",
					"Two partners each earning $450,000",
					"Only couples who own rental properties",
				],
				correctIndex: 1,
				explanation: "Unequal incomes let the higher earner's dollars drop into the lower earner's unused 10%, 12%, and 22% bracket space.",
			},
		],
	},
	{
		slug: "having-kids-childcare-529",
		number: 5,
		stageId: "stage-7",
		title: "Having Kids: Childcare vs. One-Income, Tax Credits & 529s",
		subtitle: `Run the honest dual-income vs. daycare math—plus ${year} DCFSA, CTC, and tax-free 529 compounding.`,
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"Having a child brings major new expenses—especially full-time childcare—alongside helpful tax breaks and 529 plans, which are special investment accounts where money for education grows tax-free.",
					"Looking at the full picture matters because comparing daycare costs to a second paycheck isn't as simple as it looks once taxes, retirement matches, and future career growth are counted. Planning early for both childcare and college takes the guesswork out of big family decisions.",
				],
			},
			{
				heading: "How It Works",
				body: [
					`When new parents weigh paying $18,000–$30,000/yr for daycare against one spouse stepping out of the workforce, comparing gross salary to daycare tuition misses two opposing forces. First, on a joint return, the second paycheck is taxed at the household margin—Partner B's wages stack on top of Partner A's, getting hit immediately at your top federal/state bracket plus 7.65% FICA. Yet working also unlocks the ${year} [[Dependent Care FSA (DCFSA)|dependent-care-fsa]] (${dcfsa} pre-tax limit), preserves employer 401(k) matches, and prevents 5-year salary trajectory losses—while the ${year} [[Child Tax Credit (CTC)|child-tax-credit]] shaves up to ${ctc} directly off your tax bill.`,
					"For future college costs, funding a [[529 Education Savings Plan|529-plan]] early puts 18 years of tax-free compounding on your side. And under SECURE 2.0 rules, up to $35,000 of unused 529 funds can even roll into the child's Roth IRA after 15 years—removing the old fear of 'trapped' college money.",
				],
				analogy: {
					title: "Stacking a Second Paycheck Into the Top Tax Bucket",
					body: `Picture the joint tax buckets from [[Married Filing Jointly|mfj]]: because Partner A's salary fills the lower buckets first, Partner B's wages pour straight into the household's top marginal bucket—making Year-1 daycare look like it eats the whole paycheck. Yet stepping out also steps off a multi-year career escalator of raises, 401(k) matches, and ${year} [[Dependent Care FSA|dependent-care-fsa]] (${dcfsa}) tax savings that outlast daycare years.`,
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Always evaluate childcare over a 5-year career horizon (lost 401(k) match + missed raises), not just Year-1 cash net.",
					"Don't sacrifice your own retirement savings or emergency fund to overfund a 529—students can borrow for tuition, retirees cannot.",
					`Use the ${year} ${dcfsa} DCFSA whenever both spouses have earned income and your employer sponsors one.`,
				],
			},
		],
		mistakes: [
			{
				stakes: "30-Day Cutoff & Forfeiture",
				mistake: "Missing the 30-day birth window for health insurance—or leaving unspent DCFSA funds at year-end.",
				instead:
					"Contact HR right after birth to enroll your newborn within 30 days, and only elect [[Dependent Care FSA|dependent-care-fsa]] dollars you are certain to spend that calendar year.",
			},
			{
				stakes: "Unprotected Family",
				mistake: "Delaying term life insurance and wills—or naming a minor directly as a 401(k) beneficiary.",
				instead:
					"Lock in affordable level-term life insurance once a child depends on your income, draft guardianship wills, and use a trust or UTMA custodian instead of naming minors directly.",
			},
		],
		myths: [
			{
				myth: "If Partner B's entire after-tax paycheck equals the daycare bill, staying home is financially identical.",
				reality:
					"Daycare ends in ~4–5 years when kindergarten starts, whereas leaving the workforce permanently forfeits employer 401(k) matches, Social Security credits, and years of cumulative raises.",
			},
			{
				myth: "Money put into a 529 plan is lost or heavily penalized if your child gets a scholarship or skips college.",
				reality:
					"Scholarships waive the 10% non-qualified penalty (you only owe tax on gains), you can change beneficiaries to another family member, or roll up to $35,000 lifetime into the beneficiary's Roth IRA after 15 years.",
			},
			{
				myth: "Daycare payments come purely out of post-tax dollars—there is no tax shelter for working parents.",
				reality:
					`In ${year}, a [[Dependent Care FSA|dependent-care-fsa]] lets working couples run up to ${dcfsa} of daycare expenses pre-tax—skipping federal income tax and 7.65% FICA immediately.`,
			},
		],
		stories: [
			{
				era: `2023–${year} Childcare Cost Squeeze`,
				title: "When Metro Daycare Rivaled In-State Tuition—and 2026 Raised the DCFSA Cap to $7,500",
				summary:
					`Across major US cities in 2023–2025, infant care routinely climbed past $18,000–$28,000/yr—more than public university tuition. Recognizing the squeeze, Congress raised the annual [[Dependent Care FSA|dependent-care-fsa]] limit from $5,000 to $7,500 and boosted the [[Child Tax Credit|child-tax-credit]] starting in 2026 (${ctc} in ${year})—helping working parents offset a meaningful slice of early-years care.`,
				takeaway:
					`Price childcare against 5-year career compounding, claim the full ${dcfsa} DCFSA + ${ctc} CTC, and start modest automatic 529 gifts early.`,
			},
		],
		faqs: [
			{
				question: `Can we claim both the ${dcfsa} Dependent Care FSA and the Child Tax Credit?`,
				answer:
					`Yes! The ${ctc} [[Child Tax Credit|child-tax-credit]] depends on having a qualifying child under 17 and household [[AGI|agi]], while the ${dcfsa} [[Dependent Care FSA|dependent-care-fsa]] specifically offsets work-related childcare costs (you simply cannot double-dip the same ${dcfsa} for the separate Child and Dependent Care Credit).`,
			},
			{
				question: "How does the 529-to-Roth IRA rollover work if funds are left over?",
				answer:
					`Once a [[529 Plan|529-plan]] has been open for 15+ years, you can roll over up to $35,000 lifetime into a Roth IRA for the beneficiary (subject to annual IRA limits like ${iraCap} in ${year}).`,
			},
			{
				question: "Should new parents fund a 529 before finishing their own retirement match or emergency fund?",
				answer:
					"No—secure your 3–6 month HYSA and workplace 401(k) match first, then direct $100–$300/month (plus grandparent birthday gifts) into a low-cost target-enrollment 529.",
			},
		],
		scenario: {
			prompt: `Compare dual-income + daycare (with ${year} ${dcfsa} DCFSA & ${ctc} CTC) vs. stepping back—plus 18-year 529 college compounding:`,
			primerChoiceId: "dual-dcfsa",
			choices: [
				{
					id: "dual-dcfsa",
					label: `Dual-Income + Daycare + ${year} DCFSA & CTC`,
					summary: "$115k + $75k incomes with $18k daycare and $250/mo 529.",
					defaults: { partnerAIncome: 115_000, partnerBIncome: 75_000, annualChildcare: 18_000, monthly529: 250, state: defaultState },
				},
				{
					id: "high-cost-care",
					label: "High-Cost Metro Daycare ($28k/yr)",
					summary: "Shows when Year-1 cash feels tight while 5-yr career equity still wins.",
					defaults: { partnerAIncome: 130_000, partnerBIncome: 55_000, annualChildcare: 28_000, monthly529: 250, state: defaultState },
				},
				{
					id: "high-earner-529",
					label: "Higher-Income Couple + $500/mo 529",
					summary: "$220k + $110k incomes building a ~$226k tax-free 529 fund.",
					defaults: { partnerAIncome: 220_000, partnerBIncome: 110_000, annualChildcare: 24_000, monthly529: 500, state: defaultState },
				},
			],
			controls: [
				{ id: "partnerAIncome", kind: "range", label: "Partner A Gross Salary", min: 40_000, max: 350_000, step: 10_000, unit: "$" },
				{ id: "partnerBIncome", kind: "range", label: "Partner B Gross Salary", min: 25_000, max: 250_000, step: 5_000, unit: "$" },
				{ id: "annualChildcare", kind: "range", label: "Annual Childcare Cost", min: 6_000, max: 36_000, step: 1_000, unit: "$" },
				{ id: "monthly529", kind: "range", label: "Monthly 529 College Saving", min: 0, max: 1_000, step: 50, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Tax State",
					options: stateOptions,
				},
			],
			evaluate: (_choiceId, inputs) => {
				const partnerAIncome = clamp(getNumInput(inputs, "partnerAIncome", 115_000), 40_000, MAX_RANGE_DOLLARS);
				const partnerBIncome = clamp(getNumInput(inputs, "partnerBIncome", 75_000), 25_000, MAX_RANGE_DOLLARS);
				const annualChildcare = clamp(getNumInput(inputs, "annualChildcare", 18_000), 6_000, MAX_RANGE_DOLLARS);
				const monthly529 = clamp(getNumInput(inputs, "monthly529", 250), 0, MAX_RANGE_DOLLARS);
				const stateId = parseStateId(getStrInput(inputs, "state", defaultState), defaultState);

				const sim = calcChildcareAnd529({
					partnerAIncome,
					partnerBIncome,
					annualChildcare,
					monthly529,
					stateId,
					year,
				});
				const taxOffsetTotal = sim.dcfsaTaxSaved + sim.ctcDelta;

				return {
					verdictTitle:
						sim.year1NetCashFromWorking > -0.5
							? `Working adds +${fmtUSD(Math.max(0, sim.year1NetCashFromWorking))}/yr cash after care (+${fmtCompact(sim.fiveYearWorkingNet)} over 5 yrs)`
							: `Year-1 net cash is -${fmtUSD(-sim.year1NetCashFromWorking)}/yr, yet 5-yr career + 401(k) stays ${sim.fiveYearWorkingNet >= 0 ? "+" : "-"}${fmtCompact(Math.abs(sim.fiveYearWorkingNet))}`,
					verdictBody: `On an MFJ return, Partner B's ${fmtUSD(partnerBIncome)} faces ${fmtPct(sim.effectiveMarginalRateOnB)} incremental tax (${fmtUSD(sim.incrementalTaxOnB)}). Running ${fmtUSD(sim.dcfsaUsed)} through a ${year} DCFSA saves ${fmtUSD(sim.dcfsaTaxSaved)} in tax, while ${fmtUSD(monthly529)}/mo in a 529 reaches ${fmtCompact(sim.final529Balance)} by age 18 (${fmtUSD(sim.taxFree529Advantage)} ahead of taxable).`,
					verdictTone:
						sim.year1NetCashFromWorking >= 10_000
							? "good"
							: sim.fiveYearWorkingNet >= 0
								? "caution"
								: "warn",
					metrics: [
						{
							label: "Year-1 Cash Net (2nd Income)",
							value: `${sim.year1NetCashFromWorking > -0.5 ? "+" : "-"}${fmtUSD(Math.abs(sim.year1NetCashFromWorking))}`,
							hint: `After tax + ${fmtUSD(annualChildcare)} care`,
						},
						{
							label: "5-Yr Working Career Equity",
							value: fmtCompact(sim.fiveYearWorkingNet),
							hint: `Includes ${fmtCompact(sim.career5YrValue)} match + raises`,
						},
						{
							label: "18-Yr Tax-Free 529 Fund",
							value: fmtCompact(sim.final529Balance),
							hint: `+${fmtUSD(sim.taxFree529Advantage)} vs taxable`,
						},
					],
					comparisonColumns: ["Dual-Income + 529", "1-Income / Taxable"],
					comparison: [
						{
							label: "Year-1 Net Cash From 2nd Job",
							primaryValue: fmtUSD(sim.year1NetCashFromWorking),
							secondaryValue: "$0 (no daycare bill)",
						},
						{
							label: `${year} DCFSA + CTC Household Benefit`,
							primaryValue: fmtUSD(sim.dcfsaTaxSaved + sim.ctcTwo),
							secondaryValue: fmtUSD(sim.ctcTwo - sim.ctcDelta),
						},
						{
							label: `18-Yr College Fund (${fmtUSD(monthly529)}/mo)`,
							primaryValue: fmtUSD(sim.final529Balance),
							secondaryValue: fmtUSD(sim.finalTaxableBalance),
							highlight: true,
						},
					],
					chartLabel: "2nd Income Net Waterfall",
					chart: {
						kind: "waterfall",
						title: "What Partner B's Income Truly Nets in Year 1 (After Taxes & Daycare)",
						unit: "$",
						steps: [
							{ label: "Partner B Gross", value: Math.round(partnerBIncome), isTotal: true, color: "#0284c7" },
							{ label: "Incremental Tax", value: -Math.round(sim.incrementalTaxOnB), color: "#d97706" },
							{ label: "Annual Childcare", value: -Math.round(sim.annualChildcare), color: "#dc2626" },
							{ label: `${year} DCFSA + CTC`, value: Math.round(taxOffsetTotal), color: "#10b981" },
							{
								label: "Year-1 Net Cash",
								value: Math.round(sim.year1NetCashFromWorking),
								isTotal: true,
								color: sim.year1NetCashFromWorking >= 0 ? "#0f766e" : "#dc2626",
							},
						],
					},
					alternateChart: {
						label: "18-Yr 529 Growth",
						chart: {
							kind: "area",
							title: "18-Year 529 College Plan: Contributions vs. Tax-Free Compounding (7.5%)",
							xLabel: "Years",
							yFormat: "$",
							series: [
								{
									name: "Cash Contributed",
									color: "#64748b",
									points: sim.series529.map((p) => ({ x: p.year, y: Math.round(p.contributed) })),
								},
								{
									name: "Tax-Free 529 Growth",
									color: "#0f766e",
									points: sim.series529.map((p) => ({ x: p.year, y: Math.max(0, Math.round(p.taxFreeGrowth)) })),
								},
							],
						},
					},
				};
			},
		},
		quickCheck: [
			{
				question: `Under ${year} IRS rules, what happens if you contribute ${dcfsa} to a Dependent Care FSA for qualifying daycare?`,
				options: [
					"You owe a 10% early withdrawal penalty immediately",
					`That ${dcfsa} escapes federal income tax and 7.65% FICA payroll taxes`,
					"You permanently forfeit the Child Tax Credit",
					"It locks the money until your child turns 18",
				],
				correctIndex: 1,
				explanation: `In ${year}, up to ${dcfsa} in a Dependent Care FSA skips federal income and FICA taxes, while still letting qualifying households claim the ${ctc} Child Tax Credit.`,
			},
		],
	},
	{
		slug: "fire-savings-rate",
		number: 6,
		stageId: "stage-7",
		title: "Early Retirement (FIRE) & Savings Rate Math",
		subtitle: "Why your savings rate—not just your salary—controls how many years remain until work becomes optional.",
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
				mistake: "Omitting post-employer health insurance (ACA) and withdrawal taxes from your FIRE budget.",
				instead:
					"Include realistic ACA marketplace premiums, out-of-pocket medical buffers, and taxes before multiplying annual spending by 25x–30x for your [[FIRE|fire]] target.",
			},
			{
				stakes: "Locked Until 59½",
				mistake: "Putting 100% of assets in 401(k)/IRAs without planning a penalty-free early-access bridge.",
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
				question: "Is 25x annual spending (the 4% rule) safe for a 45- or 50-year early retirement?",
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
				title: "How Saving 50%+ Turned Ordinary Engineering Salaries Into Retirement at Age 30",
				summary:
					"Pete Adeney ('Mr. Money Mustache') and his wife retired from regular tech engineering salaries around age 30 by biking instead of financing two new SUVs, living near work, and banking well over 50% of after-tax pay in broad index funds—demonstrating the simple math that your [[Savings Rate|savings-rate]] dictates years to FI far more than chasing a $500k executive salary.",
				takeaway:
					"Raising your savings rate cuts both years remaining to FI and the 25x lifestyle target you need to reach [[Coast FIRE|coast-fire]].",
			},
		],
		scenario: {
			prompt: "Explore how savings rate, existing investments, and real returns shift your Financial Independence (25x spending) and Coast FIRE milestones (modeled from age 28):",
			primerChoiceId: "fire-45",
			choices: [
				{
					id: "standard-15",
					label: "Conventional 15% Savings Rate",
					summary: "Steady standard path—relies on a full ~40-year career.",
					defaults: { afterTaxIncome: 85_000, savingsRatePct: 15, currentPortfolio: 20_000, realReturnPct: 6 },
				},
				{
					id: "fire-45",
					label: "Aggressive 45% FIRE Savings Rate",
					summary: "High savings rate cuts both years to save and 25x spending target.",
					defaults: { afterTaxIncome: 85_000, savingsRatePct: 45, currentPortfolio: 20_000, realReturnPct: 6 },
				},
				{
					id: "coast-starter",
					label: "Coast FIRE Milestone ($180k Head Start)",
					summary: "Shows when existing capital already guarantees age-65 FI.",
					defaults: { afterTaxIncome: 85_000, savingsRatePct: 30, currentPortfolio: 180_000, realReturnPct: 6 },
				},
			],
			controls: [
				{ id: "afterTaxIncome", kind: "range", label: "After-Tax Annual Income", min: 40_000, max: 220_000, step: 5_000, unit: "$" },
				{ id: "savingsRatePct", kind: "range", label: "Savings Rate (% of After-Tax Pay)", min: 10, max: 70, inputMax: 100, step: 5, unit: "%" },
				{ id: "currentPortfolio", kind: "range", label: "Current Invested Portfolio", min: 0, max: 400_000, step: 10_000, unit: "$" },
				{ id: "realReturnPct", kind: "range", label: "Real Annual Return (After Inflation)", min: 4, max: 8, step: 0.5, unit: "%" },
			],
			evaluate: (_choiceId, inputs) => {
				const afterTaxIncome = clamp(getNumInput(inputs, "afterTaxIncome", 85_000), 40_000, MAX_RANGE_DOLLARS);
				const savingsRatePct = clamp(getNumInput(inputs, "savingsRatePct", 45), 10, 100);
				const currentPortfolio = clamp(getNumInput(inputs, "currentPortfolio", 20_000), 0, MAX_RANGE_DOLLARS);
				const realReturnPct = clamp(getNumInput(inputs, "realReturnPct", 6), 4, MAX_RANGE_PCT);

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
					verdictTone: sim.yearsToFi !== null && sim.yearsToFi <= 22 ? "good" : sim.yearsToFi !== null && sim.yearsToFi <= 35 ? "caution" : "warn",
					metrics: [
						{
							label: "Years to FI (25x)",
							value: sim.yearsToFi !== null ? `${sim.yearsToFi} yrs` : "> 55 yrs",
							hint: sim.fiAge !== null ? `Age ${sim.fiAge} from age 28` : "Increase savings rate",
						},
						{ label: "25x FI Target (4% Rule)", value: fmtCompact(sim.fiTarget), hint: `${fmtUSD(sim.annualSpending)}/yr spending` },
						{
							label: "Coast FIRE Target (Age 65)",
							value: fmtCompact(sim.coastFireTarget),
							hint: sim.isCoastReached ? "Reached! $0 more hits FI by 65" : `${fmtUSD(sim.coastFireTarget - currentPortfolio)} left`,
						},
					],
					comparisonColumns: ["Primary Metric", "Comparison / Status"],
					comparison: [
						{ label: "Annual Savings vs. Spending", primaryValue: `${fmtUSD(sim.annualSavings)} saved`, secondaryValue: `${fmtUSD(sim.annualSpending)} spent` },
						{ label: "Coast FIRE Milestone (Age 65)", primaryValue: fmtUSD(sim.coastFireTarget), secondaryValue: sim.isCoastReached ? "Reached" : "In progress" },
						{ label: "Full 25x FI Target", primaryValue: fmtUSD(sim.fiTarget), secondaryValue: sim.yearsToFi !== null ? `${sim.yearsToFi} yrs` : "> 55 yrs", highlight: true },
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
								points: sim.series.map((p) => ({ x: p.year, y: Math.round(p.portfolio) })),
							},
							{
								name: "25x FI Target",
								color: "#d97706",
								points: sim.series.map((p) => ({ x: p.year, y: Math.round(p.fiTarget) })),
							},
						],
					},
					alternateChart: {
						label: "Years by Savings Rate",
						chart: {
							kind: "bar",
							title: "Years to FI Across Savings Rates (Same Income & Starting Portfolio)",
							unit: "yrs",
							items: sim.rateBenchmarks.map((b) => ({
								label: `${b.savingsRatePct}% Saved`,
								values: [
									{
										name: "Years to FI",
										value: b.yearsToFi,
										color: b.savingsRatePct === savingsRatePct ? "#0f766e" : b.savingsRatePct >= 45 ? "#10b981" : "#64748b",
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
				question: "If your annual living expenses are $44,000, what is your 4%-rule Financial Independence (FI) target?",
				options: ["$440,000 (10x)", "$660,000 (15x)", "$1,100,000 (25x)", "$2,200,000 (50x)"],
				correctIndex: 2,
				explanation: "Dividing $44,000 by 0.04 (4%) equals 25x annual expenses, or $1,100,000.",
			},
		],
	},
	];
}
