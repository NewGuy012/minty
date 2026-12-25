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
						"Buying a stock means owning a tiny slice of a single company—when the business grows and earns profits, your share can become more valuable. An index fund is a ready-made bundle that lets you own small pieces of hundreds or thousands of companies all at once.",
						"Investing in broad, low-fee funds matters because cash in a savings account barely outpaces rising prices over the long run. Owning a wide slice of the whole market lets everyday people build long-term wealth without having to guess which individual company will win.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Instead of hunting for one winning needle, own the whole haystack and cut the fee drag. Betting on one hot stock leaves your savings vulnerable if that single company falters, whereas a broad [[Index Fund|index-fund]] delivers instant [[Diversification|diversification]] across hundreds or thousands of companies in one purchase—so rising businesses automatically offset declining ones.",
						"Just as decisive over 30 years is the fund's [[Expense Ratio|expense-ratio]]. A 1.00% annual fee looks small next to an 8% return, yet compounded across three decades it quietly syphons off nearly a fifth of your final portfolio compared to a 0.04% index [[ETF|etf]].",
					],
					analogy: {
						title:
							"A 1% Headwind Blowing Against Your Entire Balance Every Year",
						body: "A 1.00% [[Expense Ratio|expense-ratio]] sounds tiny next to an 8% return because people picture a one-time 1% ticket fee—not a steady headwind shaving 1% off your entire growing balance every single year, win or lose. Over 30 years of compounding, that quiet annual drag costs nearly a fifth of your final wealth compared to a 0.04% broad [[Index Fund|index-fund]] or [[ETF|etf]].",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Look for broad US or Total World index funds with expense ratios under 0.10% (often 0.03%–0.05%).",
						"Single-stock losses hurt asymmetrically: a -50% drop requires a +100% rebound just to break even.",
						"Stay invested through routine market dips—missing just a few recovery months crushes long-term returns.",
					],
				},
			],
			mistakes: [
				{
					stakes: "False Diversification",
					mistake:
						"Thinking owning five US large-cap or tech ETFs spreads out your risk.",
					instead:
						"S&P 500, Nasdaq-100, and growth funds hold nearly the same mega-cap stocks—keep [[Diversification|diversification]] clean with 1–3 broad total-market [[Index Funds|index-fund]] or a [[Target-Date Fund|target-date-fund]].",
				},
				{
					stakes: "Buy-High / Sell-Low Gap",
					mistake:
						"Chasing last year's hottest sector fund or panic-selling during a routine 15%–20% dip.",
					instead:
						"Automate fixed monthly buys and pick a stock/bond mix you can hold through a -30% drop without flinching.",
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
					question:
						"What is the difference between an S&P 500 index fund and a Total Stock Market fund?",
					answer:
						"An S&P 500 [[Index Fund|index-fund]] holds ~500 of the largest US companies (~80% of the US market), while a Total Market fund holds ~3,500+ large, mid, and small US companies—both perform very similarly over decades.",
				},
				{
					question:
						"Do I pay taxes just because my index fund went up in value?",
					answer:
						"Inside a 401(k) or Roth IRA, gains aren't taxed annually; in a regular taxable brokerage account, you pay capital gains tax only when you sell (holding >1 year qualifies for lower long-term rates).",
				},
				{
					question: "How do I find a fund's expense ratio before buying?",
					answer:
						"Every [[ETF|etf]] or mutual fund lists its [[Expense Ratio|expense-ratio]] on its quote page—aim for 0.03%–0.10% for broad equity index funds and avoid 0.75%–1.25%+ actively managed retail funds.",
				},
			],
			stories: [
				{
					era: "2000 Dot-Com Bubble",
					title:
						"Cisco's 25-Year Wait: Peaking at $80.06 in March 2000, Recovering in Dec 2025",
					summary:
						"During the 1999–2000 Dot-Com mania, Cisco briefly became the world's most valuable company at $80.06 per share before crashing 80%+ in the bust. Even though Cisco remained a real, profitable internet giant, investors who concentrated at the top waited 25 years—until December 2025 during the AI networking wave—just to break even on share price.",
					takeaway:
						"Even owning a real winner of a tech revolution doesn't protect you from overpaying or single-stock concentration risk.",
				},
				{
					era: "2023–2026 AI Boom & Bust Risk",
					title:
						"The $600 Billion DeepSeek Shock & Mega-Cap Index Concentration",
					summary:
						"As AI spending soared in 2023–2025, mega-cap chip and cloud stocks carried most of the S&P 500's returns. In January 2025, Chinese startup DeepSeek released an ultra-low-cost reasoning model that sparked a 17% single-day plunge in Nvidia—erasing nearly $600 billion in market value overnight and proving how brutally [[Volatility|volatility]] punishes concentrated bets.",
					takeaway:
						"Let broad total-market [[Index Funds|index-fund]] capture technological revolutions automatically instead of betting your nest egg on one AI or tech ticker.",
				},
				{
					era: "2008–2017 · $1 Million Bet",
					title:
						"Warren Buffett vs. Hedge Funds: 125.8% vs. ~36% Over 10 Years",
					summary:
						"In 2008, Warren Buffett wagered $1 million that a plain S&P 500 [[Index Fund|index-fund]] would beat a basket of five elite hedge 'funds of funds' over a full decade—through the 2008 crash and recovery. By December 2017, the low-fee S&P 500 gained 125.8% while the high-fee active basket averaged ~36%.",
					takeaway:
						"Cutting your [[Expense Ratio|expense-ratio]] from 1%+ to 0.04% keeps decades of compounding in your account instead of Wall Street's.",
				},
			],
			scenario: {
				prompt:
					"You invest $10,000 + $450/month for 30 years. Compare Buffett's low-fee index approach, 1.1% active fee drag, and Dot-Com/AI single-stock concentration risk:",
				primerChoiceId: "high-fee-fund",
				choices: [
					{
						id: "low-cost-index",
						label: "Broad Index Fund (0.04% · Buffett Bet Winner)",
						summary:
							"Diversified across 500+ companies, virtually zero fee drag.",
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
							"Looks similar initially, quietly loses massive wealth to fees.",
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
							"Massive upside hype paired with -58% to -80% single-company crash risk.",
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
								? "Individual companies can go bankrupt or lag for decades even when the overall market climbs. Keeping core wealth in diversified index funds protects you from single-stock disasters."
								: Math.abs(vsIndex) < 0.5
									? `Over ${years} years, your ${fmtPct(feePct, 2)} index fund matches the 0.04% benchmark at ${fmtUSD(userFund.finalBalance)} (${fmtUSD(userFund.feeDrag)} total fee drag vs. 0% gross).`
									: vsIndex > 0
										? `Over ${years} years, keeping fees at 0.04% grows to ${fmtUSD(lowCost.finalBalance)}, whereas your ${fmtPct(feePct, 2)} fee leaves ${fmtUSD(userFund.finalBalance)} (${fmtUSD(vsIndex)} behind the 0.04% index).`
										: `Over ${years} years, your ${fmtPct(feePct, 2)} fee grows to ${fmtUSD(userFund.finalBalance)}—${fmtUSD(-vsIndex)} ahead of a 0.04% index fund (${fmtUSD(userFund.feeDrag)} total fee drag vs. 0% gross).`,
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
				"Holding more than 1 year unlocks 0%–15% federal tax brackets—and harvesting losses softens market dips.",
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
						`Hold for more than 1 year (1 year + 1 day), and ${year} long-term rates drop sharply: 0% up to ${ltcg0Single} taxable income (${ltcg0Mfj} joint), 15% up to ${ltcg15Single} (${ltcg15Mfj} joint), and 20% above—plus a 3.8% [[Net Investment Income Tax (NIIT)|niit]] once income clears $200,000 ($250,000 joint). During dips, [[Tax-Loss Harvesting|tax-loss-harvesting]] locks in losses to cancel gains dollar-for-dollar.`,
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
						"Waiting more than 1 year before selling a winning stock routinely slashes your tax bill by 7–17 percentage points.",
						"If harvested losses exceed your realized gains, you can deduct up to $3,000/yr against ordinary salary and carry extra losses forward forever.",
						"Watch the 30-day [[Wash-Sale Rule|wash-sale-rule]]: wait 31 days—or swap into a non-identical index [[ETF|etf]]—when harvesting a loss.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Disallowed Tax Loss",
					mistake:
						"Triggering accidental wash sales via DRIP—or buying mutual funds right before December payouts.",
					instead:
						"Pause automatic dividend reinvestment before [[Tax-Loss Harvesting|tax-loss-harvesting]] to avoid the 30-day [[Wash-Sale Rule|wash-sale-rule]], and check year-end distribution dates before buying mutual funds.",
				},
				{
					stakes: "Higher Taxed Gain",
					mistake:
						'Selling shares under default FIFO ("First-In, First-Out") instead of Specific Identification.',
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
					reality: `Under ${year} IRS brackets, single filers with taxable income under ${ltcg0Single} (roughly ${grossZeroLtcg} gross after the ${singleStd} standard deduction) pay 0% federal tax on [[Long-Term Capital Gains|capital-gains]].`,
				},
				{
					myth: "Harvesting an investment loss erases my portfolio forever—it's just locking in failure.",
					reality:
						"Smart [[Tax-Loss Harvesting|tax-loss-harvesting]] immediately reinvests the sale proceeds into a similar (not 'substantially identical') broad ETF—keeping you invested while harvesting the tax deduction.",
				},
			],
			faqs: [
				{
					question:
						"How do dividends get taxed in a taxable brokerage account?",
					answer:
						"[[Qualified dividends|qualified-dividends]] from US and major international index [[ETFs|etf]] receive the same favorable 0%/15%/20% [[Long-Term Capital Gains|capital-gains]] tax brackets as long-term stock sales.",
				},
				{
					question:
						"What happens if I realize $12,000 in losses and only $5,000 in gains this year?",
					answer:
						"The first $5,000 cancels your gains completely, up to $3,000 offsets ordinary wages this year, and the remaining $4,000 carries forward indefinitely to future years.",
				},
				{
					question:
						"Does buying the exact same ETF in my IRA within 30 days trigger a wash sale?",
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
						"Wait more than 1 year on winners to claim 0%–15% LTCG rates, and harvest temporary market dips cleanly into similar ETFs.",
				},
			],
			scenario: {
				prompt:
					"Compare selling a winning taxable investment inside 1 year (short-term) vs. holding >1 year (long-term) vs. harvesting losses:",
				primerChoiceId: "mid-ltcg",
				choices: [
					{
						id: "ltcg-zero",
						label: "0% LTCG Sweet Spot ($55k Income)",
						summary:
							"Shows how lower-income gap years let you realize gains at 0% federal tax.",
						defaults: {
							ordinaryIncome: 55_000,
							realizedGain: 10_000,
							harvestedLoss: 0,
							status: "single",
						},
					},
					{
						id: "mid-ltcg",
						label: "Hold >1 Yr vs. Short-Term ($110k Income)",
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
							? `Holding >1 yr + harvesting saves ${fmtUSD(sim.holdingSavings + sim.harvestingSavings)} in federal tax`
							: sim.holdingSavings < 0.5
								? "Both short-term and long-term federal tax are $0 under the standard deduction"
								: `Holding >1 year cuts gain tax from ${fmtUSD(sim.shortTermTotalTax)} to ${fmtUSD(sim.longTermTotalTax)} (-${fmtUSD(sim.holdingSavings)})`,
						verdictBody:
							sim.longTermTotalTax === 0
								? `Because your taxable ordinary income sits below the ${year} 0% LTCG ceiling, holding past 1 year drops federal gain tax to $0 (saving ${fmtUSD(sim.holdingSavings)} vs. selling short-term).${lossOffsetNote}`
								: `Long-term treatment drops your effective federal tax on the ${fmtUSD(realizedGain)} gain to ${fmtPct(sim.effectiveLtcgRate)}${sim.longTermNiit > 0 ? ` (including ${fmtUSD(sim.longTermNiit)} in 3.8% NIIT)` : ""}.${lossOffsetNote}`,
						verdictTone:
							sim.longTermTotalTax === 0 ||
							sim.holdingSavings + sim.harvestingSavings > 1_000
								? "good"
								: "caution",
						metrics: [
							{
								label: "Short-Term Tax",
								value: fmtUSD(sim.shortTermTotalTax),
								hint: "Sold <= 1 year",
							},
							{
								label: "Long-Term Tax",
								value: fmtUSD(sim.longTermTotalTax),
								hint: `${fmtPct(sim.effectiveLtcgRate)} effective`,
							},
							{
								label: hasHarvest
									? "After Loss Harvest"
									: "Waiting >1 Year Saves",
								value: hasHarvest
									? fmtUSD(sim.harvestedTax)
									: fmtUSD(sim.holdingSavings),
								hint: hasHarvest
									? `Saves ${fmtUSD(sim.harvestingSavings)} vs. unharvested`
									: "Guaranteed tax alpha",
							},
						],
						comparisonColumns: ["Federal Tax", "Net Profit Kept"],
						comparison: [
							{
								label: "Tax If Sold Short-Term (<=1 yr)",
								primaryValue: fmtUSD(sim.shortTermTotalTax),
								secondaryValue: `${fmtUSD(sim.netProceedsShortTerm)} kept`,
							},
							{
								label: "Tax If Held Long-Term (>1 yr)",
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
									label: "Short-Term (<=1 yr)",
									values: [
										{
											name: "Tax Owed",
											value: Math.round(sim.shortTermTotalTax),
											color: "#dc2626",
										},
									],
								},
								{
									label: "Long-Term (>1 yr)",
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
				"How $300/month at age 22 crushes $1,000/month started at age 42—and the 4% rule.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Saving for retirement means gradually building an investment nest egg so that one day your money can cover your living expenses when you stop working. The earlier you put money in, the more decades it gets to grow on top of its own growth.",
						"Starting early matters because time does more heavy lifting than a huge paycheck. Small, steady contributions in your twenties can grow into more money than much larger contributions started in your forties—making future retirement far easier to afford.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Time in the market beats monthly dollar size because [[Compound Interest|compound-interest]] accelerates fastest in its final decade—waiting until age 35 or 42 sacrifices the heaviest doubling years. Putting $300/month away at age 22 gives every early dollar 43 years to compound before age 65.",
						"To turn a final nest egg into a sustainable annual retirement paycheck, planners commonly reference the [[4% Withdrawal Rule|four-percent-rule]]: dividing target annual retirement spending by 0.04 (25x annual expenses) estimates the portfolio required.",
					],
					analogy: {
						title: "Picking Apples Each Fall Without Chopping Down the Orchard",
						body: "The [[4% Withdrawal Rule|four-percent-rule]] treats your retirement nest egg like a mature apple orchard: pick roughly 4% of its value in year one (adjusted for [[Inflation|inflation]]) and long-term market growth typically regrows the crop for 30+ years without felling the trees. That is why funding $40,000/year of spending takes a $1,000,000 orchard—25 times your annual basket.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Starting at 22 with $300/mo often beats starting at 42 with $1,000/mo despite investing $120k+ less out of pocket.",
						"Automate monthly transfers right after payday so compounding works in the background without willpower.",
						"Your 4% rule target shrinks significantly if Social Security or paid-off housing covers part of fixed expenses.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Stuck at 3% Default",
					mistake:
						"Leaving auto-enrollment at 3% for years—or forgetting to update account beneficiaries.",
					instead:
						"Raise your deferral 1%–2% with every raise toward 15%+, and update 401(k)/IRA beneficiary forms right after getting married or having kids because they override your will.",
				},
				{
					stakes: "Missing Sale Prices",
					mistake:
						"Pausing automated retirement contributions during a scary market downturn.",
					instead:
						"Stopping payroll deferrals in a dip forfeits [[Employer Match|employer-match]] and cheap share prices—keep contributions running so recoveries compound faster.",
				},
			],
			myths: [
				{
					myth: "I'll wait until I earn big money at 35 or 40 and catch up easily by saving triple as much.",
					reality:
						"Even saving $1,000/month starting at 42 ($276k total out-of-pocket) typically ends with less than $300/month started at 22 (~$155k total out-of-pocket) at age 65!",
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
					question:
						"How does the 4% withdrawal rule estimate my retirement target?",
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
						"Yes—[[inflation|inflation]] steadily erodes purchasing power, which is why projections using ~5%–7% [[real (inflation-adjusted) returns|real-return]] (for diversified portfolios) express your ending nest egg in today's dollars.",
				},
			],
			stories: [
				{
					era: "1976–Present · The Boglehead Path",
					title:
						"How Everyday 401(k) Savers Became Millionaires Without Six-Figure Salaries",
					summary:
						"When Vanguard founder Jack Bogle launched the first retail S&P 500 [[Index Fund|index-fund]] in 1976, Wall Street mocked it as 'Bogle's folly.' Yet Fidelity data in recent years counted hundreds of thousands of everyday '401(k) millionaires'—teachers, nurses, and engineers who never picked stocks, simply automated contributions from their 20s and held through every market crash.",
					takeaway:
						"Starting automated contributions at 22–25 beats frantically trying to catch up with triple-sized deposits at 42.",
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
							"Over 3x the monthly cash required, only 23 years to grow.",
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
						verdictTitle: `${fmtUSD(user.finalBalance)} at age 65 -> ${fmtUSD(annualIncome4Pct)}/yr (4% rule)`,
						verdictBody: `Starting at age ${startAge} puts ${fmtUSD(user.totalContributed)} out of pocket over ${years} years and generates ${fmtUSD(user.totalGrowth)} in compound growth (${fmtPct(user.totalGrowth / Math.max(1, user.finalBalance), 0)} of the final balance).`,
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
								title: `Your Path (Age ${startAge} -> 65): Cash Put In vs. Compound Growth`,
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
						"$40,000 / 0.04 = $1,000,000 (25x your annual spending target).",
				},
			],
		},
	];
}
