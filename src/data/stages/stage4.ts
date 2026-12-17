import {
	getPropertyTaxProfile,
	getPropertyTaxSelectOptions,
	type StateId,
} from "../../finance/benchmarks.ts";
import { calcAmortizedLoan, calcRentVsBuy, clamp, fmtPct, fmtUSD } from "../../finance/math.ts";
import {
	getNumInput,
	getStrInput,
	type Lesson,
	MAX_RANGE_DOLLARS,
	MAX_RANGE_PCT,
	MAX_RANGE_YEARS,
} from "../types.ts";

export function getStage4Lessons(defaultState: StateId = "ca"): Lesson[] {
	const defaultProp = getPropertyTaxProfile(defaultState);
	const propContrastKey = defaultState === "tx" ? "ca" : "tx";
	const propContrast = getPropertyTaxProfile(propContrastKey);

	return [
	{
		slug: "cars-lease-vs-buy",
		number: 14,
		stageId: "stage-4",
		title: "Cars: Leasing vs. Buying & Loan Terms",
		subtitle: "The 6-year net cost difference between leasing, 72-month loans, and buying used.",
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
				mistake: "Negotiating by \"monthly payment\" at the dealer and signing finance-office bundles.",
				instead:
					"Bring a credit-union pre-approval, negotiate strictly on itemized out-the-door price, and decline overpriced paint protection, VIN etching, and extended warranties.",
			},
			{
				stakes: "Deeper Underwater",
				mistake: "Rolling negative equity from a trade-in into a new loan—or ignoring lease mileage fees.",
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
				question: "Is there a rule of thumb for keeping car costs affordable?",
				answer:
					"Many planners suggest the 20/4/10 guideline: put ~20% down (or pay cash), limit loan terms to 3–4 years (36–48 months), and keep total car payment + insurance under 10% of gross income.",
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
				title: "Pandemic Dealer Markups + 84-Month Loans Left Buyers Thousands Underwater",
				summary:
					"Between 2021 and 2023, tight inventory drove buyers to pay above-MSRP prices financed over 72 to 84 months at rising APRs. When used vehicle prices normalized in 2024, Edmunds data showed nearly 1 in 4 trade-in borrowers carrying [[negative equity|negative-equity]] averaging over $6,000—forced to roll old car debt onto their next vehicle.",
				takeaway:
					"Buy a 3-year-old car on a 36–48 month loan so equity stays ahead of depreciation from month one.",
			},
		],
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
				const apr = clamp(getNumInput(inputs, "aprPct", 6.5), 3.5, MAX_RANGE_PCT) / 100;
				const down = clamp(getNumInput(inputs, "downPayment", 3_000), 0, MAX_RANGE_DOLLARS);
				const leaseMo = clamp(getNumInput(inputs, "leaseMonthly", 410), 280, MAX_RANGE_DOLLARS);

				const usedDown = Math.min(20_000, down);
				const newDown = Math.min(34_000, down);
				const usedLoan = calcAmortizedLoan({ principal: 20_000 - usedDown, annualRate: apr, months: 36 });
				const new36 = calcAmortizedLoan({ principal: 34_000 - newDown, annualRate: apr, months: 36 });
				const new72 = calcAmortizedLoan({ principal: 34_000 - newDown, annualRate: apr + 0.01, months: 72 });

				// Approximate 6-year residual resale values (~48% on used $20k->9.5k; ~44% on new $34k->15k)
				const usedNet = usedDown + usedLoan.totalPaid - 9_500;
				const new36Net = newDown + new36.totalPaid - 15_000;
				const new72Net = newDown + new72.totalPaid - 15_000;
				const leaseNet = down * 2 + leaseMo * 72 + 800; // 2 drive-offs + 72 payments + disposition fees, $0 equity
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
						"After 6 years, two leases leave you with $0 equity and another car needed. Buying a $20k used car leaves you payment-free for years 4–6 and still holding a ~$9,500 vehicle.",
					verdictTone: choiceId === "used-36" ? "good" : choiceId === "lease-6yr" ? "warn" : "caution",
					metrics: [
						{ label: "Monthly Payment", value: fmtUSD(activeMo), hint: choiceId === "used-36" || choiceId === "new-36" ? "Stops after 36 mo" : "Runs all 72 mo" },
						{ label: "6-Yr Net Cost", value: fmtUSD(activeNet), hint: "Cash paid minus resale value" },
						{ label: "Year-6 Equity Owned", value: choiceId === "lease-6yr" ? "$0" : choiceId === "used-36" ? "$9,500" : "$15,000", hint: "Estimated trade/resale value" },
					],
					comparisonColumns: ["Monthly Payment", "6-Yr Net Cost"],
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
		number: 15,
		stageId: "stage-4",
		title: "Auto Insurance: Coverage vs. Deductibles",
		subtitle: "Why 'state-minimum' liability is a financial time bomb—and when a higher deductible pays.",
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
					title: "Building a Hurricane Wall Instead of Insuring Against Scratches",
					body: "Pairing bare state-minimum [[Liability Coverage|liability-insurance]] with a tiny $250 [[deductible|deductible]] is backward—it pays steep [[premiums|insurance-premium]] to cover minor fender scratches while leaving your paycheck exposed to a $100,000 lawsuit storm. Flip the shield: keep strong liability limits for rare financial hurricanes, and raise your deductible so your [[Emergency Fund|emergency-fund]] handles the small scrapes.",
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Minimum property damage limits ($10k–$25k) haven't kept up with $45k+ average new vehicle prices.",
					"Higher liability coverage typically costs ~$20–$30/mo extra while shielding tens of thousands in personal liability.",
					"Match your collision deductible to cash you already hold comfortably in your HYSA.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Multi-Year Surcharges",
				mistake: "Letting auto coverage lapse for even a few days—or skipping GAP on a low-down-payment loan.",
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
				question: "What do the three numbers like 100/300/100 mean on an auto policy?",
				answer:
					"They represent $100,000 bodily injury liability per person injured, $300,000 total bodily injury per accident, and $100,000 property damage [[Liability Coverage|liability-insurance]] per accident.",
			},
			{
				question: "When can I drop collision and comprehensive coverage on an older car?",
				answer:
					"Once a paid-off car's market value drops near $3,000–$4,000 and annual collision/comp premiums exceed ~10% of the car's value minus your deductible, self-insuring out of your HYSA often makes sense.",
			},
			{
				question: "Why is uninsured/underinsured motorist (UM/UIM) coverage worth checking?",
				answer:
					"Roughly 1 in 7 US drivers carries zero insurance—UM/UIM protects your medical bills and lost wages if an uninsured driver hits you.",
			},
		],
		stories: [
			{
				era: "2022–2025 Repair Inflation",
				title: "Why Modern Sensors Turned $15,000 State Minimums Into Instant Lawsuits",
				summary:
					"Average new vehicle prices topped $48,000 in 2023–2025 while cameras, radar bumpers, and EV battery packs pushed minor fender-bender bills past $8,000–$15,000. Drivers carrying bare state-minimum $10k–$15k property [[Liability Coverage|liability-insurance]] exhausted policy caps in routine multi-car collisions and faced wage garnishment for the rest.",
				takeaway:
					"Raise deductibles to $1,000 backed by your HYSA to trim premiums—never cut liability coverage below 100/300/100.",
			},
		],
		scenario: {
			prompt: "You cause an accident totaling a $48,000 vehicle (plus $4,000 damage to your own car). Compare coverage choices:",
			primerChoiceId: "state-min",
			choices: [
				{
					id: "strong-1000",
					label: "100/300/100 Coverage + $1,000 Deductible",
					summary: "Protects paycheck/savings from lawsuits while trimming premiums.",
					defaults: { otherCarDamage: 48_000, deductible: 1_000, limitProp: "100000" },
				},
				{
					id: "state-min",
					label: "State Minimum (25/50/15) + $500 Deductible",
					summary: "Saves ~$35/mo on premiums, caps property payout at $15,000.",
					defaults: { otherCarDamage: 48_000, deductible: 500, limitProp: "15000" },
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
				const damage = clamp(getNumInput(inputs, "otherCarDamage", 48_000), 10_000, MAX_RANGE_DOLLARS);
				const limitProp = clamp(Number(getStrInput(inputs, "limitProp", "100000")), 15_000, 100_000);
				const deductible = clamp(getNumInput(inputs, "deductible", 1_000), 250, MAX_RANGE_DOLLARS);

				const uncoveredLiability = Math.max(0, damage - limitProp);
				// Annual premium model: strong liability adds $320/yr vs min; higher deductible cuts collision $140/yr per $500 step above $500
				const baseAnnual = limitProp >= 100_000 ? 1_680 : limitProp >= 50_000 ? 1_540 : 1_360;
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
					verdictTone: uncoveredLiability > 0 ? "warn" : deductible <= 1_000 ? "good" : "caution",
					metrics: [
						{ label: "Uncovered Lawsuit Debt", value: fmtUSD(uncoveredLiability), hint: `Policy limit ${fmtUSD(limitProp)}` },
						{ label: "Your Deductible Owed", value: fmtUSD(ownCarHit), hint: "For repairs on your car" },
						{ label: "Est. Annual Premium", value: fmtUSD(annualPremium), hint: `${fmtUSD(annualPremium / 12)}/mo` },
					],
					comparisonColumns: ["Your Policy", "State Minimum ($15k)"],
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
		number: 16,
		stageId: "stage-4",
		title: "Renting vs. Buying a Home",
		subtitle: "Why buying isn't automatically better—especially if you move within 5 years.",
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"Renting means paying a landlord for a place to live with flexibility to move and no repair bills. Buying means taking ownership—usually with a down payment and a home loan—so you build equity over time while taking on taxes, upkeep, and selling costs.",
					"Running the real numbers before deciding whether to rent or buy matters because buying a home isn't automatically the smarter money move. Depending on home prices, local rents, and how soon you might move, renting and investing the difference can actually leave you wealthier.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"Unrecoverable costs exist on both sides: renting isn't automatically 'throwing money away,' because homeownership carries steep sunk costs too—mortgage interest, property tax, insurance, ~1% annual upkeep, and roughly 8%–9% round-trip [[Closing Costs|closing-costs]] when buying and selling.",
					"What decides the winner is holding horizon, rent vs. purchase price, and whether a renter actually invests the down payment and monthly savings. Under 5 years, renting plus investing usually builds more wealth; over 8–10+ years, fixed mortgage payments and [[Home Equity|equity]] tend to pull ahead.",
				],
				analogy: {
					title: "Renting a Roof vs. Renting the Money—Plus an 8% Tollbooth",
					body: "Renters pay a landlord to rent shelter, while buyers \"rent\" money from the bank (interest), pay property taxes, and fund upkeep—so both paths carry unrecoverable monthly costs. Buying also puts an 8%–9% round-trip [[Closing Costs|closing-costs]] tollbooth at the entrance and exit, which is why moving within 3–5 years rarely gives [[Home Equity|equity]] enough time to clear the toll.",
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Round-trip transaction friction (~3% buy + ~6% sell) takes years of appreciation and loan paydown to recover.",
					"Renting only wins financially if you invest the down payment and monthly cost difference rather than spending it.",
					"Plan to stay at least 5–7+ years in one home before buying unless price-to-rent ratios are unusually low.",
				],
			},
		],
		mistakes: [
			{
				stakes: "House-Poor Day One",
				mistake: "Draining your entire emergency fund just to hit the down payment and closing costs.",
				instead:
					"Budget 2%–5% for [[Closing Costs|closing-costs]] and moving while keeping 3–6 months of cash intact so a year-one furnace repair doesn't hit a credit card.",
			},
			{
				stakes: "$15k–$40k Surprises",
				mistake: "Waiving an independent inspection or skipping HOA reserve reviews in a bidding war.",
				instead:
					"Hire your own licensed inspector to check roof, sewer, and foundation—and inspect HOA reserve studies for looming special assessments before committing.",
			},
		],
		myths: [
			{
				myth: "Renting is always throwing money away—buying a home makes you wealthier even if you move in 3 years.",
				reality:
					"Buying and selling a $400,000 home burns ~$36,000 in [[Closing Costs|closing-costs]] alone! Over 3–5 years, investing the down payment + monthly savings frequently beats buying.",
			},
			{
				myth: "If my monthly mortgage payment equals my current rent, buying is automatically cheaper.",
				reality:
					"Rent is the *maximum* you pay for housing each month, whereas a mortgage is the *minimum*—you still pay property taxes, insurance, HOA fees, and ~1% annual maintenance on top.",
			},
			{
				myth: "Real estate always goes up fast enough to erase closing costs within a year or two.",
				reality:
					"Historically US home prices grow roughly ~3%–4% per year long-term, and local markets can stay flat or dip—meaning short stays easily lose money after ~9% round-trip fees.",
			},
		],
		faqs: [
			{
				question: "How long should I plan to stay before buying makes financial sense?",
				answer:
					"In most US metros, buying typically needs 5–8+ years to overcome upfront and selling [[Closing Costs|closing-costs]] unless price-to-rent ratios are unusually low.",
			},
			{
				question: "What makes renting + investing actually work in real life?",
				answer:
					"Renting only wins financially if you genuinely invest the down payment cash and monthly housing savings into diversified index funds rather than spending the difference.",
			},
			{
				question: "What non-financial factors still matter in rent vs. buy?",
				answer:
					"Stability against sudden rent hikes or landlord sales, freedom to remodel, and wanting roots in one school district matter—just price out the true 5-year math before deciding.",
			},
		],
		stories: [
			{
				era: "2008 Subprime Housing Crash",
				title: "Case-Shiller Dropped 27.4%—Wiping Out Short-Stay, Low-Equity Buyers",
				summary:
					"Between Q1 2006 and Q1 2012, US home prices fell roughly 27.4% nationally on the S&P CoreLogic Case-Shiller index—and tumbled 50%+ in fast-growing metros like Las Vegas, Phoenix, and Miami. Families who bought with 3%–5% down expecting to upgrade after 3–4 years ended up deeply underwater with negative [[Home Equity|equity]], unable to cover 6% selling [[Closing Costs|closing-costs]] without bringing tens of thousands in cash to close.",
				takeaway:
					"Only buy when your horizon is 5–7+ years and your cash reserves survive flat or falling prices without forcing a distressed sale.",
			},
		],
		scenario: {
			prompt: "Compare net wealth at the end of your stay: buying a $400,000 home vs. renting and investing—including a 2008-style market stress test:",
			primerChoiceId: "stay-12yr",
			choices: [
				{
					id: "stay-4yr",
					label: "Move After 4 Years (Short Stay)",
					summary: "Transaction fees & early mortgage interest dominate.",
					defaults: { homePrice: 400_000, downPct: 10, ratePct: 6.5, monthlyRent: 2_500, years: 4, housingMarket: "steady" },
				},
				{
					id: "stay-12yr",
					label: "Stay 12 Years (Long-Term Settled)",
					summary: "Rent inflates while fixed mortgage P&I stays flat and equity compounds.",
					defaults: { homePrice: 400_000, downPct: 10, ratePct: 6.5, monthlyRent: 2_500, years: 12, housingMarket: "steady" },
				},
				{
					id: "crash-2008",
					label: "2008 Housing Crash Stress Test (4 Yrs · 5% Down)",
					summary: "Tests a -5%/yr price drop on a thin down payment over a short stay.",
					defaults: { homePrice: 400_000, downPct: 5, ratePct: 6.5, monthlyRent: 2_500, years: 4, housingMarket: "crash-2008" },
				},
			],
			controls: [
				{ id: "homePrice", kind: "range", label: "Home Price", min: 200_000, max: 760_000, step: 20_000, unit: "$" },
				{ id: "downPct", kind: "range", label: "Down Payment %", min: 5, max: 25, inputMax: 100, step: 5, unit: "%" },
				{ id: "ratePct", kind: "range", label: "30-Yr Mortgage Rate", min: 4.5, max: 8.5, step: 0.25, unit: "%" },
				{ id: "monthlyRent", kind: "range", label: "Comparable Monthly Rent", min: 1_200, max: 4_500, step: 100, unit: "$" },
				{ id: "years", kind: "range", label: "Years Before Selling / Moving", min: 2, max: 20, step: 1, unit: "yrs" },
				{
					id: "housingMarket",
					kind: "select",
					label: "Home Price Regime",
					options: [
						{ value: "steady", label: "Historical Avg (+3.5%/yr)" },
						{ value: "flat", label: "Stagnant Market (0%/yr)" },
						{ value: "crash-2008", label: "2008-Style Crash (-5%/yr)" },
					],
				},
			],
			evaluate: (_choiceId, inputs) => {
				const homePrice = clamp(getNumInput(inputs, "homePrice", 400_000), 200_000, MAX_RANGE_DOLLARS);
				const downPct = clamp(getNumInput(inputs, "downPct", 10), 5, 100);
				const rate = clamp(getNumInput(inputs, "ratePct", 6.5), 4.5, MAX_RANGE_PCT) / 100;
				const monthlyRent = clamp(getNumInput(inputs, "monthlyRent", 2_500), 1_200, MAX_RANGE_DOLLARS);
				const years = clamp(getNumInput(inputs, "years", 4), 2, MAX_RANGE_YEARS);
				const market = getStrInput(inputs, "housingMarket", "steady");
				const homeAppreciationRate = market === "crash-2008" ? -0.05 : market === "flat" ? 0 : 0.035;

				const sim = calcRentVsBuy({
					homePrice,
					downPaymentPct: downPct,
					mortgageRate: rate,
					annualRent: monthlyRent * 12,
					propertyTaxRate: defaultProp.rate,
					homeAppreciationRate,
					years,
				});
				const diff = sim.buyNetWealth - sim.rentNetWealth;
				const breakEvenPt = sim.series.find((p) => p.year >= 1 && p.buyNetWealth >= p.rentNetWealth);
				const probeBreakEven =
					breakEvenPt ??
					(years < 20 && homeAppreciationRate >= 0
						? calcRentVsBuy({
								homePrice,
								downPaymentPct: downPct,
								mortgageRate: rate,
								annualRent: monthlyRent * 12,
								propertyTaxRate: defaultProp.rate,
								homeAppreciationRate,
								years: 20,
							}).series.find((p) => p.year >= 1 && p.buyNetWealth >= p.rentNetWealth)
						: undefined);

				return {
					verdictTitle:
						sim.winner === "buy"
							? `Buying leads by +${fmtUSD(diff)} net wealth after ${years} years`
							: `Renting + investing leads by +${fmtUSD(Math.abs(diff))} after ${years} years`,
					verdictBody:
						sim.winner === "rent"
							? `Over ${years} years${market === "crash-2008" ? " during a 2008-style -5%/yr downturn" : ""}, upfront + 6% selling costs and carrying bills give renting + investing the edge. ${probeBreakEven ? `Under these assumptions, buying breaks even around year ${probeBreakEven.year}.` : "Renting stays ahead across the full window."}`
							: `Buying breaks even around year ${breakEvenPt?.year ?? years}: staying ${years} years spreads closing friction while rising rents let fixed mortgage payments and equity win.`,
					verdictTone: sim.winner === "buy" ? "good" : sim.buyNetWealth < 0 ? "warn" : "caution",
					metrics: [
						{ label: "Buyer Net Equity", value: fmtUSD(sim.buyNetWealth), hint: "After 6% selling fee & loan payoff" },
						{ label: "Renter Invested Wealth", value: fmtUSD(sim.rentNetWealth), hint: "Down payment + diff @ 7%" },
						{ label: "Year-1 Monthly P&I", value: fmtUSD(sim.monthlyPI), hint: "Before taxes, insurance & upkeep" },
					],
					comparisonColumns: ["Buy Home", "Rent + Invest"],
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
						highlightSpread: true,
						annotations: breakEvenPt
							? [
									{
										x: breakEvenPt.year,
										y: Math.round(breakEvenPt.buyNetWealth),
										label: `Break-even Yr ${breakEvenPt.year}`,
										color: "#0f766e",
									},
								]
							: undefined,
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
		number: 17,
		stageId: "stage-4",
		title: "Mortgages & Amortization",
		subtitle: "How 20% down avoids PMI, why 15-year loans slash interest, and the power of extra principal.",
		readMinutes: 4,
		sections: [
			{
				heading: "What & Why",
				body: [
					"A mortgage is a long-term loan—usually 15 or 30 years—used to buy a house, where the home itself serves as security for the lender. Amortization is simply the schedule showing how each monthly payment splits between paying interest to the bank and shrinking what you actually owe.",
					"Understanding how home loans get paid off matters because a mortgage is likely the largest debt you'll ever sign. Small choices upfront—like your down payment, loan length, or occasional extra payments—can save you tens or hundreds of thousands of dollars in interest.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"Where your mortgage payment goes each month shifts dramatically over the life of the loan. Under fixed-rate [[Amortization|amortization]], your combined [[principal|principal]]-and-interest payment stays flat—but year 1 sends roughly 85% to interest and only 15% toward principal. As your balance falls, that mix flips until late payments pay down mostly principal.",
					"Putting less than 20% down triggers [[PMI (Private Mortgage Insurance)|pmi]], adding ~$150–$250/month protecting the lender until equity clears ~22%. Meanwhile, adding $200–$300/month in extra principal cuts years off a 30-year mortgage and eliminates tens of thousands in interest.",
				],
				analogy: {
					title: "Renting a 10-Room House While Buying One Room at a Time",
					body: `Each fixed monthly mortgage check pays "rent" (interest) on the rooms the bank still owns and puts whatever is left toward buying another room ([[principal|principal]]). In year 1 the bank owns almost all 10 rooms, so ~85% of your check goes to rent; every room you buy shrinks next month's rent so the exact same check buys rooms faster and faster—and an extra early principal payment buys a room on day one, erasing decades of rent on it.`,
				},
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"Reach 20% down if possible—avoiding PMI gives you an immediate risk-free monthly saving.",
					"Even modest extra principal payments early in the loan eliminate far more interest than late-year overpayments.",
					"Keep an adequate emergency fund before locking extra cash into home equity, since home equity isn't liquid.",
				],
			},
		],
		mistakes: [
			{
				stakes: "0.25%–0.50% Rate Gap",
				mistake: "Accepting the first lender's quote—or paying upfront points without checking break-even time.",
				instead:
					"Compare 3–4 Loan Estimates inside a 14–45 day shopping window (one credit pull) and calculate points break-even in case you move or refinance early.",
			},
			{
				stakes: "Extra PMI & Loan Delays",
				mistake: "Assuming PMI drops automatically at 20% equity—or opening new debt before closing.",
				instead:
					"Request [[PMI|pmi]] removal in writing at 80% LTV (auto-cancellation waits until 78%), and avoid new car loans or job changes during underwriting.",
			},
		],
		myths: [
			{
				myth: "On a 30-year mortgage, each monthly payment pays down an equal 1/360th slice of the loan balance.",
				reality:
					"Thanks to [[Amortization|amortization]], early payments go overwhelmingly to interest. On a $320,000 6.5% loan, year 1 reduces principal by only ~$4,300 while costing ~$20,600 in interest!",
			},
			{
				myth: "Putting 5% down saves money forever because I keep more cash upfront.",
				reality:
					"Putting under 20% down adds [[PMI|pmi]] (~$150–$250/mo protecting only the lender) plus interest on a larger loan balance—though waiting too long while prices surge has trade-offs too.",
			},
			{
				myth: "Once you pick a 30-year mortgage, you're stuck paying all 30 years of interest.",
				reality:
					"Most standard fixed mortgages have zero prepayment penalty—adding even $150–$250/month toward extra principal cuts years and tens of thousands of interest off your loan.",
			},
		],
		faqs: [
			{
				question: "How do I get rid of PMI if I originally put less than 20% down?",
				answer:
					"On conventional loans, you can request [[PMI|pmi]] removal once scheduled or appraised equity hits 20%, and lenders must automatically cancel it at 22% of the original purchase price.",
			},
			{
				question: "Should I pick a 15-year mortgage or a 30-year mortgage with extra principal payments?",
				answer:
					"A 15-year loan locks in a lower interest rate (~0.5%–0.75% less), while a 30-year loan with optional extra principal gives safety-valve flexibility if income ever dips.",
			},
			{
				question: "Should extra money go to mortgage principal or retirement index funds?",
				answer:
					"First capture any 401(k) match and eliminate high-APR debt; then compare your guaranteed mortgage rate (e.g., 6.5%) against expected after-tax investing returns.",
			},
		],
		stories: [
			{
				era: "2008 Subprime Crisis",
				title: "Teaser ARMs, Zero-Down Loans & The Wave of Foreclosures",
				summary:
					"Before 2008, subprime lenders handed out adjustable-rate '2/28' and interest-only loans with 0%–3% down. When introductory rates reset upward right as home values slid, borrowers had zero equity cushion to refinance or sell—triggering over 4 million US foreclosures between 2007 and 2011.",
				takeaway:
					"Fixed-rate mortgages plus a solid down payment (ideally 20% to drop [[PMI|pmi]]) ensure your monthly payment never shocks upward in a downturn.",
			},
			{
				era: "2022–2025 Lock-In Effect",
				title: "Why Fixed-Rate Borrowers at 3% Clung to Their Mortgages at 6.8%",
				summary:
					"Homeowners who locked in 30-year fixed loans around 2.8%–3.5% in 2020–2021 saw rates jump near 6.5%–7% in 2022–2025—doubling monthly interest costs for new buyers on identical houses and illustrating why fixed-rate debt protects household cash flow for decades.",
				takeaway:
					"Locking a sustainable fixed payment lets time and extra principal payments work in your favor regardless of future rate spikes.",
			},
		],
		scenario: {
			prompt: "You're financing a $375,000 home at 6.5%. Test down payment, term length, and extra principal:",
			primerChoiceId: "thirty-20down",
			choices: [
				{
					id: "thirty-5down",
					label: "30-Yr Fixed · 5% Down (Thin Equity + PMI)",
					summary: "Lowest upfront cash ($18,750 down), highest interest, PMI & dip vulnerability.",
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
				{ id: "downPct", kind: "range", label: "Down Payment %", min: 3, max: 30, inputMax: 100, step: 1, unit: "%" },
				{ id: "ratePct", kind: "range", label: "Mortgage APR", min: 4.5, max: 8.5, step: 0.25, unit: "%" },
				{ id: "termYears", kind: "range", label: "Loan Term", min: 15, max: 30, step: 5, unit: "yrs" },
				{ id: "extraMonthly", kind: "range", label: "Extra Principal / Month", min: 0, max: 1_000, step: 50, unit: "$" },
			],
			evaluate: (_choiceId, inputs) => {
				const price = clamp(getNumInput(inputs, "price", 375_000), 200_000, MAX_RANGE_DOLLARS);
				const downPct = clamp(getNumInput(inputs, "downPct", 20), 3, 100);
				const rate = clamp(getNumInput(inputs, "ratePct", 6.5), 4.5, MAX_RANGE_PCT) / 100;
				const termYears = clamp(getNumInput(inputs, "termYears", 30), 15, MAX_RANGE_YEARS);
				const extra = clamp(getNumInput(inputs, "extraMonthly", 0), 0, MAX_RANGE_DOLLARS);

				const loanAmt = price * (1 - downPct / 100);
				const userLoan = calcAmortizedLoan({ principal: loanAmt, annualRate: rate, months: termYears * 12, extraMonthly: extra });
				const base30 = calcAmortizedLoan({ principal: price * 0.95, annualRate: 0.065, months: 360 });
				const hasPmi = downPct < 20;
				const estMonthlyPmi = hasPmi ? (loanAmt * 0.006) / 12 : 0;

				const lastLoanPt = userLoan.series[userLoan.series.length - 1];
				const yearlyPts = userLoan.series.filter((p) => p.year > 0);
				const sampleIdx =
					yearlyPts.length <= 6
						? yearlyPts.map((_, i) => i)
						: Array.from(new Set([0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => Math.round(f * (yearlyPts.length - 1)))));
				const sampledYears =
					yearlyPts.length === 0
						? userLoan.series
						: sampleIdx.map((i) => yearlyPts[i]).filter((p): p is NonNullable<typeof p> => Boolean(p));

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
					comparisonColumns: ["Your Mortgage", "30-Yr 5% Down"],
					comparison: [
						{ label: "Down Payment Cash", primaryValue: fmtUSD(price * (downPct / 100)), secondaryValue: fmtUSD(price * 0.05) },
						{ label: "Total Interest vs 30yr 5% Down", primaryValue: fmtUSD(userLoan.totalInterest), secondaryValue: fmtUSD(base30.totalInterest) },
						{ label: "Interest Saved", primaryValue: fmtUSD(Math.max(0, base30.totalInterest - userLoan.totalInterest)), secondaryValue: "$0", highlight: true },
					],
					chartLabel: "Remaining Loan Balance",
					chart: {
						kind: "line",
						title: "Remaining Loan Balance Over Time",
						xLabel: "Years",
						yFormat: "$",
						highlightSpread: true,
						annotations:
							extra > 0 && lastLoanPt && userLoan.payoffMonths < termYears * 12
								? [
										{
											x: lastLoanPt.year,
											y: Math.round(lastLoanPt.remainingBalance),
											label: `Paid off Yr ${(userLoan.payoffMonths / 12).toFixed(1)}`,
											color: "#0f766e",
										},
									]
								: undefined,
						series: [
							{ name: "Your Mortgage", color: "#0f766e", points: userLoan.series.map((p) => ({ x: p.year, y: Math.round(p.remainingBalance) })) },
							{ name: "Baseline 30-Yr (5% Down)", color: "#d97706", points: base30.series.map((p) => ({ x: p.year, y: Math.round(p.remainingBalance) })) },
						],
					},
					alternateChart: {
						label: "Yearly Principal vs. Interest Split",
						chart: {
							kind: "bar",
							title: "Annual Mortgage Payment Split Across Key Years",
							subtitle: "Early years pay mostly interest; later years build principal rapidly",
							unit: "$",
							stacked: true,
							items: sampledYears.map((pt) => ({
								label: `Yr ${pt.year}`,
								values: [
									{ name: "Principal Paid", value: Math.round(pt.principalPaidYear), color: "#0f766e" },
									{ name: "Interest Paid", value: Math.round(pt.interestPaidYear), color: "#d97706" },
								],
							})),
						},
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
		number: 18,
		stageId: "stage-4",
		title: "Property Taxes & Hidden Home Costs",
		subtitle: "Why a paid-off house still costs hundreds a month—and why location changes PITI wildly.",
		readMinutes: 3,
		sections: [
			{
				heading: "What & Why",
				body: [
					"Property tax is an annual fee charged by your city or county based on what your home is worth. Along with homeowners insurance and routine repairs, it is part of the ongoing cost of owning a house beyond the loan itself.",
					"Budgeting for these costs matters because a house payment is never just the loan—and property taxes, insurance, and upkeep never go away, even after the mortgage is paid off. Knowing the full monthly total keeps you from buying a home that stretches your budget too far.",
				],
			},
			{
				heading: "How It Works",
				body: [
					"PITI plus maintenance is the true cost of owning—mortgage ads quoting only Principal & Interest hide up to half your real housing bill. Most homeowners pay [[PITI|piti]]—Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance—collected monthly into an [[Escrow Account|escrow]]—plus ~1%/yr in ongoing repairs and PMI if putting under 20% down.",
					"Property taxes fund local schools, fire protection, and roads, and vary dramatically by state: a $400,000 home owes ~$2,800/yr in California (0.70% effective), ~$6,520/yr in Texas (1.63%), and ~$8,920/yr in New Jersey (2.23%)—every year, even after the mortgage reaches $0.",
				],
			},
			{
				heading: "Key Takeaways",
				body: [],
				bullets: [
					"States with 0% income tax (like Texas) often collect much higher local property taxes—always run the combined math.",
					"Expect monthly escrow payments to climb over time as home assessments and homeowners insurance premiums rise.",
					"Set aside ~1% of home value per year for roof, HVAC, water heater, and appliance replacements.",
				],
			},
		],
		mistakes: [
			{
				stakes: "Year-Two Escrow Shock",
				mistake: "Budgeting around the seller's old tax bill instead of the post-sale reassessed value.",
				instead:
					"Purchase-price reassessments—especially on new builds taxed initially as bare land—spike [[Property Tax|property-tax]] and cause [[Escrow|escrow]] shortages; model taxes off your purchase price.",
			},
			{
				stakes: "Missed Tax Exemption",
				mistake: "Forgetting to file your county homestead exemption—or overlooking rising HOA dues.",
				instead:
					"File your homestead exemption right after moving in to cut annual property taxes, and review two years of HOA minutes for deferred maintenance.",
			},
		],
		myths: [
			{
				myth: "Once I pay off my mortgage, living in my house is basically free.",
				reality:
					"Even with $0 mortgage left, [[Property Tax|property-tax]], homeowners insurance, and maintenance on a $400,000 house still run $550–$1,200+/month depending on your county!",
			},
			{
				myth: "With a fixed-rate mortgage, my total monthly escrow payment stays locked forever.",
				reality:
					"Only Principal & Interest stay fixed—as county [[Property Tax|property-tax]] assessments and homeowners insurance [[premiums|insurance-premium]] rise, your monthly [[Escrow Account|escrow]] bill climbs too.",
			},
			{
				myth: "Moving to a state with 0% state income tax guarantees a much lower overall tax bill as a homeowner.",
				reality:
					"Several 0%-income-tax states (like Texas) collect 1.6%–2.2%+ local property taxes—meaning owning a $400k home can cost $3,700+/year more in property tax than in California.",
			},
		],
		faqs: [
			{
				question: "What does PITI stand for on a mortgage quote?",
				answer:
					"Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance—plus PMI if you put under 20% down and ~1%/yr in repairs you budget yourself.",
			},
			{
				question: "Why did my monthly mortgage payment jump in year 2 if my interest rate is fixed?",
				answer:
					"Often your home's property tax reassessment after sale (or an insurance rate hike) caused an [[Escrow Account|escrow]] shortage, increasing next year's monthly escrow collection.",
			},
			{
				question: "How much should a homeowner keep for surprise repairs?",
				answer:
					"Setting aside roughly 1% of your home's value per year ($4,000/yr or ~$333/mo on a $400k home) in an HYSA covers big irregular bills like roofs, HVAC, and appliances.",
			},
		],
		stories: [
			{
				era: "2021–2025 Sunbelt Escrow Shocks",
				title: "Why Fixed-Rate Buyers Still Saw $300–$600+/Mo Mortgage Bill Jumps",
				summary:
					"Buyers moving into Texas, Florida, and Colorado in 2021–2023 on fixed-rate mortgages were stunned a year later when county [[Property Tax|property-tax]] reassessments and surging homeowners insurance premiums hit simultaneously—causing [[Escrow Account|escrow]] shortages that pushed total monthly housing bills up by $350–$600/month.",
				takeaway:
					"Never budget right up to your pre-approval limit on Principal & Interest—leave margin for rising taxes, insurance, and 1% upkeep.",
			},
		],
		scenario: {
			prompt: "Compare the full monthly PITI + maintenance bill on a $400,000 home across states:",
			choices: [
				{
					id: "ca-prop",
					label: `${defaultProp.name} Property Tax`,
					summary: `${fmtUSD((400_000 * defaultProp.rate) / 12)}/mo property tax on a $400k home.`,
					defaults: { homePrice: 400_000, stateKey: defaultState, ratePct: 6.5, downPct: 20 },
				},
				{
					id: "tx-high",
					label: `${propContrast.name} Property Tax`,
					summary: `${fmtUSD((400_000 * propContrast.rate) / 12)}/mo local property tax on a $400k home.`,
					defaults: { homePrice: 400_000, stateKey: propContrastKey, ratePct: 6.5, downPct: 20 },
				},
				{
					id: "nj-highest",
					label: "New Jersey (2.23%) Property Tax",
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
					options: getPropertyTaxSelectOptions(),
				},
				{ id: "ratePct", kind: "range", label: "Mortgage Rate", min: 4.5, max: 8.5, step: 0.25, unit: "%" },
				{ id: "downPct", kind: "range", label: "Down Payment %", min: 5, max: 30, inputMax: 100, step: 5, unit: "%" },
			],
			evaluate: (_choiceId, inputs) => {
				const price = clamp(getNumInput(inputs, "homePrice", 400_000), 200_000, MAX_RANGE_DOLLARS);
				const stateKey = getStrInput(inputs, "stateKey", defaultState);
				const taxProfile = getPropertyTaxProfile(stateKey);
				const benchmarkKey = stateKey === "nj" ? "ca" : "nj";
				const benchmarkProfile = getPropertyTaxProfile(benchmarkKey);
				const rate = clamp(getNumInput(inputs, "ratePct", 6.5), 4.5, MAX_RANGE_PCT) / 100;
				const downPct = clamp(getNumInput(inputs, "downPct", 20), 5, 100);

				const loanPrincipal = price * (1 - downPct / 100);
				const loan = calcAmortizedLoan({ principal: loanPrincipal, annualRate: rate, months: 360 });
				const monthlyPmi = downPct < 20 ? (loanPrincipal * 0.006) / 12 : 0;
				const monthlyPropTax = (price * taxProfile.rate) / 12;
				const monthlyInsurance = (price * 0.0045) / 12;
				const monthlyMaint = (price * 0.01) / 12;
				const totalMonthly = loan.monthlyPayment + monthlyPmi + monthlyPropTax + monthlyInsurance + monthlyMaint;
				const benchmarkTax = (price * benchmarkProfile.rate) / 12;

				return {
					verdictTitle: `${fmtUSD(totalMonthly)}/mo true cost (${fmtUSD(monthlyPropTax)}/mo property tax${monthlyPmi > 0 ? ` + ${fmtUSD(monthlyPmi)}/mo PMI` : ""})`,
					verdictBody: `In ${taxProfile.name}, escrow adds ${fmtUSD(monthlyPropTax + monthlyInsurance)}/mo on top of ${fmtUSD(loan.monthlyPayment)}/mo P&I${monthlyPmi > 0 ? ` (plus ${fmtUSD(monthlyPmi)}/mo PMI for <20% down)` : ""}—plus ~${fmtUSD(monthlyMaint)}/mo for roof, HVAC, and plumbing upkeep.`,
					verdictTone: monthlyPmi > 0 || taxProfile.rate > 0.017 ? "warn" : taxProfile.rate <= 0.01 ? "good" : "caution",
					metrics: [
						{ label: "Total Monthly Ownership", value: fmtUSD(totalMonthly), hint: monthlyPmi > 0 ? "PITI + PMI + 1% upkeep" : "PITI + 1% upkeep" },
						{ label: "Monthly Property Tax", value: fmtUSD(monthlyPropTax), hint: `${fmtUSD(monthlyPropTax * 12)}/yr (${fmtPct(taxProfile.rate, 2)})` },
						{ label: "Post-Payoff Monthly Bill", value: fmtUSD(monthlyPropTax + monthlyInsurance + monthlyMaint), hint: "Continues after $0 mortgage" },
					],
					comparisonColumns: [`${taxProfile.name} / Escrow`, `${benchmarkProfile.name} / P&I`],
					comparison: [
						{ label: "Annual Property Tax", primaryValue: fmtUSD(monthlyPropTax * 12), secondaryValue: fmtUSD(benchmarkTax * 12) },
						{ label: "10-Yr Property Tax Paid", primaryValue: fmtUSD(monthlyPropTax * 120), secondaryValue: fmtUSD(benchmarkTax * 120) },
						{
							label: `Escrow + Upkeep${monthlyPmi > 0 ? " + PMI" : ""} vs P&I`,
							primaryValue: fmtUSD(monthlyPmi + monthlyPropTax + monthlyInsurance + monthlyMaint),
							secondaryValue: fmtUSD(loan.monthlyPayment),
							highlight: true,
						},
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
							...(monthlyPmi > 0 ? [{ label: "PMI (<20% Down)", value: Math.round(monthlyPmi), color: "#dc2626" }] : []),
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
}
