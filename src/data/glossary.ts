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
				"Your total salary or hourly pay before taxes or benefits are taken out.",
			example:
				"A $60,000 salary is $5,000/month in gross pay before deductions.",
			stageId: "stage-1",
			lessonSlug: "first-job-paycheck",
		},
		{
			id: "net-pay",
			term: "Net Pay (Take-Home)",
			short:
				"The cash that lands in your bank account after taxes and paycheck deductions.",
			example:
				"If $1,150 is withheld from $5,000 gross pay, your net pay is $3,850.",
			stageId: "stage-1",
			lessonSlug: "first-job-paycheck",
		},
		{
			id: "fica",
			term: "FICA Taxes",
			short: `Federal payroll taxes funding Social Security (6.2% up to ${ssCap} in ${year}) and Medicare (1.45%+).`,
			example:
				"On $60,000 in wages, you pay $3,720 for Social Security and $870 for Medicare.",
			stageId: "stage-1",
			lessonSlug: "first-job-paycheck",
		},
		{
			id: "simple-interest",
			term: "Simple Interest",
			short:
				"Interest calculated only on the original amount, never on past interest.",
			example: "$1,000 at 6% simple interest earns a flat $60 every year.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "compound-interest",
			term: "Compound Interest",
			short:
				"Interest earned or charged on both the original amount and all past interest.",
			example:
				"$1,000 at 6% compounded monthly grows faster each year as interest earns more interest.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "apr",
			term: "APR (Annual Percentage Rate)",
			short:
				"The yearly cost of borrowing money, not counting compounding within the year.",
			example:
				"A 24% APR credit card charges about 2% per month on any unpaid balance.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "apy",
			term: "APY (Annual Percentage Yield)",
			short:
				"Your true 1-year return including compounding, used to compare savings accounts and CDs.",
			example: "A 4.9% rate compounded monthly equals a 5.01% APY.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "principal",
			term: "Principal",
			short:
				"The original amount you borrow or invest, separate from any interest or gains on top.",
			example:
				"On a $300,000 mortgage, $300,000 is your starting principal. Extra principal payments directly cut future interest.",
			stageId: "stage-1",
			lessonSlug: "simple-vs-compound-interest",
		},
		{
			id: "fifty-thirty-twenty",
			term: "50/30/20 Budget",
			short:
				"A budget split: ~50% of take-home pay for needs, ~30% for wants and sinking funds, and at least 20% for saving or investing.",
			example:
				"On $4,800/mo take-home pay, keeping core bills near $2,400 leaves ~$960/mo to invest.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},
		{
			id: "lifestyle-creep",
			term: "Lifestyle Creep",
			short:
				"Spending more every time your income rises, leaving savings flat despite bigger paychecks.",
			example:
				"Getting a $10,000 raise and upgrading your rent and car leaves $0 extra saved.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},
		{
			id: "sinking-fund",
			term: "Sinking Fund",
			short:
				"Cash set aside each month in an HYSA for predictable irregular costs like car repairs, travel, or annual insurance.",
			example:
				"Saving $250/mo for tires and holiday gifts keeps big bills from wrecking your budget.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},
		{
			id: "net-worth",
			term: "Net Worth",
			short:
				"Everything you own (cash, investments, home) minus everything you owe (loans, credit cards, mortgage).",
			example:
				"With $45,000 in savings and 401(k)s and $15,000 in student loans, your net worth is +$30,000.",
			stageId: "stage-1",
			lessonSlug: "budgeting-lifestyle-creep",
		},

		// Stage 2
		{
			id: "security-deposit",
			term: "Security Deposit",
			short:
				"Refundable upfront cash a landlord holds to cover unpaid rent or damage beyond normal wear.",
			example:
				"A $1,500/mo apartment often requires $1,500 for month one plus a $1,500 deposit.",
			stageId: "stage-2",
			lessonSlug: "moving-out-roommates",
		},
		{
			id: "thirty-percent-rule",
			term: "30% Housing Rule",
			short:
				"A guideline to keep rent and utilities at or under 30% of gross income so you still have room to save.",
			example:
				"At $4,500/mo gross pay, keeping rent at $1,350 or less leaves room for food and investing.",
			stageId: "stage-2",
			lessonSlug: "moving-out-roommates",
		},
		{
			id: "debit-card",
			term: "Debit Card",
			short:
				"A payment card linked directly to your checking account, spending money you already have.",
			example:
				"Buying $40 of groceries immediately drops your checking balance by $40.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "overdraft-fee",
			term: "Overdraft Fee",
			short:
				"A bank penalty charged when a purchase or bill pushes your checking balance below $0.",
			example: "Spending $45 with only $20 in checking can trigger a $35 fee.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "hysa",
			term: "High-Yield Savings Account (HYSA)",
			short:
				"An FDIC-insured savings account that pays far more interest than a traditional branch bank.",
			example:
				"$5,000 in a 4.2% APY HYSA earns ~$210/year instead of $0.50 in a 0.01% account.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "emergency-fund",
			term: "Emergency Fund",
			short:
				"Easy-to-access cash set aside only for surprises like car repairs, medical bills, or job loss.",
			example:
				"Holding 3–6 months of core bills keeps a car repair off a 24% APR credit card.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "fdic-insurance",
			term: "FDIC / NCUA Insurance",
			short:
				"Federal coverage protecting up to $250,000 per depositor at an insured bank (FDIC) or credit union (NCUA) if it fails.",
			example:
				"$25,000 in an FDIC-insured online HYSA has the exact same federal protection as a big branch bank.",
			stageId: "stage-2",
			lessonSlug: "debit-checking-emergency-fund",
		},
		{
			id: "statement-balance",
			term: "Statement Balance",
			short:
				"The full amount owed for a billing cycle. Paying it by the due date avoids all credit card interest.",
			example:
				"Paying your full $840 statement balance means $0 interest, even at 25% APR.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "minimum-payment",
			term: "Minimum Payment",
			short:
				"The small monthly payment that keeps an account current while leaving most debt charging high interest—or even growing.",
			example:
				"Paying only $110/mo on a $4,000 balance at 24% APR drags out for years and costs thousands in interest.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "deferred-interest",
			term: "Deferred Interest",
			short:
				"A '0% if paid in full' promo that charges back interest from day one if even $1 is left unpaid on time.",
			example:
				"Leaving $50 unpaid on a $2,000 12-month promo can trigger ~$500 in retroactive interest.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "bnpl",
			term: "Buy Now, Pay Later (BNPL)",
			short:
				"Short-term checkout installment loans that stack up quickly and can charge late fees or 20%–36% APR.",
			example:
				"Four separate '4 payments of $75' plans quietly become $300 due every two weeks.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "grace-period",
			term: "Grace Period",
			short:
				"The ~21–25 day window between a card statement closing and its due date where paying in full means $0 interest.",
			example:
				"Carry even $10 past the due date and you lose your grace period, so new purchases accrue daily interest right away.",
			stageId: "stage-2",
			lessonSlug: "credit-cards-bnpl",
		},
		{
			id: "credit-score",
			term: "Credit Score (FICO)",
			short:
				"A 300–850 score summarizing how reliably you repay debt, shaping loan approvals and interest rates.",
			example:
				"Moving from 640 to 760 can cut a car loan APR in half and save $50,000+ on a mortgage.",
			stageId: "stage-2",
			lessonSlug: "building-credit-score",
		},
		{
			id: "credit-utilization",
			term: "Credit Utilization",
			short:
				"The share of your credit limit reported as used each month. It drives 30% of your FICO score and resets as balances drop.",
			example:
				"A $900 balance on a $1,000 limit is 90% utilization, sharply hurting your score until paid down.",
			stageId: "stage-2",
			lessonSlug: "building-credit-score",
		},
		{
			id: "hard-inquiry",
			term: "Hard Inquiry",
			short:
				"A credit check triggered when you apply for a loan or credit card; too many cause a brief score dip.",
			example:
				"Shopping auto or mortgage rates within 14–45 days usually counts as one inquiry.",
			stageId: "stage-2",
			lessonSlug: "building-credit-score",
		},
		{
			id: "fafsa",
			term: "FAFSA",
			short:
				"The free federal form that unlocks grants, work-study, and lower-rate federal student loans.",
			example:
				"Students miss billions in free Pell Grants every year simply by skipping the FAFSA.",
			stageId: "stage-2",
			lessonSlug: "college-roi-student-loans",
		},
		{
			id: "subsidized-loan",
			term: "Subsidized Federal Loan",
			short:
				"A need-based federal student loan where the government pays the interest while you are in school.",
			example:
				"Borrowing $4,500 subsidized as a freshman means you still owe $4,500 at graduation.",
			stageId: "stage-2",
			lessonSlug: "college-roi-student-loans",
		},
		{
			id: "idr",
			term: "Income-Driven Repayment (IDR)",
			short:
				"Federal plans tying monthly payments to income. Post-July 2026 loans use the Repayment Assistance Plan (RAP): 1%–10% of AGI ($10/mo minimum, $50 off per dependent, interest subsidy, 30-year forgiveness), as SAVE ended and PAYE/ICR sunset.",
			example:
				"During a low-income residency or layoff, RAP keeps federal bills far below a standard 10-year plan while private loans stay fixed.",
			stageId: "stage-2",
			lessonSlug: "college-roi-student-loans",
		},

		// Stage 3
		{
			id: "w2",
			term: "Form W-2",
			short:
				"Your employer's annual wage summary showing gross pay and taxes already withheld.",
			example:
				"You copy Box 1 (wages) and Box 2 (federal tax withheld) from your W-2 onto Form 1040.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "w4",
			term: "Form W-4",
			short:
				"The form you give HR telling payroll how much federal tax to withhold from each paycheck.",
			example:
				"Starting a second job without updating your W-4 can leave you owing taxes in April.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "tax-refund",
			term: "Tax Refund",
			short:
				"Your own overpaid paycheck cash sent back after filing, not free bonus money.",
			example:
				"A $3,000 refund means you lent the IRS $250 every month all year at 0% interest.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "form-1099",
			term: "Form 1099 & Self-Employment Tax",
			short:
				"Forms reporting freelance, gig, or investment income with $0 withheld. Self-employed workers owe income tax plus 15.3% self-employment tax.",
			example:
				"On $10,000 of side-gig profit, set aside ~25%–30% yourself for federal, state, and self-employment taxes.",
			stageId: "stage-3",
			lessonSlug: "w2-withholding-tax-returns",
		},
		{
			id: "marginal-tax-rate",
			term: "Marginal Tax Rate",
			short:
				"The tax rate on your next dollar of taxable income—the rate of your highest bracket.",
			example:
				"Moving into the 22% bracket never taxes your earlier dollars at 22%.",
			stageId: "stage-3",
			lessonSlug: "tax-brackets-and-states",
		},
		{
			id: "effective-tax-rate",
			term: "Effective Tax Rate",
			short:
				"Your total tax divided by total income: the real average percentage you pay across all brackets.",
			example:
				"Someone in the 22% marginal bracket may pay only a ~9% effective federal tax rate.",
			stageId: "stage-3",
			lessonSlug: "tax-brackets-and-states",
		},
		{
			id: "standard-deduction",
			term: "Standard Deduction",
			short: `A flat tax-free income shield (${singleStd} single / ${mfjStd} joint in ${year}) anyone can take instead of itemizing.`,
			example: `On $50,000 single income, only ${fmtUSD(50_000 - b.standardDeduction.single)} is federally taxable.`,
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "tax-deduction",
			term: "Tax Deduction",
			short:
				"Reduces the income you are taxed on, saving your marginal tax rate on each dollar deducted.",
			example:
				"A $1,000 deduction in the 22% bracket cuts your tax bill by $220.",
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "tax-credit",
			term: "Tax Credit",
			short:
				"Cuts your tax bill dollar-for-dollar, making it far more valuable than an equal deduction.",
			example: "A $1,000 tax credit saves the full $1,000 in any tax bracket.",
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "agi",
			term: "Adjusted Gross Income (AGI / MAGI)",
			short:
				"Gross income minus pre-tax payroll exclusions (Traditional 401(k), payroll HSA) and above-the-line deductions (Traditional IRA, direct HSA, student loan interest). Modified AGI (MAGI) sets credit and Roth IRA limits.",
			example:
				"Putting $10,000 into a Traditional 401(k) drops your AGI by $10,000 before the standard deduction applies.",
			stageId: "stage-3",
			lessonSlug: "deductions-vs-credits",
		},
		{
			id: "self-employment-tax",
			term: "Self-Employment (SE) Tax",
			short: `The 15.3% Social Security (12.4% up to ${ssCap}) and Medicare (2.9%) tax on 92.35% of net business profit, since no employer pays half. Half of SE tax is deductible for income tax.`,
			example:
				"$20,000 in net 1099 profit owes 15.3% × $18,470 ≈ $2,826 in SE tax on top of income tax, unless W-2 wages already hit the Social Security cap.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "schedule-c",
			term: "Schedule C & 1099-NEC",
			short: `Clients report ${form1099Nec}+ in contractor pay on Form 1099-NEC (${year} federal threshold), though all net profit is reportable and SE tax starts at $400. You report business revenue minus expenses on Schedule C.`,
			example:
				"Earning $12,000 on 1099-NECs with $2,500 in legitimate business costs means you are taxed on $9,500 net profit, not $12,000.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "estimated-taxes",
			term: "Quarterly Estimated Taxes",
			short:
				"Quarterly tax payments (Form 1040-ES in Apr, Jun, Sep, and Jan) or extra W-4 Step 4(c) payroll withholding to cover untaxed 1099 income and avoid penalties.",
			example:
				"Adding $150 per biweekly paycheck on W-4 Step 4(c) covers $3,900/year in side-hustle tax as timely withholding.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "qbi-deduction",
			term: "QBI Deduction (Section 199A)",
			short: `A permanent deduction letting eligible pass-through owners under ${qbiThresh} single taxable income deduct up to 20% of qualified business income (${qbiMin} active-QBI floor in ${year}) from federal income tax, not SE tax.`,
			example:
				"On $10,000 net Schedule C profit (after half-SE tax), 20% QBI shelters ~$1,859 from federal income tax, saving ~$409 in the 22% bracket.",
			stageId: "stage-3",
			lessonSlug: "side-hustles-1099-taxes",
		},
		{
			id: "eitc",
			term: "Earned Income Tax Credit (EITC)",
			short:
				"A refundable federal credit for low-to-moderate wage earners that pays out even if you owe $0 tax.",
			example: `In ${year}, a childless worker earning ~$10k can get up to ${eitcMax}; parents can get ${eitc1Approx}.`,
			stageId: "stage-3",
			lessonSlug: "government-assistance-taxes",
		},
		{
			id: "unemployment-insurance",
			term: "Unemployment Insurance (UI)",
			short:
				"State-run coverage replacing ~40%–55% of lost wages after a layoff, up to a weekly cap (usually up to 26 weeks).",
			example:
				"If a $1,200/wk worker is laid off in a state capped at $550/wk, UI covers part of rent while an HYSA bridges the gap.",
			stageId: "stage-3",
			lessonSlug: "government-assistance-taxes",
		},
		{
			id: "debt-avalanche",
			term: "Debt Avalanche",
			short:
				"Paying minimums on all debts and putting every extra dollar toward the highest-APR balance first to pay the least interest.",
			example:
				"Paying off a 24% APR credit card before a 6.5% student loan saves thousands in interest.",
			stageId: "stage-3",
			lessonSlug: "debt-payoff-avalanche-snowball",
		},
		{
			id: "debt-snowball",
			term: "Debt Snowball",
			short:
				"Paying minimums on all debts and putting every extra dollar toward the smallest balance first for quick wins.",
			example:
				"Wiping out a $1,200 balance in 3 months frees its minimum payment fast, even if another debt has a higher APR.",
			stageId: "stage-3",
			lessonSlug: "debt-payoff-avalanche-snowball",
		},
		{
			id: "opportunity-cost",
			term: "Opportunity Cost",
			short:
				"What you give up by choosing one use of your money over the next-best option.",
			example:
				"Paying off a 24% APR card gives a guaranteed 24% return, beating an expected 8% stock return.",
			stageId: "stage-3",
			lessonSlug: "debt-payoff-avalanche-snowball",
		},

		// Stage 4
		{
			id: "401k",
			term: "401(k) Plan",
			short: `A workplace retirement account funded directly from paychecks, up to ${k401Cap} in ${year}.`,
			example:
				"Contributing 5% of $60,000 invests $3,000 and cuts taxable income if Traditional.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "employer-match",
			term: "Employer Match",
			short:
				"Free extra money your employer adds to your 401(k) when you contribute—often doubling those dollars immediately.",
			example:
				"A 5% match on $60,000 adds $3,000/year in free retirement money you miss if you contribute 0%.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "roth-ira",
			term: "Roth IRA",
			short: `A personal retirement account (${iraCap} limit in ${year}) funded with after-tax dollars whose growth comes out tax-free.`,
			example:
				"Invest $5,000 in a Roth at 23 and decades of growth come out 100% tax-free in retirement.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "traditional-retirement",
			term: "Traditional IRA / Pre-Tax 401(k)",
			short: `Pre-tax retirement accounts (${k401Cap} 401(k) / ${iraCap} IRA in ${year}) that cut taxable income now and tax withdrawals later.`,
			example:
				"Putting $6,000 in a pre-tax 401(k) in the 22% bracket trims your federal tax bill by $1,320 today.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "target-date-fund",
			term: "Target-Date Fund",
			short:
				"An all-in-one diversified index fund (like a 2060 Fund) holding stocks and bonds that gradually gets safer as retirement nears.",
			example:
				"A 25-year-old picking a low-fee Target-Date 2065 index fund gets instant global diversification with no manual rebalancing.",
			stageId: "stage-4",
			lessonSlug: "401k-match-roth-ira",
		},
		{
			id: "hdhp",
			term: "High-Deductible Health Plan (HDHP)",
			short: `A health plan with lower monthly premiums and a higher deductible (${minDedSelf}+ self in ${year}) that qualifies you for an HSA.`,
			example:
				"Paying $180/mo instead of $380/mo for a PPO saves $2,400/year in premiums upfront.",
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "hsa",
			term: "Health Savings Account (HSA)",
			short: `A triple-tax-free medical investment account (${selfHsa} self / ${famHsa} family in ${year}): tax-free contributions, growth, and medical withdrawals.`,
			example: `Putting ${selfPayroll} through payroll plus a $500 employer seed skips federal, 7.65% FICA, and most state taxes (CA and NJ still tax contributions and seed).`,
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "out-of-pocket-max",
			term: "Out-of-Pocket Maximum",
			short:
				"The yearly cap on what you pay for covered in-network care. Once you hit it, insurance pays 100%.",
			example:
				"With a $6,000 out-of-pocket max, a $90,000 hospital bill still caps your cost at $6,000.",
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "fsa",
			term: "Flexible Spending Account (FSA)",
			short:
				"A pre-tax workplace health account that skips federal and FICA taxes, but expires under 'use-it-or-lose-it' year-end rules instead of investing like an HSA.",
			example:
				"Putting $1,200 in an FSA for planned dental or vision care saves taxes, but leftover dollars past small rollover caps expire.",
			stageId: "stage-4",
			lessonSlug: "health-insurance-hsa",
		},
		{
			id: "rsu",
			term: "Restricted Stock Units (RSUs)",
			short:
				"Company shares that become yours over time and are taxed like regular W-2 pay at their market value on vest day.",
			example:
				"$40,000 in vested RSUs adds $40,000 to taxable income right away and sets your cost basis to the vest price.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "vesting-schedule",
			term: "Vesting Schedule",
			short:
				"The timeline for when company equity or an employer 401(k) match officially becomes yours to keep.",
			example:
				"A 4-year schedule with a 1-year cliff unlocks 25% of your shares at month 12 and 6.25% each quarter after.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "concentration-risk",
			term: "Concentration Risk",
			short:
				"Having too much wealth tied to one company, so a single downturn hits both your job and your savings.",
			example:
				"Holding $120,000 of employer stock while earning your salary there exposes both to the same bad quarter.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "stock-options",
			term: "Stock Options (ISOs & NSOs)",
			short:
				"The right to buy company shares at a locked-in strike price. Unlike RSUs, exercising requires cash and can trigger ordinary tax (NSOs) or AMT (ISOs).",
			example:
				"Exercising 1,000 options at a $10 strike when shares trade at $35 creates a $25,000 spread—and possible tax owed even if private shares can't be sold.",
			stageId: "stage-4",
			lessonSlug: "equity-comp-rsus-options",
		},
		{
			id: "depreciation",
			term: "Depreciation",
			short:
				"The steady drop in an asset's resale value over time, steepest during a new car's first 3 years.",
			example:
				"A $36,000 new car often loses $12,000+ in value during its first 36 months.",
			stageId: "stage-4",
			lessonSlug: "cars-lease-vs-buy",
		},
		{
			id: "auto-lease",
			term: "Auto Lease",
			short:
				"A multi-year car rental with mileage caps and return fees that builds zero ownership equity.",
			example:
				"Two back-to-back 3-year leases can cost $30k+ and leave you owning no car in year 6.",
			stageId: "stage-4",
			lessonSlug: "cars-lease-vs-buy",
		},
		{
			id: "negative-equity",
			term: 'Negative Equity ("Upside Down")',
			short:
				"Owing more on a car loan or mortgage than the asset is worth, so you must pay cash just to sell or trade it in.",
			example:
				"Financing a $34,000 car over 84 months with $0 down can leave you owing $26,000 on a $20,000 car (-$6,000 equity).",
			stageId: "stage-4",
			lessonSlug: "cars-lease-vs-buy",
		},
		{
			id: "liability-insurance",
			term: "Liability Coverage",
			short:
				"Coverage that pays for injuries and property damage you cause others. If limits are too low, your savings or wages are at risk.",
			example:
				"State-minimum $15k property coverage leaves you owing $35k out of pocket if you total a $50k SUV.",
			stageId: "stage-4",
			lessonSlug: "auto-insurance",
		},
		{
			id: "deductible",
			term: "Insurance Deductible",
			short:
				"The upfront amount you pay on an insurance claim before your insurer covers the rest.",
			example:
				"Raising your collision deductible from $500 to $1,000 cuts premiums if you keep emergency cash ready.",
			stageId: "stage-4",
			lessonSlug: "auto-insurance",
		},
		{
			id: "insurance-premium",
			term: "Insurance Premium",
			short:
				"The monthly or yearly fee you pay to keep an insurance policy active, even if you never file a claim.",
			example:
				"Raising a collision deductible from $500 to $1,000 trims your annual premium while keeping strong liability limits.",
			stageId: "stage-4",
			lessonSlug: "auto-insurance",
		},

		// Stage 5
		{
			id: "mfj",
			term: "Married Filing Jointly (MFJ)",
			short: `Joint tax filing that doubles the standard deduction (${mfjStd} in ${year}) and widens most federal brackets compared to Single.`,
			example:
				"A $130,000 earner marrying a $30,000 earner shifts income down into wider, lower joint brackets.",
			stageId: "stage-5",
			lessonSlug: "marriage-joint-taxes-finances",
		},
		{
			id: "marriage-penalty-bonus",
			term: "Marriage Tax Bonus vs. Penalty",
			short:
				"The tax change from filing MFJ instead of two Single returns: usually a bonus for unequal incomes and a penalty only at top dual incomes.",
			example:
				"Equal $90k + $90k earners pay roughly the same tax; $150k + $25k earns a multi-thousand-dollar bonus.",
			stageId: "stage-5",
			lessonSlug: "marriage-joint-taxes-finances",
		},
		{
			id: "backdoor-roth",
			term: "Backdoor Roth IRA",
			short: `A legal route past Roth IRA income limits (${rothPhaseoutSingle}+ single in ${year}): make a non-deductible Traditional IRA contribution (${iraCap}), then convert it to Roth.`,
			example: `High-earning spouses above the MFJ limit contribute ${iraCap} each to empty Traditional IRAs and convert right away to Roth.`,
			stageId: "stage-5",
			lessonSlug: "marriage-joint-taxes-finances",
		},
		{
			id: "equity",
			term: "Home Equity",
			short:
				"Your home's market value minus the mortgage balance you still owe.",
			example:
				"A $420,000 home with a $280,000 mortgage gives you $140,000 in equity.",
			stageId: "stage-5",
			lessonSlug: "rent-vs-buy-home",
		},
		{
			id: "closing-costs",
			term: "Closing Costs",
			short:
				"Upfront transaction fees (lender, appraisal, title, and agent costs) when buying (2%–5%) or selling (5%–6%) a home.",
			example:
				"Selling a house after 2 years often loses money because closing costs wipe out early price gains.",
			stageId: "stage-5",
			lessonSlug: "rent-vs-buy-home",
		},
		{
			id: "amortization",
			term: "Amortization",
			short:
				"Paying off a loan in fixed payments where early checks go mostly to interest and later checks mostly cut principal.",
			example:
				"Month 1 of a $300k mortgage at 6.5% sends $1,625 to interest and only $271 to principal.",
			stageId: "stage-5",
			lessonSlug: "mortgages-amortization",
		},
		{
			id: "pmi",
			term: "PMI (Private Mortgage Insurance)",
			short:
				"An extra monthly fee lenders charge when you put less than 20% down. It protects the lender, not you.",
			example:
				"Putting 5% down instead of 20% can add $150–$250/mo in PMI until your equity hits 22%.",
			stageId: "stage-5",
			lessonSlug: "mortgages-amortization",
		},
		{
			id: "property-tax",
			term: "Property Tax",
			short:
				"An annual local tax based on assessed home value that funds schools, fire services, and roads.",
			example:
				"At 2.2%, a $400,000 home owes $8,800/year ($733/mo) in property tax forever, even after the mortgage is paid off.",
			stageId: "stage-5",
			lessonSlug: "property-tax",
		},
		{
			id: "escrow",
			term: "Escrow Account",
			short:
				"A lender-managed account funded through your monthly mortgage payment so property tax and home insurance get paid on time.",
			example:
				"When county property taxes rise, your monthly escrow payment rises too.",
			stageId: "stage-5",
			lessonSlug: "property-tax",
		},
		{
			id: "piti",
			term: "PITI",
			short:
				"The four core pieces of a monthly housing payment: Principal, Interest, Taxes, and Insurance (before PMI, HOA, and upkeep).",
			example:
				"A $2,020/mo loan payment easily becomes $2,750/mo PITI once property taxes and home insurance are added.",
			stageId: "stage-5",
			lessonSlug: "property-tax",
		},
		{
			id: "child-tax-credit",
			term: "Child Tax Credit (CTC)",
			short: `A dollar-for-dollar federal credit (${ctcMax} per qualifying child under 17 in ${year}) that phases out above ${ctcPhaseoutMfj} MFJ or ${ctcPhaseoutSingle} Single.`,
			example: `Parents earning $190,000 combined shave ${ctcMax} straight off their federal tax bill for one child.`,
			stageId: "stage-5",
			lessonSlug: "having-kids-childcare-529",
		},
		{
			id: "dependent-care-fsa",
			term: "Dependent Care FSA (DCFSA)",
			short: `A pre-tax job account (${dcfsaCap} federal household cap in ${year}; CA caps state tax relief at ${caDcfsaCap}) for daycare or after-school care free of federal and FICA tax.`,
			example: `Running ${dcfsaCap} of daycare through a DCFSA in the 22% bracket plus 7.65% FICA saves ~${dcfsaEstSaved} in federal taxes.`,
			stageId: "stage-5",
			lessonSlug: "having-kids-childcare-529",
		},
		{
			id: "529-plan",
			term: "529 Education Savings Plan",
			short:
				"A tax-advantaged education account with tax-free growth and withdrawals for college, trade programs, up to $20,000/yr K–12 costs (2026+), or up to $35,000 in lifetime Roth IRA rollovers.",
			example:
				"Saving $250/mo for 18 years at 7.5% grows to ~$113,000 with $0 federal tax on ~$59k of gains.",
			stageId: "stage-5",
			lessonSlug: "having-kids-childcare-529",
		},

		// Stage 6
		{
			id: "index-fund",
			term: "Index Fund",
			short:
				"A low-cost fund that owns hundreds or thousands of companies to mirror a broad market automatically.",
			example:
				"An S&P 500 or total-market fund gives instant diversification for ~0.03%–0.05% a year.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "etf",
			term: "ETF (Exchange-Traded Fund)",
			short:
				"A fund that trades on stock exchanges like a single stock while holding a broad basket of stocks or bonds.",
			example:
				"One share of a total-market index ETF gives you ownership across 3,500+ US companies for ~0.03%/year.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "expense-ratio",
			term: "Expense Ratio",
			short:
				"The annual fee a fund automatically deducts from your entire balance every year, whether markets rise or fall.",
			example:
				"Paying 1.00% instead of 0.04% on $400/mo over 30 years quietly costs over $90,000.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "diversification",
			term: "Diversification",
			short:
				"Spreading investments across many companies and sectors so one failing business cannot sink your portfolio.",
			example:
				"Owning 500 companies beats betting half your savings on one trendy stock.",
			stageId: "stage-6",
			lessonSlug: "investing-stocks-index-funds",
		},
		{
			id: "capital-gains",
			term: "Long-Term vs. Short-Term Capital Gains",
			short:
				"Profits from selling investments. Assets held over 1 year get lower 0%/15%/20% long-term rates; sales within 1 year are taxed like regular pay.",
			example:
				"Selling at month 11 instead of month 13 can bump federal tax on your gain from 15% to 22%–32%.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "cost-basis",
			term: "Cost Basis",
			short:
				"What you originally paid for an investment (plus reinvested dividends), subtracted from your sale price so only profit is taxed.",
			example:
				"Selling $15,000 of ETF shares bought for $10,000 creates $5,000 in taxable gain, not $15,000.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "tax-loss-harvesting",
			term: "Tax-Loss Harvesting",
			short: `Selling investments at a loss in a taxable account to offset capital gains dollar-for-dollar, plus up to ${capLossCap} of regular income.`,
			example:
				"Harvesting a $4,000 loss wipes out tax on a $4,000 gain when you switch into a similar, non-identical ETF.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "qualified-dividends",
			term: "Qualified Dividends",
			short:
				"Stock or ETF profit payouts that meet IRS holding rules and qualify for lower 0%/15%/20% long-term tax rates.",
			example:
				"$2,000 in qualified dividends from an S&P 500 ETF is taxed at 0%–15% instead of 22%–32%.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "wash-sale-rule",
			term: "Wash-Sale Rule",
			short:
				"An IRS rule blocking a tax-loss write-off if you or your spouse buy back the same or a substantially identical investment within 30 days before or after selling.",
			example:
				"Selling an S&P 500 ETF at a loss and buying a Total US Market ETF the same day avoids a wash sale while keeping you invested.",
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "niit",
			term: "Net Investment Income Tax (NIIT)",
			short: `An extra 3.8% federal surtax on investment gains, dividends, and interest once MAGI passes ${niitSingle} Single or ${niitMfj} MFJ.`,
			example: `A single filer with $230,000 MAGI and $30,000 in long-term gains owes 15% LTCG plus 3.8% NIIT (18.8% total) on the gain over ${niitSingle}.`,
			stageId: "stage-6",
			lessonSlug: "capital-gains-taxable-brokerage",
		},
		{
			id: "four-percent-rule",
			term: "4% Withdrawal Rule",
			short:
				"A retirement guideline for withdrawing ~4% of a 25× portfolio in year one (adjusted for inflation) to last 30+ years.",
			example:
				"A $1,000,000 portfolio supports roughly $40,000/year before inflation adjustments.",
			stageId: "stage-6",
			lessonSlug: "retirement-starting-early",
		},
		{
			id: "inflation",
			term: "Inflation",
			short:
				"The steady ~2.5%–3% yearly rise in prices that quietly shrinks what idle cash can buy.",
			example:
				"At 3% inflation, $10,000 sitting at 0.01% in checking loses nearly half its buying power over 24 years.",
			stageId: "stage-6",
			lessonSlug: "retirement-starting-early",
		},
		{
			id: "real-return",
			term: "Real (Inflation-Adjusted) Return",
			short:
				"Your investment return minus inflation—showing how fast your actual buying power grows.",
			example:
				"A 10% stock return during 3% inflation equals roughly a 7% real return.",
			stageId: "stage-6",
			lessonSlug: "retirement-starting-early",
		},

		// Stage 7 (Miscellaneous)
		{
			id: "solo-401k",
			term: "Solo 401(k)",
			short: `A retirement plan for self-employed owners with no full-time W-2 staff, combining employee deferrals (up to ${k401Cap}) and up to 20% employer contributions—up to ${solo401kCap} total in ${year}.`,
			example: `A solo consultant netting $140,000 can shelter far more than a ${iraCap} IRA by pairing employee and employer Solo 401(k) contributions.`,
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "llc",
			term: "LLC (Limited Liability Company)",
			short:
				"A state legal structure that shields personal assets from business lawsuits when finances stay separate. By default, it is taxed like a sole proprietorship with no tax break.",
			example:
				"A single-member LLC protects personal savings if you keep business banking separate, even though profits still go on Schedule C.",
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "s-corp",
			term: "S-Corp Election",
			short:
				"A tax election (Form 2553) splitting profit into a reasonable W-2 salary (taxed at 15.3% payroll tax) and SE-tax-free distributions. Note that W-2 salary trims your 20% QBI base and caps Solo 401(k) employer contributions at 25% of wages.",
			example:
				"Taking a $75,000 W-2 salary from $130,000 profit frees the remaining $55,000 from 15.3% SE tax, offset by payroll/CPA fees and a smaller QBI base.",
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "business-runway",
			term: "Founder / Business Runway",
			short:
				"Cash set aside (typically 6–12 months of lean living costs plus startup overhead) before leaving a W-2 job so slow months never force high-APR debt.",
			example:
				"Holding $42,000 in an HYSA alongside 6 months of lean overhead buys calm runway while building steady client income.",
			stageId: "stage-7",
			lessonSlug: "going-solo-starting-business",
		},
		{
			id: "savings-rate",
			term: "Savings Rate",
			short:
				"The share of after-tax income you invest. Higher rates both build wealth faster and prove you can live on less.",
			example:
				"Raising your savings rate from 15% to 45% cuts the timeline to financial independence roughly in half.",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "coast-fire",
			term: "Coast FIRE",
			short:
				"The point where your current investments alone will grow to 25× annual spending by age 65 with $0 more saved.",
			example:
				"$185,000 invested by age 30 at a 6% real return grows past $1.5M by 65 without adding another dime.",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "fire",
			term: "FIRE (Financial Independence, Retire Early)",
			short:
				"Reaching ~25× annual expenses invested (4% rule), so portfolio withdrawals can cover living costs and work becomes optional.",
			example:
				"Spending $48,000/year puts full FIRE around $1,200,000 invested (25 × $48,000).",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "sequence-of-returns-risk",
			term: "Sequence-of-Returns Risk",
			short:
				"The danger of a steep market crash right before or early in retirement, forcing you to sell low and shrinking how long your portfolio lasts.",
			example:
				"Two retirees averaging 7% returns over 30 years get very different results if one hits a -30% drop in Year 1 instead of Year 20.",
			stageId: "stage-7",
			lessonSlug: "fire-savings-rate",
		},
		{
			id: "volatility",
			term: "Volatility",
			short:
				"How sharply an investment's price swings up and down in the short term.",
			example:
				"Broad stocks can drop 30% in a bad year; speculative crypto tokens often swing 70%+.",
			stageId: "stage-7",
			lessonSlug: "crypto-speculation",
		},
		{
			id: "position-sizing",
			term: "Position Sizing",
			short:
				"Capping how much of your net worth goes into any risky bet so a crash cannot derail your finances.",
			example:
				"Keeping speculation at 5% or less means a total wipeout still leaves 95% of your wealth intact.",
			stageId: "stage-7",
			lessonSlug: "crypto-speculation",
		},
		{
			id: "rebalancing",
			term: "Rebalancing",
			short:
				"Periodically selling holdings that grew past their target weight and adding to underweight ones to keep your risk on track.",
			example:
				"If a crypto rally pushes a 5% slice to 15%, rebalancing trims it back to 5% and moves gains into core index funds.",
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
