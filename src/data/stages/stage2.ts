import {
	calcAmortizedLoan,
	calcCompound,
	calcCreditCardPayoff,
	calcCreditScore,
	clamp,
	fmtPct,
	fmtUSD,
	STUDENT_LOAN_RATE_2026,
} from "../../finance/math.ts";
import { getNumInput, type Lesson } from "../types.ts";

export const STAGE_2_LESSONS: Lesson[] = [
	{
		slug: "simple-vs-compound-interest",
		number: 4,
		stageId: "stage-2",
		title: "Interest: Simple vs. Compound (APR & APY)",
		subtitle: "The same math that quietly doubles savings also doubles unpaid debt.",
		readMinutes: 3,
		sections: [
			{
				heading: "Why interest on interest bends the curve",
				body: [
					"[[Simple Interest|simple-interest]] only charges or pays on your starting principal—like a straight line. [[Compound Interest|compound-interest]] adds prior interest into the balance every month or day, turning growth into a steep upward curve.",
					"That's why banks quote [[APY|apy]] on savings (which includes compounding) and [[APR|apr]] on loans and credit cards (which excludes compounding). Knowing which side of compounding you're on changes your whole trajectory.",
				],
			},
		],
		myth: {
			myth: "8% interest means earning 8% of my starting deposit every year—basically a straight line.",
			reality:
				"With [[Compound Interest|compound-interest]], year 20 earns 8% on your entire accumulated balance, not just year 1's deposit—producing more than double what [[Simple Interest|simple-interest]] earns over 25 years.",
		},
		scenario: {
			prompt: "You put $5,000 to work (plus $150/month) at 8%. Compare simple interest vs monthly compounding:",
			choices: [
				{
					id: "compound",
					label: "Compound Monthly (Investing / HYSA)",
					summary: "Prior gains stay in the account and earn gains of their own.",
					defaults: { principal: 5_000, monthly: 150, ratePct: 8, years: 25 },
				},
				{
					id: "simple",
					label: "Simple Interest Only (Flat Principal)",
					summary: "Interest is paid out each year and never compounds.",
					defaults: { principal: 5_000, monthly: 150, ratePct: 8, years: 25 },
				},
			],
			controls: [
				{ id: "principal", kind: "range", label: "Starting Balance", min: 1_000, max: 25_000, step: 500, unit: "$" },
				{ id: "monthly", kind: "range", label: "Monthly Addition", min: 0, max: 800, step: 25, unit: "$" },
				{ id: "ratePct", kind: "range", label: "Annual Rate", min: 2, max: 14, step: 0.5, unit: "%" },
				{ id: "years", kind: "range", label: "Years", min: 5, max: 35, step: 1, unit: "yrs" },
			],
			evaluate: (choiceId, inputs) => {
				const principal = clamp(getNumInput(inputs, "principal", 5_000), 1_000, 25_000);
				const monthly = clamp(getNumInput(inputs, "monthly", 150), 0, 800);
				const rate = clamp(getNumInput(inputs, "ratePct", 8), 2, 14) / 100;
				const years = clamp(getNumInput(inputs, "years", 25), 5, 35);

				const comp = calcCompound({ principal, monthly, annualRate: rate, years });
				// Simple interest: annual rate applied only to contributed principal (linear average for monthly additions)
				const simpleSeries = comp.series.map((pt) => {
					const simpleGrowth = principal * rate * pt.year + monthly * 12 * pt.year * rate * ((pt.year + 1) / 2);
					return { year: pt.year, balance: pt.contributed + simpleGrowth, growth: simpleGrowth };
				});
				const simpleFinal = simpleSeries[simpleSeries.length - 1]?.balance ?? principal;
				const apy = (1 + rate / 12) ** 12 - 1;
				const gap = comp.finalBalance - simpleFinal;

				return {
					verdictTitle:
						choiceId === "compound"
							? `Compounding adds +${fmtUSD(gap)} extra growth over simple interest`
							: `Simple interest leaves ${fmtUSD(gap)} on the table over ${years} years`,
					verdictBody: `At ${fmtPct(rate)} nominal rate (${fmtPct(apy, 2)} APY compounded monthly), you contribute ${fmtUSD(comp.totalContributed)}. Compounding ends at ${fmtUSD(comp.finalBalance)} vs. ${fmtUSD(simpleFinal)} with simple interest.`,
					verdictTone: choiceId === "compound" ? "good" : "caution",
					metrics: [
						{ label: "Compound Final", value: fmtUSD(comp.finalBalance), hint: `${fmtPct(apy, 2)} effective APY` },
						{ label: "Simple Final", value: fmtUSD(simpleFinal), hint: "No interest-on-interest" },
						{ label: "Compounding Bonus", value: fmtUSD(gap), hint: `Over ${years} years` },
					],
					comparison: [
						{ label: "Total Contributed", primaryValue: fmtUSD(comp.totalContributed), secondaryValue: fmtUSD(comp.totalContributed) },
						{ label: "Total Interest Earned", primaryValue: fmtUSD(comp.totalGrowth), secondaryValue: fmtUSD(simpleFinal - comp.totalContributed) },
						{ label: "Ending Balance", primaryValue: fmtUSD(comp.finalBalance), secondaryValue: fmtUSD(simpleFinal), highlight: true },
					],
					chart: {
						kind: "line",
						title: "Compound vs. Simple Interest Growth Curve",
						xLabel: "Years",
						yFormat: "$",
						series: [
							{ name: "Compound Monthly", color: "#0f766e", points: comp.series.map((p) => ({ x: p.year, y: Math.round(p.balance) })) },
							{ name: "Simple Interest", color: "#d97706", points: simpleSeries.map((p) => ({ x: p.year, y: Math.round(p.balance) })) },
							{ name: "Cash Contributed", color: "#94a3b8", points: comp.series.map((p) => ({ x: p.year, y: Math.round(p.contributed) })) },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "A savings account advertises 4.8% APR compounded monthly. Why is the APY slightly higher (~4.91%)?",
				options: [
					"Each month's interest earns interest during the remaining months of the year",
					"APY ignores compounding completely",
					"Banks add a 0.11% government bonus",
					"Only simple interest exceeds APR",
				],
				correctIndex: 0,
				explanation: "APY includes intra-year compounding, making it the apples-to-apples rate for savings yields.",
			},
		],
	},
	{
		slug: "credit-cards-bnpl",
		number: 5,
		stageId: "stage-2",
		title: "Credit Cards, BNPL & The APR Trap",
		subtitle: "Minimum payments, BNPL stacks, and the 0% deferred-interest catch.",
		readMinutes: 4,
		sections: [
			{
				heading: "Two ways credit cards turn into silent traps",
				body: [
					"Credit cards are great tools when you pay the full [[Statement Balance|statement-balance]] by the due date—you pay $0 interest and keep consumer fraud protection. Drop to the [[Minimum Payment|minimum-payment]] at 24% APR, however, and nearly all your payment goes straight to interest.",
					"Watch out for store financing offering '0% for 12 months' using [[Deferred Interest|deferred-interest]], as well as stacking [[Buy Now, Pay Later (BNPL)|bnpl]] plans. Unlike true 0% cards, deferred-interest promos retroactively charge ALL 12 months of ~26% interest on the original purchase if even $1 remains unpaid after the deadline.",
				],
			},
		],
		myth: {
			myth: "Store '0% interest for 12 months' cards only charge interest on whatever tiny balance is left at month 13.",
			reality:
				"Most retail promo cards use [[Deferred Interest|deferred-interest]]: miss the payoff deadline by $1 or one late day and the lender adds retroactive interest from day one on the original purchase amount.",
		},
		scenario: {
			prompt: "You buy $3,000 of furniture & gear on a 24% APR card (or a 12-month deferred-interest promo). Choose your payoff plan:",
			choices: [
				{
					id: "pay-full",
					label: "Pay Off Inside Grace Period / Promo ($275/mo)",
					summary: "Clears a $3,000 promo inside 12 months ($0 deferred penalty).",
					defaults: { balance: 3_000, aprPct: 24, monthlyPay: 275 },
				},
				{
					id: "min-payment",
					label: "Pay Near Minimum ($80/mo at 24% APR)",
					summary: "Feels affordable monthly, drags out years of compounding debt.",
					defaults: { balance: 3_000, aprPct: 24, monthlyPay: 80 },
				},
				{
					id: "deferred-miss",
					label: "Miss 12-Mo Deferred Promo by $200 ($233/mo)",
					summary: "Pays $2,800 in year 1—still owes full retroactive back-interest!",
					defaults: { balance: 3_000, aprPct: 26, monthlyPay: 233 },
				},
			],
			controls: [
				{ id: "balance", kind: "range", label: "Card / Purchase Balance", min: 500, max: 10_000, step: 250, unit: "$" },
				{ id: "aprPct", kind: "range", label: "Card APR", min: 14, max: 32, step: 1, unit: "%" },
				{ id: "monthlyPay", kind: "range", label: "Monthly Payment", min: 40, max: 600, step: 10, unit: "$" },
			],
			evaluate: (choiceId, inputs) => {
				const balance = clamp(getNumInput(inputs, "balance", 3_000), 500, 10_000);
				const apr = clamp(getNumInput(inputs, "aprPct", 24), 14, 32) / 100;
				const monthlyPay = clamp(getNumInput(inputs, "monthlyPay", 275), 40, 600);

				const sim = calcCreditCardPayoff({ balance, apr, monthlyPayment: monthlyPay });
				const fast = calcCreditCardPayoff({ balance, apr, monthlyPayment: Math.max(monthlyPay, Math.ceil(balance / 11)) });
				// Deferred interest triggers retroactive average-balance interest (~55% of full-year balance * APR) if unpaid at month 12
				const paidIn12 = monthlyPay * 12 >= balance;
				const retroactiveHit = choiceId === "deferred-miss" && !paidIn12 ? balance * apr * 0.55 : 0;
				const effectiveInterest = sim.totalInterest + retroactiveHit;

				return {
					verdictTitle: sim.neverPaysOff
						? `Trap! ${fmtUSD(monthlyPay)}/mo never covers ${fmtUSD(sim.firstMonthInterest)}/mo interest`
						: retroactiveHit > 0
							? `Missed 12-mo deadline triggers ~${fmtUSD(retroactiveHit)} retroactive back-interest!`
							: `Paid off in ${sim.payoffMonths} months (${fmtUSD(effectiveInterest)} total interest)`,
					verdictBody: sim.neverPaysOff
						? `Your first month's interest alone is ${fmtUSD(sim.firstMonthInterest, 2)}. Paying ${fmtUSD(monthlyPay)}/mo causes your balance to grow forever.`
						: `Paying ${fmtUSD(monthlyPay)}/mo costs ${fmtUSD(effectiveInterest)} in interest across ${sim.payoffMonths} months. Always pay statement balances in full or verify true 0% APR without deferred clauses.`,
					verdictTone: sim.neverPaysOff || effectiveInterest > balance * 0.3 ? "warn" : effectiveInterest > 200 ? "caution" : "good",
					metrics: [
						{ label: "Payoff Time", value: sim.payoffMonths === null ? "Never" : `${sim.payoffMonths} mo`, hint: sim.neverPaysOff ? "Negative amortization" : `${((sim.payoffMonths ?? 0) / 12).toFixed(1)} yrs` },
						{ label: "Total Interest", value: fmtUSD(effectiveInterest), hint: retroactiveHit > 0 ? `Includes ${fmtUSD(retroactiveHit)} back-interest` : `${fmtPct(apr, 0)} APR` },
						{ label: "Month 1 Interest", value: fmtUSD(sim.firstMonthInterest, 2), hint: "Minimum threshold to shrink balance" },
					],
					comparison: [
						{ label: "Your Monthly Payment", primaryValue: fmtUSD(monthlyPay), secondaryValue: fmtUSD(Math.ceil(balance / 11)) },
						{ label: "Months to Zero", primaryValue: sim.payoffMonths === null ? "Never" : `${sim.payoffMonths} mo`, secondaryValue: `${fast.payoffMonths ?? 12} mo` },
						{ label: "Total Paid", primaryValue: fmtUSD(sim.totalPaid + retroactiveHit), secondaryValue: fmtUSD(fast.totalPaid), highlight: true },
					],
					chart: {
						kind: "line",
						title: "Remaining Balance Over Payoff Months",
						xLabel: "Months",
						yFormat: "$",
						series: [
							{ name: "Your Balance", color: sim.neverPaysOff ? "#dc2626" : "#d97706", points: sim.series.map((p) => ({ x: p.month, y: Math.round(p.balance) })) },
							{ name: "11-Month Payoff", color: "#0f766e", points: fast.series.map((p) => ({ x: p.month, y: Math.round(p.balance) })) },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "You owe $4,000 on a 24% APR credit card (about $80/month in interest). What happens if you pay $75/month?",
				options: [
					"The debt shrinks in ~4 years",
					"The balance grows every single month because $75 doesn't cover the $80 monthly interest",
					"The card converts to 0% APR",
					"You receive a tax credit",
				],
				correctIndex: 1,
				explanation: "When your monthly payment is less than monthly interest, unpaid interest gets added to principal (negative amortization).",
			},
		],
	},
	{
		slug: "building-credit-score",
		number: 6,
		stageId: "stage-2",
		title: "Building Your Credit Score",
		subtitle: "The 5 FICO weights that save tens of thousands on future loans.",
		readMinutes: 3,
		sections: [
			{
				heading: "What actually drives your 300–850 score",
				body: [
					"Your [[Credit Score (FICO)|credit-score]] isn't mysterious—two habits control 65% of it: never missing a payment (35%) and keeping [[Credit Utilization|credit-utilization]] low (30%). Paying one card on time on autopay while keeping reported balances under 10% of your credit limit builds strong credit fast.",
					"Age of accounts (15%), credit mix (10%), and recent [[Hard Inquiry|hard-inquiry]] checks (10%) fill out the remaining 35%. Jumping from 640 to 760 can slash your future auto and mortgage rates dramatically.",
				],
			},
		],
		myth: {
			myth: "Carrying a small unpaid balance on my credit card each month helps build my credit score faster.",
			reality:
				"False! Paying the full statement balance on time every month builds maximum score with $0 interest—carrying a balance only burns money and raises [[Credit Utilization|credit-utilization]].",
		},
		scenario: {
			prompt: "Compare how different credit habits translate into your FICO score and borrowing rates:",
			choices: [
				{
					id: "prime",
					label: "Consistent Autopay + 6% Utilization",
					summary: "100% on-time payments, low balances, minimal new inquiries.",
					defaults: { onTimePct: 100, utilizationPct: 6, historyYears: 6, inquiries: 1 },
				},
				{
					id: "maxed",
					label: "On-Time Payments, Maxed Out Cards (78% Util)",
					summary: "Never late, but high reported balances drag score down.",
					defaults: { onTimePct: 100, utilizationPct: 78, historyYears: 4, inquiries: 2 },
				},
				{
					id: "missed",
					label: "2 Missed Payments + 50% Utilization",
					summary: "Late marks plus high utilization trigger subprime loan APRs.",
					defaults: { onTimePct: 90, utilizationPct: 50, historyYears: 3, inquiries: 4 },
				},
			],
			controls: [
				{ id: "onTimePct", kind: "range", label: "On-Time Payment Rate", min: 75, max: 100, step: 1, unit: "%" },
				{ id: "utilizationPct", kind: "range", label: "Card Utilization", min: 1, max: 95, step: 1, unit: "%" },
				{ id: "historyYears", kind: "range", label: "Average Account Age", min: 0.5, max: 15, step: 0.5, unit: "yrs" },
				{ id: "inquiries", kind: "range", label: "Hard Inquiries (Last 12 Mo)", min: 0, max: 8, step: 1 },
			],
			evaluate: (_choiceId, inputs) => {
				const onTimePct = clamp(getNumInput(inputs, "onTimePct", 100), 75, 100);
				const utilizationPct = clamp(getNumInput(inputs, "utilizationPct", 6), 1, 95);
				const historyYears = clamp(getNumInput(inputs, "historyYears", 6), 0.5, 15);
				const inquiries = clamp(getNumInput(inputs, "inquiries", 1), 0, 8);

				const profile = calcCreditScore({ onTimePct, utilizationPct, historyYears, inquiries });
				const prime = calcCreditScore({ onTimePct: 100, utilizationPct: 5, historyYears: 8, inquiries: 0 });
				const userAuto = calcAmortizedLoan({ principal: 24_000, annualRate: profile.autoApr, months: 60 });
				const primeAuto = calcAmortizedLoan({ principal: 24_000, annualRate: prime.autoApr, months: 60 });
				const userHome = calcAmortizedLoan({ principal: 320_000, annualRate: profile.mortgageApr, months: 360 });
				const primeHome = calcAmortizedLoan({ principal: 320_000, annualRate: prime.mortgageApr, months: 360 });
				const lifetimePenalty =
					userAuto.totalInterest - primeAuto.totalInterest + (userHome.totalInterest - primeHome.totalInterest);

				return {
					verdictTitle: `Estimated Score: ${profile.score} (${profile.tier})`,
					verdictBody:
						lifetimePenalty <= 1_000
							? `Excellent habits unlock prime rates (~${fmtPct(profile.autoApr)} auto, ${fmtPct(profile.mortgageApr)} mortgage), saving tens of thousands over subprime borrowers.`
							: `Compared to a 760+ prime profile, these rates add roughly ${fmtUSD(lifetimePenalty)} in extra interest across a $24k car loan + $320k mortgage.`,
					verdictTone: profile.score >= 740 ? "good" : profile.score >= 670 ? "caution" : "warn",
					metrics: [
						{ label: "Credit Score Tier", value: `${profile.score} · ${profile.tier}`, hint: "300–850 scale" },
						{ label: "Est. Auto APR (60 mo)", value: fmtPct(profile.autoApr), hint: `${fmtUSD(userAuto.monthlyPayment)}/mo on $24k` },
						{ label: "Est. Mortgage APR (30 yr)", value: fmtPct(profile.mortgageApr), hint: `${fmtUSD(userHome.monthlyPayment)}/mo on $320k` },
					],
					comparison: [
						{ label: "$24k Auto Interest", primaryValue: fmtUSD(userAuto.totalInterest), secondaryValue: fmtUSD(primeAuto.totalInterest) },
						{ label: "$320k Mortgage Interest", primaryValue: fmtUSD(userHome.totalInterest), secondaryValue: fmtUSD(primeHome.totalInterest) },
						{ label: "Extra Borrowing Cost vs Prime", primaryValue: fmtUSD(Math.max(0, lifetimePenalty)), secondaryValue: "$0", highlight: true },
					],
					chart: {
						kind: "breakdown",
						title: "FICO Score Weights Driving Your Profile",
						totalLabel: `${profile.score} pts`,
						unit: "%",
						items: [
							{ label: "Payment History (35%)", value: 35, color: "#0f766e" },
							{ label: "Utilization (30%)", value: 30, color: "#10b981" },
							{ label: "Account Age (15%)", value: 15, color: "#0284c7" },
							{ label: "Credit Mix (10%)", value: 10, color: "#d97706" },
							{ label: "New Inquiries (10%)", value: 10, color: "#64748b" },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "Which two habits account for roughly 65% of a FICO credit score?",
				options: [
					"Income level and checking account balance",
					"On-time payment history (35%) and credit utilization (30%)",
					"Hard inquiries and student loan balance",
					"Number of debit cards owned",
				],
				correctIndex: 1,
				explanation: "Paying on time every month and keeping card balances well below your limits drive two-thirds of your score.",
			},
		],
	},
	{
		slug: "college-roi-student-loans",
		number: 7,
		stageId: "stage-2",
		title: "Paying for College & Student Loans",
		subtitle: "Community college transfer vs. in-state vs. private—and federal vs. private loans.",
		readMinutes: 4,
		sections: [
			{
				heading: "Price tag vs. starting paycheck",
				body: [
					"Rule of thumb: try to keep total student debt at graduation below your realistic first-year starting salary. Filing the [[FAFSA|fafsa]] early unlocks Pell Grants and [[Subsidized Federal Loan|subsidized-loan]] options (6.52% undergrad rate in 2026) with income-driven safety nets.",
					"Starting at a community college for 2 years and transferring to an in-state public university often yields the exact same bachelor's diploma at less than half the debt of a 4-year out-of-state or private sticker price.",
				],
			},
		],
		myth: {
			myth: "Private student loans work just like federal student loans, so only the interest rate matters.",
			reality:
				"Federal loans include fixed rates, income-driven repayment caps, and death/disability discharge—while private loans often run 9–13% APR with few hardship protections.",
		},
		scenario: {
			prompt: "Compare three degree paths for a bachelor's degree—plus federal vs. private loan rates:",
			choices: [
				{
					id: "cc-transfer",
					label: "2-Yr Community College + 2-Yr In-State",
					summary: "Lowest tuition ($22k borrowed at 6.52% federal).",
					defaults: { debtAmount: 22_000, loanAprPct: 6.52, termYears: 10, expectedSalary: 56_000 },
				},
				{
					id: "in-state",
					label: "4-Yr In-State Public University",
					summary: "Moderate debt ($36k borrowed at 6.52% federal).",
					defaults: { debtAmount: 36_000, loanAprPct: 6.52, termYears: 10, expectedSalary: 58_000 },
				},
				{
					id: "private-high",
					label: "4-Yr Private / Out-of-State w/ Private Loans",
					summary: "Heavy debt ($85k borrowed at 10.5% blended APR).",
					defaults: { debtAmount: 85_000, loanAprPct: 10.5, termYears: 10, expectedSalary: 60_000 },
				},
			],
			controls: [
				{ id: "debtAmount", kind: "range", label: "Total Borrowed at Graduation", min: 5_000, max: 140_000, step: 2_500, unit: "$" },
				{ id: "loanAprPct", kind: "range", label: "Loan Interest Rate", min: 4, max: 13, step: 0.25, unit: "%" },
				{ id: "termYears", kind: "range", label: "Repayment Term", min: 5, max: 20, step: 1, unit: "yrs" },
				{ id: "expectedSalary", kind: "range", label: "Expected Starting Salary", min: 35_000, max: 110_000, step: 2_000, unit: "$" },
			],
			evaluate: (_choiceId, inputs) => {
				const debt = clamp(getNumInput(inputs, "debtAmount", 22_000), 5_000, 140_000);
				const apr = clamp(getNumInput(inputs, "loanAprPct", STUDENT_LOAN_RATE_2026 * 100), 4, 13) / 100;
				const termYears = clamp(getNumInput(inputs, "termYears", 10), 5, 20);
				const salary = clamp(getNumInput(inputs, "expectedSalary", 56_000), 35_000, 110_000);

				const userLoan = calcAmortizedLoan({ principal: debt, annualRate: apr, months: termYears * 12 });
				const ccRef = calcAmortizedLoan({ principal: 22_000, annualRate: STUDENT_LOAN_RATE_2026, months: 120 });
				const privRef = calcAmortizedLoan({ principal: 85_000, annualRate: 0.105, months: 120 });
				const debtToSalary = debt / salary;

				return {
					verdictTitle: `${fmtUSD(userLoan.monthlyPayment)}/mo for ${termYears} yrs (${fmtPct(debtToSalary, 0)} of Year-1 salary)`,
					verdictBody:
						debtToSalary <= 0.75
							? `Manageable debt-to-salary ratio: keeping total loans below your first-year paycheck leaves room to invest and live independently.`
							: `Borrowing ${fmtUSD(debt)} against a ${fmtUSD(salary)} salary consumes ${fmtUSD(userLoan.monthlyPayment)}/mo (${fmtUSD(userLoan.totalInterest)} in interest alone).`,
					verdictTone: debtToSalary <= 0.65 ? "good" : debtToSalary <= 1.0 ? "caution" : "warn",
					metrics: [
						{ label: "Monthly Payment", value: fmtUSD(userLoan.monthlyPayment), hint: `${termYears}-year standard payoff` },
						{ label: "Total Interest Paid", value: fmtUSD(userLoan.totalInterest), hint: `On ${fmtUSD(debt)} principal` },
						{ label: "Debt / Salary Ratio", value: `${debtToSalary.toFixed(2)}x`, hint: "Target < 1.0x" },
					],
					comparison: [
						{ label: "Monthly Payment (10-yr ref)", primaryValue: fmtUSD(ccRef.monthlyPayment), secondaryValue: fmtUSD(privRef.monthlyPayment) },
						{ label: "Total Interest Paid", primaryValue: fmtUSD(ccRef.totalInterest), secondaryValue: fmtUSD(privRef.totalInterest) },
						{ label: "Total Repaid", primaryValue: fmtUSD(ccRef.totalPaid), secondaryValue: fmtUSD(privRef.totalPaid), highlight: true },
					],
					chart: {
						kind: "bar",
						title: "Principal vs. Total Interest Over Loan Term",
						unit: "$",
						stacked: true,
						items: [
							{
								label: "Your Plan",
								values: [
									{ name: "Principal", value: Math.round(debt), color: "#0f766e" },
									{ name: "Interest", value: Math.round(userLoan.totalInterest), color: "#d97706" },
								],
							},
							{
								label: "2+2 Transfer ($22k)",
								values: [
									{ name: "Principal", value: 22_000, color: "#0f766e" },
									{ name: "Interest", value: Math.round(ccRef.totalInterest), color: "#d97706" },
								],
							},
							{
								label: "Private Debt ($85k @ 10.5%)",
								values: [
									{ name: "Principal", value: 85_000, color: "#0f766e" },
									{ name: "Interest", value: Math.round(privRef.totalInterest), color: "#dc2626" },
								],
							},
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What makes a Subsidized Federal Student Loan cheaper than an unsubsidized or private loan?",
				options: [
					"The government pays accruing interest while you are enrolled at least half-time",
					"You never have to repay the principal",
					"It carries a 0% interest rate forever after graduation",
					"Payments are tax credits",
				],
				correctIndex: 0,
				explanation: "Subsidized loans pause interest accumulation during school, keeping your graduation balance identical to what you borrowed.",
			},
		],
	},
];
