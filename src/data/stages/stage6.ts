import { type BenchmarkYear, getBenchmarks } from "../../finance/benchmarks.ts";
import {
	calcCapitalGains,
	calcCompound,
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
	MAX_RANGE_YEARS,
} from "../types.ts";

export function getStage6Lessons(year: BenchmarkYear = 2026): Lesson[] {
	const b = getBenchmarks(year);
	const singleStd = fmtUSD(b.standardDeduction.single);
	const ltcg0Single = fmtUSD(b.ltcgBrackets.single[0]![0]);
	const ltcg0Mfj = fmtUSD(b.ltcgBrackets.mfj[0]![0]);
	const ltcg15Single = fmtUSD(b.ltcgBrackets.single[1]![0]);
	const ltcg15Mfj = fmtUSD(b.ltcgBrackets.mfj[1]![0]);
	const grossZeroLtcg = fmtUSD(
		b.ltcgBrackets.single[0]![0] + b.standardDeduction.single,
	);

	return [
		{
			slug: "investing-stocks-index-funds",
			number: 25,
			stageId: "stage-6",
			title: "Investing Basics: Stocks & Index Funds",
			subtitle:
				"Why low-cost index funds beat stock-picking and 1% fee funds over 30 years.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Buying a stock gives you a slice of one company. An index fund bundles hundreds or thousands of companies into a single purchase.",
						"Savings accounts barely keep up with rising prices over decades. Owning the broad market in low-fee funds builds long-term wealth without guessing which single stock will win.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Own the whole haystack instead of hunting for one needle. A broad [[Index Fund|index-fund]] gives you instant [[Diversification|diversification]] across hundreds or thousands of companies, so growing winners offset declining firms.",
						"Keep the [[Expense Ratio|expense-ratio]] near zero. A 1.00% annual fee looks small next to an 8% return, yet over 30 years it drains nearly a fifth of your final balance compared to a 0.04% index [[ETF|etf]].",
					],
					analogy: {
						title: "A 1% Headwind Against Your Whole Balance Every Year",
						body: "An [[Expense Ratio|expense-ratio]] isn't a one-time ticket fee on your deposit. It is a steady headwind shaving a percentage off your entire growing portfolio every year, win or lose. Cutting that drag with a low-cost [[Index Fund|index-fund]] or [[ETF|etf]] keeps decades of compounding on your side.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Pick broad US or Total World index funds with expense ratios under 0.10% (often 0.03%–0.05%).",
						"Single-stock losses hurt asymmetrically: a 50% drop needs a 100% rebound just to break even.",
						"Stay invested through routine market dips. Missing just a few rebound months cuts long-term returns sharply.",
					],
				},
			],
			mistakes: [
				{
					stakes: "False Diversification",
					mistake:
						"Buying five US large-cap or tech ETFs and assuming you're diversified.",
					instead:
						"S&P 500, Nasdaq-100, and growth funds hold many of the same giant stocks. Keep [[Diversification|diversification]] simple with 1–3 total-market [[Index Funds|index-fund]] or a [[Target-Date Fund|target-date-fund]].",
				},
				{
					stakes: "Buy-High / Sell-Low Gap",
					mistake:
						"Chasing last year's hottest sector fund or panic-selling during a routine 15%–20% dip.",
					instead:
						"Automate fixed monthly buys and pick a stock/bond mix you can hold through a 30% drop without selling.",
				},
			],
			myths: [
				{
					myth: "A 1% annual fee barely matters next to an 8% market return.",
					reality:
						"Fees compound against you every year. Over 30 years, a 1.00% [[Expense Ratio|expense-ratio]] costs roughly 18%–22% of your ending wealth compared to a 0.04% [[Index Fund|index-fund]].",
				},
				{
					myth: "Stock market investing is gambling unless you watch charts daily.",
					reality:
						"Day-trading hot tickers is speculation. Holding a broad [[Index Fund|index-fund]] across hundreds of profitable businesses for 10–40 years has historically rewarded patient owners.",
				},
				{
					myth: "I should wait for a dip or cheaper market before investing.",
					reality:
						"Waiting for the perfect entry usually leaves cash sitting out big rebound days. Consistent monthly buying picks up more shares on dips and keeps compounding running.",
				},
			],
			faqs: [
				{
					question:
						"What's the difference between an S&P 500 fund and a Total Stock Market fund?",
					answer:
						"An S&P 500 [[Index Fund|index-fund]] holds ~500 of the largest US companies (~80% of the US market). A Total Market fund adds ~3,000+ mid- and small-cap stocks, and both perform very similarly over decades.",
				},
				{
					question: "Do I owe taxes just because my index fund went up?",
					answer:
						"Not inside a 401(k) or Roth IRA. In a taxable brokerage account, you pay capital gains tax only when you sell—and holding over 1 year unlocks lower long-term rates.",
				},
				{
					question: "How do I check a fund's expense ratio before buying?",
					answer:
						"Every [[ETF|etf]] or mutual fund lists its [[Expense Ratio|expense-ratio]] on its quote page. Target 0.03%–0.10% for broad stock index funds and skip 0.75%–1.25%+ active funds.",
				},
			],
			stories: [
				{
					era: "2000 Dot-Com Bubble",
					title:
						"Cisco's 25-Year Wait: Peaking at $80.06 in March 2000, Recovering in Dec 2025",
					summary:
						"During the 1999–2000 Dot-Com boom, Cisco briefly became the world's most valuable company at $80.06 per share, then plunged 80%+. Even though Cisco stayed a real, profitable internet giant, buyers at the peak waited 25 years—until December 2025's AI networking wave—just to break even on share price.",
					takeaway:
						"Even picking a real tech winner won't protect you from overpaying or single-stock concentration risk.",
				},
				{
					era: "2023–2026 AI Boom & Bust Risk",
					title:
						"The $600 Billion DeepSeek Shock & Mega-Cap Index Concentration",
					summary:
						"As AI spending surged in 2023–2025, mega-cap chip and cloud stocks drove most S&P 500 gains. In January 2025, Chinese startup DeepSeek released a low-cost reasoning model that sparked a 17% one-day plunge in Nvidia, wiping out nearly $600 billion overnight and showing how fast [[Volatility|volatility]] hits concentrated bets.",
					takeaway:
						"Let broad total-market [[Index Funds|index-fund]] capture tech waves automatically instead of betting your nest egg on one ticker.",
				},
				{
					era: "2008–2017 · $1 Million Bet",
					title:
						"Warren Buffett vs. Hedge Funds: 125.8% vs. ~36% Over 10 Years",
					summary:
						"In 2008, Warren Buffett bet $1 million that a plain S&P 500 [[Index Fund|index-fund]] would beat five elite hedge 'funds of funds' over 10 years, including the 2008 crash. By December 2017, the low-fee index gained 125.8% while the high-fee funds averaged ~36%.",
					takeaway:
						"Dropping your [[Expense Ratio|expense-ratio]] from 1%+ to 0.04% keeps decades of compounding in your account instead of Wall Street's.",
				},
			],
			scenario: {
				prompt:
					"You invest $10,000 + $450/month for 30 years. Compare Buffett's low-fee index, a 1.1% active fee, and a single-stock bet:",
				primerChoiceId: "high-fee-fund",
				choices: [
					{
						id: "low-cost-index",
						label: "Broad Index Fund (0.04% · Buffett Bet Winner)",
						summary: "Diversified across 500+ companies with minimal fee drag.",
						defaults: {
							principal: 10_000,
							monthly: 450,
							returnPct: 8,
							feePct: 0.04,
							years: 30,
						},
					},
					{
						id: "high-fee-fund",
						label: "High-Fee Active / Hedge Fund (1.10% Fee)",
						summary:
							"Looks similar early on, then quietly loses huge wealth to fees.",
						defaults: {
							principal: 10_000,
							monthly: 450,
							returnPct: 8,
							feePct: 1.1,
							years: 30,
						},
					},
					{
						id: "single-stock",
						label: "Dot-Com / AI Hype Single-Stock Bet",
						summary:
							"Big upside hype paired with 58%–80% single-company crash risk.",
						defaults: {
							principal: 10_000,
							monthly: 450,
							returnPct: 8,
							feePct: 0.04,
							years: 30,
						},
					},
				],
				controls: [
					{
						id: "principal",
						kind: "range",
						label: "Starting Investment",
						min: 1_000,
						max: 50_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "monthly",
						kind: "range",
						label: "Monthly Contribution",
						min: 100,
						max: 1_500,
						step: 50,
						unit: "$",
					},
					{
						id: "returnPct",
						kind: "range",
						label: "Gross Market Return",
						min: 5,
						max: 11,
						step: 0.5,
						unit: "%",
					},
					{
						id: "feePct",
						kind: "range",
						label: "Annual Fund Fee (Expense Ratio)",
						min: 0.03,
						max: 1.5,
						step: 0.01,
						unit: "%",
					},
					{
						id: "years",
						kind: "range",
						label: "Investment Horizon",
						min: 10,
						max: 40,
						step: 1,
						unit: "yrs",
					},
				],
				evaluate: (choiceId, inputs) => {
					const principal = getNumInput(
						inputs,
						"principal",
						10_000,
						1_000,
						MAX_RANGE_DOLLARS,
					);
					const monthly = getNumInput(
						inputs,
						"monthly",
						450,
						100,
						MAX_RANGE_DOLLARS,
					);
					const returnPct =
						getNumInput(inputs, "returnPct", 8, 5, MAX_RANGE_PCT) / 100;
					const feePct =
						getNumInput(inputs, "feePct", 0.04, 0.03, MAX_RANGE_PCT) / 100;
					const years = getNumInput(
						inputs,
						"years",
						30,
						10,
						MAX_RANGE_YEARS,
						true,
					);

					const userFund = calcCompound({
						principal,
						monthly,
						annualRate: returnPct,
						years,
						feeRate: feePct,
					});
					const lowCost = calcCompound({
						principal,
						monthly,
						annualRate: returnPct,
						years,
						feeRate: 0.0004,
					});
					const singleStockCrash = lowCost.finalBalance * 0.42;
					const vsIndex = lowCost.finalBalance - userFund.finalBalance;

					return {
						verdictTitle:
							choiceId === "single-stock"
								? `Concentrated risk: a single company blow-up could cut ${fmtCompact(lowCost.finalBalance)} down to ${fmtCompact(singleStockCrash)}`
								: `A ${fmtPct(feePct, 2)} fee costs ${fmtUSD(userFund.feeDrag)} in lost compounding`,
						verdictBody:
							choiceId === "single-stock"
								? "Single companies can fail or lag for decades even as the broader market climbs. Keeping core wealth in diversified index funds shields you from single-stock blow-ups."
								: Math.abs(vsIndex) < 0.5
									? `Over ${years} years, your ${fmtPct(feePct, 2)} index fund matches the 0.04% benchmark at ${fmtUSD(userFund.finalBalance)} (${fmtUSD(userFund.feeDrag)} fee drag vs. 0% gross).`
									: vsIndex > 0
										? `Over ${years} years, a 0.04% index reaches ${fmtUSD(lowCost.finalBalance)}, while your ${fmtPct(feePct, 2)} fee leaves ${fmtUSD(userFund.finalBalance)} (${fmtUSD(vsIndex)} behind).`
										: `Over ${years} years, your ${fmtPct(feePct, 2)} fee reaches ${fmtUSD(userFund.finalBalance)}—${fmtUSD(-vsIndex)} ahead of a 0.04% index (${fmtUSD(userFund.feeDrag)} total fee drag vs. 0% gross).`,
						verdictTone:
							choiceId === "single-stock"
								? "warn"
								: feePct <= 0.002
									? "good"
									: "caution",
						metrics: [
							{
								label: "Ending Portfolio",
								value: fmtUSD(userFund.finalBalance),
								hint: `Contributed ${fmtUSD(userFund.totalContributed)}`,
							},
							{
								label: "Total Fee Drag",
								value: fmtUSD(userFund.feeDrag),
								hint: `${fmtPct(feePct, 2)} annual fee`,
							},
							{
								label: "0.04% Index Benchmark",
								value: fmtUSD(lowCost.finalBalance),
								hint: "Diversified across market",
							},
						],
						comparisonColumns: ["0.04% Index / Crash", "Selected / Protected"],
						comparison: [
							{
								label: "0.04% Index Ending Value",
								primaryValue: fmtUSD(lowCost.finalBalance),
								secondaryValue: fmtUSD(userFund.finalBalance),
							},
							{
								label: "Wealth Lost to Fees",
								primaryValue: fmtUSD(lowCost.feeDrag),
								secondaryValue: fmtUSD(userFund.feeDrag),
							},
							{
								label: "Single-Stock -58% Drawdown",
								primaryValue: fmtUSD(singleStockCrash),
								secondaryValue: "Avoided via index",
								highlight: true,
							},
						],
						chart: {
							kind: "line",
							title: "0.04% Index Fund vs. Your Selected Fee Curve",
							xLabel: "Years",
							yFormat: "$",
							highlightSpread: true,
							annotations:
								vsIndex > 500
									? [
											{
												x: years,
												y: Math.round(userFund.finalBalance),
												label: `-${fmtCompact(vsIndex)} vs. 0.04%`,
												color: "#d97706",
											},
										]
									: undefined,
							series: [
								{
									name: "0.04% Index Fund",
									color: "#0f766e",
									points: lowCost.series.map((p) => ({
										x: p.year,
										y: Math.round(p.balance),
									})),
								},
								{
									name: `Selected (${fmtPct(feePct, 2)} fee)`,
									color: "#d97706",
									points: userFund.series.map((p) => ({
										x: p.year,
										y: Math.round(p.balance),
									})),
								},
							],
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"Why do most beginners hold a low-cost S&P 500 or Total Market index fund instead of picking 2–3 stocks?",
					options: [
						"Index funds guarantee you never have a down year",
						"They offer instant diversification across hundreds of firms with ~0.04% fees",
						"They pay a guaranteed 8% dividend every month",
						"They avoid capital gains taxes completely",
					],
					correctIndex: 1,
					explanation:
						"Broad index funds diversify away single-company failure risk while minimizing fee drag.",
				},
			],
		},
		{
			slug: "capital-gains-taxable-brokerage",
			number: 26,
			stageId: "stage-6",
			title: "Capital Gains, Dividends & Taxable Brokerage",
			subtitle:
				"Hold over 1 year for 0%–15% federal tax brackets—and harvest losses to soften market dips.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"A taxable brokerage account has no annual contribution cap and no age lock on withdrawals. When you sell an investment for more than you paid, the profit is a capital gain and gets taxed.",
						"Timing matters. Waiting just over a year before selling can cut your gain tax rate sharply, and knowing how dividends and losses work helps you keep more of every dollar invested outside retirement accounts.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"You only owe tax on profit above your [[Cost Basis|cost-basis]], never on your original [[principal|principal]], and gains stack on top of your paycheck income. Selling after 1 year or less triggers short-term [[Capital Gains|capital-gains]] at your ordinary income rate (10%–37%).",
						`Hold past 1 year (1 year + 1 day), and ${year} long-term rates drop: 0% up to ${ltcg0Single} taxable income (${ltcg0Mfj} joint), 15% up to ${ltcg15Single} (${ltcg15Mfj} joint), and 20% above. High earners also owe a 3.8% [[Net Investment Income Tax (NIIT)|niit]] above $200,000 ($250,000 joint). During dips, [[Tax-Loss Harvesting|tax-loss-harvesting]] locks in losses to cancel gains dollar-for-dollar.`,
					],
					analogy: {
						title: "Trading a Temporarily Dented Camry for an Accord",
						body: "[[Tax-Loss Harvesting|tax-loss-harvesting]] an S&P 500 ETF during a dip and immediately buying a Total US Market ETF is like trading a dented Camry for an Accord at the same price. You stay on the road for the recovery while locking in the tax write-off. The 30-day [[Wash-Sale Rule|wash-sale-rule]] simply blocks the deduction if you buy back the exact same car within 30 days.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Waiting over 1 year before selling a winner often cuts your tax bill by 7–17 percentage points.",
						"If harvested losses exceed realized gains, deduct up to $3,000/yr against ordinary wages and carry the rest forward forever.",
						"Respect the 30-day [[Wash-Sale Rule|wash-sale-rule]]: wait 31 days or swap into a non-identical index [[ETF|etf]] when harvesting a loss.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Disallowed Tax Loss",
					mistake:
						"Triggering wash sales through DRIP or buying mutual funds right before December payouts.",
					instead:
						"Pause automatic dividend reinvestment before [[Tax-Loss Harvesting|tax-loss-harvesting]] to avoid the 30-day [[Wash-Sale Rule|wash-sale-rule]], and check year-end distribution dates before buying mutual funds.",
				},
				{
					stakes: "Higher Taxed Gain",
					mistake:
						'Selling shares under default FIFO ("First-In, First-Out") instead of Specific Identification.',
					instead:
						"FIFO sells your oldest, lowest-[[Cost Basis|cost-basis]] shares first. Switch to Specific Identification (SpecID) to pick high-basis or long-term lots.",
				},
			],
			myths: [
				{
					myth: "Selling $15,000 of stock means paying capital gains tax on all $15,000.",
					reality:
						"You only pay tax on profit above your [[Cost Basis|cost-basis]]. If you bought those shares for $11,000, only the $4,000 gain is taxed.",
				},
				{
					myth: "Everyone pays 15% or 20% on long-term gains regardless of income.",
					reality: `In ${year}, single filers with taxable income under ${ltcg0Single} (about ${grossZeroLtcg} gross after the ${singleStd} standard deduction) pay 0% federal tax on [[Long-Term Capital Gains|capital-gains]].`,
				},
				{
					myth: "Harvesting a loss locks in failure and pulls me out of the market.",
					reality:
						"Smart [[Tax-Loss Harvesting|tax-loss-harvesting]] immediately reinvests the proceeds into a similar (not 'substantially identical') broad ETF, keeping you invested while capturing the tax break.",
				},
			],
			faqs: [
				{
					question: "How are dividends taxed in a brokerage account?",
					answer:
						"[[Qualified dividends|qualified-dividends]] from US and major international index [[ETFs|etf]] get the same 0%/15%/20% rates as [[Long-Term Capital Gains|capital-gains]].",
				},
				{
					question:
						"What if I have $12,000 in losses and only $5,000 in gains this year?",
					answer:
						"The first $5,000 cancels your gains, up to $3,000 offsets ordinary wages this year, and the remaining $4,000 carries forward indefinitely.",
				},
				{
					question:
						"Does buying the same ETF in my IRA within 30 days trigger a wash sale?",
					answer:
						"Yes. The IRS [[wash-sale rule|wash-sale-rule]] spans all accounts you or your spouse control, including IRAs—and a wash sale inside an IRA permanently erases the loss.",
				},
			],
			stories: [
				{
					era: "2022 Stock & Bond Sell-Off",
					title: "Turning Temporary -18% Drawdowns Into Future Tax Shields",
					summary:
						"In 2022, US stocks and bonds fell together, leaving recent brokerage buyers with paper losses. Investors who used [[Tax-Loss Harvesting|tax-loss-harvesting]]—selling losing shares and immediately buying a non-identical index ETF—stayed fully invested for the 2023–2024 rebound while banking thousands in deductions against future [[Capital Gains|capital-gains]] and wages.",
					takeaway:
						"Hold winners over 1 year for 0%–15% LTCG rates, and harvest temporary dips cleanly into similar ETFs.",
				},
			],
			scenario: {
				prompt:
					"Compare selling a taxable winner within 1 year (short-term), holding over 1 year (long-term), and harvesting losses:",
				primerChoiceId: "mid-ltcg",
				choices: [
					{
						id: "ltcg-zero",
						label: "0% LTCG Sweet Spot ($55k Income)",
						summary:
							"Lower-income years let you realize gains at 0% federal tax.",
						defaults: {
							ordinaryIncome: 55_000,
							realizedGain: 10_000,
							harvestedLoss: 0,
							status: "single",
						},
					},
					{
						id: "mid-ltcg",
						label: "Hold Over 1 Yr vs. Short-Term ($110k Income)",
						summary: "15% LTCG vs. 22%–24% ordinary rates on a $20,000 gain.",
						defaults: {
							ordinaryIncome: 110_000,
							realizedGain: 20_000,
							harvestedLoss: 0,
							status: "single",
						},
					},
					{
						id: "high-niit-harvest",
						label: "High Earner + $10k Loss Harvest ($230k)",
						summary:
							"Crosses the $200k NIIT line and offsets gains with harvested losses.",
						defaults: {
							ordinaryIncome: 230_000,
							realizedGain: 30_000,
							harvestedLoss: 10_000,
							status: "single",
						},
					},
				],
				controls: [
					{
						id: "ordinaryIncome",
						kind: "range",
						label: "Annual Salary / Ordinary Income",
						min: 30_000,
						max: 300_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "realizedGain",
						kind: "range",
						label: "Realized Profit (Above Cost Basis)",
						min: 2_000,
						max: 60_000,
						step: 2_000,
						unit: "$",
					},
					{
						id: "harvestedLoss",
						kind: "range",
						label: "Capital Losses Harvested This Year",
						min: 0,
						max: 30_000,
						step: 1_000,
						unit: "$",
					},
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
					const ordinaryIncome = getNumInput(
						inputs,
						"ordinaryIncome",
						110_000,
						30_000,
						MAX_RANGE_DOLLARS,
					);
					const realizedGain = getNumInput(
						inputs,
						"realizedGain",
						20_000,
						2_000,
						MAX_RANGE_DOLLARS,
					);
					const harvestedLoss = getNumInput(
						inputs,
						"harvestedLoss",
						0,
						0,
						MAX_RANGE_DOLLARS,
					);
					const status =
						getStrInput(inputs, "status", "single") === "mfj"
							? "mfj"
							: "single";

					const sim = calcCapitalGains({
						ordinaryIncome,
						realizedGain,
						harvestedLoss,
						status,
						year,
					});
					const hasHarvest = harvestedLoss > 0;
					const lossOffsetNote =
						sim.ordinaryLossOffset > 0
							? ` Extra harvested losses also trimmed ${fmtUSD(sim.ordinaryLossOffset)} of ordinary wages (up to ${fmtUSD(b.niit.capitalLossOrdinaryCap)} cap).`
							: "";

					return {
						verdictTitle: hasHarvest
							? `Holding over 1 yr + harvesting saves ${fmtUSD(sim.holdingSavings + sim.harvestingSavings)} in federal tax`
							: sim.holdingSavings < 0.5
								? "Both short-term and long-term federal tax are $0 under the standard deduction"
								: `Holding over 1 year cuts gain tax from ${fmtUSD(sim.shortTermTotalTax)} to ${fmtUSD(sim.longTermTotalTax)} (-${fmtUSD(sim.holdingSavings)})`,
						verdictBody:
							sim.longTermTotalTax === 0
								? `Your taxable ordinary income sits below the ${year} 0% LTCG ceiling, so holding past 1 year cuts federal gain tax to $0 (saving ${fmtUSD(sim.holdingSavings)} vs. short-term).${lossOffsetNote}`
								: `Long-term rates cut your effective federal tax on the ${fmtUSD(realizedGain)} gain to ${fmtPct(sim.effectiveLtcgRate)}${sim.longTermNiit > 0 ? ` (including ${fmtUSD(sim.longTermNiit)} in 3.8% NIIT)` : ""}.${lossOffsetNote}`,
						verdictTone:
							sim.longTermTotalTax === 0 ||
							sim.holdingSavings + sim.harvestingSavings > 1_000
								? "good"
								: "caution",
						metrics: [
							{
								label: "Short-Term Tax",
								value: fmtUSD(sim.shortTermTotalTax),
								hint: "Sold in 1 yr or less",
							},
							{
								label: "Long-Term Tax",
								value: fmtUSD(sim.longTermTotalTax),
								hint: `${fmtPct(sim.effectiveLtcgRate)} effective`,
							},
							{
								label: hasHarvest
									? "After Loss Harvest"
									: "Waiting Over 1 Year Saves",
								value: hasHarvest
									? fmtUSD(sim.harvestedTax)
									: fmtUSD(sim.holdingSavings),
								hint: hasHarvest
									? `Saves ${fmtUSD(sim.harvestingSavings)} vs. unharvested`
									: "Guaranteed tax savings",
							},
						],
						comparisonColumns: ["Federal Tax", "Net Profit Kept"],
						comparison: [
							{
								label: "Tax If Sold Short-Term (1 yr or less)",
								primaryValue: fmtUSD(sim.shortTermTotalTax),
								secondaryValue: `${fmtUSD(sim.netProceedsShortTerm)} kept`,
							},
							{
								label: "Tax If Held Long-Term (over 1 yr)",
								primaryValue: fmtUSD(sim.longTermTotalTax),
								secondaryValue: `${fmtUSD(sim.netProceedsLongTerm)} kept`,
							},
							{
								label: "Long-Term + Harvested Losses",
								primaryValue:
									sim.harvestedTax < 0
										? `Wage tax saved: ${fmtUSD(-sim.harvestedTax)}`
										: fmtUSD(sim.harvestedTax),
								secondaryValue: `${fmtUSD(sim.netProceedsHarvested)} kept`,
								highlight: true,
							},
						],
						chartLabel: "Tax Owed Comparison",
						chart: {
							kind: "bar",
							title:
								"Federal Tax Owed on Gain: Short-Term vs. Long-Term vs. Harvested",
							unit: "$",
							items: [
								{
									label: "Short-Term (up to 1 yr)",
									values: [
										{
											name: "Tax Owed",
											value: Math.round(sim.shortTermTotalTax),
											color: "#dc2626",
										},
									],
								},
								{
									label: "Long-Term (over 1 yr)",
									values: [
										{
											name: "Tax Owed",
											value: Math.round(sim.longTermTotalTax),
											color: "#d97706",
										},
									],
								},
								{
									label: "With Harvested Losses",
									values: [
										{
											name: "Tax Owed",
											value: Math.max(0, Math.round(sim.harvestedTax)),
											color: "#0f766e",
										},
									],
								},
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
											{
												name: "Net Profit Kept",
												value: Math.round(sim.netProceedsShortTerm),
												color: "#0f766e",
											},
											{
												name: "Federal Tax",
												value: Math.round(sim.shortTermTotalTax),
												color: "#dc2626",
											},
										],
									},
									{
										label: "Long-Term",
										values: [
											{
												name: "Net Profit Kept",
												value: Math.round(sim.netProceedsLongTerm),
												color: "#0f766e",
											},
											{
												name: "Federal Tax",
												value: Math.round(sim.longTermTotalTax),
												color: "#d97706",
											},
										],
									},
									{
										label: "Harvested LTCG",
										values: [
											{
												name: "Net Profit Kept",
												value: Math.round(sim.netProceedsHarvested),
												color: "#10b981",
											},
											{
												name: "Federal Tax",
												value: Math.max(0, Math.round(sim.harvestedTax)),
												color: "#64748b",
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
						"Up to how much in net capital losses can you deduct against ordinary salary income each year?",
					options: [
						"$0—losses only offset stock gains",
						"$3,000 per year (with excess carrying forward)",
						"$25,000 per year",
						"Unlimited in the first year",
					],
					correctIndex: 1,
					explanation:
						"Net capital losses offset gains dollar-for-dollar first, then deduct up to $3,000/yr against ordinary wages and carry forward indefinitely.",
				},
			],
		},
		{
			slug: "retirement-starting-early",
			number: 27,
			stageId: "stage-6",
			title: "Retirement: Why Starting Early Wins",
			subtitle:
				"How $300/month at age 22 beats $1,000/month at age 42—and how the 4% rule works.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Retirement saving builds an investment nest egg that covers your living costs once you stop working. Every extra decade lets your returns earn returns of their own.",
						"Time does more heavy lifting than a big paycheck. Modest, steady deposits in your twenties often outgrow much larger deposits started in your forties.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Time in the market beats monthly dollar size because [[Compound Interest|compound-interest]] accelerates fastest in its final decade. Waiting until age 35 or 42 gives up the biggest doubling years, while $300/month at age 22 gets 43 years to compound before 65.",
						"To turn a nest egg into an annual retirement paycheck, planners use the [[4% Withdrawal Rule|four-percent-rule]]: divide target annual retirement spending by 0.04 (25× annual expenses) to estimate the portfolio you need.",
					],
					analogy: {
						title: "Picking Apples Each Fall Without Chopping Down the Orchard",
						body: "The [[4% Withdrawal Rule|four-percent-rule]] treats your nest egg like a mature apple orchard. Pick roughly 4% in year one (adjusted for [[Inflation|inflation]]) and long-term growth typically regrows the crop for 30+ years without cutting down the trees. Funding $40,000/year takes a $1,000,000 orchard—25 times your annual basket.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Starting at 22 with $300/mo often beats starting at 42 with $1,000/mo while putting $120k+ less out of pocket.",
						"Automate monthly transfers right after payday so compounding runs without willpower.",
						"Your 4% rule target drops sharply when Social Security or a paid-off home covers part of your bills.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Stuck at 3% Default",
					mistake:
						"Leaving auto-enrollment stuck at 3% for years, or forgetting to update beneficiaries.",
					instead:
						"Bump your deferral 1%–2% with every raise toward 15%+, and update 401(k)/IRA beneficiaries after marriage or kids because those forms override your will.",
				},
				{
					stakes: "Missing Sale Prices",
					mistake:
						"Pausing automated retirement contributions during a market downturn.",
					instead:
						"Stopping payroll deferrals in a dip gives up your [[Employer Match|employer-match]] and discounted shares. Keep contributions running so the rebound compounds faster.",
				},
			],
			myths: [
				{
					myth: "I can wait until I earn more at 35 or 40 and catch up by saving triple.",
					reality:
						"Saving $1,000/month from 42 to 65 ($276k out of pocket) still typically trails $300/month started at 22 (~$155k out of pocket).",
				},
				{
					myth: "Retirement investing only matters once I earn six figures.",
					reality:
						"Automating $100–$300/month in your early twenties buys your longest compounding runway, and habits built at $45k scale automatically with raises.",
				},
				{
					myth: "Social Security alone will comfortably cover retirement.",
					reality:
						"Social Security typically replaces ~35%–40% of pre-retirement wages for average earners, so personal savings supply most of a comfortable retirement.",
				},
			],
			faqs: [
				{
					question: "How does the 4% rule estimate my retirement target?",
					answer:
						"The [[4% Withdrawal Rule|four-percent-rule]] multiplies your needed annual portfolio income by 25. Needing $40,000/yr beyond Social Security points to a ~$1,000,000 nest egg.",
				},
				{
					question: "I'm already 30 or 35—is it too late to start?",
					answer:
						"Not at all. You still have 30–35 years of [[Compound Interest|compound-interest]] before 65—automate contributions today and raise your rate 1%–2% with every raise.",
				},
				{
					question: "Does inflation shrink what $1,000,000 buys at age 65?",
					answer:
						"Yes. [[Inflation|inflation]] steadily erodes buying power, so modeling ~5%–7% [[real (inflation-adjusted) returns|real-return]] (for diversified portfolios) keeps your ending target in today's dollars.",
				},
			],
			stories: [
				{
					era: "1976–Present · The Boglehead Path",
					title:
						"How Everyday 401(k) Savers Became Millionaires Without Six-Figure Salaries",
					summary:
						"When Vanguard founder Jack Bogle launched the first retail S&P 500 [[Index Fund|index-fund]] in 1976, Wall Street mocked it as 'Bogle's folly.' Decades later, Fidelity counted hundreds of thousands of everyday 401(k) millionaires—teachers, nurses, and engineers who never picked stocks, simply automated contributions from their 20s and held through every crash.",
					takeaway:
						"Automated deposits started at 22–25 beat scrambling to catch up with triple-sized deposits at 42.",
				},
			],
			scenario: {
				prompt:
					"Compare starting early vs. waiting 10 or 20 years—and see your age-65 4% rule paycheck:",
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
						summary:
							"Over 3× the monthly cash required, with only 23 years to grow.",
						defaults: { startAge: 42, monthly: 1_000, returnPct: 7.5 },
					},
				],
				controls: [
					{
						id: "startAge",
						kind: "range",
						label: "Starting Age (Retire at 65)",
						min: 18,
						max: 50,
						inputMax: 64,
						step: 1,
						unit: "yrs",
					},
					{
						id: "monthly",
						kind: "range",
						label: "Monthly Retirement Saving",
						min: 100,
						max: 2_000,
						step: 50,
						unit: "$",
					},
					{
						id: "returnPct",
						kind: "range",
						label: "Expected Annual Return",
						min: 5,
						max: 10,
						step: 0.5,
						unit: "%",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const startAge = getNumInput(inputs, "startAge", 22, 18, 64, true);
					const monthly = getNumInput(
						inputs,
						"monthly",
						300,
						100,
						MAX_RANGE_DOLLARS,
					);
					const rate =
						getNumInput(inputs, "returnPct", 7.5, 5, MAX_RANGE_PCT) / 100;

					const years = Math.max(1, 65 - startAge);
					const user = calcCompound({
						principal: 0,
						monthly,
						annualRate: rate,
						years,
					});
					const age22 = calcCompound({
						principal: 0,
						monthly: 300,
						annualRate: rate,
						years: 43,
					});
					const age42 = calcCompound({
						principal: 0,
						monthly: 1_000,
						annualRate: rate,
						years: 23,
					});
					const annualIncome4Pct = user.finalBalance * 0.04;

					return {
						verdictTitle: `${fmtUSD(user.finalBalance)} at age 65 → ${fmtUSD(annualIncome4Pct)}/yr (4% rule)`,
						verdictBody: `Starting at age ${startAge} puts ${fmtUSD(user.totalContributed)} out of pocket over ${years} years and adds ${fmtUSD(user.totalGrowth)} in compound growth (${fmtPct(user.totalGrowth / Math.max(1, user.finalBalance), 0)} of the final balance).`,
						verdictTone:
							startAge <= 26 ? "good" : startAge <= 35 ? "caution" : "warn",
						metrics: [
							{
								label: "Age 65 Nest Egg",
								value: fmtUSD(user.finalBalance),
								hint: `Over ${years} years`,
							},
							{
								label: "4% Annual Income",
								value: fmtUSD(annualIncome4Pct),
								hint: `${fmtUSD(annualIncome4Pct / 12)}/mo sustainable draw`,
							},
							{
								label: "Your Out-of-Pocket",
								value: fmtUSD(user.totalContributed),
								hint: `Growth: ${fmtUSD(user.totalGrowth)}`,
							},
						],
						comparisonColumns: ["Age 65 Nest Egg", "Contributions / Draw"],
						comparison: [
							{
								label: "Age 22 ($300/mo, 43 yrs)",
								primaryValue: fmtUSD(age22.finalBalance),
								secondaryValue: `${fmtUSD(age22.totalContributed)} contributed`,
							},
							{
								label: "Age 42 ($1,000/mo, 23 yrs)",
								primaryValue: fmtUSD(age42.finalBalance),
								secondaryValue: `${fmtUSD(age42.totalContributed)} contributed`,
							},
							{
								label: "Your Selected Path (Age 65)",
								primaryValue: fmtUSD(user.finalBalance),
								secondaryValue: `${fmtUSD(annualIncome4Pct)}/yr draw`,
								highlight: true,
							},
						],
						chartLabel: "Wealth Trajectory to Age 65",
						chart: {
							kind: "line",
							title:
								"Wealth Trajectory to Age 65 (Age 22 @ $300/mo vs. Age 42 @ $1,000/mo)",
							xLabel: "Age",
							yFormat: "$",
							highlightSpread: true,
							series: [
								{
									name: "Start Age 22 ($300/mo)",
									color: "#0f766e",
									points: age22.series.map((p) => ({
										x: 22 + p.year,
										y: Math.round(p.balance),
									})),
								},
								{
									name: `Your Path (Age ${startAge}, ${fmtUSD(monthly)}/mo)`,
									color: "#0284c7",
									points: user.series.map((p) => ({
										x: startAge + p.year,
										y: Math.round(p.balance),
									})),
								},
								{
									name: "Start Age 42 ($1,000/mo)",
									color: "#d97706",
									points: age42.series.map((p) => ({
										x: 42 + p.year,
										y: Math.round(p.balance),
									})),
								},
							],
						},
						alternateChart: {
							label: "Contributions vs. Compound Growth",
							chart: {
								kind: "area",
								title: `Your Path (Age ${startAge} → 65): Cash Put In vs. Compound Growth`,
								xLabel: "Age",
								yFormat: "$",
								series: [
									{
										name: "Cash Contributed",
										color: "#64748b",
										points: user.series.map((p) => ({
											x: startAge + p.year,
											y: Math.round(p.contributed),
										})),
									},
									{
										name: "Compound Growth",
										color: "#0f766e",
										points: user.series.map((p) => ({
											x: startAge + p.year,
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
						"Using the 4% withdrawal rule, roughly how big a portfolio is needed to support $40,000/year in retirement?",
					options: ["$400,000", "$600,000", "$1,000,000", "$2,500,000"],
					correctIndex: 2,
					explanation:
						"$40,000 / 0.04 = $1,000,000 (25× your annual spending target).",
				},
			],
		},
	];
}
