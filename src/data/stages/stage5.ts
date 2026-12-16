import { calcAmortizedLoan, calcRentVsBuy, clamp, fmtPct, fmtUSD } from "../../finance/math.ts";
import { getNumInput, getStrInput, type Lesson } from "../types.ts";

const PROPERTY_TAX_STATES = new Map<string, { name: string; rate: number }>([
	["co", { name: "Colorado (0.51%)", rate: 0.0051 }],
	["us", { name: "US Average (0.99%)", rate: 0.0099 }],
	["tx", { name: "Texas (1.63%)", rate: 0.0163 }],
	["nj", { name: "New Jersey (2.23%)", rate: 0.0223 }],
]);

export const STAGE_5_LESSONS: Lesson[] = [
	{
		slug: "cars-lease-vs-buy",
		number: 15,
		stageId: "stage-5",
		title: "Cars: Leasing vs. Buying & Loan Terms",
		subtitle: "The 6-year net cost difference between leasing, 72-month loans, and buying used.",
		readMinutes: 4,
		sections: [
			{
				heading: "Focus on 6-year net cost, not just the monthly payment",
				body: [
					"Dealers love stretching car loans to 72 or 84 months—or pitching an [[Auto Lease|auto-lease]]—because the monthly payment looks smaller. Yet an auto lease leaves you with $0 equity after returning the car, while a new car loses steep value to [[Depreciation|depreciation]] in years 1–3.",
					"Buying a reliable 3–4-year-old used car on a short 36- or 48-month loan lets the first owner absorb the steepest depreciation while leaving you with a paid-off car worth thousands after year 4.",
				],
			},
		],
		myth: {
			myth: "Leasing a new car for $390/month is cheaper than buying a car with a $540/month loan.",
			reality:
				"After 6 years of back-to-back leases, you've paid ~$31,000+ and own nothing. Buying a used car leaves you payment-free after year 3–4 with a $10,000+ asset you still own.",
		},
		scenario: {
			prompt: "Compare the true 6-year net cost (cash paid minus remaining car value) across four paths:",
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
					summary: "High monthly payment, paid off fast with minimal interest.",
					defaults: { aprPct: 6.0, downPayment: 4_000, leaseMonthly: 410 },
				},
				{
					id: "new-72",
					label: "New Car Stretched ($34k, 72-mo Loan)",
					summary: "Lower monthly bill, thousands more in interest & underwater risk.",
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
				{ id: "aprPct", kind: "range", label: "Auto Loan APR", min: 3.5, max: 14, step: 0.5, unit: "%" },
				{ id: "downPayment", kind: "range", label: "Cash Down / Drive-Off", min: 0, max: 8_000, step: 500, unit: "$" },
				{ id: "leaseMonthly", kind: "range", label: "Comparable Lease Payment", min: 280, max: 650, step: 10, unit: "$" },
			],
			evaluate: (choiceId, inputs) => {
				const apr = clamp(getNumInput(inputs, "aprPct", 6.5), 3.5, 14) / 100;
				const down = clamp(getNumInput(inputs, "downPayment", 3_000), 0, 8_000);
				const leaseMo = clamp(getNumInput(inputs, "leaseMonthly", 410), 280, 650);

				const usedLoan = calcAmortizedLoan({ principal: Math.max(0, 20_000 - down), annualRate: apr, months: 36 });
				const new36 = calcAmortizedLoan({ principal: Math.max(0, 34_000 - down), annualRate: apr, months: 36 });
				const new72 = calcAmortizedLoan({ principal: Math.max(0, 34_000 - down), annualRate: apr + 0.01, months: 72 });

				// Approximate 6-year residual resale values (~48% on used $20k->9.5k; ~44% on new $34k->15k)
				const usedNet = down + usedLoan.totalPaid - 9_500;
				const new36Net = down + new36.totalPaid - 15_000;
				const new72Net = down + new72.totalPaid - 15_000;
				const leaseNet = down * 2 + leaseMo * 72 + 800; // 2 drive-offs + 72 payments + disposition fees, $0 equity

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
					verdictTitle: `6-Year True Net Cost: ${fmtUSD(activeNet)} (save ${fmtUSD(leaseNet - usedNet)} buying used vs leasing)`,
					verdictBody:
						"After 6 years, two leases leave you with $0 equity and another car needed. Buying a $20k used car leaves you payment-free for years 4–6 and still holding a ~$9,500 vehicle.",
					verdictTone: choiceId === "used-36" ? "good" : choiceId === "lease-6yr" ? "warn" : "caution",
					metrics: [
						{ label: "Monthly Payment", value: fmtUSD(activeMo), hint: choiceId === "used-36" || choiceId === "new-36" ? "Stops after 36 mo" : "Runs all 72 mo" },
						{ label: "6-Yr Net Cost", value: fmtUSD(activeNet), hint: "Cash paid minus resale value" },
						{ label: "Year-6 Equity Owned", value: choiceId === "lease-6yr" ? "$0" : choiceId === "used-36" ? "$9,500" : "$15,000", hint: "Estimated trade/resale value" },
					],
					comparison: [
						{ label: "Used $20k (36 mo)", primaryValue: `${fmtUSD(usedLoan.monthlyPayment)}/mo`, secondaryValue: `${fmtUSD(usedNet)} net` },
						{ label: "New $34k (72 mo)", primaryValue: `${fmtUSD(new72.monthlyPayment)}/mo`, secondaryValue: `${fmtUSD(new72Net)} net` },
						{ label: "Two 36-Mo Leases", primaryValue: `${fmtUSD(leaseMo)}/mo`, secondaryValue: `${fmtUSD(leaseNet)} net`, highlight: true },
					],
					chart: {
						kind: "bar",
						title: "6-Year True Net Cost (Cash Paid Minus Year-6 Car Value)",
						unit: "$",
						items: [
							{ label: "Used $20k (36m)", values: [{ name: "Net Cost", value: Math.round(usedNet), color: "#0f766e" }] },
							{ label: "New $34k (36m)", values: [{ name: "Net Cost", value: Math.round(new36Net), color: "#10b981" }] },
							{ label: "New $34k (72m)", values: [{ name: "Net Cost", value: Math.round(new72Net), color: "#d97706" }] },
							{ label: "2x Leases (72m)", values: [{ name: "Net Cost", value: Math.round(leaseNet), color: "#dc2626" }] },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "Why does stretching a $34,000 car loan from 36 months to 72 months cost far more overall?",
				options: [
					"Longer loans carry higher APRs and charge interest on the balance for twice as many years",
					"Insurance companies waive premiums on 36-month loans",
					"You receive $0 resale value on a 72-month loan",
					"36-month loans have no sales tax",
				],
				correctIndex: 0,
				explanation: "72-month loans charge higher rates across double the duration—frequently putting borrowers upside down on value.",
			},
		],
	},
	{
		slug: "auto-insurance",
		number: 16,
		stageId: "stage-5",
		title: "Auto Insurance: Coverage vs. Deductibles",
		subtitle: "Why 'state-minimum' liability is a financial time bomb—and when a higher deductible pays.",
		readMinutes: 3,
		sections: [
			{
				heading: "Insure catastrophic lawsuits, self-insure small scratches",
				body: [
					"The most dangerous mistake new drivers make is buying bare-bones state-minimum [[Liability Coverage|liability-insurance]] (often just $25k bodily injury / $15k property damage). If you rear-end a $48,000 SUV or cause an injury, you personally owe everything above $15,000.",
					"Where should you save money instead? Raise your collision [[Insurance Deductible|deductible]] from $500 to $1,000 or $1,500—as long as your [[Emergency Fund|emergency-fund]] covers that deductible.",
				],
			},
		],
		myth: {
			myth: "Buying the legal state-minimum auto policy protects me financially as long as I have insurance.",
			reality:
				"State-minimum property limits ($10k–$25k) haven't kept up with $45k+ modern vehicles. Upgrading to 100/300/100 [[Liability Coverage|liability-insurance]] costs far less than a single $33,000 personal lawsuit.",
		},
		scenario: {
			prompt: "You cause an accident totaling a $48,000 vehicle (plus $4,000 damage to your own car). Compare coverage choices:",
			choices: [
				{
					id: "strong-1000",
					label: "100/300/100 Coverage + $1,000 Deductible",
					summary: "Protects paycheck/savings from lawsuits while trimming premiums.",
					defaults: { otherCarDamage: 48_000, deductible: 1_000, limitProp: 100_000 },
				},
				{
					id: "state-min",
					label: "State Minimum (25/50/15) + $500 Deductible",
					summary: "Saves ~$35/mo on premiums, caps property payout at $15,000.",
					defaults: { otherCarDamage: 48_000, deductible: 500, limitProp: 15_000 },
				},
			],
			controls: [
				{ id: "otherCarDamage", kind: "range", label: "Accident Damage Caused to Other Driver", min: 10_000, max: 90_000, step: 2_000, unit: "$" },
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
				{ id: "deductible", kind: "range", label: "Your Collision Deductible", min: 250, max: 2_000, step: 250, unit: "$" },
			],
			evaluate: (_choiceId, inputs) => {
				const damage = clamp(getNumInput(inputs, "otherCarDamage", 48_000), 10_000, 90_000);
				const limitProp = clamp(Number(getStrInput(inputs, "limitProp", String(getNumInput(inputs, "limitProp", 100_000)))), 15_000, 100_000);
				const deductible = clamp(getNumInput(inputs, "deductible", 1_000), 250, 2_000);

				const uncoveredLiability = Math.max(0, damage - limitProp);
				// Annual premium model: strong liability adds ~$280/yr vs min; higher deductible cuts collision ~$180/yr per $500 step above $500
				const baseAnnual = limitProp >= 100_000 ? 1_680 : limitProp >= 50_000 ? 1_540 : 1_360;
				const dedAdjust = ((500 - deductible) / 500) * 140;
				const annualPremium = Math.max(950, baseAnnual + dedAdjust);
				const threeYrPremium = annualPremium * 3;
				const totalCrashHit = uncoveredLiability + deductible;

				return {
					verdictTitle:
						uncoveredLiability > 0
							? `Gap Alert! You personally owe ${fmtUSD(uncoveredLiability)} out-of-pocket above your policy limit`
							: `Fully shielded from the ${fmtUSD(damage)} liability claim (only ${fmtUSD(deductible)} deductible owed)`,
					verdictBody: `Raising property coverage to $100,000 costs roughly ~$320/year (~$27/mo), while choosing a ${fmtUSD(deductible)} deductible trims collision premiums if you hold emergency savings.`,
					verdictTone: uncoveredLiability > 0 ? "warn" : deductible <= 1_000 ? "good" : "caution",
					metrics: [
						{ label: "Uncovered Lawsuit Debt", value: fmtUSD(uncoveredLiability), hint: `Policy limit ${fmtUSD(limitProp)}` },
						{ label: "Your Deductible Owed", value: fmtUSD(deductible), hint: "For repairs on your car" },
						{ label: "Est. Annual Premium", value: fmtUSD(annualPremium), hint: `${fmtUSD(annualPremium / 12)}/mo` },
					],
					comparison: [
						{ label: "3-Year Insurance Premiums", primaryValue: fmtUSD(threeYrPremium), secondaryValue: fmtUSD(1_360 * 3) },
						{ label: "Accident Out-of-Pocket Hit", primaryValue: fmtUSD(totalCrashHit), secondaryValue: fmtUSD(Math.max(0, damage - 15_000) + 500) },
						{ label: "Total 3-Yr + Claim Cost", primaryValue: fmtUSD(threeYrPremium + totalCrashHit), secondaryValue: fmtUSD(1_360 * 3 + Math.max(0, damage - 15_000) + 500), highlight: true },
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
									{ name: "3-Yr Premiums", value: Math.round(threeYrPremium), color: "#0f766e" },
									{ name: "Crash Out-of-Pocket", value: Math.round(totalCrashHit), color: uncoveredLiability > 0 ? "#dc2626" : "#d97706" },
								],
							},
							{
								label: "100/300/100 + $1k Ded",
								values: [
									{ name: "3-Yr Premiums", value: Math.round((1_680 - 140) * 3), color: "#0f766e" },
									{ name: "Crash Out-of-Pocket", value: 1_000, color: "#10b981" },
								],
							},
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What is the smartest way to lower an auto insurance premium without exposing yourself to financial ruin?",
				options: [
					"Drop liability coverage to the $10k–$15k state minimum",
					"Keep strong liability limits (e.g., 100/300/100) and raise your collision deductible if your emergency fund covers it",
					"Cancel insurance during winter months",
					"Drive without collision on a financed car",
				],
				correctIndex: 1,
				explanation: "Raising your deductible saves money against small predictable risks while high liability protects your future wages from major claims.",
			},
		],
	},
	{
		slug: "rent-vs-buy-home",
		number: 17,
		stageId: "stage-5",
		title: "Renting vs. Buying a Home",
		subtitle: "Why buying isn't automatically better—especially if you move within 5 years.",
		readMinutes: 4,
		sections: [
			{
				heading: "Unrecoverable costs exist on BOTH sides",
				body: [
					"People say 'rent is throwing money away,' forgetting that owning has massive unrecoverable costs too: mortgage interest, property tax, insurance, ~1% annual maintenance, and 8–9% round-trip [[Closing Costs|closing-costs]] when buying and selling.",
					"What decides the math? How long you stay, home price vs. rent, and whether the renter actually invests their down payment and monthly savings. Under 5 years, renting almost always builds more [[Home Equity|equity]]/wealth; beyond 8–10 years, owning often pulls ahead.",
				],
			},
		],
		myth: {
			myth: "Renting is always throwing money away—buying a home makes you wealthier even if you move in 3 years.",
			reality:
				"Buying and selling a $400,000 home burns ~$36,000 in [[Closing Costs|closing-costs]] alone! Over 3–5 years, investing the down payment + monthly savings frequently beats buying.",
		},
		scenario: {
			prompt: "Compare net wealth at the end of your stay: buying a $400,000 home vs. renting and investing the difference:",
			choices: [
				{
					id: "stay-4yr",
					label: "Move After 4 Years (Short Stay)",
					summary: "Transaction fees & early mortgage interest dominate.",
					defaults: { homePrice: 400_000, downPct: 10, ratePct: 6.5, monthlyRent: 2_100, years: 4 },
				},
				{
					id: "stay-12yr",
					label: "Stay 12 Years (Long-Term Settled)",
					summary: "Rent inflates while fixed mortgage P&I stays flat and equity compounds.",
					defaults: { homePrice: 400_000, downPct: 10, ratePct: 6.5, monthlyRent: 2_100, years: 12 },
				},
			],
			controls: [
				{ id: "homePrice", kind: "range", label: "Home Price", min: 220_000, max: 750_000, step: 20_000, unit: "$" },
				{ id: "downPct", kind: "range", label: "Down Payment %", min: 5, max: 25, step: 5, unit: "%" },
				{ id: "ratePct", kind: "range", label: "30-Yr Mortgage Rate", min: 4.5, max: 8.5, step: 0.25, unit: "%" },
				{ id: "monthlyRent", kind: "range", label: "Comparable Monthly Rent", min: 1_200, max: 4_500, step: 100, unit: "$" },
				{ id: "years", kind: "range", label: "Years Before Selling / Moving", min: 2, max: 20, step: 1, unit: "yrs" },
			],
			evaluate: (_choiceId, inputs) => {
				const homePrice = clamp(getNumInput(inputs, "homePrice", 400_000), 220_000, 750_000);
				const downPct = clamp(getNumInput(inputs, "downPct", 10), 5, 25);
				const rate = clamp(getNumInput(inputs, "ratePct", 6.5), 4.5, 8.5) / 100;
				const monthlyRent = clamp(getNumInput(inputs, "monthlyRent", 2_100), 1_200, 4_500);
				const years = clamp(getNumInput(inputs, "years", 4), 2, 20);

				const sim = calcRentVsBuy({
					homePrice,
					downPaymentPct: downPct,
					mortgageRate: rate,
					annualRent: monthlyRent * 12,
					years,
				});
				const diff = sim.buyNetWealth - sim.rentNetWealth;

				return {
					verdictTitle:
						sim.winner === "buy"
							? `Buying leads by +${fmtUSD(diff)} net wealth after ${years} years`
							: `Renting + investing leads by +${fmtUSD(Math.abs(diff))} after ${years} years`,
					verdictBody:
						sim.winner === "rent"
							? `Over ${years} years, upfront + 6% selling costs and higher monthly carrying cost give renting + investing the edge. Extending your stay lets fixed mortgage payments catch up.`
							: `Staying ${years} years spreads closing costs out while rising rents push monthly renting higher than owning, letting home equity win.`,
					verdictTone: sim.winner === "buy" ? "good" : "caution",
					metrics: [
						{ label: "Buyer Net Equity", value: fmtUSD(sim.buyNetWealth), hint: "After 6% selling fee & loan payoff" },
						{ label: "Renter Invested Wealth", value: fmtUSD(sim.rentNetWealth), hint: "Down payment + diff @ 7%" },
						{ label: "Year-1 Monthly P&I", value: fmtUSD(sim.monthlyPI), hint: "Before taxes, insurance & upkeep" },
					],
					comparison: [
						{ label: "Upfront Cash Required", primaryValue: fmtUSD(sim.downPayment + homePrice * 0.03), secondaryValue: "$0 (invested)" },
						{ label: `Final Year Monthly Cost`, primaryValue: fmtUSD(sim.finalMonthlyBuyCost), secondaryValue: fmtUSD(sim.finalMonthlyRentCost) },
						{ label: `Year-${years} Net Wealth`, primaryValue: fmtUSD(sim.buyNetWealth), secondaryValue: fmtUSD(sim.rentNetWealth), highlight: true },
					],
					chart: {
						kind: "line",
						title: "Net Wealth After Selling Costs: Buying vs. Renting + Investing",
						xLabel: "Years",
						yFormat: "$",
						series: [
							{ name: "Buy (Net Home Equity)", color: "#0f766e", points: sim.series.map((p) => ({ x: p.year, y: Math.round(p.buyNetWealth) })) },
							{ name: "Rent + Invest Difference", color: "#d97706", points: sim.series.map((p) => ({ x: p.year, y: Math.round(p.rentNetWealth) })) },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "Why does buying a home and selling it after 2 years usually lose money compared to renting?",
				options: [
					"Home values always fall in years 1 and 2",
					"Upfront closing costs (~3%) + selling agent/title fees (~6%) + mostly-interest early payments wipe out early equity",
					"Renters get a 100% federal tax credit for rent",
					"Mortgages charge compound interest every day",
				],
				correctIndex: 1,
				explanation: "Round-trip closing friction (~9% of the home's price) takes years of appreciation and principal paydown to overcome.",
			},
		],
	},
	{
		slug: "mortgages-amortization",
		number: 18,
		stageId: "stage-5",
		title: "Mortgages & Amortization",
		subtitle: "How 20% down avoids PMI, why 15-year loans slash interest, and the power of extra principal.",
		readMinutes: 4,
		sections: [
			{
				heading: "Where your mortgage payment actually goes each month",
				body: [
					"Under [[Amortization|amortization]], a fixed monthly payment stays constant for 30 years—but year 1 sends roughly 85% of your P&I payment to bank interest and only 15% toward principal.",
					"Putting less than 20% down triggers [[PMI (Private Mortgage Insurance)|pmi]], adding ~$150–$250/month that protects the lender, not you. Meanwhile, adding even $200/month in extra principal cuts years off a 30-year loan and saves tens of thousands in interest.",
				],
			},
		],
		myth: {
			myth: "On a 30-year mortgage, each monthly payment pays down an equal 1/360th slice of the loan balance.",
			reality:
				"Thanks to [[Amortization|amortization]], early payments go overwhelmingly to interest. On a $320,000 6.5% loan, year 1 reduces principal by only ~$4,300 while costing ~$20,600 in interest!",
		},
		scenario: {
			prompt: "You're financing a $375,000 home at 6.5%. Test down payment, term length, and extra principal:",
			choices: [
				{
					id: "thirty-5down",
					label: "30-Yr Fixed · 5% Down (With PMI)",
					summary: "Lowest upfront cash ($18,750 down), highest interest + PMI.",
					defaults: { price: 375_000, downPct: 5, ratePct: 6.5, termYears: 30, extraMonthly: 0 },
				},
				{
					id: "thirty-20down",
					label: "30-Yr Fixed · 20% Down (Zero PMI + $250 Extra/Mo)",
					summary: "Eliminates PMI and cuts ~6.5 years off the mortgage.",
					defaults: { price: 375_000, downPct: 20, ratePct: 6.5, termYears: 30, extraMonthly: 250 },
				},
				{
					id: "fifteen-20down",
					label: "15-Yr Fixed · 20% Down (~5.9% Rate)",
					summary: "Higher monthly P&I, less than half the lifetime interest.",
					defaults: { price: 375_000, downPct: 20, ratePct: 5.9, termYears: 15, extraMonthly: 0 },
				},
			],
			controls: [
				{ id: "price", kind: "range", label: "Home Purchase Price", min: 200_000, max: 750_000, step: 25_000, unit: "$" },
				{ id: "downPct", kind: "range", label: "Down Payment %", min: 3, max: 30, step: 1, unit: "%" },
				{ id: "ratePct", kind: "range", label: "Mortgage APR", min: 4.5, max: 8.5, step: 0.25, unit: "%" },
				{ id: "termYears", kind: "range", label: "Loan Term", min: 15, max: 30, step: 5, unit: "yrs" },
				{ id: "extraMonthly", kind: "range", label: "Extra Principal / Month", min: 0, max: 1_000, step: 50, unit: "$" },
			],
			evaluate: (_choiceId, inputs) => {
				const price = clamp(getNumInput(inputs, "price", 375_000), 200_000, 750_000);
				const downPct = clamp(getNumInput(inputs, "downPct", 20), 3, 30);
				const rate = clamp(getNumInput(inputs, "ratePct", 6.5), 4.5, 8.5) / 100;
				const termYears = clamp(getNumInput(inputs, "termYears", 30), 15, 30);
				const extra = clamp(getNumInput(inputs, "extraMonthly", 0), 0, 1_000);

				const loanAmt = price * (1 - downPct / 100);
				const userLoan = calcAmortizedLoan({ principal: loanAmt, annualRate: rate, months: termYears * 12, extraMonthly: extra });
				const base30 = calcAmortizedLoan({ principal: price * 0.95, annualRate: 0.065, months: 360 });
				const hasPmi = downPct < 20;
				const estMonthlyPmi = hasPmi ? (loanAmt * 0.006) / 12 : 0;

				return {
					verdictTitle: `${fmtUSD(userLoan.monthlyPayment + estMonthlyPmi)}/mo P&I${hasPmi ? " + PMI" : ""} · ${fmtUSD(userLoan.totalInterest)} total interest`,
					verdictBody:
						extra > 0
							? `Adding ${fmtUSD(extra)}/mo extra principal pays off your loan in ${(userLoan.payoffMonths / 12).toFixed(1)} years instead of ${termYears}, slashing lifetime interest.`
							: hasPmi
								? `With ${downPct}% down (<20%), PMI adds ~${fmtUSD(estMonthlyPmi)}/mo on top of principal & interest until equity reaches 22%.`
								: `Putting 20%+ down eliminates PMI immediately, keeping every dollar going toward equity and interest.`,
					verdictTone: !hasPmi && userLoan.totalInterest < base30.totalInterest * 0.8 ? "good" : hasPmi ? "warn" : "caution",
					metrics: [
						{ label: "Monthly P&I Payment", value: fmtUSD(userLoan.monthlyPayment), hint: hasPmi ? `+ ~${fmtUSD(estMonthlyPmi)}/mo PMI` : "$0 PMI" },
						{ label: "Payoff Horizon", value: `${(userLoan.payoffMonths / 12).toFixed(1)} yrs`, hint: `${userLoan.payoffMonths} months` },
						{ label: "Total Lifetime Interest", value: fmtUSD(userLoan.totalInterest), hint: `On ${fmtUSD(loanAmt)} borrowed` },
					],
					comparison: [
						{ label: "Down Payment Cash", primaryValue: fmtUSD(price * (downPct / 100)), secondaryValue: fmtUSD(price * 0.05) },
						{ label: "Total Interest vs 30yr 5% Down", primaryValue: fmtUSD(userLoan.totalInterest), secondaryValue: fmtUSD(base30.totalInterest) },
						{ label: "Interest Saved", primaryValue: fmtUSD(Math.max(0, base30.totalInterest - userLoan.totalInterest)), secondaryValue: "$0", highlight: true },
					],
					chart: {
						kind: "line",
						title: "Remaining Loan Balance Over Time",
						xLabel: "Years",
						yFormat: "$",
						series: [
							{ name: "Your Mortgage", color: "#0f766e", points: userLoan.series.map((p) => ({ x: p.year, y: Math.round(p.remainingBalance) })) },
							{ name: "Baseline 30-Yr (5% Down)", color: "#d97706", points: base30.series.map((p) => ({ x: p.year, y: Math.round(p.remainingBalance) })) },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "How do homebuyers normally avoid paying Private Mortgage Insurance (PMI)?",
				options: [
					"By choosing a 30-year term instead of 15-year",
					"By making at least a 20% down payment (or reaching ~20–22% equity)",
					"By escrowing property taxes",
					"By paying extra homeowners insurance",
				],
				correctIndex: 1,
				explanation: "Lenders require PMI when your down payment is below 20% because a smaller equity cushion increases default risk.",
			},
		],
	},
	{
		slug: "property-tax",
		number: 19,
		stageId: "stage-5",
		title: "Property Taxes & Hidden Home Costs",
		subtitle: "Why a paid-off house still costs hundreds a month—and why location changes PITI wildly.",
		readMinutes: 3,
		sections: [
			{
				heading: "PITI + Maintenance: the true monthly cost of ownership",
				body: [
					"Mortgage calculators that show only Principal & Interest hide half the real monthly bill. Most buyers pay PITI—Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance—collected monthly into an [[Escrow Account|escrow]]—plus ~1%/year in maintenance.",
					"Property taxes pay for local schools, fire/police, and city roads, and vary dramatically: a $400,000 home owes ~$2,040/yr in Colorado (0.51%), ~$6,520/yr in Texas (1.63%), and ~$8,920/yr in New Jersey (2.23%)—forever, even after the mortgage is paid off.",
				],
			},
		],
		myth: {
			myth: "Once I pay off my mortgage, living in my house is basically free.",
			reality:
				"Even with $0 mortgage left, [[Property Tax|property-tax]], homeowners insurance, and maintenance on a $400,000 house still run $550–$1,200+/month depending on your county!",
		},
		scenario: {
			prompt: "Compare the full monthly PITI + maintenance bill on a $400,000 home across states:",
			choices: [
				{
					id: "co-low",
					label: "Colorado (~0.51% Property Tax)",
					summary: "$170/mo property tax keeps total ownership cost lean.",
					defaults: { homePrice: 400_000, stateKey: "co", ratePct: 6.5, downPct: 20 },
				},
				{
					id: "tx-high",
					label: "Texas (~1.63% Property Tax)",
					summary: "No state income tax, offset by $543/mo local property tax.",
					defaults: { homePrice: 400_000, stateKey: "tx", ratePct: 6.5, downPct: 20 },
				},
				{
					id: "nj-highest",
					label: "New Jersey (~2.23% Property Tax)",
					summary: "$743/mo in property taxes forever—almost 1/4 of monthly housing cost.",
					defaults: { homePrice: 400_000, stateKey: "nj", ratePct: 6.5, downPct: 20 },
				},
			],
			controls: [
				{ id: "homePrice", kind: "range", label: "Assessed Home Value", min: 200_000, max: 800_000, step: 25_000, unit: "$" },
				{
					id: "stateKey",
					kind: "select",
					label: "Property Tax Region",
					options: [
						{ value: "co", label: "Colorado (0.51%)" },
						{ value: "us", label: "US Average (0.99%)" },
						{ value: "tx", label: "Texas (1.63%)" },
						{ value: "nj", label: "New Jersey (2.23%)" },
					],
				},
				{ id: "ratePct", kind: "range", label: "Mortgage Rate", min: 4.5, max: 8.5, step: 0.25, unit: "%" },
				{ id: "downPct", kind: "range", label: "Down Payment %", min: 5, max: 30, step: 5, unit: "%" },
			],
			evaluate: (_choiceId, inputs) => {
				const price = clamp(getNumInput(inputs, "homePrice", 400_000), 200_000, 800_000);
				const stateKey = getStrInput(inputs, "stateKey", "co");
				const taxProfile = PROPERTY_TAX_STATES.get(stateKey) ?? { name: "US Average (0.99%)", rate: 0.0099 };
				const rate = clamp(getNumInput(inputs, "ratePct", 6.5), 4.5, 8.5) / 100;
				const downPct = clamp(getNumInput(inputs, "downPct", 20), 5, 30);

				const loan = calcAmortizedLoan({ principal: price * (1 - downPct / 100), annualRate: rate, months: 360 });
				const monthlyPropTax = (price * taxProfile.rate) / 12;
				const monthlyInsurance = (price * 0.0045) / 12;
				const monthlyMaint = (price * 0.01) / 12;
				const totalMonthly = loan.monthlyPayment + monthlyPropTax + monthlyInsurance + monthlyMaint;
				const coTax = (price * 0.0051) / 12;
				const njTax = (price * 0.0223) / 12;

				return {
					verdictTitle: `${fmtUSD(totalMonthly)}/mo true cost (${fmtUSD(monthlyPropTax)}/mo in property tax alone)`,
					verdictBody: `In ${taxProfile.name}, escrow adds ${fmtUSD(monthlyPropTax + monthlyInsurance)}/mo on top of ${fmtUSD(loan.monthlyPayment)}/mo P&I—plus budgeting ~${fmtUSD(monthlyMaint)}/mo for roof, HVAC, and plumbing upkeep.`,
					verdictTone: taxProfile.rate <= 0.01 ? "good" : taxProfile.rate <= 0.017 ? "caution" : "warn",
					metrics: [
						{ label: "Total Monthly Ownership", value: fmtUSD(totalMonthly), hint: "PITI + 1% upkeep" },
						{ label: "Monthly Property Tax", value: fmtUSD(monthlyPropTax), hint: `${fmtUSD(monthlyPropTax * 12)}/yr (${fmtPct(taxProfile.rate, 2)})` },
						{ label: "Post-Payoff Monthly Bill", value: fmtUSD(monthlyPropTax + monthlyInsurance + monthlyMaint), hint: "Continues after $0 mortgage" },
					],
					comparison: [
						{ label: "Annual Property Tax (CO vs NJ)", primaryValue: fmtUSD(coTax * 12), secondaryValue: fmtUSD(njTax * 12) },
						{ label: "10-Yr Property Tax Paid", primaryValue: fmtUSD(coTax * 120), secondaryValue: fmtUSD(njTax * 120) },
						{ label: "Your Monthly Escrow + Upkeep", primaryValue: fmtUSD(monthlyPropTax + monthlyInsurance + monthlyMaint), secondaryValue: fmtUSD(loan.monthlyPayment), highlight: true },
					],
					chart: {
						kind: "breakdown",
						title: "Monthly Homeownership Cost Breakdown (PITI + Maintenance)",
						totalLabel: fmtUSD(totalMonthly),
						unit: "$",
						items: [
							{ label: "Mortgage P&I", value: Math.round(loan.monthlyPayment), color: "#0f766e" },
							{ label: "Property Tax (Escrow)", value: Math.round(monthlyPropTax), color: "#d97706" },
							{ label: "Home Insurance (Escrow)", value: Math.round(monthlyInsurance), color: "#0284c7" },
							{ label: "1% Annual Upkeep Reserve", value: Math.round(monthlyMaint), color: "#64748b" },
						],
					},
				};
			},
		},
		quickCheck: [
			{
				question: "What does a mortgage lender's escrow account typically pay on your behalf?",
				options: [
					"Groceries and electricity",
					"Annual property taxes and homeowners insurance",
					"Roof replacement repairs",
					"Home furnishings",
				],
				correctIndex: 1,
				explanation: "Escrow collects 1/12th of estimated annual property taxes and insurance each month so those large bills are paid on time.",
			},
		],
	},
];
