import { calcCompound, clamp, fmtPct, fmtUSD } from "../../finance/math.ts";
import { getNumInput, getStrInput, type Lesson, MAX_RANGE_DOLLARS } from "../types.ts";

export const STAGE_6_LESSONS: Lesson[] = [
	{
		slug: "crypto-speculation",
		number: 22,
		stageId: "stage-6",
		title: "Cryptocurrency & High-Risk Speculation",
		subtitle: "Why position sizing matters when an asset can double—or drop 75%—in a year.",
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
				mistake: "Swapping one token for another without realizing every trade is a taxable event.",
				instead:
					"Trading Coin A for Coin B or spending crypto triggers [[Capital Gains|capital-gains]] even without cashing out to USD—log dates and [[Cost Basis|cost-basis]] as you go.",
			},
			{
				stakes: "Total Loss Risk",
				mistake: "Parking large balances on unregulated yield apps or falling for seed-phrase scams.",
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
				question: "Should I buy any crypto or speculative assets before having an emergency fund?",
				answer:
					"No—build your liquid [[Emergency Fund|emergency-fund]] and capture your full 401(k) [[Employer Match|employer-match]] first so short-term [[Volatility|volatility]] never forces you to sell at a loss to pay rent.",
			},
			{
				question: "What does disciplined position sizing look like if I still want exposure?",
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
				title: "From Super Bowl Crypto Ads to Terra/Luna ($0) and FTX Bankruptcy",
				summary:
					"After Bitcoin peaked near $69,000 in late 2021, 2022 delivered a textbook speculation wipeout: Bitcoin fell ~75%, Terra/Luna evaporated $40B+ to near $0 in days, and major exchange FTX collapsed into bankruptcy freezing billions in customer deposits. Savers who capped crypto via strict 0%–5% [[Position Sizing|position-sizing]] absorbed a minor scratch while 50%+ speculators lost years of savings.",
				takeaway:
					"Never risk rent, emergency funds, or retirement security on high-volatility speculation—cap speculative bets at 0%–5%.",
			},
		],
		scenario: {
			prompt: "You have $20,000 invested plus $400/month over 5 years. Test 0%, 5%, and 50% speculative crypto allocations across market regimes:",
			primerChoiceId: "yolo-50",
			choices: [
				{
					id: "zero-core",
					label: "0% Speculation (100% Core Index)",
					summary: "Zero crypto exposure; steady 8% historical core compounding.",
					defaults: { portfolioStart: 20_000, cryptoPct: 0, regime: "crash" },
				},
				{
					id: "capped-5",
					label: "5% Capped Speculation (95% Core Index)",
					summary: "Participates in upside while capping crash damage below 4%.",
					defaults: { portfolioStart: 20_000, cryptoPct: 5, regime: "crash" },
				},
				{
					id: "yolo-50",
					label: "50% Heavy Speculation (50% Core Index)",
					summary: "Massive swings—big bull win, devastating crash setback.",
					defaults: { portfolioStart: 20_000, cryptoPct: 50, regime: "crash" },
				},
			],
			controls: [
				{ id: "portfolioStart", kind: "range", label: "Starting Invested Portfolio", min: 5_000, max: 100_000, step: 5_000, unit: "$" },
				{ id: "cryptoPct", kind: "range", label: "Speculative Crypto Allocation %", min: 0, max: 80, inputMax: 100, step: 5, unit: "%" },
				{
					id: "regime",
					kind: "select",
					label: "Crypto Market Regime Over 5 Years",
					options: [
						{ value: "bull", label: "2021-Style Bull Mania (+140% crypto)" },
						{ value: "flat", label: "Sideways Winter (0% cumulative)" },
						{ value: "crash", label: "2022 Crypto Winter / FTX Crash (-75%)" },
					],
				},
			],
			evaluate: (_choiceId, inputs) => {
				const start = clamp(getNumInput(inputs, "portfolioStart", 20_000), 5_000, MAX_RANGE_DOLLARS);
				const cryptoPct = clamp(getNumInput(inputs, "cryptoPct", 5), 0, 100) / 100;
				const regime = getStrInput(inputs, "regime", "crash");

				const coreAnnual = 0.08;
				const monthlyTotal = 400;
				const coreResult = calcCompound({
					principal: start * (1 - cryptoPct),
					monthly: monthlyTotal * (1 - cryptoPct),
					annualRate: coreAnnual,
					years: 5,
				});
				const cryptoContributed = start * cryptoPct + monthlyTotal * cryptoPct * 60;
				const cryptoMultiplier = regime === "bull" ? 2.4 : regime === "flat" ? 1.0 : 0.25;
				const cryptoValue = cryptoContributed * cryptoMultiplier;
				const totalPortfolio = coreResult.finalBalance + cryptoValue;

				const allCore = calcCompound({ principal: start, monthly: monthlyTotal, annualRate: coreAnnual, years: 5 }).finalBalance;
				const totalContributed = start + monthlyTotal * 60;
				const vsCore = totalPortfolio - allCore;

				return {
					verdictTitle:
						cryptoPct === 0
							? `100% Core Index reaches ${fmtUSD(allCore)} regardless of crypto swings`
							: `${fmtUSD(totalPortfolio)} total (${vsCore >= 0 ? "+" : ""}${fmtUSD(vsCore)} vs. 100% index)`,
					verdictBody:
						regime === "crash" && cryptoPct > 0.1
							? `In a -75% crash, putting ${fmtPct(cryptoPct, 0)} into speculative crypto drags your 5-year portfolio down by ${fmtUSD(Math.abs(vsCore))} compared to staying in core index funds.`
							: `Capping high-volatility bets to 0%–5% lets core compounding do the heavy lifting while protecting your life goals from sudden drawdowns.`,
					verdictTone: cryptoPct <= 0.05 ? "good" : regime === "crash" ? "warn" : "caution",
					metrics: [
						{ label: "Total 5-Yr Portfolio", value: fmtUSD(totalPortfolio), hint: `Contributed ${fmtUSD(totalContributed)}` },
						{ label: "Core Index Bucket", value: fmtUSD(coreResult.finalBalance), hint: `${fmtPct(1 - cryptoPct, 0)} @ 8%/yr` },
						{ label: "Speculative Bucket", value: fmtUSD(cryptoValue), hint: `${fmtPct(cryptoPct, 0)} (${regime})` },
					],
					comparisonColumns: ["Portfolio Outcome", "Comparison Note"],
					comparison: [
						{ label: "0% Speculation (All Index)", primaryValue: fmtUSD(allCore), secondaryValue: "Steady baseline" },
						{ label: "Your Selected Split", primaryValue: fmtUSD(totalPortfolio), secondaryValue: `${vsCore >= 0 ? "+" : ""}${fmtUSD(vsCore)} diff` },
						{ label: "Speculative Gain / (Loss)", primaryValue: fmtUSD(cryptoValue - cryptoContributed), secondaryValue: `${cryptoMultiplier}x multiple`, highlight: true },
					],
					chart: {
						kind: "bar",
						title: "5-Year Portfolio Outcome Across Market Regimes (At Your Allocation)",
						unit: "$",
						items: [
							{
								label: "100% Core Index",
								values: [{ name: "Portfolio", value: Math.round(allCore), color: "#0284c7" }],
							},
							{
								label: "If Bull (+140%)",
								values: [{ name: "Portfolio", value: Math.round(coreResult.finalBalance + cryptoContributed * 2.4), color: "#10b981" }],
							},
							{
								label: "If Flat (0%)",
								values: [{ name: "Portfolio", value: Math.round(coreResult.finalBalance + cryptoContributed), color: "#d97706" }],
							},
							{
								label: "If Crash (-75%)",
								values: [{ name: "Portfolio", value: Math.round(coreResult.finalBalance + cryptoContributed * 0.25), color: "#dc2626" }],
							},
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What is the main purpose of capping high-risk speculative investments to 0%–5% of your portfolio?",
				options: [
					"It guarantees double-digit returns",
					"It ensures a severe crash in the speculative asset cannot wipe out your long-term financial security",
					"It exempts gains from taxes",
					"It eliminates stock market volatility completely",
				],
				correctIndex: 1,
				explanation: "Position sizing prevents any single volatile asset from ruining your core emergency and retirement foundation.",
			},
		],
	},
];
