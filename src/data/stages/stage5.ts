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
				"When filing jointly delivers a multi-thousand-dollar tax bonus—and why proportional bill splitting beats 50/50 when incomes differ.",
			readMinutes: 4,
			sections: [
				{
					heading: "What & Why",
					body: [
						"Long before a wedding, dating seriously or moving in together means aligning on existing debts, spending habits, and how to split rent, groceries, and savings fairly. Getting married then adds one combined tax return—called Married Filing Jointly—which pools both incomes and uses wider tax brackets.",
						"Talking through money early matters because hidden debt and mismatched expectations are top sources of relationship stress, and marriage can change your tax bill by thousands of dollars. A clear, fair plan for shared expenses and taxes keeps both partners secure and on the same page.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`Filing [[Married Filing Jointly (MFJ)|mfj]] in ${year} doubles the standard deduction from ${singleStd} to ${mfjStd} and doubles federal brackets up through the 32% bracket (${mfj32Cap} taxable). That creates a sizable [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]]: when one spouse earns far more than the other, their combined income drops into wider joint brackets and saves thousands.`,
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
						`Middle-income equal earners are largely tax-neutral under ${year} MFJ brackets; federal marriage penalties hit via the compressed 37% bracket (above ${mfj35Cap} taxable), the 0.9% Additional Medicare Tax ($250k MFJ vs. $200k × 2 Single), NIIT, and the non-doubled ${saltCap} SALT cap${year === 2027 ? " (plus CO Amendment 87 un-doubled brackets above $500k)" : ""}.`,
						"If either spouse has student loans on [[Income-Driven Repayment (IDR)|idr]], compare Married Filing Separately before defaulting to MFJ—joint [[AGI|agi]] raises IDR payments.",
						"Many couples combine both peace of mind and autonomy with a 'Yours / Mine / Ours' system: one shared account funded proportionally for bills, plus personal discretionary accounts.",
					],
				},
			],
			mistakes: [
				{
					stakes: "April Tax Shock",
					mistake:
						'Switching both spouses\' W-4s to "Married Filing Jointly" without checking Step 2 ("Multiple Jobs").',
					instead:
						"Omitting Step 2 on [[Form W-4|w4]] tells each payroll system your spouse earns $0—keep both set to Single/MFJ-with-Step-2 or run the IRS Withholding Estimator.",
				},
				{
					stakes: "Pro-Rata Tax Bill",
					mistake:
						"Attempting a Backdoor Roth IRA while holding pre-tax Traditional or Rollover IRA balances.",
					instead:
						"Roll pre-tax IRAs into a workplace 401(k) before using a [[Backdoor Roth IRA|backdoor-roth]], and use your 30-day wedding window to compare both employers' health plans.",
				},
			],
			myths: [
				{
					myth: "Getting married automatically triggers a 'marriage tax penalty' for most dual-income couples.",
					reality: `In ${year}, [[MFJ|mfj]] brackets are an exact 2x multiple of Single brackets all the way through ${mfj32Cap} taxable income—most couples experience zero penalty or a big tax bonus.`,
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
					answer: `A [[Marriage Tax Bonus vs. Penalty|marriage-penalty-bonus]] hits high dual earners through four traps: the 37% bracket (starting at ${mfj35Cap} MFJ vs. ${single35Cap} each), the 0.9% Additional Medicare Tax ($250k MFJ vs. $400k combined Single), the 3.8% NIIT ($250k MFJ), and the non-doubled ${saltCap} SALT cap (through 2029).`,
				},
				{
					question:
						"How does an income-proportional bill split actually work each month?",
					answer:
						"Add both gross (or net) incomes together—if Partner A earns 75% of the household total and Partner B earns 25%, Partner A covers 75% of shared bills and Partner B covers 25%.",
				},
				{
					question:
						"Does marriage affect Roth IRA income phaseouts or student loan repayment?",
					answer:
						"Yes—joint income can push high earners over Roth IRA limits (requiring [[Backdoor Roth|backdoor-roth]]) or raise [[IDR|idr]] student loan payments, which is worth checking before choosing MFJ vs. MFS.",
				},
			],
			stories: [
				{
					era: `2018–${year} Joint Bracket Alignment`,
					title:
						"Why Most Couples Save Money on Taxes—Even When Household Splits Feel Tight",
					summary: `Before 2018, dual-earner couples often hit federal 'marriage penalties' right inside middle-class brackets. Today, [[MFJ|mfj]] doubles single brackets up to ${mfj32Cap} taxable, creating widespread tax bonuses—yet relationship surveys still show money fights spike when unequal-income couples split rent 50/50 instead of proportionally.`,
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
										: "Exact 2x brackets",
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
						body: 'Renters pay a landlord to rent shelter, while buyers "rent" money from the bank (interest), pay property taxes, and fund upkeep—so both paths carry unrecoverable monthly costs. Buying also puts an 8%–9% round-trip [[Closing Costs|closing-costs]] tollbooth at the entrance and exit, which is why moving within 3–5 years rarely gives [[Home Equity|equity]] enough time to clear the toll.',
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
					mistake:
						"Draining your entire emergency fund just to hit the down payment and closing costs.",
					instead:
						"Budget 2%–5% for [[Closing Costs|closing-costs]] and moving while keeping 3–6 months of cash intact so a year-one furnace repair doesn't hit a credit card.",
				},
				{
					stakes: "$15k–$40k Surprises",
					mistake:
						"Waiving an independent inspection or skipping HOA reserve reviews in a bidding war.",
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
					question:
						"How long should I plan to stay before buying makes financial sense?",
					answer:
						"In most US metros, buying typically needs 5–8+ years to overcome upfront and selling [[Closing Costs|closing-costs]] unless price-to-rent ratios are unusually low—so factor in partner career stability and future family space needs before buying.",
				},
				{
					question:
						"What makes renting + investing actually work in real life?",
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
					title:
						"Case-Shiller Dropped 27.4%—Wiping Out Short-Stay, Low-Equity Buyers",
					summary:
						"Between Q1 2006 and Q1 2012, US home prices fell roughly 27.4% nationally on the S&P CoreLogic Case-Shiller index—and tumbled 50%+ in fast-growing metros like Las Vegas, Phoenix, and Miami. Families who bought with 3%–5% down expecting to upgrade after 3–4 years ended up deeply underwater with negative [[Home Equity|equity]], unable to cover 6% selling [[Closing Costs|closing-costs]] without bringing tens of thousands in cash to close.",
					takeaway:
						"Only buy when your horizon is 5–7+ years and your cash reserves survive flat or falling prices without forcing a distressed sale.",
				},
			],
			scenario: {
				prompt:
					"Compare net wealth at the end of your stay: buying a $400,000 home vs. renting and investing—including a 2008-style market stress test:",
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
						"Keep an adequate emergency fund before locking extra cash into home equity, and stress-test payments on one paycheck in case one parent pauses work for childcare later.",
					],
				},
			],
			mistakes: [
				{
					stakes: "0.25%–0.50% Rate Gap",
					mistake:
						"Accepting the first lender's quote—or paying upfront points without checking break-even time.",
					instead:
						"Compare 3–4 Loan Estimates inside a 14–45 day shopping window (one credit pull) and calculate points break-even in case you move or refinance early.",
				},
				{
					stakes: "Extra PMI & Loan Delays",
					mistake:
						"Assuming PMI drops automatically at 20% equity—or opening new debt before closing.",
					instead:
						"Request [[PMI|pmi]] removal in writing at 80% LTV (auto-cancellation waits until 78%), and avoid new car loans or job changes during underwriting.",
				},
			],
			myths: [
				{
					myth: "On a 30-year mortgage, each monthly payment pays down an equal 1/360th slice of the loan balance.",
					reality:
						"Thanks to [[Amortization|amortization]], early payments go overwhelmingly to interest. On a $320,000 6.5% loan, year 1 reduces principal by only ~$3,600 while costing ~$20,700 in interest!",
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
					question:
						"How do I get rid of PMI if I originally put less than 20% down?",
					answer:
						"On conventional loans, you can request [[PMI|pmi]] removal once scheduled or appraised equity hits 20%, and lenders must automatically cancel it at 22% of the original purchase price.",
				},
				{
					question:
						"Should I pick a 15-year mortgage or a 30-year mortgage with extra principal payments?",
					answer:
						"A 15-year loan locks in a lower interest rate (~0.5%–0.75% less), while a 30-year loan with optional extra principal gives safety-valve flexibility if income ever dips.",
				},
				{
					question:
						"Should extra money go to mortgage principal or retirement index funds?",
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
					title:
						"Why Fixed-Rate Borrowers at 3% Clung to Their Mortgages at 6.8%",
					summary:
						"Homeowners who locked in 30-year fixed loans around 2.8%–3.5% in 2020–2021 saw rates jump near 6.5%–7% in 2022–2025—doubling monthly interest costs for new buyers on identical houses and illustrating why fixed-rate debt protects household cash flow for decades.",
					takeaway:
						"Locking a sustainable fixed payment lets time and extra principal payments work in your favor regardless of future rate spikes.",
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
								? "Paying 100% cash eliminates the mortgage, PMI, and lifetime loan interest completely."
								: extra > 0
									? `Adding ${fmtUSD(extra)}/mo extra principal pays off your loan in ${(userLoan.payoffMonths / 12).toFixed(1)} years instead of ${termYears}, slashing lifetime interest.`
									: hasPmi
										? `With ${downPct}% down (<20%), PMI adds ~${fmtUSD(estMonthlyPmi)}/mo on top of principal & interest until equity reaches 22%.`
										: `Putting 20%+ down eliminates PMI immediately, keeping every dollar going toward equity and interest.`,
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
						"Property tax is an annual fee charged by your city or county based on what your home is worth. Along with homeowners insurance and routine repairs, it is part of the ongoing cost of owning a house beyond the loan itself.",
						"Budgeting for these costs matters because a house payment is never just the loan—and property taxes, insurance, and upkeep never go away, even after the mortgage is paid off. Knowing the full monthly total keeps you from buying a home that stretches your budget too far.",
					],
				},
				{
					heading: "How It Works",
					body: [
						"PITI plus maintenance is the true cost of owning—mortgage ads quoting only Principal & Interest hide up to half your real housing bill. Most homeowners pay [[PITI|piti]]—Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance—collected monthly into an [[Escrow Account|escrow]]—plus ~1%/yr in ongoing repairs and PMI if putting under 20% down.",
						"Property taxes fund local schools, fire protection, and roads, and vary dramatically by state (Tax Foundation effective averages): a $400,000 home owes ~$2,800/yr in California (0.70% existing-owner avg; new buyers pay ~1.1%–1.25% under Prop 13), ~$5,600/yr in Texas (1.40%), and ~$7,520/yr in New Jersey (1.88%)—every year, even after the mortgage reaches $0.",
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
					mistake:
						"Budgeting around the seller's old tax bill instead of the post-sale reassessed value.",
					instead:
						"Purchase-price reassessments—especially on new builds taxed initially as bare land—spike [[Property Tax|property-tax]] and cause [[Escrow|escrow]] shortages; model taxes off your purchase price.",
				},
				{
					stakes: "Missed Tax Exemption",
					mistake:
						"Forgetting to file your county homestead exemption—or overlooking rising HOA dues.",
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
						"Several 0%-income-tax states (like Texas) collect 1.4%–1.9%+ local property taxes—meaning owning a $400k home can cost ~$2,800+/year more in property tax than California's statewide effective average.",
				},
			],
			faqs: [
				{
					question: "What does PITI stand for on a mortgage quote?",
					answer:
						"Principal, Interest, [[Property Tax|property-tax]], and Homeowners Insurance—plus PMI if you put under 20% down and ~1%/yr in repairs you budget yourself.",
				},
				{
					question:
						"Why did my monthly mortgage payment jump in year 2 if my interest rate is fixed?",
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
					title:
						"Why Fixed-Rate Buyers Still Saw $300–$600+/Mo Mortgage Bill Jumps",
					summary:
						"Buyers moving into Texas, Florida, and Colorado in 2021–2023 on fixed-rate mortgages were stunned a year later when county [[Property Tax|property-tax]] reassessments and surging homeowners insurance premiums hit simultaneously—causing [[Escrow Account|escrow]] shortages that pushed total monthly housing bills up by $350–$600/month.",
					takeaway:
						"Never budget right up to your pre-approval limit on Principal & Interest—leave margin for rising taxes, insurance, and 1% upkeep.",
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
						verdictBody: `In ${taxProfile.name}, escrow adds ${fmtUSD(monthlyPropTax + monthlyInsurance)}/mo on top of ${fmtUSD(loan.monthlyPayment)}/mo P&I${monthlyPmi > 0 ? ` (plus ${fmtUSD(monthlyPmi)}/mo PMI for <20% down)` : ""}—plus ~${fmtUSD(monthlyMaint)}/mo for roof, HVAC, and plumbing upkeep.`,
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
												label: "PMI (<20% Down)",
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
						"Having a child brings major new expenses—especially full-time childcare—alongside helpful tax breaks and 529 plans, which are special investment accounts where money for education grows tax-free.",
						"Looking at the full picture matters because comparing daycare costs to a second paycheck isn't as simple as it looks once taxes, retirement matches, and future career growth are counted. Planning early for both childcare and college takes the guesswork out of big family decisions.",
					],
				},
				{
					heading: "How It Works",
					body: [
						`When new parents weigh paying $18,000–$30,000/yr for daycare against one spouse stepping out of the workforce, comparing gross salary to daycare tuition misses two opposing forces. First, on a joint return, the second paycheck is taxed at the household margin—Partner B's wages stack on top of Partner A's, getting hit immediately at your top federal/state bracket plus 7.65% FICA. Yet working also unlocks the ${year} [[Dependent Care FSA (DCFSA)|dependent-care-fsa]] (${dcfsa} pre-tax limit), preserves employer 401(k) matches, and prevents 5-year salary trajectory losses—while the ${year} [[Child Tax Credit (CTC)|child-tax-credit]] shaves up to ${ctc} directly off your tax bill.`,
						"For future college costs, funding a [[529 Education Savings Plan|529-plan]] early puts 18 years of tax-free compounding on your side. Starting in 2026 under federal law, 529s also cover qualified trade/credentialing programs and up to $20,000/yr in K–12 expenses—plus up to $35,000 of unused funds can roll into the child's Roth IRA after 15 years (subject to annual limits & earned income).",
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
					mistake:
						"Missing the 30-day birth window for health insurance—or leaving unspent DCFSA funds at year-end.",
					instead:
						"Contact HR right after birth to enroll your newborn within 30 days, and only elect [[Dependent Care FSA|dependent-care-fsa]] dollars you are certain to spend that calendar year.",
				},
				{
					stakes: "Unprotected Family",
					mistake:
						"Delaying term life insurance and wills—or naming a minor directly as a 401(k) beneficiary.",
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
					reality: `In ${year}, a [[Dependent Care FSA|dependent-care-fsa]] lets working couples run up to ${dcfsa} of daycare expenses pre-tax—skipping federal income tax and 7.65% FICA immediately.`,
				},
			],
			stories: [
				{
					era: `2023–${year} Childcare Cost Squeeze`,
					title:
						"When Metro Daycare Rivaled In-State Tuition—and 2026 Raised the DCFSA Cap to $7,500",
					summary: `Across major US cities in 2023–2025, infant care routinely climbed past $18,000–$28,000/yr—more than public university tuition. Recognizing the squeeze, Congress raised the annual [[Dependent Care FSA|dependent-care-fsa]] limit from $5,000 to $7,500 and boosted the [[Child Tax Credit|child-tax-credit]] starting in 2026 (${ctc} in ${year})—helping working parents offset a meaningful slice of early-years care.`,
					takeaway: `Price childcare against 5-year career compounding, claim the full ${dcfsa} DCFSA + ${ctc} CTC, and start modest automatic 529 gifts early.`,
				},
			],
			faqs: [
				{
					question: `Can we claim both the ${dcfsa} Dependent Care FSA and the Child Tax Credit?`,
					answer: `Yes! The ${ctc} [[Child Tax Credit|child-tax-credit]] depends on having a qualifying child under 17 and household [[AGI|agi]], while the ${dcfsa} [[Dependent Care FSA|dependent-care-fsa]] specifically offsets work-related childcare costs (you simply cannot double-dip the same ${dcfsa} for the separate Child and Dependent Care Credit).`,
				},
				{
					question:
						"How does the 529-to-Roth IRA rollover work if funds are left over?",
					answer: `Once a [[529 Plan|529-plan]] has been open for 15+ years, you can roll over up to $35,000 lifetime into a Roth IRA for the beneficiary—subject to the beneficiary's earned income, annual IRA caps (${iraCap} in ${year}), and the rule excluding contributions made in the prior 5 years.`,
				},
				{
					question:
						"Should new parents fund a 529 before finishing their own retirement match or emergency fund?",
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
