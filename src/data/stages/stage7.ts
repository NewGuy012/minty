import { HSA_2026, NIIT_2026, parseStateId } from "../../finance/benchmarks.ts";
import {
	calcCapitalGains,
	calcFireTimeline,
	calcHsaVsPpo,
	calcMarriageTaxes,
	calcRsuVesting,
	clamp,
	fmtCompact,
	fmtPct,
	fmtUSD,
} from "../../finance/math.ts";
import { getNumInput, getStrInput, type Lesson } from "../types.ts";

export const STAGE_7_LESSONS: Lesson[] = [
	{
		slug: "health-insurance-hsa",
		number: 1,
		stageId: "stage-7",
		title: "Health Insurance & The HSA Triple Tax Advantage",
		subtitle: "Why a higher deductible paired with an HSA often beats a pricier low-deductible PPO—and builds stealth retirement wealth.",
		readMinutes: 4,
		sections: [
			{
				heading: "How it works: total annual cost + the only triple-tax-free account",
				body: [
					"Comparing health insurance solely by deductible ignores guaranteed monthly premiums. A [[High-Deductible Health Plan (HDHP)|hdhp]] charges much lower premiums and caps catastrophic bills at your [[Out-of-Pocket Maximum|out-of-pocket-max]] ($8,500 self max in 2026), while unlocking access to a [[Health Savings Account (HSA)|hsa]].",
					"For 2026, the IRS lets you and your employer contribute up to $4,400 self ($8,750 family) into an HSA. Payroll HSA dollars skip federal tax, state income tax (in nearly every state), AND 7.65% FICA—then grow tax-free and come out 100% tax-free for qualified medical care forever.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Always compare worst-case exposure (annual premium + OOP max − employer HSA seed − tax savings), not just co-pays.",
					"If cash flow allows, invest your HSA in index funds and save medical receipts—there is no deadline to reimburse yourself.",
					"HSA dollars never expire at year-end (unlike an FSA), and after age 65 non-medical withdrawals simply pay ordinary income tax like a Traditional IRA.",
				],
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
					"That 'use-it-or-lose-it' rule applies to FSAs, never to an [[HSA|hsa]]. Unused HSA balances roll over permanently and can be invested like a retirement account.",
			},
			{
				myth: "You have to submit medical receipts in the same year you paid the bill.",
				reality:
					"IRS rules let you pay today's bills out of checking, let your [[HSA|hsa]] compound tax-free for 20+ years, and reimburse yourself tax-free later with saved receipts.",
			},
		],
		faqs: [
			{
				question: "What makes a health plan legally eligible for an HSA in 2026?",
				answer:
					"Under Rev. Proc. 2025-19, an [[HDHP|hdhp]] must have at least a $1,700 self deductible ($3,400 family) and cap annual out-of-pocket costs at $8,500 self ($17,000 family).",
			},
			{
				question: "Does the $4,400 IRS limit include my employer's contribution?",
				answer:
					"Yes. Your payroll contributions plus any employer seed together cannot exceed $4,400 for self-only coverage (or $8,750 for family coverage) in 2026.",
			},
			{
				question: "Should I pick an HDHP if I expect frequent specialist visits and tight cash reserves?",
				answer:
					"Not necessarily—if you cannot cover the deductible or [[Out-of-Pocket Maximum|out-of-pocket-max]] in cash yet, a PPO smooths monthly bills until your emergency fund catches up.",
			},
		],
		scenario: {
			prompt: "Compare an HDHP ($2,000 deductible, $6,000 OOP max, $500 employer HSA seed) against a lower-deductible PPO ($500 deductible, $3,500 OOP max):",
			primerChoiceId: "hdhp-healthy",
			choices: [
				{
					id: "hdhp-healthy",
					label: "HDHP + Max HSA (Typical $750 Care Yr)",
					summary: "Lower premiums + full $4,400 IRS HSA limit invested tax-free.",
					defaults: { grossIncome: 75_000, expectedMedical: 750, hsaContrib: 3_900, state: "ca" },
				},
				{
					id: "hdhp-surgery",
					label: "HDHP + Max HSA (Heavy $6,000 Care Yr)",
					summary: "Tests whether premium savings + HSA tax break still hold in a surgery year.",
					defaults: { grossIncome: 75_000, expectedMedical: 6_000, hsaContrib: 3_900, state: "ca" },
				},
				{
					id: "ppo-compare",
					label: "Traditional Low-Deductible PPO ($0 HSA)",
					summary: "Higher monthly premiums for predictable low co-pays and no HSA access.",
					defaults: { grossIncome: 75_000, expectedMedical: 750, hsaContrib: 0, state: "ca" },
				},
			],
			controls: [
				{ id: "grossIncome", kind: "range", label: "Annual Gross Income", min: 40_000, max: 180_000, step: 5_000, unit: "$" },
				{ id: "expectedMedical", kind: "range", label: "Annual Covered Medical Bills", min: 0, max: 10_000, step: 250, unit: "$" },
				{ id: "hsaContrib", kind: "range", label: `Your HSA Contribution (+$500 seed, max $${HSA_2026.selfLimit.toLocaleString()})`, min: 0, max: 3_900, step: 100, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Work State",
					options: [
						{ value: "ca", label: "California (progressive)" },
						{ value: "tx", label: "Texas (0% state tax)" },
						{ value: "co", label: "Colorado (4.4% flat)" },
						{ value: "il", label: "Illinois (4.95% flat)" },
						{ value: "ny", label: "New York (progressive)" },
					],
				},
			],
			evaluate: (choiceId, inputs) => {
				const grossIncome = clamp(getNumInput(inputs, "grossIncome", 75_000), 40_000, 180_000);
				const expectedMedical = clamp(getNumInput(inputs, "expectedMedical", 750), 0, 10_000);
				const hsaContrib = clamp(getNumInput(inputs, "hsaContrib", 3_900), 0, 3_900);
				const stateId = parseStateId(getStrInput(inputs, "state", "ca"));

				const sim = calcHsaVsPpo({
					grossIncome,
					expectedMedical,
					hsaEmployeeContrib: hsaContrib,
					stateId,
				});
				const isPpoChoice = choiceId === "ppo-compare";
				const winnerLabel = sim.annualSavingsVsPpo >= 0 ? "HDHP + HSA wins" : "PPO wins";
				const hsaWealthLead = sim.hsa20YrBalance - sim.taxable20YrAfterTax;

				return {
					verdictTitle: isPpoChoice
						? `PPO net cost is ${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)} on HDHP+HSA`
						: `${winnerLabel} Year 1 by ${fmtUSD(Math.abs(sim.annualSavingsVsPpo))}`,
					verdictBody:
						sim.annualSavingsVsPpo >= 0
							? `After ${fmtUSD(sim.employerSeed)} employer seed and ${fmtUSD(sim.hsaTaxSaved)} immediate payroll tax savings, HDHP+HSA costs ${fmtUSD(sim.hdhpNetCost)} net vs. ${fmtUSD(sim.ppoNetCost)} on the PPO—while building ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`
							: `At ${fmtUSD(expectedMedical)} in medical bills, the PPO edges ahead by ${fmtUSD(-sim.annualSavingsVsPpo)} on Year-1 cash cost (${fmtUSD(sim.ppoNetCost)} vs. ${fmtUSD(sim.hdhpNetCost)}). Investing the HSA still builds ${fmtCompact(sim.hsa20YrBalance)} tax-free over 20 years.`,
					verdictTone: (!isPpoChoice && sim.annualSavingsVsPpo >= 0) || (isPpoChoice && sim.annualSavingsVsPpo < 0) ? "good" : "caution",
					metrics: [
						{ label: "HDHP + HSA 1-Yr Net", value: fmtUSD(sim.hdhpNetCost), hint: `${fmtUSD(sim.hdhpOop)} OOP + ${fmtUSD(sim.hdhpPremium)} prem.` },
						{ label: "PPO 1-Yr Net Cost", value: fmtUSD(sim.ppoNetCost), hint: `${fmtUSD(sim.ppoOop)} OOP + ${fmtUSD(sim.ppoPremium)} prem.` },
						{ label: "20-Yr Tax-Free HSA", value: fmtCompact(sim.hsa20YrBalance), hint: `+${fmtUSD(hsaWealthLead)} vs taxable` },
					],
					comparison: [
						{ label: "Annual Premiums", primaryValue: fmtUSD(sim.hdhpPremium), secondaryValue: fmtUSD(sim.ppoPremium) },
						{ label: "Out-of-Pocket Care", primaryValue: fmtUSD(sim.hdhpOop), secondaryValue: fmtUSD(sim.ppoOop) },
						{ label: "Employer Seed + Tax Break", primaryValue: `-${fmtUSD(sim.employerSeed + sim.hsaTaxSaved)}`, secondaryValue: "$0" },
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
				heading: "How it works: stacking capital gains on top of your paycheck",
				body: [
					"Once you sell an investment in a taxable brokerage account, you only owe tax on the profit above your [[Cost Basis|cost-basis]]—never on your original principal. If you held the shares for 1 year or less, short-term [[Capital Gains|capital-gains]] are taxed at your full ordinary income bracket (10%–37%).",
					"Hold for 366 days or longer, and 2026 long-term rates drop sharply: 0% up to $49,450 taxable income ($98,900 joint), 15% up to $545,500 ($613,700 joint), and 20% above—plus a 3.8% Net Investment Income Tax (NIIT) once income clears $200,000 ($250,000 joint). During dips, [[Tax-Loss Harvesting|tax-loss-harvesting]] locks in losses to cancel gains dollar-for-dollar.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Waiting until day 366 before selling a winning stock routinely slashes your tax bill by 7–17 percentage points.",
					"If harvested losses exceed your realized gains, you can deduct up to $3,000/yr against ordinary salary and carry extra losses forward forever.",
					"Watch the 30-day Wash-Sale Rule: wait 31 days—or swap into a non-identical index ETF—when harvesting a loss.",
				],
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
					"Under 2026 IRS brackets, single filers with taxable income under $49,450 (roughly $65,550 gross after the $16,100 standard deduction) pay 0% federal tax on [[Long-Term Capital Gains|capital-gains]].",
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
					"Qualified dividends from US and major international index ETFs receive the same favorable 0%/15%/20% [[Long-Term Capital Gains|capital-gains]] tax brackets as long-term stock sales.",
			},
			{
				question: "What happens if I realize $12,000 in losses and only $5,000 in gains this year?",
				answer:
					"The first $5,000 cancels your gains completely, up to $3,000 offsets ordinary wages this year, and the remaining $4,000 carries forward indefinitely to future years.",
			},
			{
				question: "Does buying the exact same ETF in my IRA within 30 days trigger a wash sale?",
				answer:
					"Yes—the IRS wash-sale rule spans all accounts you (or your spouse) control, including IRAs, permanently disallowing the loss if triggered inside an IRA.",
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
				const ordinaryIncome = clamp(getNumInput(inputs, "ordinaryIncome", 110_000), 30_000, 300_000);
				const realizedGain = clamp(getNumInput(inputs, "realizedGain", 20_000), 2_000, 60_000);
				const harvestedLoss = clamp(getNumInput(inputs, "harvestedLoss", 0), 0, 30_000);
				const status = getStrInput(inputs, "status", "single") === "mfj" ? "mfj" : "single";

				const sim = calcCapitalGains({ ordinaryIncome, realizedGain, harvestedLoss, status });
				const hasHarvest = harvestedLoss > 0;

				return {
					verdictTitle: hasHarvest
						? `Holding >1 yr + harvesting saves ${fmtUSD(sim.holdingSavings + sim.harvestingSavings)} in federal tax`
						: `Holding >1 year cuts gain tax from ${fmtUSD(sim.shortTermTotalTax)} to ${fmtUSD(sim.longTermTotalTax)} (-${fmtUSD(sim.holdingSavings)})`,
					verdictBody:
						sim.longTermTotalTax === 0
							? `Because your taxable ordinary income sits below the 2026 0% LTCG ceiling, holding past 1 year drops federal gain tax to $0 (saving ${fmtUSD(sim.holdingSavings)} vs. selling short-term).`
							: `Long-term treatment drops your effective federal tax on the ${fmtUSD(realizedGain)} gain to ${fmtPct(sim.effectiveLtcgRate)}${sim.longTermNiit > 0 ? ` (including ${fmtUSD(sim.longTermNiit)} in 3.8% NIIT)` : ""}.${sim.ordinaryLossOffset > 0 ? ` Extra harvested losses also trimmed ${fmtUSD(sim.ordinaryLossOffset)} of ordinary wages (up to $${NIIT_2026.capitalLossOrdinaryCap.toLocaleString()} cap).` : ""}`,
					verdictTone: sim.longTermTotalTax === 0 || sim.holdingSavings + sim.harvestingSavings > 1_000 ? "good" : "caution",
					metrics: [
						{ label: "Short-Term Tax", value: fmtUSD(sim.shortTermTotalTax), hint: "Sold <= 1 year" },
						{ label: "Long-Term Tax", value: fmtUSD(sim.longTermTotalTax), hint: `${fmtPct(sim.effectiveLtcgRate)} effective` },
						{
							label: hasHarvest ? "After Loss Harvest" : "Waiting 366+ Days Saves",
							value: hasHarvest
								? sim.harvestedTax < 0
									? `-${fmtUSD(-sim.harvestedTax)}`
									: fmtUSD(sim.harvestedTax)
								: fmtUSD(sim.holdingSavings),
							hint: hasHarvest ? `Saves ${fmtUSD(sim.harvestingSavings)} vs. unharvested` : "Guaranteed tax alpha",
						},
					],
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
				heading: "How it works: vesting creates W-2 income (often under-withheld at 22%)",
				body: [
					"[[Restricted Stock Units (RSUs)|rsu]] aren't tax-free gifts waiting for a capital gain—each slice on your [[Vesting Schedule|vesting-schedule]] is taxed as ordinary W-2 wages on the day shares land in your account. Your cost basis resets to that vesting-day market price, so selling immediately owes $0 extra capital gains tax.",
					"The hidden trap is tax withholding: most payroll systems withhold only a flat 22% federal supplemental rate (up to $1M). If your combined salary + RSUs puts you in the 24%, 32%, or 35% marginal bracket, you owe the leftover gap come April—and keeping the remaining shares stacks [[Concentration Risk|concentration-risk]] right on top of your paycheck.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Ask yourself: 'If my employer handed me $40,000 cash today, would I immediately spend 100% buying my own company's stock?' If not, sell RSUs at vest and diversify.",
					"Set aside the April tax gap (your marginal federal rate minus 22%) into an HYSA or pay quarterly estimated taxes whenever you're above the 22% bracket.",
					"Stock options (ISOs/NSOs) require upfront cash to exercise and carry AMT or ordinary spread risk—never exercise blind without modeling worst-case illiquidity.",
				],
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
		scenario: {
			prompt: "You have RSUs vesting on top of your base salary. See your April tax withholding gap and 3-year outcomes:",
			primerChoiceId: "hold-employer",
			choices: [
				{
					id: "sell-diversify",
					label: "Sell at Vest & Diversify into Index Fund",
					summary: "Covers taxes cleanly and compounds at broad-market returns (~7.5%/yr).",
					defaults: { baseSalary: 135_000, vestingValue: 40_000, state: "ca" },
				},
				{
					id: "hold-employer",
					label: "Hold 100% in Employer Stock (High Earner)",
					summary: "Faces a larger 22%-vs-32% April tax gap plus single-stock volatility.",
					defaults: { baseSalary: 185_000, vestingValue: 60_000, state: "ca" },
				},
			],
			controls: [
				{ id: "baseSalary", kind: "range", label: "Annual Base Salary", min: 70_000, max: 250_000, step: 5_000, unit: "$" },
				{ id: "vestingValue", kind: "range", label: "Gross RSU Vesting Value", min: 10_000, max: 160_000, step: 5_000, unit: "$" },
				{
					id: "state",
					kind: "select",
					label: "Tax State",
					options: [
						{ value: "ca", label: "California (progressive)" },
						{ value: "tx", label: "Texas (0% state tax)" },
						{ value: "co", label: "Colorado (4.4% flat)" },
						{ value: "il", label: "Illinois (4.95% flat)" },
						{ value: "ny", label: "New York (progressive)" },
					],
				},
			],
			evaluate: (choiceId, inputs) => {
				const baseSalary = clamp(getNumInput(inputs, "baseSalary", 135_000), 70_000, 250_000);
				const vestingValue = clamp(getNumInput(inputs, "vestingValue", 40_000), 10_000, 160_000);
				const stateId = parseStateId(getStrInput(inputs, "state", "ca"));

				const sim = calcRsuVesting({ baseSalary, vestingValue, stateId });
				const hasAprilGap = sim.aprilFedGap > 50;
				const breakdownItems =
					sim.aprilFedGap > 0
						? [
								{ label: "Net After-Tax Value", value: Math.round(sim.netAfterTax), color: "#0f766e" },
								{ label: "22% Fed Withheld", value: Math.round(sim.withheldFed), color: "#0284c7" },
								{ label: "April Fed Tax Gap", value: Math.round(sim.aprilFedGap), color: "#dc2626" },
								{ label: "State + FICA Tax", value: Math.round(sim.actualStateTax + sim.actualFicaTax), color: "#d97706" },
							]
						: [
								{ label: "Net After-Tax Value", value: Math.round(sim.netAfterTax), color: "#0f766e" },
								{ label: "Federal Tax", value: Math.round(sim.actualFedTax), color: "#0284c7" },
								{ label: "State + FICA Tax", value: Math.round(sim.actualStateTax + sim.actualFicaTax), color: "#d97706" },
							];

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
							{ label: "Held Stock: -50% Crash", values: [{ name: "3-Yr Value", value: Math.round(sim.heldCrash3Yr), color: "#dc2626" }] },
							{ label: "Held Stock: Flat (0%)", values: [{ name: "3-Yr Value", value: Math.round(sim.heldFlat3Yr), color: "#64748b" }] },
							{ label: "Held Stock: +80% Rally", values: [{ name: "3-Yr Value", value: Math.round(sim.heldRally3Yr), color: "#10b981" }] },
						],
					},
					alternateChart: {
						label: "Vesting Tax Breakdown",
						chart: {
							kind: "breakdown",
							title: "Where Your Vesting Grant Dollars Go",
							totalLabel: fmtUSD(sim.vestingValue),
							unit: "$",
							items: breakdownItems,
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
				heading: "How it works: MFJ tax brackets and household cash splitting",
				body: [
					"Filing [[Married Filing Jointly (MFJ)|mfj]] in 2026 doubles the standard deduction from $16,100 to $32,200 and doubles federal brackets up through the 24% bracket ($403,550 taxable). That creates a sizable [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]]: when one spouse earns far more than the other, their combined income drops into wider joint brackets and saves thousands.",
					"Inside the household, how you divide rent and shared bills shapes daily fairness just as much. When incomes differ ($120,000 vs. $40,000), a strict 50/50 split can leave the lower earner paycheck-to-paycheck while the higher earner piles up cash; splitting bills proportionally by income keeps both partners' breathing room balanced.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Middle-income equal earners are largely tax-neutral under 2026 MFJ brackets; a federal marriage penalty mainly appears once combined taxable income crosses $768,700 into the compressed 37% top bracket.",
					"If either spouse has student loans on Income-Driven Repayment (IDR), compare Married Filing Separately before defaulting to MFJ—joint AGI raises IDR payments.",
					"Many couples combine both peace of mind and autonomy with a 'Yours / Mine / Ours' system: one shared account funded proportionally for bills, plus personal discretionary accounts.",
				],
			},
		],
		myths: [
			{
				myth: "Getting married automatically triggers a 'marriage tax penalty' for most dual-income couples.",
				reality:
					"In 2026, [[MFJ|mfj]] brackets are an exact 2x multiple of Single brackets all the way through $403,550 taxable income—most couples experience zero penalty or a big tax bonus.",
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
				question: "When does a genuine federal marriage penalty still happen in 2026?",
				answer:
					"A true [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]] penalty mostly hits two high earners whose combined taxable income crosses $768,700 into the 37% MFJ bracket (while single filers don't hit 37% until $640,600 each).",
			},
			{
				question: "How does an income-proportional bill split actually work each month?",
				answer:
					"Add both gross (or net) incomes together—if Partner A earns 75% of the household total and Partner B earns 25%, Partner A covers 75% of shared bills and Partner B covers 25%.",
			},
			{
				question: "Does marriage affect Roth IRA income phaseouts or student loan repayment?",
				answer:
					"Yes—joint income can push high earners over Roth IRA limits (requiring Backdoor Roth) or raise IDR student loan payments, which is worth checking before choosing MFJ vs. MFS.",
			},
		],
		scenario: {
			prompt: "Test how combined partner incomes affect 2026 joint taxes (MFJ vs. 2 Single returns) and monthly leftover cash under 50/50 vs. proportional bill splits:",
			primerChoiceId: "unequal-bonus",
			choices: [
				{
					id: "unequal-bonus",
					label: "Unequal Earners ($120k + $40k · Tax Bonus)",
					summary: "Wider MFJ brackets create a federal tax bonus and proportional splitting protects Partner B.",
					defaults: { incomeA: 120_000, incomeB: 40_000, sharedBills: 3_250, state: "ca" },
				},
				{
					id: "high-dual-penalty",
					label: "Two Top Earners ($450k + $450k · Penalty Zone)",
					summary: "Combined income crosses $768,700 taxable into the compressed 37% MFJ bracket.",
					defaults: { incomeA: 450_000, incomeB: 450_000, sharedBills: 4_500, state: "ca" },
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
					options: [
						{ value: "ca", label: "California (progressive)" },
						{ value: "tx", label: "Texas (0% state tax)" },
						{ value: "co", label: "Colorado (4.4% flat)" },
						{ value: "il", label: "Illinois (4.95% flat)" },
						{ value: "ny", label: "New York (progressive)" },
					],
				},
			],
			evaluate: (_choiceId, inputs) => {
				const incomeA = clamp(getNumInput(inputs, "incomeA", 120_000), 30_000, 450_000);
				const incomeB = clamp(getNumInput(inputs, "incomeB", 40_000), 0, 450_000);
				const sharedBills = clamp(getNumInput(inputs, "sharedBills", 3_250), 1_000, 7_000);
				const stateId = parseStateId(getStrInput(inputs, "state", "ca"));

				const sim = calcMarriageTaxes({ incomeA, incomeB, sharedMonthlyBills: sharedBills, stateId });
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
					comparison: [
						{ label: "Combined Federal Tax (2 Single vs. MFJ)", primaryValue: fmtUSD(sim.mfjFedTax), secondaryValue: fmtUSD(sim.combinedSingleFedTax) },
						{ label: "Partner A Monthly Cash After Bills (Prop vs. 50/50)", primaryValue: fmtUSD(sim.leftoverPropA), secondaryValue: fmtUSD(sim.leftover50A) },
						{ label: "Partner B Monthly Cash After Bills (Prop vs. 50/50)", primaryValue: fmtUSD(sim.leftoverPropB), secondaryValue: fmtUSD(sim.leftover50B), highlight: true },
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
							title: "Monthly Post-Bill Leftover Cash: 50/50 vs. Income-Proportional",
							unit: "$",
							stacked: true,
							items: [
								{
									label: "50/50 Split",
									values: [
										{ name: "Partner A Leftover", value: Math.max(0, Math.round(sim.leftover50A)), color: "#0f766e" },
										{ name: "Partner B Leftover", value: Math.max(0, Math.round(sim.leftover50B)), color: "#10b981" },
									],
								},
								{
									label: "Proportional Split",
									values: [
										{ name: "Partner A Leftover", value: Math.max(0, Math.round(sim.leftoverPropA)), color: "#0f766e" },
										{ name: "Partner B Leftover", value: Math.max(0, Math.round(sim.leftoverPropB)), color: "#0284c7" },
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
				question: "Under 2026 federal tax rules, which couple receives the largest MFJ tax bonus compared to filing as two single taxpayers?",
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
		slug: "fire-savings-rate",
		number: 5,
		stageId: "stage-7",
		title: "Early Retirement (FIRE) & Savings Rate Math",
		subtitle: "Why your savings rate—not just your salary—controls how many years remain until work becomes optional.",
		readMinutes: 4,
		sections: [
			{
				heading: "How it works: the double power of your savings rate",
				body: [
					"Your [[Savings Rate|savings-rate]] pulls two levers at once: every dollar you save accelerates portfolio growth AND permanently lowers the annual spending your nest egg must cover. Under the 4% rule, Financial Independence (FI) arrives once your investments reach 25x annual living expenses.",
					"Because that ratio cancels income size out of the math, someone earning $85,000 and saving 45% hits FI decades sooner than someone earning $200,000 while saving 10%. Even before full FI, hitting [[Coast FIRE|coast-fire]] means your existing investments alone compound past 25x spending by age 65 even if you never save another dollar.",
				],
			},
			{
				heading: "Key takeaways & watch-outs",
				body: [],
				bullets: [
					"Boosting savings rate from 15% to 45% shrinks the starting-from-zero timeline from ~40 years to under 20 years.",
					"Always run long-term FIRE math using real (inflation-adjusted) returns—around 5%–7%—so your target reflects today's purchasing power.",
					"Coast FIRE unlocks massive career flexibility early: once reached, you only need to earn enough to cover current bills—no retirement savings pressure.",
				],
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
					"Ignoring 2.5%–3% inflation overstates your future buying power by hundreds of thousands—model real returns (6%–7%) and allow margin for sequence-of-returns risk.",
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
				{ id: "savingsRatePct", kind: "range", label: "Savings Rate (% of After-Tax Pay)", min: 10, max: 70, step: 5, unit: "%" },
				{ id: "currentPortfolio", kind: "range", label: "Current Invested Portfolio", min: 0, max: 400_000, step: 10_000, unit: "$" },
				{ id: "realReturnPct", kind: "range", label: "Real Annual Return (After Inflation)", min: 4, max: 8, step: 0.5, unit: "%" },
			],
			evaluate: (_choiceId, inputs) => {
				const afterTaxIncome = clamp(getNumInput(inputs, "afterTaxIncome", 85_000), 40_000, 220_000);
				const savingsRatePct = clamp(getNumInput(inputs, "savingsRatePct", 45), 10, 70);
				const currentPortfolio = clamp(getNumInput(inputs, "currentPortfolio", 20_000), 0, 400_000);
				const realReturnPct = clamp(getNumInput(inputs, "realReturnPct", 6), 4, 8);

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
