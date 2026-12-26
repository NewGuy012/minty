import {
	type BenchmarkYear,
	getBenchmarks,
	getPropertyTaxProfile,
	getPropertyTaxSelectOptions,
	getStateSelectOptions,
	type StateId,
} from "../../finance/benchmarks.ts";
import {
	calcAmortizedLoan,
	calcChildcareAnd529,
	calcMarriageTaxes,
	calcRentVsBuy,
	fmtCompact,
	fmtPct,
	fmtSignedUSD,
	fmtUSD,
} from "../../finance/math.ts";
import {
	getNumInput,
	getStateInput,
	getStrInput,
	type Lesson,
	MAX_RANGE_DOLLARS,
	MAX_RANGE_PCT,
	MAX_RANGE_YEARS,
} from "../types.ts";

export function getStage5Lessons(
	year: BenchmarkYear = 2026,
	defaultState: StateId = "ca",
): Lesson[] {
	const b = getBenchmarks(year);
	const singleStd = fmtUSD(b.standardDeduction.single);
	const mfjStd = fmtUSD(b.standardDeduction.mfj);
	const mfj32Cap = fmtUSD(b.federalBrackets.mfj[4]![0]);
	const mfj35Cap = fmtUSD(b.federalBrackets.mfj[5]![0]);
	const single35Cap = fmtUSD(b.federalBrackets.single[5]![0]);
	const dcfsa = fmtUSD(b.familyTax.dcfsaLimit);
	const caDcfsa = fmtUSD(b.familyTax.caDcfsaLimit);
	const saltCap = fmtUSD(b.saltCap);
	const ctc = fmtUSD(b.familyTax.ctcMax);
	const iraCap = fmtUSD(b.retirement.ira);
	const stateOptions = getStateSelectOptions(year);
	const defaultProp = getPropertyTaxProfile(defaultState);
	const propContrastKey = defaultState === "tx" ? "ca" : "tx";
	const propContrast = getPropertyTaxProfile(propContrastKey);

	return [
		{
			slug: "marriage-joint-taxes-finances",
			number: 20,
			stageId: "stage-5",
			title: "Marriage, Joint Taxes (MFJ) & Splitting Finances",
			subtitle:
				"When filing jointly delivers a tax bonus—and why splitting bills by income beats 50/50.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Long before a wedding, moving in together means agreeing on debts, spending habits, and a fair way to split rent and groceries. Marriage adds a combined tax return—Married Filing Jointly—that pools both incomes into wider brackets.",
						"Hidden debt and unfair bill splits are leading sources of couple stress, and marriage can swing your tax bill by thousands. A clear plan for shared bills and taxes keeps both partners secure.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`In ${year}, [[Married Filing Jointly (MFJ)|mfj]] doubles the standard deduction from ${singleStd} to ${mfjStd} and doubles federal brackets through the 32% tier (${mfj32Cap} taxable). That creates a [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]]: when one spouse earns far more, combined income drops into wider joint brackets and saves thousands.`,
						"Daily bill splits matter just as much. When incomes differ ($120,000 vs. $40,000), a strict 50/50 split can leave the lower earner stretched thin while the higher earner piles up cash. Splitting shared bills by income keeps both partners' budgets balanced.",
					],
					analogy: {
						title: "Pouring Overflow Into Your Spouse's Empty Lower Buckets",
						body: "When an unequal-income couple files [[Married Filing Jointly|mfj]], their single tax buckets merge to double width. The higher earner's top dollars spill down out of the 22%–24% buckets into the lower earner's unused 10% and 12% space.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						`Equal-earning middle-income couples pay roughly the same tax married or single under ${year} MFJ brackets. Federal marriage penalties hit high dual earners through four rules: the compressed 37% bracket above ${mfj35Cap} taxable income, the 0.9% Additional Medicare Tax ($250k MFJ vs. $400k combined Single), the 3.8% NIIT, and the flat ${saltCap} SALT cap${year === 2027 ? "—plus Colorado's un-doubled brackets above $500k under Amendment 87" : ""}.`,
						"If either spouse has student loans on [[Income-Driven Repayment (IDR)|idr]], compare Married Filing Separately before defaulting to MFJ because joint [[AGI|agi]] raises IDR payments.",
						"A 'Yours / Mine / Ours' setup balances teamwork and freedom: one shared account funded by income for bills, plus personal spending accounts.",
					],
				},
			],
			mistakes: [
				{
					stakes: "April Tax Shock",
					mistake:
						'Switching both spouses\' W-4s to "Married Filing Jointly" without checking Step 2 ("Multiple Jobs").',
					instead:
						"Skipping Step 2 on [[Form W-4|w4]] tells each payroll system your spouse earns $0. Keep both set to Single or MFJ with Step 2 checked, or run the IRS Withholding Estimator.",
				},
				{
					stakes: "Pro-Rata Tax Bill",
					mistake:
						"Doing a Backdoor Roth IRA while holding pre-tax Traditional or Rollover IRA balances.",
					instead:
						"Roll pre-tax IRAs into a workplace 401(k) before using a [[Backdoor Roth IRA|backdoor-roth]]. Also use your 30-day wedding window to compare both employers' health plans.",
				},
			],
			myths: [
				{
					myth: "Getting married triggers a 'marriage tax penalty' for most two-income couples.",
					reality: `In ${year}, [[MFJ|mfj]] brackets are an exact 2× multiple of Single brackets all the way through ${mfj32Cap} taxable income. Most couples see no penalty or a sizable bonus.`,
				},
				{
					myth: "Splitting shared bills 50/50 is always the fairest arrangement.",
					reality:
						"When one partner earns 2×–3× more, a 50/50 split eats most of the lower earner's paycheck. Splitting proportionally by income gives both partners equal breathing room.",
				},
				{
					myth: "Filing jointly means closing personal bank accounts and merging every dollar.",
					reality:
						"Tax filing status and daily banking are separate choices. Many couples file [[MFJ|mfj]] for tax savings while keeping a shared bills account alongside personal accounts.",
				},
			],
			faqs: [
				{
					question: `When does a real federal marriage penalty happen in ${year}?`,
					answer: `A [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]] hits high dual earners in four places: the 37% bracket (${mfj35Cap} MFJ vs. ${single35Cap} each), the 0.9% Additional Medicare Tax ($250k MFJ vs. $400k combined Single), the 3.8% NIIT ($250k MFJ), and the non-doubled ${saltCap} SALT cap (through 2029).`,
				},
				{
					question:
						"How does an income-proportional bill split work each month?",
					answer:
						"Add both incomes together. If Partner A earns 75% of the total and Partner B earns 25%, Partner A pays 75% of shared bills and Partner B pays 25%.",
				},
				{
					question:
						"Does marriage affect Roth IRA income limits or student loans?",
					answer:
						"Yes. Joint income can push high earners past Roth IRA limits (requiring a [[Backdoor Roth|backdoor-roth]]) or raise [[IDR|idr]] loan payments—compare MFJ vs. MFS before filing.",
				},
			],
			stories: [
				{
					era: `2018–${year} Joint Bracket Alignment`,
					title:
						"Why Most Couples Save Money on Taxes—Even When Household Splits Feel Tight",
					summary: `Before 2018, dual-earner couples often hit marriage penalties right inside middle-class brackets. Today, [[MFJ|mfj]] doubles single brackets through ${mfj32Cap} taxable, creating widespread bonuses—yet money fights still spike when unequal-income couples split rent 50/50 instead of by income.`,
					takeaway:
						"Take the MFJ tax bonus when it saves money, and split shared bills proportionally so neither partner runs short each month.",
				},
			],
			scenario: {
				prompt: `See how combined incomes affect ${year} joint taxes (MFJ vs. 2 Single returns) and leftover cash under 50/50 vs. proportional splits:`,
				primerChoiceId: "unequal-bonus",
				choices: [
					{
						id: "unequal-bonus",
						label: "Unequal Earners ($120k + $40k · Tax Bonus)",
						summary:
							"Wider MFJ brackets create a federal tax bonus and proportional splitting protects Partner B.",
						defaults: {
							incomeA: 120_000,
							incomeB: 40_000,
							sharedBills: 3_250,
							state: defaultState,
						},
					},
					{
						id: "high-dual-penalty",
						label: "Two Top Earners ($450k + $450k · Penalty Zone)",
						summary: `Combined income crosses ${mfj35Cap} taxable into the compressed 37% MFJ bracket.`,
						defaults: {
							incomeA: 450_000,
							incomeB: 450_000,
							sharedBills: 4_500,
							state: defaultState,
						},
					},
				],
				controls: [
					{
						id: "incomeA",
						kind: "range",
						label: "Partner A Gross Income",
						min: 30_000,
						max: 450_000,
						step: 10_000,
						unit: "$",
					},
					{
						id: "incomeB",
						kind: "range",
						label: "Partner B Gross Income",
						min: 0,
						max: 450_000,
						step: 10_000,
						unit: "$",
					},
					{
						id: "sharedBills",
						kind: "range",
						label: "Shared Monthly Bills (Rent, Food, Utilities)",
						min: 1_000,
						max: 7_000,
						step: 250,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "Residence State",
						options: stateOptions,
					},
				],
				evaluate: (_choiceId, inputs) => {
					const incomeA = getNumInput(
						inputs,
						"incomeA",
						120_000,
						30_000,
						MAX_RANGE_DOLLARS,
					);
					const incomeB = getNumInput(
						inputs,
						"incomeB",
						40_000,
						0,
						MAX_RANGE_DOLLARS,
					);
					const sharedBills = getNumInput(
						inputs,
						"sharedBills",
						3_250,
						1_000,
						MAX_RANGE_DOLLARS,
					);
					const stateId = getStateInput(inputs, defaultState);

					const sim = calcMarriageTaxes({
						incomeA,
						incomeB,
						sharedMonthlyBills: sharedBills,
						stateId,
						year,
					});
					const isBonus = sim.marriageDelta >= 0.5;
					const isPenalty = sim.marriageDelta <= -0.5;
					const taxHeadline = isBonus
						? `Marriage Bonus: MFJ saves ${fmtUSD(sim.marriageDelta)}/yr in federal tax`
						: isPenalty
							? `Marriage Penalty: MFJ adds ${fmtUSD(-sim.marriageDelta)}/yr in top brackets`
							: "Tax Neutral: MFJ matches 2 Single federal returns";

					return {
						verdictTitle: taxHeadline,
						verdictBody: `Combined federal tax (incl. 0.9% Add'l Medicare${sim.additionalMedicareDelta < -0.5 ? `: ${fmtSignedUSD(sim.additionalMedicareDelta)}` : ""}) moves from ${fmtUSD(sim.combinedSingleFedTax)} to ${fmtUSD(sim.mfjFedTax)} income tax. Splitting ${fmtUSD(sharedBills)}/mo proportionally (${Math.round(sim.shareA * 100)}% / ${Math.round((1 - sim.shareA) * 100)}%) leaves Partner B ${fmtUSD(sim.leftoverPropB)}/mo vs. ${fmtUSD(sim.leftover50B)}/mo under 50/50.`,
						verdictTone: isPenalty ? "caution" : "good",
						metrics: [
							{
								label: "MFJ vs. 2 Single Tax",
								value: fmtSignedUSD(-sim.marriageDelta),
								hint: isBonus
									? "Annual tax bonus"
									: isPenalty
										? "Annual tax penalty"
										: "Exact 2× brackets",
							},
							{
								label: "50/50 Leftover (A / B)",
								value: `${fmtUSD(sim.leftover50A)} / ${fmtUSD(sim.leftover50B)}`,
								hint: `${fmtUSD(sharedBills / 2)} each`,
							},
							{
								label: "Proportional Leftover (A / B)",
								value: `${fmtUSD(sim.leftoverPropA)} / ${fmtUSD(sim.leftoverPropB)}`,
								hint: `${fmtUSD(sim.propBillA)} / ${fmtUSD(sim.propBillB)} bills`,
							},
						],
						comparisonColumns: ["MFJ / Proportional", "2 Single / 50-50"],
						comparison: [
							{
								label: "Combined Federal Tax (MFJ vs. 2 Single)",
								primaryValue: fmtUSD(sim.mfjFedTax),
								secondaryValue: fmtUSD(sim.combinedSingleFedTax),
							},
							{
								label: "Partner A Monthly Cash After Bills",
								primaryValue: fmtUSD(sim.leftoverPropA),
								secondaryValue: fmtUSD(sim.leftover50A),
							},
							{
								label: "Partner B Monthly Cash After Bills",
								primaryValue: fmtUSD(sim.leftoverPropB),
								secondaryValue: fmtUSD(sim.leftover50B),
								highlight: true,
							},
						],
						chartLabel: "Federal Tax: Single vs. MFJ",
						chart: {
							kind: "bar",
							title:
								"Combined Annual Federal Income Tax: 2 Single Filers vs. MFJ",
							unit: "$",
							items: [
								{
									label: "2 Single Filers",
									values: [
										{
											name: "Federal Tax",
											value: Math.round(sim.combinedSingleFedTax),
											color: "#d97706",
										},
									],
								},
								{
									label: "Married Filing Jointly",
									values: [
										{
											name: "Federal Tax",
											value: Math.round(sim.mfjFedTax),
											color: "#0f766e",
										},
									],
								},
							],
						},
						alternateChart: {
							label: "50/50 vs. Proportional Cash",
							chart: {
								kind: "bar",
								title:
									"Monthly Post-Bill Leftover Cash (Signed Surplus / Deficit)",
								unit: "$",
								items: [
									{
										label: "50/50 Split",
										values: [
											{
												name: "Partner A",
												value: Math.round(sim.leftover50A),
												color: "#0f766e",
											},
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
											{
												name: "Partner A",
												value: Math.round(sim.leftoverPropA),
												color: "#0f766e",
											},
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
					explanation:
						"Unequal incomes let the higher earner's dollars drop into the lower earner's unused 10%, 12%, and 22% bracket space.",
				},
			],
		},
		{
			slug: "rent-vs-buy-home",
			number: 21,
			stageId: "stage-5",
			title: "Renting vs. Buying a Home",
			subtitle:
				"Why buying isn't automatically better—especially if you move within 5 years.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Renting trades ownership for flexibility and zero repair bills. Buying builds equity over time, but comes with a down payment, mortgage interest, taxes, upkeep, and steep selling fees.",
						"Buying is not automatically the smarter money move. Depending on local prices, rents, and how long you plan to stay, renting and investing the difference can leave you wealthier.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Both paths carry unrecoverable costs. Renting pays a landlord, while owning carries mortgage interest, property tax, insurance, ~1%/yr upkeep, and ~8%–9% in round-trip [[Closing Costs|closing-costs]] to buy and sell.",
						"Your stay length and savings discipline decide the winner. Under 5 years, renting and investing the down payment plus monthly savings usually wins; over 8–10+ years, fixed mortgage payments and [[Home Equity|equity]] tend to pull ahead.",
					],
					analogy: {
						title: "Renting a Roof vs. Renting the Money—Plus an 8% Tollbooth",
						body: 'Renters pay a landlord for shelter, while buyers "rent" money from the bank. Buying also puts an 8%–9% [[Closing Costs|closing-costs]] tollbooth at both ends—so moving within 3–5 years rarely gives [[Home Equity|equity]] enough time to clear the toll.',
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Round-trip buying (~3%) and selling (~6%) fees take years of appreciation and loan paydown to earn back.",
						"Renting only wins financially if you actually invest your down payment and monthly savings instead of spending them.",
						"Plan to stay at least 5–7+ years before buying unless home prices are unusually low compared to rent.",
					],
				},
			],
			mistakes: [
				{
					stakes: "House-Poor Day One",
					mistake:
						"Draining your entire emergency fund just to cover the down payment and closing costs.",
					instead:
						"Budget 2%–5% for [[Closing Costs|closing-costs]] and moving while keeping 3–6 months of cash intact so a year-one furnace repair stays off credit cards.",
				},
				{
					stakes: "$15k–$40k Surprises",
					mistake:
						"Waiving an independent inspection or skipping HOA reserve checks in a bidding war.",
					instead:
						"Hire your own licensed inspector to check roof, sewer, and foundation, and read HOA reserve studies for looming special assessments before closing.",
				},
			],
			myths: [
				{
					myth: "Renting is always throwing money away—buying makes you wealthier even if you move in 3 years.",
					reality:
						"Buying and selling a $400,000 home burns ~$36,000 in [[Closing Costs|closing-costs]] alone. Over 3–5 years, investing the down payment and monthly savings often beats buying.",
				},
				{
					myth: "If a monthly mortgage equals my rent, buying is automatically cheaper.",
					reality:
						"Rent is the maximum you pay for housing each month, while a mortgage is the minimum. Owners still pay property taxes, insurance, HOA dues, and ~1%/yr in repairs on top.",
				},
				{
					myth: "Home prices always rise fast enough to erase closing costs in a year or two.",
					reality:
						"US home prices average about 3%–4% growth per year long-term and can stay flat or drop locally, so short stays easily lose money after ~9% round-trip fees.",
				},
			],
			faqs: [
				{
					question: "How long should I plan to stay before buying makes sense?",
					answer:
						"In most US cities, buying takes 5–8+ years to overcome [[Closing Costs|closing-costs]] unless prices are unusually cheap vs. rent. Factor in job stability and future space needs before signing.",
				},
				{
					question: "What makes renting + investing work in real life?",
					answer:
						"Discipline: renting beats buying only when you actually invest your down-payment cash and monthly savings in index funds instead of letting lifestyle creep spend them.",
				},
				{
					question: "What non-financial factors matter in rent vs. buy?",
					answer:
						"Protection from rent hikes or landlord sales, freedom to remodel, and staying in one school district all matter—just run the 5-year math first so you know the price of those perks.",
				},
			],
			stories: [
				{
					era: "2008 Subprime Housing Crash",
					title:
						"Case-Shiller Dropped 27.4%—Wiping Out Short-Stay, Low-Equity Buyers",
					summary:
						"From 2006 to 2012, US home prices fell 27.4% nationally on the Case-Shiller index—and over 50% in metros like Las Vegas, Phoenix, and Miami. Short-stay buyers who put 3%–5% down ended up deeply underwater with negative [[Home Equity|equity]], unable to cover 6% selling [[Closing Costs|closing-costs]] without bringing tens of thousands to closing.",
					takeaway:
						"Buy only with a 5–7+ year horizon and enough cash reserves to ride out flat or falling prices without a forced sale.",
				},
			],
			scenario: {
				prompt:
					"Compare net wealth buying a $400,000 home vs. renting and investing—including a 2008-style crash test:",
				primerChoiceId: "stay-12yr",
				choices: [
					{
						id: "stay-4yr",
						label: "Move After 4 Years (Short Stay)",
						summary: "Transaction fees & early mortgage interest dominate.",
						defaults: {
							homePrice: 400_000,
							downPct: 10,
							ratePct: 6.5,
							monthlyRent: 2_500,
							years: 4,
							housingMarket: "steady",
						},
					},
					{
						id: "stay-12yr",
						label: "Stay 12 Years (Long-Term Settled)",
						summary:
							"Rent inflates while fixed mortgage P&I stays flat and equity compounds.",
						defaults: {
							homePrice: 400_000,
							downPct: 10,
							ratePct: 6.5,
							monthlyRent: 2_500,
							years: 12,
							housingMarket: "steady",
						},
					},
					{
						id: "crash-2008",
						label: "2008 Housing Crash Stress Test (4 Yrs · 5% Down)",
						summary:
							"Tests a -5%/yr price drop on a thin down payment over a short stay.",
						defaults: {
							homePrice: 400_000,
							downPct: 5,
							ratePct: 6.5,
							monthlyRent: 2_500,
							years: 4,
							housingMarket: "crash-2008",
						},
					},
				],
				controls: [
					{
						id: "homePrice",
						kind: "range",
						label: "Home Price",
						min: 200_000,
						max: 760_000,
						step: 20_000,
						unit: "$",
					},
					{
						id: "downPct",
						kind: "range",
						label: "Down Payment %",
						min: 5,
						max: 25,
						inputMax: 100,
						step: 5,
						unit: "%",
					},
					{
						id: "ratePct",
						kind: "range",
						label: "30-Yr Mortgage Rate",
						min: 4.5,
						max: 8.5,
						step: 0.25,
						unit: "%",
					},
					{
						id: "monthlyRent",
						kind: "range",
						label: "Comparable Monthly Rent",
						min: 1_200,
						max: 4_500,
						step: 100,
						unit: "$",
					},
					{
						id: "years",
						kind: "range",
						label: "Years Before Selling / Moving",
						min: 2,
						max: 20,
						step: 1,
						unit: "yrs",
					},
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
					const homePrice = getNumInput(
						inputs,
						"homePrice",
						400_000,
						200_000,
						MAX_RANGE_DOLLARS,
					);
					const downPct = getNumInput(inputs, "downPct", 10, 5, 100);
					const rate =
						getNumInput(inputs, "ratePct", 6.5, 4.5, MAX_RANGE_PCT) / 100;
					const monthlyRent = getNumInput(
						inputs,
						"monthlyRent",
						2_500,
						1_200,
						MAX_RANGE_DOLLARS,
					);
					const years = getNumInput(
						inputs,
						"years",
						4,
						2,
						MAX_RANGE_YEARS,
						true,
					);
					const market = getStrInput(inputs, "housingMarket", "steady");
					const homeAppreciationRate =
						market === "crash-2008" ? -0.05 : market === "flat" ? 0 : 0.035;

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
					const breakEvenPt = sim.series.find(
						(p) => p.year >= 1 && p.buyNetWealth >= p.rentNetWealth,
					);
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
								}).series.find(
									(p) => p.year >= 1 && p.buyNetWealth >= p.rentNetWealth,
								)
							: undefined);

					return {
						verdictTitle:
							sim.winner === "buy"
								? `Buying leads by +${fmtUSD(diff)} net wealth after ${years} years`
								: `Renting + investing leads by +${fmtUSD(Math.abs(diff))} after ${years} years`,
						verdictBody:
							sim.winner === "rent"
								? `Over ${years} years${market === "crash-2008" ? " during a 2008-style -5%/yr downturn" : ""}, upfront + 6% selling costs and carrying bills give renting + investing the edge (after 15% LTCG on taxable gains vs. $500k MFJ § 121 home exclusion${defaultState === "ca" ? "; CA uses 0.70% statewide eff. avg, new Prop 13 buyers pay ~1.1%–1.25%" : ""}). ${probeBreakEven ? `Under these assumptions, buying breaks even around year ${probeBreakEven.year}.` : "Renting stays ahead across the full window."}`
								: `Buying breaks even around year ${breakEvenPt?.year ?? years}: staying ${years} years spreads closing friction while rising rents let fixed payments and equity win (renter gains taxed at 15% LTCG vs. $500k MFJ § 121 home exclusion${defaultState === "ca" ? "; CA uses 0.70% eff. avg, new buyers pay ~1.1%–1.25%" : ""}).`,
						verdictTone:
							sim.winner === "buy"
								? "good"
								: sim.buyNetWealth < 0
									? "warn"
									: "caution",
						metrics: [
							{
								label: "Buyer Net Equity",
								value: fmtUSD(sim.buyNetWealth),
								hint: "After 6% selling fee & loan payoff",
							},
							{
								label: "Renter Invested Wealth",
								value: fmtUSD(sim.rentNetWealth),
								hint: "Down payment + diff @ 7%",
							},
							{
								label: "Year-1 Monthly P&I",
								value: fmtUSD(sim.monthlyPI),
								hint: "Before taxes, insurance & upkeep",
							},
						],
						comparisonColumns: ["Buy Home", "Rent + Invest"],
						comparison: [
							{
								label: "Upfront Cash Required",
								primaryValue: fmtUSD(sim.downPayment + homePrice * 0.03),
								secondaryValue: "$0 (invested)",
							},
							{
								label: `Final Year Monthly Cost`,
								primaryValue: fmtUSD(sim.finalMonthlyBuyCost),
								secondaryValue: fmtUSD(sim.finalMonthlyRentCost),
							},
							{
								label: `Year-${years} Net Wealth`,
								primaryValue: fmtUSD(sim.buyNetWealth),
								secondaryValue: fmtUSD(sim.rentNetWealth),
								highlight: true,
							},
						],
						chart: {
							kind: "line",
							title:
								"Net Wealth After Selling Costs: Buying vs. Renting + Investing",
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
								{
									name: "Buy (Net Home Equity)",
									color: "#0f766e",
									points: sim.series.map((p) => ({
										x: p.year,
										y: Math.round(p.buyNetWealth),
									})),
								},
								{
									name: "Rent + Invest Difference",
									color: "#d97706",
									points: sim.series.map((p) => ({
										x: p.year,
										y: Math.round(p.rentNetWealth),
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
						"Why does buying a home and selling it after 2 years usually lose money compared to renting?",
					options: [
						"Home values always fall in years 1 and 2",
						"Upfront closing costs (~3%) + selling agent/title fees (~6%) + mostly-interest early payments wipe out early equity",
						"Renters get a 100% federal tax credit for rent",
						"Mortgages charge compound interest every day",
					],
					correctIndex: 1,
					explanation:
						"Round-trip closing friction (~9% of the home's price) takes years of appreciation and principal paydown to overcome.",
				},
			],
		},
		{
			slug: "mortgages-amortization",
			number: 22,
			stageId: "stage-5",
			title: "Mortgages & Amortization",
			subtitle:
				"How 20% down avoids PMI, why 15-year loans slash interest, and the power of extra principal.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"A mortgage is a long-term home loan (usually 15 or 30 years) backed by the house itself. Amortization is the schedule showing how each monthly check splits between interest and shrinking your loan balance.",
						"A mortgage is likely the largest debt you will ever sign. Upfront choices like down payment size, loan term, and occasional extra payments can easily save tens or hundreds of thousands in interest.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Under fixed-rate [[Amortization|amortization]], your combined [[principal|principal]]-and-interest payment never changes, but the mix flips over time. Year 1 sends roughly 85% to interest and only 15% to principal; late years pay down mostly principal.",
						"Putting under 20% down adds [[PMI (Private Mortgage Insurance)|pmi]] (~$150–$250/month protecting the lender) until equity reaches ~22%. Adding even $200–$300/month in extra principal cuts years off a 30-year loan and eliminates tens of thousands in interest.",
					],
					analogy: {
						title: "Renting a 10-Room House While Buying One Room at a Time",
						body: 'Each monthly mortgage check pays "rent" (interest) on the rooms the bank still owns and buys a little more of the next room ([[principal|principal]]). Every room you buy trims next month\'s rent so the same payment buys rooms faster—and an early extra payment buys a room outright, wiping out decades of rent on it.',
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Aim for 20% down if possible. Skipping PMI gives you an immediate, guaranteed monthly saving.",
						"Modest extra principal payments early in a mortgage cut far more interest than bigger overpayments late in the loan.",
						"Keep a solid emergency fund before locking cash into home equity, and stress-test payments on one paycheck in case one parent pauses work later.",
					],
				},
			],
			mistakes: [
				{
					stakes: "0.25%–0.50% Rate Gap",
					mistake:
						"Taking the first lender's quote—or paying upfront points without checking break-even time.",
					instead:
						"Compare 3–4 Loan Estimates within a 14–45 day window (counted as one credit pull), and check points break-even in case you move or refinance early.",
				},
				{
					stakes: "Extra PMI & Loan Delays",
					mistake:
						"Assuming PMI drops automatically at 20% equity—or taking on new debt before closing.",
					instead:
						"Ask for [[PMI|pmi]] removal in writing at 80% LTV (auto-removal waits until 78%), and avoid new car loans or job changes during underwriting.",
				},
			],
			myths: [
				{
					myth: "On a 30-year mortgage, every monthly payment knocks off an equal 1/360th of the balance.",
					reality:
						"Under [[Amortization|amortization]], early payments go mostly to interest. On a $320,000 loan at 6.5%, year 1 cuts principal by ~$3,600 while charging ~$20,700 in interest.",
				},
				{
					myth: "Putting 5% down saves money forever because I keep more cash upfront.",
					reality:
						"Under 20% down adds [[PMI|pmi]] (~$150–$250/mo for the lender) plus interest on a bigger loan—though waiting years while prices climb has trade-offs too.",
				},
				{
					myth: "Picking a 30-year mortgage locks you into paying 30 years of interest.",
					reality:
						"Standard fixed mortgages have no prepayment penalty. Adding $150–$250/month toward principal shaves years and tens of thousands of interest off the loan.",
				},
			],
			faqs: [
				{
					question: "How do I remove PMI if I put less than 20% down?",
					answer:
						"On conventional loans, you can request [[PMI|pmi]] removal in writing once equity reaches 20% (by schedule or appraisal). Lenders must cancel it automatically at 22% of the original price.",
				},
				{
					question:
						"Should I pick a 15-year loan or a 30-year loan with extra principal?",
					answer:
						"A 15-year mortgage locks in a lower rate (~0.5%–0.75% less). A 30-year mortgage with optional extra principal gives you a lower required payment if income dips.",
				},
				{
					question:
						"Should extra cash go to mortgage principal or retirement index funds?",
					answer:
						"Grab any 401(k) match and clear high-APR debt first. Then weigh your guaranteed mortgage rate (like 6.5%) against expected after-tax stock returns.",
				},
			],
			stories: [
				{
					era: "2008 Subprime Crisis",
					title: "Teaser ARMs, Zero-Down Loans & The Wave of Foreclosures",
					summary:
						"Before 2008, lenders issued adjustable '2/28' and interest-only mortgages with 0%–3% down. When teaser rates jumped just as home values dropped, borrowers had no equity cushion to refinance or sell—leading to over 4 million US foreclosures from 2007 to 2011.",
					takeaway:
						"Fixed-rate mortgages and a real down payment (ideally 20% to skip [[PMI|pmi]]) keep your monthly payment predictable through any downturn.",
				},
				{
					era: "2022–2025 Lock-In Effect",
					title:
						"Why Fixed-Rate Borrowers at 3% Clung to Their Mortgages at 6.8%",
					summary:
						"Owners who locked 30-year fixed loans near 2.8%–3.5% in 2020–2021 saw rates climb to 6.5%–7% by 2022–2025—doubling interest costs for new buyers on identical homes and showing how fixed-rate debt shields household cash flow for decades.",
					takeaway:
						"A sustainable fixed payment lets time and extra principal work for you no matter where future rates go.",
				},
			],
			scenario: {
				prompt:
					"You're financing a $375,000 home at 6.5%. Test down payment, term length, and extra principal:",
				primerChoiceId: "thirty-20down",
				choices: [
					{
						id: "thirty-5down",
						label: "30-Yr Fixed · 5% Down (Thin Equity + PMI)",
						summary:
							"Lowest upfront cash ($18,750 down), highest interest, PMI & dip vulnerability.",
						defaults: {
							price: 375_000,
							downPct: 5,
							ratePct: 6.5,
							termYears: 30,
							extraMonthly: 0,
						},
					},
					{
						id: "thirty-20down",
						label: "30-Yr Fixed · 20% Down (Zero PMI + $250 Extra/Mo)",
						summary: "Eliminates PMI and cuts ~6.5 years off the mortgage.",
						defaults: {
							price: 375_000,
							downPct: 20,
							ratePct: 6.5,
							termYears: 30,
							extraMonthly: 250,
						},
					},
					{
						id: "fifteen-20down",
						label: "15-Yr Fixed · 20% Down (~5.9% Rate)",
						summary:
							"Higher monthly P&I, less than half the lifetime interest.",
						defaults: {
							price: 375_000,
							downPct: 20,
							ratePct: 5.9,
							termYears: 15,
							extraMonthly: 0,
						},
					},
				],
				controls: [
					{
						id: "price",
						kind: "range",
						label: "Home Purchase Price",
						min: 200_000,
						max: 750_000,
						step: 25_000,
						unit: "$",
					},
					{
						id: "downPct",
						kind: "range",
						label: "Down Payment %",
						min: 3,
						max: 30,
						inputMax: 100,
						step: 1,
						unit: "%",
					},
					{
						id: "ratePct",
						kind: "range",
						label: "Mortgage APR",
						min: 4.5,
						max: 8.5,
						step: 0.1,
						unit: "%",
					},
					{
						id: "termYears",
						kind: "range",
						label: "Loan Term",
						min: 15,
						max: 30,
						step: 5,
						unit: "yrs",
					},
					{
						id: "extraMonthly",
						kind: "range",
						label: "Extra Principal / Month",
						min: 0,
						max: 1_000,
						step: 50,
						unit: "$",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const price = getNumInput(
						inputs,
						"price",
						375_000,
						200_000,
						MAX_RANGE_DOLLARS,
					);
					const downPct = getNumInput(inputs, "downPct", 20, 3, 100);
					const rate =
						getNumInput(inputs, "ratePct", 6.5, 4.5, MAX_RANGE_PCT) / 100;
					const termYears = getNumInput(
						inputs,
						"termYears",
						30,
						15,
						MAX_RANGE_YEARS,
						true,
					);
					const extra = getNumInput(
						inputs,
						"extraMonthly",
						0,
						0,
						MAX_RANGE_DOLLARS,
					);

					const loanAmt = price * (1 - downPct / 100);
					const userLoan = calcAmortizedLoan({
						principal: loanAmt,
						annualRate: rate,
						months: termYears * 12,
						extraMonthly: extra,
					});
					const base30 = calcAmortizedLoan({
						principal: price * 0.95,
						annualRate: 0.065,
						months: 360,
					});
					const hasPmi = downPct < 20;
					const estMonthlyPmi = hasPmi ? (loanAmt * 0.006) / 12 : 0;

					const lastLoanPt = userLoan.series[userLoan.series.length - 1];
					const yearlyPts = userLoan.series.filter((p) => p.year > 0);
					const sampleIdx =
						yearlyPts.length <= 6
							? yearlyPts.map((_, i) => i)
							: Array.from(
									new Set(
										[0, 0.2, 0.4, 0.6, 0.8, 1].map((f) =>
											Math.round(f * (yearlyPts.length - 1)),
										),
									),
								);
					const sampledYears =
						yearlyPts.length === 0
							? userLoan.series
							: sampleIdx
									.map((i) => yearlyPts[i])
									.filter((p): p is NonNullable<typeof p> => Boolean(p));

					return {
						verdictTitle: `${fmtUSD(userLoan.monthlyPayment + estMonthlyPmi)}/mo P&I${hasPmi ? " + PMI" : ""} · ${fmtUSD(userLoan.totalInterest)} total interest`,
						verdictBody:
							loanAmt <= 0
								? "Paying 100% cash eliminates the mortgage, PMI, and lifetime loan interest."
								: extra > 0
									? `Adding ${fmtUSD(extra)}/mo extra principal pays off your loan in ${(userLoan.payoffMonths / 12).toFixed(1)} years instead of ${termYears}, slashing lifetime interest.`
									: hasPmi
										? `With ${downPct}% down (under 20%), PMI adds ~${fmtUSD(estMonthlyPmi)}/mo on top of principal & interest until equity reaches 22%.`
										: "Putting 20%+ down eliminates PMI right away, keeping every dollar going toward equity and interest.",
						verdictTone:
							!hasPmi && userLoan.totalInterest < base30.totalInterest * 0.8
								? "good"
								: hasPmi
									? "warn"
									: "caution",
						metrics: [
							{
								label: "Monthly P&I Payment",
								value: fmtUSD(userLoan.monthlyPayment),
								hint: hasPmi ? `+ ~${fmtUSD(estMonthlyPmi)}/mo PMI` : "$0 PMI",
							},
							{
								label: "Payoff Horizon",
								value: `${(userLoan.payoffMonths / 12).toFixed(1)} yrs`,
								hint: `${userLoan.payoffMonths} months`,
							},
							{
								label: "Total Lifetime Interest",
								value: fmtUSD(userLoan.totalInterest),
								hint: `On ${fmtUSD(loanAmt)} borrowed`,
							},
						],
						comparisonColumns: ["Your Mortgage", "30-Yr 5% Down"],
						comparison: [
							{
								label: "Down Payment Cash",
								primaryValue: fmtUSD(price * (downPct / 100)),
								secondaryValue: fmtUSD(price * 0.05),
							},
							{
								label: "Total Interest vs 30yr 5% Down",
								primaryValue: fmtUSD(userLoan.totalInterest),
								secondaryValue: fmtUSD(base30.totalInterest),
							},
							{
								label: "Interest Saved",
								primaryValue: fmtUSD(
									Math.max(0, base30.totalInterest - userLoan.totalInterest),
								),
								secondaryValue: "$0",
								highlight: true,
							},
						],
						chartLabel: "Remaining Loan Balance",
						chart: {
							kind: "line",
							title: "Remaining Loan Balance Over Time",
							xLabel: "Years",
							yFormat: "$",
							highlightSpread: true,
							annotations:
								loanAmt > 0 &&
								extra > 0 &&
								lastLoanPt &&
								userLoan.payoffMonths < termYears * 12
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
								{
									name: "Your Mortgage",
									color: "#0f766e",
									points: userLoan.series.map((p) => ({
										x: p.year,
										y: Math.round(p.remainingBalance),
									})),
								},
								{
									name: "Baseline 30-Yr (5% Down)",
									color: "#d97706",
									points: base30.series.map((p) => ({
										x: p.year,
										y: Math.round(p.remainingBalance),
									})),
								},
							],
						},
						alternateChart: {
							label: "Yearly Principal vs. Interest Split",
							chart: {
								kind: "bar",
								title: "Annual Mortgage Payment Split Across Key Years",
								subtitle:
									"Early years pay mostly interest; later years build principal rapidly",
								unit: "$",
								stacked: true,
								items: sampledYears.map((pt) => ({
									label: `Yr ${pt.year}`,
									values: [
										{
											name: "Principal Paid",
											value: Math.round(pt.principalPaidYear),
											color: "#0f766e",
										},
										{
											name: "Interest Paid",
											value: Math.round(pt.interestPaidYear),
											color: "#d97706",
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
					question:
						"How do homebuyers normally avoid paying Private Mortgage Insurance (PMI)?",
					options: [
						"By choosing a 30-year term instead of 15-year",
						"By making at least a 20% down payment (or reaching ~20–22% equity)",
						"By escrowing property taxes",
						"By paying extra homeowners insurance",
					],
					correctIndex: 1,
					explanation:
						"Lenders require PMI when your down payment is below 20% because a smaller equity cushion increases default risk.",
				},
			],
		},
		{
			slug: "property-tax",
			number: 23,
			stageId: "stage-5",
			title: "Property Taxes & Hidden Home Costs",
			subtitle:
				"Why a paid-off house still costs hundreds a month—and why location changes PITI wildly.",
			readMinutes: 3,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Property tax is an annual city or county tax based on your home's value. Together with homeowners insurance and repairs, it makes up the ongoing cost of owning beyond the loan itself.",
						"A house payment is never just the mortgage—and taxes, insurance, and upkeep continue even after the loan reaches $0. Pricing the full monthly total keeps you from buying too much house.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"Mortgage ads quoting only Principal & Interest hide up to half your real housing bill. Most owners pay [[PITI|piti]] (Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance) through a monthly [[Escrow Account|escrow]], plus ~1%/yr for repairs and PMI if under 20% down.",
						"Property taxes fund local schools, fire services, and roads, and vary widely by state (Tax Foundation effective averages). A $400,000 home owes ~$2,800/yr in California (0.70% existing-owner avg; new Prop 13 buyers pay ~1.1%–1.25%), ~$5,600/yr in Texas (1.40%), and ~$7,520/yr in New Jersey (1.88%)—every year, even after payoff.",
					],
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"States with 0% income tax (like Texas) often charge higher local property taxes. Always compare the combined bill.",
						"Expect monthly escrow payments to climb as home assessments and homeowners insurance premiums rise.",
						"Save ~1% of your home's value each year for roofs, HVAC, water heaters, and appliances.",
					],
				},
			],
			mistakes: [
				{
					stakes: "Year-Two Escrow Shock",
					mistake:
						"Budgeting from the seller's old tax bill instead of the post-sale reassessed value.",
					instead:
						"Post-sale reassessments—especially on new builds taxed initially as bare land—spike [[Property Tax|property-tax]] and cause [[Escrow|escrow]] shortages. Estimate taxes off your purchase price.",
				},
				{
					stakes: "Missed Tax Exemption",
					mistake:
						"Forgetting to file your county homestead exemption—or missing rising HOA dues.",
					instead:
						"File your homestead exemption right after moving in to trim annual taxes, and read two years of HOA minutes for deferred maintenance.",
				},
			],
			myths: [
				{
					myth: "Once my mortgage is paid off, living in my house is basically free.",
					reality:
						"Even with $0 mortgage left, [[Property Tax|property-tax]], insurance, and maintenance on a $400,000 home still cost $550–$1,200+/month depending on your county.",
				},
				{
					myth: "With a fixed-rate mortgage, my total monthly escrow bill never changes.",
					reality:
						"Only Principal & Interest stay fixed. When [[Property Tax|property-tax]] assessments or insurance [[premiums|insurance-premium]] rise, your [[Escrow Account|escrow]] bill rises too.",
				},
				{
					myth: "Moving to a 0%-income-tax state always lowers my total tax bill as a homeowner.",
					reality:
						"Several 0%-income-tax states (like Texas) charge 1.4%–1.9%+ in property tax, so a $400k home can cost ~$2,800+/year more in property tax than California's statewide effective average.",
				},
			],
			faqs: [
				{
					question: "What does PITI stand for on a mortgage quote?",
					answer:
						"Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance. Add PMI if under 20% down, plus ~1%/yr you set aside for repairs.",
				},
				{
					question:
						"Why did my monthly mortgage bill jump in year 2 if my rate is fixed?",
					answer:
						"A post-sale property tax reassessment or insurance hike often creates an [[Escrow Account|escrow]] shortage, raising next year's monthly collection.",
				},
				{
					question: "How much should a homeowner keep for surprise repairs?",
					answer:
						"Set aside ~1% of home value per year ($4,000/yr or ~$333/mo on a $400k home) in an HYSA for big irregular fixes like roofs, HVAC, and appliances.",
				},
			],
			stories: [
				{
					era: "2021–2025 Sunbelt Escrow Shocks",
					title:
						"Why Fixed-Rate Buyers Still Saw $300–$600+/Mo Mortgage Bill Jumps",
					summary:
						"Fixed-rate buyers moving into Texas, Florida, and Colorado in 2021–2023 were blindsided a year later when county [[Property Tax|property-tax]] reassessments and surging home insurance hit together—causing [[Escrow Account|escrow]] shortages that added $350–$600/month.",
					takeaway:
						"Never stretch to your pre-approval limit on Principal & Interest. Leave room for rising taxes, insurance, and 1% upkeep.",
				},
			],
			scenario: {
				prompt:
					"Compare the full monthly PITI + maintenance bill on a $400,000 home across states:",
				choices: [
					{
						id: "ca-prop",
						label: `${defaultProp.name} Property Tax`,
						summary: `${fmtUSD((400_000 * defaultProp.rate) / 12)}/mo property tax on a $400k home.`,
						defaults: {
							homePrice: 400_000,
							stateKey: defaultState,
							ratePct: 6.5,
							downPct: 20,
						},
					},
					{
						id: "tx-high",
						label: `${propContrast.name} Property Tax`,
						summary: `${fmtUSD((400_000 * propContrast.rate) / 12)}/mo local property tax on a $400k home.`,
						defaults: {
							homePrice: 400_000,
							stateKey: propContrastKey,
							ratePct: 6.5,
							downPct: 20,
						},
					},
					{
						id: "nj-highest",
						label: "New Jersey (1.88%) Property Tax",
						summary:
							"$627/mo in property taxes forever—roughly 1/5 of monthly housing cost.",
						defaults: {
							homePrice: 400_000,
							stateKey: "nj",
							ratePct: 6.5,
							downPct: 20,
						},
					},
				],
				controls: [
					{
						id: "homePrice",
						kind: "range",
						label: "Assessed Home Value",
						min: 200_000,
						max: 800_000,
						step: 25_000,
						unit: "$",
					},
					{
						id: "stateKey",
						kind: "select",
						label: "Property Tax Region",
						options: getPropertyTaxSelectOptions(),
					},
					{
						id: "ratePct",
						kind: "range",
						label: "Mortgage Rate",
						min: 4.5,
						max: 8.5,
						step: 0.25,
						unit: "%",
					},
					{
						id: "downPct",
						kind: "range",
						label: "Down Payment %",
						min: 5,
						max: 30,
						inputMax: 100,
						step: 5,
						unit: "%",
					},
				],
				evaluate: (_choiceId, inputs) => {
					const price = getNumInput(
						inputs,
						"homePrice",
						400_000,
						200_000,
						MAX_RANGE_DOLLARS,
					);
					const stateKey = getStrInput(inputs, "stateKey", defaultState);
					const taxProfile = getPropertyTaxProfile(stateKey);
					const benchmarkKey = stateKey === "nj" ? "ca" : "nj";
					const benchmarkProfile = getPropertyTaxProfile(benchmarkKey);
					const rate =
						getNumInput(inputs, "ratePct", 6.5, 4.5, MAX_RANGE_PCT) / 100;
					const downPct = getNumInput(inputs, "downPct", 20, 5, 100);

					const loanPrincipal = price * (1 - downPct / 100);
					const loan = calcAmortizedLoan({
						principal: loanPrincipal,
						annualRate: rate,
						months: 360,
					});
					const monthlyPmi = downPct < 20 ? (loanPrincipal * 0.006) / 12 : 0;
					const monthlyPropTax = (price * taxProfile.rate) / 12;
					const monthlyInsurance = (price * 0.0045) / 12;
					const monthlyMaint = (price * 0.01) / 12;
					const totalMonthly =
						loan.monthlyPayment +
						monthlyPmi +
						monthlyPropTax +
						monthlyInsurance +
						monthlyMaint;
					const benchmarkTax = (price * benchmarkProfile.rate) / 12;

					return {
						verdictTitle: `${fmtUSD(totalMonthly)}/mo true cost (${fmtUSD(monthlyPropTax)}/mo property tax${monthlyPmi > 0 ? ` + ${fmtUSD(monthlyPmi)}/mo PMI` : ""})`,
						verdictBody: `In ${taxProfile.name}, escrow adds ${fmtUSD(monthlyPropTax + monthlyInsurance)}/mo on top of ${fmtUSD(loan.monthlyPayment)}/mo P&I${monthlyPmi > 0 ? ` (plus ${fmtUSD(monthlyPmi)}/mo PMI for under 20% down)` : ""}, plus ~${fmtUSD(monthlyMaint)}/mo for roof, HVAC, and plumbing upkeep.`,
						verdictTone:
							monthlyPmi > 0 || taxProfile.rate > 0.017
								? "warn"
								: taxProfile.rate <= 0.01
									? "good"
									: "caution",
						metrics: [
							{
								label: "Total Monthly Ownership",
								value: fmtUSD(totalMonthly),
								hint:
									monthlyPmi > 0
										? "PITI + PMI + 1% upkeep"
										: "PITI + 1% upkeep",
							},
							{
								label: "Monthly Property Tax",
								value: fmtUSD(monthlyPropTax),
								hint: `${fmtUSD(monthlyPropTax * 12)}/yr (${fmtPct(taxProfile.rate, 2)})`,
							},
							{
								label: "Post-Payoff Monthly Bill",
								value: fmtUSD(monthlyPropTax + monthlyInsurance + monthlyMaint),
								hint: "Continues after $0 mortgage",
							},
						],
						comparisonColumns: [
							`${taxProfile.name} / Escrow`,
							`${benchmarkProfile.name} / P&I`,
						],
						comparison: [
							{
								label: "Annual Property Tax",
								primaryValue: fmtUSD(monthlyPropTax * 12),
								secondaryValue: fmtUSD(benchmarkTax * 12),
							},
							{
								label: "10-Yr Property Tax Paid",
								primaryValue: fmtUSD(monthlyPropTax * 120),
								secondaryValue: fmtUSD(benchmarkTax * 120),
							},
							{
								label: `Escrow + Upkeep${monthlyPmi > 0 ? " + PMI" : ""} vs P&I`,
								primaryValue: fmtUSD(
									monthlyPmi + monthlyPropTax + monthlyInsurance + monthlyMaint,
								),
								secondaryValue: fmtUSD(loan.monthlyPayment),
								highlight: true,
							},
						],
						chart: {
							kind: "breakdown",
							title:
								"Monthly Homeownership Cost Breakdown (PITI + Maintenance)",
							totalLabel: fmtUSD(totalMonthly),
							unit: "$",
							items: [
								{
									label: "Mortgage P&I",
									value: Math.round(loan.monthlyPayment),
									color: "#0f766e",
								},
								{
									label: "Property Tax (Escrow)",
									value: Math.round(monthlyPropTax),
									color: "#d97706",
								},
								{
									label: "Home Insurance (Escrow)",
									value: Math.round(monthlyInsurance),
									color: "#0284c7",
								},
								{
									label: "1% Annual Upkeep Reserve",
									value: Math.round(monthlyMaint),
									color: "#64748b",
								},
								...(monthlyPmi > 0
									? [
											{
												label: "PMI (Under 20% Down)",
												value: Math.round(monthlyPmi),
												color: "#dc2626",
											},
										]
									: []),
							],
						},
					};
				},
			},
			quickCheck: [
				{
					question:
						"What does a mortgage lender's escrow account typically pay on your behalf?",
					options: [
						"Groceries and electricity",
						"Annual property taxes and homeowners insurance",
						"Roof replacement repairs",
						"Home furnishings",
					],
					correctIndex: 1,
					explanation:
						"Escrow collects 1/12th of estimated annual property taxes and insurance each month so those large bills are paid on time.",
				},
			],
		},
		{
			slug: "having-kids-childcare-529",
			number: 24,
			stageId: "stage-5",
			title: "Having Kids: Childcare vs. One-Income, Tax Credits & 529s",
			subtitle: `Run the honest dual-income vs. daycare math—plus ${year} DCFSA, CTC, and tax-free 529 compounding.`,
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Having a child brings major costs—especially full-time daycare—alongside family tax breaks and 529 plans, which grow education savings tax-free.",
						"Comparing daycare to a second paycheck is trickier than it looks once taxes, 401(k) matches, and future raises enter the math. Running the full numbers takes guesswork out of childcare and college planning.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Weighing $18,000–$30,000/yr daycare against leaving a job involves two opposing forces. On a joint return, Partner B's pay stacks on top of Partner A's, getting hit right away at your top federal and state bracket plus 7.65% FICA. Yet staying employed unlocks the ${year} [[Dependent Care FSA (DCFSA)|dependent-care-fsa]] (${dcfsa} pre-tax), keeps employer 401(k) matches, and protects 5-year career raises—while the ${year} [[Child Tax Credit (CTC)|child-tax-credit]] cuts up to ${ctc} off your tax bill.`,
						"For education, a [[529 Education Savings Plan|529-plan]] gives you 18 years of tax-free compounding. Starting in 2026, 529s also cover trade and credentialing programs plus up to $20,000/yr in K–12 costs, and up to $35,000 of unused funds can roll into the child's Roth IRA after 15 years (subject to annual IRA limits and earned income).",
					],
					analogy: {
						title: "Stacking a Second Paycheck Into the Top Tax Bucket",
						body: "Under [[Married Filing Jointly|mfj]], Partner A's salary fills the lower tax buckets first, so Partner B's pay pours straight into your top bracket—making Year-1 daycare look like it eats the whole check. Stepping out, though, also steps off a multi-year escalator of raises, 401(k) matches, and [[Dependent Care FSA|dependent-care-fsa]] tax breaks that outlast daycare.",
					},
				},
				{
					heading: "Key Takeaways",
					body: [],
					bullets: [
						"Judge childcare over a 5-year horizon (including 401(k) matches and missed raises), not just Year-1 cash flow.",
						"Never sacrifice your own retirement or emergency fund for a 529. Students can borrow for college; retirees cannot.",
						`Use a ${year} ${dcfsa} DCFSA whenever both spouses work and an employer offers one.`,
					],
				},
			],
			mistakes: [
				{
					stakes: "30-Day Cutoff & Forfeiture",
					mistake:
						"Missing the 30-day birth window for health insurance—or leaving unspent DCFSA money at year-end.",
					instead:
						"Call HR right after birth to add your newborn within 30 days, and elect only [[Dependent Care FSA|dependent-care-fsa]] dollars you are certain to spend that year.",
				},
				{
					stakes: "Unprotected Family",
					mistake:
						"Putting off term life insurance and wills—or naming a minor directly on a 401(k).",
					instead:
						"Get level-term life insurance once a child depends on your pay, write guardianship wills, and name a trust or UTMA custodian instead of a minor directly.",
				},
			],
			myths: [
				{
					myth: "If a second after-tax paycheck equals the daycare bill, staying home breaks even financially.",
					reality:
						"Daycare ends in ~4–5 years when kindergarten starts, while pausing work gives up employer 401(k) matches, Social Security credits, and years of raises.",
				},
				{
					myth: "529 money is lost or heavily penalized if your child gets a scholarship or skips college.",
					reality:
						"Scholarships waive the 10% penalty (you owe tax only on gains). You can also switch beneficiaries to another family member, or roll up to $35,000 lifetime into the child's Roth IRA after 15 years.",
				},
				{
					myth: "There is no tax break for paying daycare as working parents.",
					reality: `In ${year}, a [[Dependent Care FSA|dependent-care-fsa]] lets working couples pay up to ${dcfsa} of daycare pre-tax, skipping federal income tax and 7.65% FICA right away.`,
				},
			],
			stories: [
				{
					era: `2023–${year} Childcare Cost Squeeze`,
					title:
						"When Metro Daycare Rivaled In-State Tuition—and 2026 Raised the DCFSA Cap to $7,500",
					summary: `Across major US cities in 2023–2025, infant care routinely topped $18,000–$28,000/yr—more than public college tuition. Starting in 2026, Congress raised the [[Dependent Care FSA|dependent-care-fsa]] cap from $5,000 to $7,500 and boosted the [[Child Tax Credit|child-tax-credit]] (${ctc} in ${year}) to help working parents offset early-years costs.`,
					takeaway: `Measure daycare against 5-year career growth, claim the full ${dcfsa} DCFSA and ${ctc} CTC, and automate modest 529 gifts early.`,
				},
			],
			faqs: [
				{
					question: `Can we claim both the ${dcfsa} Dependent Care FSA and the Child Tax Credit?`,
					answer: `Yes. The ${ctc} [[Child Tax Credit|child-tax-credit]] depends on having a qualifying child under 17 and household [[AGI|agi]], while the ${dcfsa} [[Dependent Care FSA|dependent-care-fsa]] offsets work-related childcare. You just cannot double-dip the same ${dcfsa} for the separate Child and Dependent Care Credit.`,
				},
				{
					question:
						"How does the 529-to-Roth IRA rollover work for leftover funds?",
					answer: `Once a [[529 Plan|529-plan]] has been open 15+ years, you can roll up to $35,000 lifetime into the beneficiary's Roth IRA—subject to their earned income, annual IRA caps (${iraCap} in ${year}), and excluding contributions from the last 5 years.`,
				},
				{
					question:
						"Should new parents fund a 529 before their own 401(k) match or emergency fund?",
					answer:
						"No. Lock down your 3–6 month HYSA and workplace 401(k) match first, then send $100–$300/month (plus family gifts) into a low-cost target-enrollment 529.",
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
						defaults: {
							partnerAIncome: 115_000,
							partnerBIncome: 75_000,
							annualChildcare: 18_000,
							monthly529: 250,
							state: defaultState,
						},
					},
					{
						id: "high-cost-care",
						label: "High-Cost Metro Daycare ($28k/yr)",
						summary:
							"Shows when Year-1 cash feels tight while 5-yr career equity still wins.",
						defaults: {
							partnerAIncome: 130_000,
							partnerBIncome: 55_000,
							annualChildcare: 28_000,
							monthly529: 250,
							state: defaultState,
						},
					},
					{
						id: "high-earner-529",
						label: "Higher-Income Couple + $500/mo 529",
						summary:
							"$220k + $110k incomes building a ~$226k tax-free 529 fund.",
						defaults: {
							partnerAIncome: 220_000,
							partnerBIncome: 110_000,
							annualChildcare: 24_000,
							monthly529: 500,
							state: defaultState,
						},
					},
				],
				controls: [
					{
						id: "partnerAIncome",
						kind: "range",
						label: "Partner A Gross Salary",
						min: 40_000,
						max: 350_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "partnerBIncome",
						kind: "range",
						label: "Partner B Gross Salary",
						min: 25_000,
						max: 250_000,
						step: 5_000,
						unit: "$",
					},
					{
						id: "annualChildcare",
						kind: "range",
						label: "Annual Childcare Cost",
						min: 6_000,
						max: 36_000,
						step: 1_000,
						unit: "$",
					},
					{
						id: "monthly529",
						kind: "range",
						label: "Monthly 529 College Saving",
						min: 0,
						max: 1_000,
						step: 50,
						unit: "$",
					},
					{
						id: "state",
						kind: "select",
						label: "Tax State",
						options: stateOptions,
					},
				],
				evaluate: (_choiceId, inputs) => {
					const partnerAIncome = getNumInput(
						inputs,
						"partnerAIncome",
						115_000,
						40_000,
						MAX_RANGE_DOLLARS,
					);
					const partnerBIncome = getNumInput(
						inputs,
						"partnerBIncome",
						75_000,
						25_000,
						MAX_RANGE_DOLLARS,
					);
					const annualChildcare = getNumInput(
						inputs,
						"annualChildcare",
						18_000,
						6_000,
						MAX_RANGE_DOLLARS,
					);
					const monthly529 = getNumInput(
						inputs,
						"monthly529",
						250,
						0,
						MAX_RANGE_DOLLARS,
					);
					const stateId = getStateInput(inputs, defaultState);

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
								? `Working adds ${fmtSignedUSD(Math.max(0, sim.year1NetCashFromWorking))}/yr cash after care (${fmtSignedUSD(sim.fiveYearWorkingNet, true)} over 5 yrs)`
								: sim.fiveYearWorkingNet >= 0
									? `Year-1 net cash is ${fmtSignedUSD(sim.year1NetCashFromWorking)}/yr, yet 5-yr career + 401(k) reaches ${fmtSignedUSD(sim.fiveYearWorkingNet, true)}`
									: `Year-1 net cash is ${fmtSignedUSD(sim.year1NetCashFromWorking)}/yr and 5-yr net stays ${fmtSignedUSD(sim.fiveYearWorkingNet, true)}`,
						verdictBody: `On an MFJ return, Partner B's ${fmtUSD(partnerBIncome)} faces ${fmtPct(sim.effectiveMarginalRateOnB)} incremental tax (${fmtUSD(sim.incrementalTaxOnB)}). Running ${fmtUSD(sim.dcfsaUsed)} through a ${year} DCFSA${stateId === "ca" && sim.dcfsaUsed > b.familyTax.caDcfsaLimit ? ` (CA state tax cap stays ${caDcfsa})` : ""} saves ${fmtUSD(sim.dcfsaTaxSaved)} in fed/state/FICA tax, while ${fmtUSD(monthly529)}/mo in a 529 reaches ${fmtCompact(sim.final529Balance)} by age 18 (${fmtUSD(sim.taxFree529Advantage)} ahead of taxable).`,
						verdictTone:
							sim.year1NetCashFromWorking >= 10_000
								? "good"
								: sim.fiveYearWorkingNet >= 0
									? "caution"
									: "warn",
						metrics: [
							{
								label: "Year-1 Cash Net (2nd Income)",
								value: fmtSignedUSD(sim.year1NetCashFromWorking),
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
							title:
								"What Partner B's Income Truly Nets in Year 1 (After Taxes & Daycare)",
							unit: "$",
							steps: [
								{
									label: "Partner B Gross",
									value: Math.round(partnerBIncome),
									isTotal: true,
									color: "#0284c7",
								},
								{
									label: "Incremental Tax",
									value: -Math.round(sim.incrementalTaxOnB),
									color: "#d97706",
								},
								{
									label: "Annual Childcare",
									value: -Math.round(sim.annualChildcare),
									color: "#dc2626",
								},
								{
									label: `${year} DCFSA + CTC`,
									value: Math.round(taxOffsetTotal),
									color: taxOffsetTotal >= 0 ? "#10b981" : "#dc2626",
								},
								{
									label: "Year-1 Net Cash",
									value: Math.round(sim.year1NetCashFromWorking),
									isTotal: true,
									color:
										sim.year1NetCashFromWorking >= 0 ? "#0f766e" : "#dc2626",
								},
							],
						},
						alternateChart: {
							label: "18-Yr 529 Growth",
							chart: {
								kind: "area",
								title:
									"18-Year 529 College Plan: Contributions vs. Tax-Free Compounding (7.5%)",
								xLabel: "Years",
								yFormat: "$",
								series: [
									{
										name: "Cash Contributed",
										color: "#64748b",
										points: sim.series529.map((p) => ({
											x: p.year,
											y: Math.round(p.contributed),
										})),
									},
									{
										name: "Tax-Free 529 Growth",
										color: "#0f766e",
										points: sim.series529.map((p) => ({
											x: p.year,
											y: Math.max(0, Math.round(p.taxFreeGrowth)),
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
	];
}
