import { type BenchmarkYear, getBenchmarks } from "../finance/benchmarks.ts";
import { fmtUSD } from "../finance/math.ts";
import type { GlossaryTerm } from "./types.ts";

function buildGlossaryTerms(year: BenchmarkYear): GlossaryTerm[] {
	const b = getBenchmarks(year);
	const ssCap = fmtUSD(b.fica.ssWageBase);
	const singleStd = fmtUSD(b.standardDeduction.single);
	const mfjStd = fmtUSD(b.standardDeduction.mfj);
	const eitcMax = fmtUSD(b.eitc.single.maxCredit);
	const eitc1Approx = `${fmtUSD(Math.floor(b.eitc.oneChild.maxCredit / 100) * 100)}+`;
	const k401Cap = fmtUSD(b.retirement.k401Employee);
	const iraCap = fmtUSD(b.retirement.ira);
	const rothPhaseoutSingle = fmtUSD(b.retirement.rothPhaseoutSingleStart);
	const minDedSelf = fmtUSD(b.hsa.hdhpMinDeductibleSelf);
	const selfHsa = fmtUSD(b.hsa.selfLimit);
	const famHsa = fmtUSD(b.hsa.familyLimit);
	const selfPayroll = fmtUSD(b.hsa.selfLimit - 500);
	const ctcMax = fmtUSD(b.familyTax.ctcMax);
	const ctcPhaseoutMfj = fmtUSD(b.familyTax.ctcPhaseout.mfj);
	const ctcPhaseoutSingle = fmtUSD(b.familyTax.ctcPhaseout.single);
	const dcfsaCap = fmtUSD(b.familyTax.dcfsaLimit);
	const dcfsaEstSaved = fmtUSD(b.familyTax.dcfsaLimit * 0.2965);
	const niitSingle = fmtUSD(b.niit.threshold.single);
	const niitMfj = fmtUSD(b.niit.threshold.mfj);
	const capLossCap = fmtUSD(b.niit.capitalLossOrdinaryCap);
	const solo401kCap = fmtUSD(b.retirement.solo401kTotal);
	const qbiThresh = fmtUSD(b.selfEmployment.qbiThresholdSingle);
	const qbiMin = fmtUSD(b.selfEmployment.qbiMinDeduction);
	const form1099Nec = fmtUSD(b.selfEmployment.form1099NecThreshold);
	const caDcfsaCap = fmtUSD(b.familyTax.caDcfsaLimit);

	return [
		// Stage 1
		{
			id: "gross-pay",
			term: "Gross Pay",
			short:
				"Your total salary or hourly earnings before any taxes, retirement, or health deductions are taken out.",
			example:
				"A $60,000 salary equals $5,000/month in gross pay before withholdings.",
			stageId: "stage-1",
			lessonSlug: "first-job-paycheck",
		},
		{
			id: "net-pay",
			term: "Net Pay (Take-Home)",
			short:
				"The cash that actually lands in your checking account after taxes and paycheck deductions.",
			example:
				"If $5,000 gross pay has $1,150 withheld, your net pay is $3,850.",
			stageId: "stage-1",
			lessonSlug: "first-job-paycheck",
		},
		{
			id: "fica",
			term: "FICA Taxes",
			short: `Federal payroll taxes that fund Social Security (6.2% up to ${ssCap} in ${year}) and Medicare (1.45%+).`,
			example:
				"On $60,000 wages, you pay $3,720 to Social Security and $870 to Medicare.",
			stageId: "stage-1",
			lessonSlug: "first-job-paycheck",
		},
		{
			id: "simple-interest",
			term: "Simple Interest",
			short:
				"Interest calculated solely on the original principal balance, never on prior interest earned or owed.",
			example: "$1,000 at 6% simple interest earns a flat $60 every year.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "compound-interest",
			term: "Compound Interest",
			short:
				"Interest calculated on both the initial principal and all previously accumulated interest.",
			example:
				"$1,000 at 6% compounded monthly grows faster each year as prior interest earns interest.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "apr",
			term: "APR (Annual Percentage Rate)",
			short:
				"The yearly cost of borrowing money, excluding compounding effects within the year.",
			example:
				"A 24% APR credit card charges roughly 2% per month on any unpaid balance.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "apy",
			term: "APY (Annual Percentage Yield)",
			short:
				"The true 1-year return including compounding, used when comparing savings accounts and CDs.",
			example: "A 4.9% rate compounded monthly produces a 5.01% APY.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "principal",
			term: "Principal",
			short:
				"The original dollar amount you borrow on a loan or invest upfront—separate from any interest or gains accrued on top.",
			example:
				"On a $300,000 mortgage, $300,000 is your starting principal; extra principal payments shrink future interest directly.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "fifty-thirty-twenty",
			term: "50/30/20 Budget",
			short:
				"A cash-flow framework allocating ~50% of take-home pay to needs, ~30% to wants and sinking funds, and >=20% to saving/investing.",
			example:
				"On $4,800/mo net pay, keeping housing, groceries, and bills near $2,400 leaves ~$960/mo to invest.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},
		{
			id: "lifestyle-creep",
			term: "Lifestyle Creep",
			short:
				"Gradually expanding recurring spending every time your income rises, leaving savings flat despite bigger paychecks.",
			example:
				"Getting a $10,000 raise and immediately upgrading rent and car payments saves $0 extra.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},
		{
			id: "sinking-fund",
			term: "Sinking Fund",
			short:
				"Cash set aside monthly in an HYSA for predictable irregular expenses—like car maintenance, travel, or annual insurance.",
			example:
				"Saving $250/mo for car tires and holiday gifts prevents seasonal bills from derailing your budget.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},
		{
			id: "net-worth",
			term: "Net Worth",
			short:
				"Everything you own (cash, investments, home value) minus everything you owe (credit cards, student loans, mortgage)—the true scorecard of financial progress.",
			example:
				"Holding $45,000 in savings and 401(k)s with $15,000 in student loans gives you a +$30,000 net worth.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},

		// Stage 2
		{
			id: "security-deposit",
			term: "Security Deposit",
			short:
				"Refundable upfront cash held by a landlord to cover unpaid rent or damage beyond normal wear.",
			example:
				"Moving into a $1,500/mo apartment often requires $1,500 first month + $1,500 deposit.",
			stageId: "stage-2",
			lessonSlug: "moving-out-roommates",
		},
		{
			id: "thirty-percent-rule",
			term: "30% Housing Rule",
			short:
				"A rule of thumb keeping rent and utilities near or below 30% of gross income so savings aren't squeezed.",
			example:
				"At $4,500/month gross pay, targeting <=$1,350 rent preserves room for food and investing.",
			stageId: "stage-2",
			lessonSlug: "moving-out-roommates",
		},
		{
			id: "debit-card",
			term: "Debit Card",
			short:
				"A payment card tied directly to your checking balance—spending money you already own.",
			example:
				"Swiping for $40 groceries immediately lowers your checking account by $40.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "overdraft-fee",
			term: "Overdraft Fee",
			short:
				"A penalty charged when a debit purchase or bill pushes your checking balance below $0.",
			example:
				"Spending $45 with only $20 in checking can trigger a $35 bank fee.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "hysa",
			term: "High-Yield Savings Account (HYSA)",
			short:
				"An FDIC-insured savings account paying much higher interest than a traditional brick-and-mortar bank.",
			example:
				"$5,000 in a 4.2% APY HYSA earns ~$210/year instead of $0.50 in a 0.01% account.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "emergency-fund",
			term: "Emergency Fund",
			short:
				"Liquid cash reserved solely for unexpected shocks like car repairs, medical bills, or job loss.",
			example:
				"Holding 3–6 months of core bills keeps a car repair off a 24% APR credit card.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "fdic-insurance",
			term: "FDIC / NCUA Insurance",
			short:
				"Federal deposit coverage protecting cash up to $250,000 per depositor, per insured bank (FDIC) or credit union (NCUA), if an institution fails.",
			example:
				"Keeping $25,000 in an FDIC-insured online HYSA carries the exact same federal backing as a major branch bank.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "statement-balance",
			term: "Statement Balance",
			short:
				"The total owed on a billing cycle; paying it in full by the due date avoids all credit card interest.",
			example:
				"Paying the full $840 statement balance means $0 interest even if the card's APR is 25%.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "minimum-payment",
			term: "Minimum Payment",
			short:
				"The tiny monthly amount that keeps an account current while leaving most debt accruing high APR—like bailing a leaking boat barely fast enough to stay afloat (or slower, letting the balance grow).",
			example:
				"Paying only $110 on a $4,000 balance at 24% APR takes years and costs thousands in interest.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "deferred-interest",
			term: "Deferred Interest",
			short:
				"Promotional '0% if paid in full' financing that bills retroactive interest from day 1 if $1 remains late.",
			example:
				"Leave $50 unpaid on a $2,000 12-month promo and you can be hit with ~$500 back interest.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "bnpl",
			term: "Buy Now, Pay Later (BNPL)",
			short:
				"Short-term installment checkout loans that are easy to stack and can charge late fees or 20–36% APR.",
			example:
				"Four separate '4 easy payments of $75' plans silently become $300 due every two weeks.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "grace-period",
			term: "Grace Period",
			short:
				"An interest-free ~21–25 day runway between a credit card statement closing and its due date where paying in full keeps APR at $0.",
			example:
				"Carry even $10 past the due date and you lose your grace period, causing new purchases to accrue daily APR immediately.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "credit-score",
			term: "Credit Score (FICO)",
			short:
				"A 300–850 number summarizing repayment reliability that determines loan approval and interest rates.",
			example:
				"Moving from 640 to 760 can cut an auto loan APR in half and save $50,000+ on a mortgage.",
			stageId: "stage-2",
			lessonSlug: "building-credit-score",
		},
		{
			id: "credit-utilization",
			term: "Credit Utilization",
			short:
				"A monthly snapshot of how packed your credit limit looks (percentage reported as used)—driving 30% of your FICO score with no long-term memory.",
			example:
				"A $900 balance on a $1,000 limit is 90% utilization, sharply hurting scores until paid down.",
			stageId: "stage-2",
			lessonSlug: "building-credit-score",
		},
		{
			id: "hard-inquiry",
			term: "Hard Inquiry",
			short:
				"A credit check triggered when you apply for a new loan or credit card; too many lower scores briefly.",
			example:
				"Rate-shopping auto or mortgage loans within 14–45 days normally counts as one inquiry.",
			stageId: "stage-2",
			lessonSlug: "building-credit-score",
		},
		{
			id: "fafsa",
			term: "FAFSA",
			short:
				"The free federal application unlocking grants, work-study, and lower-rate federal student loans.",
			example:
				"Students miss billions in free Pell Grants each year simply by skipping the FAFSA form.",
			stageId: "stage-2",
			lessonSlug: "college-roi-student-loans",
		},
		{
			id: "subsidized-loan",
			term: "Subsidized Federal Loan",
			short:
				"A need-based federal student loan whose interest clock stays paused while you're in school—the government covers the interest until graduation.",
			example:
				"Borrowing $4,500 subsidized freshman year means you still owe $4,500 at graduation.",
			stageId: "stage-2",
			lessonSlug: "college-roi-student-loans",
		},
		{
			id: "idr",
			term: "Income-Driven Repayment (IDR)",
			short:
				"Federal student loan plans tying monthly payments to income; post-July 2026 loans use the Repayment Assistance Plan (RAP) at 1%–10% of total AGI ($10/mo min, $50/dependent off, interest subsidy, 30-yr forgiveness) while legacy SAVE ended and PAYE/ICR sunset.",
			example:
				"During a low-income residency or layoff year, RAP caps federal bills far below a rigid 10-year standard plan while private loans stay fixed.",
			stageId: "stage-2",
			lessonSlug: "college-roi-student-loans",
		},

		// Stage 3
		{
			id: "w2",
			term: "Form W-2",
			short:
				"An annual wage and tax summary from your employer showing gross pay and taxes already withheld.",
			example:
				"You use Box 1 (wages) and Box 2 (federal tax withheld) from your W-2 to file Form 1040.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "w4",
			term: "Form W-4",
			short:
				"The form you give HR telling payroll how much federal tax to withhold from each paycheck.",
			example:
				"Adding a second job without updating your W-4 can leave you owing taxes in April.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "tax-refund",
			term: "Tax Refund",
			short:
				"Your own overpaid paycheck money returned after filing—not a bonus from the government.",
			example:
				"A $3,000 refund means you lent the IRS $250 every month all year at 0% interest.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "form-1099",
			term: "Form 1099 & Self-Employment Tax",
			short:
				"Tax forms reporting freelance, gig, or investment income with $0 automatically withheld—meaning independent workers owe both income tax and 15.3% self-employment tax.",
			example:
				"Earning $10,000 on a side gig means setting aside ~25%–30% yourself for federal, state, and self-employment taxes.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "marginal-tax-rate",
			term: "Marginal Tax Rate",
			short:
				"The tax rate applied only to your next dollar of taxable income inside the highest bracket you reach.",
			example:
				"Crossing into the 22% bracket never makes prior dollars get taxed at 22%.",
			stageId: "stage-3",
			lessonSlug: "tax-brackets-and-states",
		},
		{
			id: "effective-tax-rate",
			term: "Effective Tax Rate",
			short:
				"Your total tax divided by total income—the true average percentage you pay across all brackets.",
			example:
				"Someone in the 22% marginal bracket might have only a ~9% effective federal income tax rate.",
			stageId: "stage-3",
			lessonSlug: "tax-brackets-and-states",
		},
		{
			id: "standard-deduction",
			term: "Standard Deduction",
			short: `A flat tax-free income shield (${singleStd} single / ${mfjStd} joint in ${year}) everyone can claim.`,
			example: `If you earn $50,000 single, only ${fmtUSD(50_000 - b.standardDeduction.single)} is federal taxable income.`,
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "tax-deduction",
			term: "Tax Deduction",
			short:
				"Lowers the income subject to tax, saving only your marginal tax rate per dollar deducted.",
			example:
				"A $1,000 deduction in the 22% bracket trims your tax bill by $220.",
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "tax-credit",
			term: "Tax Credit",
			short:
				"Cuts your actual tax bill dollar-for-dollar—making it far more valuable than an equal deduction.",
			example:
				"A $1,000 tax credit saves the full $1,000 regardless of your tax bracket.",
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "agi",
			term: "Adjusted Gross Income (AGI / MAGI)",
			short:
				"Gross income minus pre-tax payroll exclusions (Traditional 401(k), payroll HSA) and above-the-line adjustments (Traditional IRA, direct HSA, student-loan interest); Modified AGI (MAGI) sets eligibility for credits and Roth IRAs.",
			example:
				"Contributing $10,000 to a Traditional 401(k) lowers your AGI by $10,000 before the standard deduction even applies.",
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "self-employment-tax",
			term: "Self-Employment (SE) Tax",
			short: `The 15.3% Social Security (12.4% up to ${ssCap}) and Medicare (2.9%) tax self-employed workers pay on 92.35% of net business profit because there is no employer paying half—though you deduct half of SE tax for income tax.`,
			example:
				"$20,000 of net 1099 profit faces 15.3% × $18,470 ≈ $2,826 in SE tax on top of regular income tax, unless your W-2 wages already hit the Social Security cap.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "schedule-c",
			term: "Schedule C & 1099-NEC",
			short: `Clients report non-employee pay of ${form1099Nec}+ (${year} federal threshold; all net profit remains reportable and SE tax starts at $400) on Form 1099-NEC, and you report gross side-hustle or sole-proprietor revenue minus ordinary business expenses on Form 1040 Schedule C.`,
			example:
				"Earning $12,000 on 1099-NECs with $2,500 in legitimate gear and software means you are taxed on $9,500 net Schedule C profit—not $12,000.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "estimated-taxes",
			term: "Quarterly Estimated Taxes",
			short:
				"Because 1099 income has no automatic withholding, the IRS expects quarterly payments (Form 1040-ES in Apr, Jun, Sep, Jan) or extra W-4 Step 4(c) withholding on a W-2 job to avoid underpayment penalties.",
			example:
				"Adding $150 per biweekly paycheck on Form W-4 Step 4(c) covers $3,900/year in side-hustle tax and counts as timely withholding all year.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "qbi-deduction",
			term: "QBI Deduction (Section 199A)",
			short: `A permanent deduction letting eligible pass-through owners with taxable income below ${qbiThresh} (single) deduct up to 20% of qualified business income (with a ${qbiMin} active-QBI floor in ${year}) from federal income tax—not from SE tax.`,
			example:
				"With $10,000 net Schedule C profit (after half-SE tax), the 20% QBI deduction shelters ~$1,859 from federal income tax, saving ~$409 in the 22% bracket.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "eitc",
			term: "Earned Income Tax Credit (EITC)",
			short:
				"A refundable federal credit boosting low-to-moderate wage earners—paying out even if you owe $0.",
			example: `In ${year}, a childless worker earning ~$10k can receive up to ${eitcMax}; parents can receive ${eitc1Approx}.`,
			stageId: "stage-3",
			lessonSlug: "government-assistance-taxes",
		},
		{
			id: "unemployment-insurance",
			term: "Unemployment Insurance (UI)",
			short:
				"A state-run safety net replacing ~40%–55% of lost wages (up to a weekly state cap, typically up to 26 weeks) after an involuntary layoff.",
			example:
				"If a $1,200/wk earner is laid off in a state capped at $550/wk, UI bridges part of rent while an HYSA covers the rest.",
			stageId: "stage-3",
			lessonSlug: "government-assistance-taxes",
		},
		{
			id: "debt-avalanche",
			term: "Debt Avalanche",
			short:
				"Paying minimums on all debts while putting every extra dollar toward the highest-APR debt first to minimize total interest.",
			example:
				"Wiping out a 24% APR credit card before a 6.5% student loan saves thousands in interest.",
			stageId: "stage-3",
			lessonSlug: "debt-payoff-avalanche-snowball",
		},
		{
			id: "debt-snowball",
			term: "Debt Snowball",
			short:
				"Paying minimums on all debts while directing every extra dollar to the smallest balance first for quick motivational wins.",
			example:
				"Clearing a $1,200 balance in 3 months frees its minimum payment immediately—even if another balance has a higher APR.",
			stageId: "stage-3",
			lessonSlug: "debt-payoff-avalanche-snowball",
		},
		{
			id: "opportunity-cost",
			term: "Opportunity Cost",
			short:
				"The invisible price tag of the next-best path you give up—the guaranteed return or growth forfeited whenever cash goes to one choice instead of another.",
			example:
				"Paying off a 24% APR card offers a guaranteed 24% return—beating an expected 8% stock market return.",
			stageId: "stage-3",
			lessonSlug: "debt-payoff-avalanche-snowball",
		},

		// Stage 4
		{
			id: "401k",
			term: "401(k) Plan",
			short: `A workplace retirement account letting you invest directly from paychecks, up to ${k401Cap} in ${year}.`,
			example:
				"Contributing 5% on $60,000 puts $3,000 into investments—and lowers taxable pay if Traditional.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "employer-match",
			term: "Employer Match",
			short:
				"Free extra money your employer deposits into your 401(k) when you contribute—an instant 100% return.",
			example:
				"A 5% match on $60,000 gives you $3,000/yr of free wealth you lose if you contribute 0%.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "roth-ira",
			term: "Roth IRA",
			short: `A personal retirement account (${iraCap} limit in ${year}) funded with after-tax cash that grows tax-free forever.`,
			example:
				"Invest $5,000 in a Roth at 23 and decades of growth come out 100% tax-free in retirement.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "traditional-retirement",
			term: "Traditional IRA / Pre-Tax 401(k)",
			short: `Tax-deferred retirement accounts (${k401Cap} 401(k) / ${iraCap} IRA limits in ${year}) that lower taxable income today and tax withdrawals as ordinary income in retirement.`,
			example:
				"Putting $6,000 into a pre-tax 401(k) in the 22% federal bracket cuts your tax bill by $1,320 right away.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "target-date-fund",
			term: "Target-Date Fund",
			short:
				"An all-in-one diversified index fund (like a 2060 Fund) that holds US stocks, international stocks, and bonds and automatically turns more conservative as retirement nears.",
			example:
				"A 25-year-old picking a low-fee Target-Date 2065 index fund gets instant global diversification with zero manual rebalancing.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "hdhp",
			term: "High-Deductible Health Plan (HDHP)",
			short: `A health plan with lower monthly premiums and a higher deductible (${minDedSelf}+ self in ${year}) that unlocks HSA eligibility.`,
			example:
				"Paying $180/mo instead of $380/mo for a PPO saves $2,400/yr in premiums upfront.",
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "hsa",
			term: "Health Savings Account (HSA)",
			short: `A triple-tax-advantaged medical investment account (${selfHsa} self / ${famHsa} family in ${year}): tax-free in, growth, and medical withdrawals.`,
			example: `Maxing ${selfPayroll} through payroll plus a $500 employer seed skips federal, most state (CA/NJ tax contributions & seed), and 7.65% FICA tax.`,
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "out-of-pocket-max",
			term: "Out-of-Pocket Maximum",
			short:
				"The hard yearly ceiling on what you pay for covered in-network care—insurers pay 100% beyond it.",
			example:
				"With a $6,000 out-of-pocket max, a $90,000 hospital bill still caps your share at $6,000.",
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "fsa",
			term: "Flexible Spending Account (FSA)",
			short:
				"A pre-tax employer healthcare account that skips federal and FICA taxes—acting like a melting ice cube under 'use-it-or-lose-it' year-end rules rather than an investable HSA.",
			example:
				"Funding a healthcare FSA with $1,200 for planned dental or vision care saves taxes, but unused funds beyond small rollover caps expire.",
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "rsu",
			term: "Restricted Stock Units (RSUs)",
			short:
				"Employer shares that vest over time and count as ordinary W-2 wage income at market value on the day they vest.",
			example:
				"$40,000 of vested RSUs adds $40,000 to taxable income right away—and resets your cost basis to that vest price.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "vesting-schedule",
			term: "Vesting Schedule",
			short:
				"The timeline determining when granted equity or employer retirement match officially becomes yours to keep or sell.",
			example:
				"A 4-year schedule with a 1-year cliff awards 25% of your shares at month 12 and 6.25% each quarter after.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "concentration-risk",
			term: "Concentration Risk",
			short:
				"Putting both your paycheck and your net worth on the same boat—overexposure to one company so a single downturn hits your job and savings together.",
			example:
				"Holding $120,000 of vested employer stock while earning your salary there means one downturn hits twice.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "stock-options",
			term: "Stock Options (ISOs & NSOs)",
			short:
				"Employer equity grants acting like a locked-in rain check to buy company shares at a fixed strike price; unlike RSUs, exercising requires cash and can trigger ordinary tax (NSOs) or AMT (ISOs).",
			example:
				"Exercising 1,000 options with a $10 strike when shares trade at $35 creates a $25,000 spread—with potential tax owed even if private shares can't be sold yet.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "depreciation",
			term: "Depreciation",
			short:
				"The steady drop in an asset's resale value over time—steepest in the first 3 years of a new car.",
			example:
				"A $36,000 new car commonly loses $12,000+ of value in its first 36 months.",
			stageId: "stage-4",
			lessonSlug: "cars-lease-vs-buy",
		},
		{
			id: "auto-lease",
			term: "Auto Lease",
			short:
				"A multi-year car rental with mileage caps and return fees where you build zero equity at the end.",
			example:
				"Two consecutive 3-year leases leave you paying $30k+ with no car owned in year 6.",
			stageId: "stage-4",
			lessonSlug: "cars-lease-vs-buy",
		},
		{
			id: "negative-equity",
			term: 'Negative Equity ("Upside Down")',
			short:
				"Owing more on a car loan or mortgage than the asset is currently worth—requiring cash out of pocket just to sell or trade it in.",
			example:
				"Financing a $34,000 car over 84 months with $0 down can leave you owing $26,000 on a car worth $20,000 (-$6,000 equity).",
			stageId: "stage-4",
			lessonSlug: "cars-lease-vs-buy",
		},
		{
			id: "liability-insurance",
			term: "Liability Coverage",
			short:
				"Insurance paying for injuries and property damage you cause to others—your wages can be garnished if too low.",
			example:
				"State minimum $15k property coverage leaves you personally owing $35k if you total a $50k SUV.",
			stageId: "stage-4",
			lessonSlug: "auto-insurance",
		},
		{
			id: "deductible",
			term: "Insurance Deductible",
			short:
				"The upfront amount you pay out of pocket on a claim before your insurer covers the rest.",
			example:
				"Raising a collision deductible from $500 to $1,000 lowers premiums if you have emergency cash.",
			stageId: "stage-4",
			lessonSlug: "auto-insurance",
		},
		{
			id: "insurance-premium",
			term: "Insurance Premium",
			short:
				"The recurring monthly or annual fee you pay to keep an auto, health, renters, or homeowners insurance policy active—even in claim-free years.",
			example:
				"Raising your collision deductible from $500 to $1,000 lowers your annual premium while keeping strong liability protection.",
			stageId: "stage-4",
			lessonSlug: "auto-insurance",
		},

		// Stage 5
		{
			id: "mfj",
			term: "Married Filing Jointly (MFJ)",
			short: `The joint tax status doubling the standard deduction (${mfjStd} in ${year}) and widening most tax brackets compared to single.`,
			example:
				"One $130,000 earner marrying a $30,000 earner pulls $100k+ of income down into lower joint brackets.",
			stageId: "stage-5",
			lessonSlug: "marriage-joint-taxes-finances",
		},
		{
			id: "marriage-penalty-bonus",
			term: "Marriage Tax Bonus vs. Penalty",
			short:
				"The federal tax shift from filing MFJ vs. two Single returns—typically a bonus for unequal incomes and a penalty only at top dual incomes.",
			example:
				"Equal $90k + $90k earners stay nearly tax-neutral; $150k + $25k earns a multi-thousand-dollar bonus.",
			stageId: "stage-5",
			lessonSlug: "marriage-joint-taxes-finances",
		},
		{
			id: "backdoor-roth",
			term: "Backdoor Roth IRA",
			short: `A legal side entrance when high income closes the direct Roth IRA front door (${rothPhaseoutSingle}+ single in ${year}): make a non-deductible Traditional IRA contribution (${iraCap}), then convert it to Roth.`,
			example: `High-earning spouses over the MFJ Roth phaseout contribute ${iraCap} each to empty Traditional IRAs and convert immediately to Roth.`,
			stageId: "stage-5",
			lessonSlug: "marriage-joint-taxes-finances",
		},
		{
			id: "equity",
			term: "Home Equity",
			short:
				"Your home's market value minus whatever mortgage principal you still owe.",
			example:
				"A $420,000 house with a $280,000 loan gives you $140,000 in equity.",
			stageId: "stage-5",
			lessonSlug: "rent-vs-buy-home",
		},
		{
			id: "closing-costs",
			term: "Closing Costs",
			short:
				"The entry and exit tollbooth of real estate—upfront lender, appraisal, title, and agent fees when buying (2–5%) or selling (5–6%) a home.",
			example:
				"Selling a house after 2 years often loses money because closing friction eats early appreciation.",
			stageId: "stage-5",
			lessonSlug: "rent-vs-buy-home",
		},
		{
			id: "amortization",
			term: "Amortization",
			short:
				"Paying off a loan in fixed installments whose split shifts like a seesaw—early checks go mostly to interest while later payments wipe out principal.",
			example:
				"Month 1 of a $300k 6.5% mortgage puts $1,625 to interest and only $271 toward principal.",
			stageId: "stage-5",
			lessonSlug: "mortgages-amortization",
		},
		{
			id: "pmi",
			term: "PMI (Private Mortgage Insurance)",
			short:
				"An extra monthly fee lenders charge when your down payment is under 20%, protecting the lender—not you.",
			example:
				"Putting 5% down instead of 20% can add $150–$250/mo in PMI until equity reaches 22%.",
			stageId: "stage-5",
			lessonSlug: "mortgages-amortization",
		},
		{
			id: "property-tax",
			term: "Property Tax",
			short:
				"An annual local tax based on assessed home value funding public schools, fire departments, and roads.",
			example:
				"At 2.2%, a $400,000 home owes $8,800/year ($733/mo) in property taxes—forever, even after payoff.",
			stageId: "stage-5",
			lessonSlug: "property-tax",
		},
		{
			id: "escrow",
			term: "Escrow Account",
			short:
				"A lender-managed bill-paying piggy bank collected with your mortgage each month so annual property tax and home insurance bills get paid on time.",
			example:
				"When county property taxes jump, your monthly escrow portion automatically increases too.",
			stageId: "stage-5",
			lessonSlug: "property-tax",
		},
		{
			id: "piti",
			term: "PITI",
			short:
				"The four core parts of a monthly homeownership bill: Principal, Interest, Property Taxes, and Homeowners Insurance (before PMI, HOA fees, and upkeep).",
			example:
				"A $2,020/mo Principal & Interest loan can easily become $2,750/mo PITI once county taxes and home insurance are added.",
			stageId: "stage-5",
			lessonSlug: "property-tax",
		},
		{
			id: "child-tax-credit",
			term: "Child Tax Credit (CTC)",
			short: `A dollar-for-dollar federal credit (${ctcMax} per qualifying child under 17 in ${year}) phasing out above ${ctcPhaseoutMfj} MFJ / ${ctcPhaseoutSingle} Single.`,
			example: `Two parents earning $190,000 combined shave ${ctcMax} straight off their federal tax bill for one child.`,
			stageId: "stage-5",
			lessonSlug: "having-kids-childcare-529",
		},
		{
			id: "dependent-care-fsa",
			term: "Dependent Care FSA (DCFSA)",
			short: `A pre-tax workplace account (${dcfsaCap} federal household cap in ${year}; CA PIT remains capped at ${caDcfsaCap}) covering eligible daycare or after-school care free of federal and FICA tax.`,
			example: `Running ${dcfsaCap} of daycare through a DCFSA in the 22% bracket + 7.65% FICA saves ~${dcfsaEstSaved} in federal taxes.`,
			stageId: "stage-5",
			lessonSlug: "having-kids-childcare-529",
		},
		{
			id: "529-plan",
			term: "529 Education Savings Plan",
			short:
				"A tax-advantaged education account growing and withdrawing tax-free for college, trade/credentialing programs, up to $20,000/yr K–12 expenses (2026+), or up to $35,000 lifetime Roth IRA rollover.",
			example:
				"Saving $250/mo for 18 years at 7.5% grows to ~$113,000 with $0 federal capital gains tax on ~$59k of growth.",
			stageId: "stage-5",
			lessonSlug: "having-kids-childcare-529",
		},

		// Stage 6
		{
			id: "index-fund",
			term: "Index Fund",
			short:
				"A single low-cost fund holding hundreds or thousands of companies automatically tracking the market.",
			example:
				"An S&P 500 or total-market ETF gives instant diversification for ~0.03%–0.05% per year.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "etf",
			term: "ETF (Exchange-Traded Fund)",
			short:
				"A low-cost investment fund that trades on stock exchanges all day like a single share while holding a diversified basket of hundreds or thousands of stocks or bonds.",
			example:
				"Buying one share of a total-market index ETF gives you instant ownership across 3,500+ US companies for ~0.03%/yr.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "expense-ratio",
			term: "Expense Ratio",
			short:
				"A quiet annual headwind deducted automatically from an investment fund's entire balance every year—shrinking compounding whether markets rise or fall.",
			example:
				"Paying 1.00% instead of 0.04% on $400/mo over 30 years quietly drains over $90,000.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "diversification",
			term: "Diversification",
			short:
				"Spreading money across many businesses and sectors so one company failing can't wipe you out.",
			example:
				"Owning 500 companies beats betting half your savings on one trendy ticker.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "capital-gains",
			term: "Long-Term vs. Short-Term Capital Gains",
			short:
				"Profits stacked like a second floor on top of your paycheck: holdings kept over 1 year get 0%/15%/20% LTCG rates, while sales within 1 year are taxed as ordinary pay.",
			example:
				"Selling stock at month 11 instead of month 13 can jump your federal tax on gains from 15% to 22%–32%.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "cost-basis",
			term: "Cost Basis",
			short:
				"Your original purchase receipt (what you paid plus reinvested dividends), subtracted from the sale price so only your actual profit gets taxed.",
			example:
				"Selling $15,000 of ETF shares bought for $10,000 creates $5,000 in capital gains—not $15,000.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "tax-loss-harvesting",
			term: "Tax-Loss Harvesting",
			short: `Selling losing positions in a taxable brokerage to offset realized gains dollar-for-dollar (plus up to ${capLossCap} of ordinary wages).`,
			example:
				"Harvesting a $4,000 market dip loss wipes out tax on a $4,000 gain when switching to a similar non-identical ETF.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "qualified-dividends",
			term: "Qualified Dividends",
			short:
				"Corporate profit payouts from US and eligible international stocks or ETFs held past IRS holding rules—taxed at lower 0%/15%/20% LTCG rates instead of ordinary brackets.",
			example:
				"Earning $2,000 in qualified dividends from an S&P 500 ETF in a taxable brokerage gets taxed at 0%–15% rather than 22%–32%.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "wash-sale-rule",
			term: "Wash-Sale Rule",
			short:
				"An IRS rule disallowing a tax-loss deduction if you (or your spouse) buy back the same or a 'substantially identical' security within 30 days before or after the sale.",
			example:
				"Selling an S&P 500 ETF at a loss and buying a Total US Market ETF the same day avoids a wash sale while staying invested.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "niit",
			term: "Net Investment Income Tax (NIIT)",
			short: `An extra 3.8% federal surtax on capital gains, dividends, and interest once Modified AGI exceeds ${niitSingle} Single or ${niitMfj} Married Filing Jointly.`,
			example: `A single earner with $230,000 MAGI and $30,000 in long-term gains owes 15% LTCG plus 3.8% NIIT (18.8% total federal) on the gain above ${niitSingle}.`,
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "four-percent-rule",
			term: "4% Withdrawal Rule",
			short:
				"A retirement guideline for picking ~4% of an orchard's fruit each year (adjusted for inflation) so a 25x diversified portfolio can sustain spending for 30+ years.",
			example:
				"A $1,000,000 nest egg supports roughly $40,000/year before inflation adjustments.",
			stageId: "stage-6",
			lessonSlug: "retirement-starting-early",
		},
		{
			id: "inflation",
			term: "Inflation",
			short:
				"A slow, silent leak in purchasing power—the gradual ~2.5%–3% annual rise in prices that shrinks what each dollar of idle cash can buy.",
			example:
				"At 3% annual inflation, $10,000 left earning 0.01% in checking loses nearly half its purchasing power over 24 years.",
			stageId: "stage-6",
			lessonSlug: "retirement-starting-early",
		},
		{
			id: "real-return",
			term: "Real (Inflation-Adjusted) Return",
			short:
				"Your true forward speed after walking against the inflation treadmill—investment growth minus inflation, showing how fast real purchasing power expands.",
			example:
				"A 10% nominal stock return during a 3% inflation period equals roughly a 7% real return.",
			stageId: "stage-6",
			lessonSlug: "retirement-starting-early",
		},

		// Stage 7 (Miscellaneous)
		{
			id: "solo-401k",
			term: "Solo 401(k)",
			short: `A retirement plan for self-employed owners with no full-time W-2 employees allowing both employee deferrals (up to ${k401Cap}) and up to 20% employer profit-sharing—combining up to ${solo401kCap} in ${year}.`,
			example: `A solo consultant netting $140,000 can shelter far more than a ${iraCap} IRA limit by pairing an employee deferral with an employer Solo 401(k) contribution.`,
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "llc",
			term: "LLC (Limited Liability Company)",
			short:
				"A state-registered legal structure that separates business lawsuits and debts from personal assets when paired with separate bank accounts—taxed by default like a sole proprietorship with no tax savings on its own.",
			example:
				"Forming a single-member LLC protects personal savings if kept strictly separate from personal accounts, even though profits still flow onto Schedule C.",
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "s-corp",
			term: "S-Corp Election",
			short:
				"A tax election (Form 2553) splitting profit into a reasonable W-2 salary (subject to 15.3% payroll tax) and SE-tax-free distributions—note the W-2 salary trims your 20% QBI base and caps Solo 401(k) employer contributions at 25% of wages.",
			example:
				"Paying yourself a $75,000 W-2 salary out of $130,000 net profit keeps the remaining $55,000 distribution free of 15.3% SE tax, weighing payroll/CPA fees and smaller QBI base.",
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "business-runway",
			term: "Founder / Business Runway",
			short:
				"Dedicated liquid cash (typically 6–12 months of bare-bones living expenses plus initial business overhead) held before quitting a W-2 salary so slow client invoicing or ramp-up never forces high-APR debt.",
			example:
				"Holding $42,000 in an HYSA alongside 6 months of lean overhead buys a calm runway while building recurring client retainers after leaving a salaried job.",
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "savings-rate",
			term: "Savings Rate",
			short:
				"The percentage of your after-tax income invested—controlling both how fast your portfolio grows and how low your living cost is.",
			example:
				"Jumping from a 15% to a 45% savings rate cuts the timeline to financial independence roughly in half.",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "coast-fire",
			term: "Coast FIRE",
			short:
				"The 'cruising altitude' milestone where existing investments alone compound to 25x spending by age 65 with $0 more saved.",
			example:
				"Having $185,000 invested by age 30 at 6% real return compounds past $1.5M by 65 without adding another dime.",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "fire",
			term: "FIRE (Financial Independence, Retire Early)",
			short:
				"A financial milestone where invested assets reach ~25x annual expenses (4% rule), letting portfolio withdrawals cover living costs so paid work becomes optional.",
			example:
				"A household spending $48,000/year reaches full FIRE at ~$1,200,000 invested (25 × $48,000).",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "sequence-of-returns-risk",
			term: "Sequence-of-Returns Risk",
			short:
				"The danger of hitting a market storm right at takeoff—a steep crash just before or early in retirement forces selling depressed shares, permanently shrinking portfolio longevity.",
			example:
				"Two retirees averaging 7% returns over 30 years can face vastly different outcomes if one suffers a -30% bear market in Year 1 instead of Year 20.",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "volatility",
			term: "Volatility",
			short:
				"How violently an asset's price swings up and down over short periods.",
			example:
				"Broad stocks can drop 30% in a bad year; speculative crypto tokens routinely swing 70%+.",
			stageId: "stage-7",
			lessonSlug: "crypto-speculation",
		},
		{
			id: "position-sizing",
			term: "Position Sizing",
			short:
				"Capping how much of your net worth goes into any single risky bet so a crash cannot derail your life.",
			example:
				"Limiting speculation to 5% means a total wipeout leaves 95% of your wealth intact.",
			stageId: "stage-7",
			lessonSlug: "crypto-speculation",
		},
		{
			id: "rebalancing",
			term: "Rebalancing",
			short:
				"Trimming overgrown branches back to target—periodically selling assets that surged past their target share and adding to underweight holdings to keep risk aligned.",
			example:
				"If a crypto rally grows a 5% speculative slice to 15% of your portfolio, rebalancing trims it back to 5% and locks gains into core index funds.",
			stageId: "stage-7",
			lessonSlug: "crypto-speculation",
		},
	];
}

interface GlossaryIndex {
	terms: GlossaryTerm[];
	byId: Map<string, GlossaryTerm>;
	byLesson: Map<string, GlossaryTerm[]>;
}

function buildGlossaryIndex(year: BenchmarkYear): GlossaryIndex {
	const terms = buildGlossaryTerms(year);
	const byId = new Map<string, GlossaryTerm>(
		terms.map((item) => [item.id, item]),
	);
	const byLesson = new Map<string, GlossaryTerm[]>();
	for (const term of terms) {
		const list = byLesson.get(term.lessonSlug);
		if (list) {
			list.push(term);
		} else {
			byLesson.set(term.lessonSlug, [term]);
		}
	}
	return { terms, byId, byLesson };
}

const GLOSSARY_INDEX_2026 = buildGlossaryIndex(2026);
const GLOSSARY_INDEX_2027 = buildGlossaryIndex(2027);

export function getGlossaryIndex(year: BenchmarkYear = 2026): GlossaryIndex {
	return year === 2027 ? GLOSSARY_INDEX_2027 : GLOSSARY_INDEX_2026;
}
