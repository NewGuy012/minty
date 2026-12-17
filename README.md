<div align="center">
  <img src="./src/assets/minty-logo.svg" alt="Minty logo" width="76" height="76" />

  # Minty

  **Interactive personal finance learning app exploring 22 core money decisions—plus 6 optional advanced extracurriculars, a zero-storage Guided Financial Checkup, real-world financial stories, and a Next-Dollar Priority Ladder—under toggleable 2026 & 2027 US rules.**

  Live App: **[https://minty.juyoung-m-yoo.workers.dev/](https://minty.juyoung-m-yoo.workers.dev/)**

  ![Bun](https://img.shields.io/badge/Bun-1.4%2B-000000?style=flat-square&logo=bun&logoColor=white)
  ![React 19](https://img.shields.io/badge/React-19-0f766e?style=flat-square&logo=react&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-Strict-10b981?style=flat-square&logo=typescript&logoColor=white)
  ![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Static%20Assets-f38020?style=flat-square&logo=cloudflare&logoColor=white)
  ![28 Scenarios](https://img.shields.io/badge/Scenarios-22%20Core%20%2B%206%20Extra-0f766e?style=flat-square)
  ![2026 & 2027 US Rules](https://img.shields.io/badge/Benchmarks-2026%20%26%202027%20US%20IRS%20%26%20FICA-0284c7?style=flat-square)
</div>

---

## What You Explore Across 6 Core Life Stages (+ Stage 7, Stage 8 & Tools)

1. **First Job & Everyday Money** — Job offer take-home vs. match, checking vs. HYSA emergency funds, moving out solo vs. roommates, and 50/30/20 budgeting + beating lifestyle creep.
2. **Interest, Credit & College** — Simple vs. compound math, credit cards/BNPL & 0% deferred-interest traps, 5 FICO factors, college ROI + student loans, and multi-debt Avalanche vs. Snowball payoff.
3. **Taxes & Public Support** — Automatic W-2 withholding vs. April refunds, 2026/2027 marginal bracket buckets & FICA/state taxes, deductions vs. credits, and UI + EITC safety nets.
4. **Big Purchases: Cars, Insurance & Homes** — 6-year net cost of leases vs. buying used, auto liability limits vs. deductibles, rent-vs-buy horizons (with 2008 crash stress test), mortgage amortization/PMI, and property tax escrow.
5. **Investing & Retirement** — 401(k) employer matches & Roth vs. Traditional, index fund fee drag (Buffett bet, Dot-Com/Cisco & AI volatility), and why starting at 22 beats playing catch-up at 42.
6. **High-Risk & Speculation** — Position sizing speculative crypto bets (0% vs. 5% vs. 50%) across bull, flat, and 2022 crash regimes.
7. **Advanced & Extracurricular (Optional · Tracked Separately)** — Self & Family ($8,750 / $9,000) HDHP + HSA triple tax advantage, 2026/2027 capital gains & tax-loss harvesting, RSUs & 22% withholding gaps, MFJ marriage taxes & splitting bills, having kids ($7,500 DCFSA, $2,200/$2,300 CTC & 529 compounding), and FIRE savings rate / Coast FIRE math.
8. **Beyond Wealth (Special · `/stage-8`)** — Closing reflection on generosity after building wealth.
- **Guided Financial Checkup (`/checkup`)** — Zero-storage, 9-step preset-range diagnostic generating an in-memory 5-pillar Bento dashboard, cash-flow and 10-year compounding charts, and ranked spending/planning moves.
- **Next Dollar Priority Ladder (`/next-dollar`)** — Interactive 8-step Money Order of Operations checklist with Single vs. Newlywed Couple tips and live monthly surplus allocation under toggleable 2026/2027 IRS caps.
- **Plain-English Glossary (`/glossary`)** — Searchable, stage-filterable reference of 97 financial terms with 2026/2027 examples, inline lesson popovers, and hash deep-linking.

## Quick Start (Bun)

```bash
# Install dependencies
bun install

# Start local HMR dev server
bun run dev

# Run typecheck, lint, tests, production build, and Wrangler dry-run
bun run check

# Preview production bundle locally
bun run preview

# Deploy static SPA to Cloudflare Workers
bun run deploy
```

> **Educational Disclaimer:** Minty uses 2026 & 2027 US federal tax brackets, standard deductions, FICA caps, and representative state rates (toggleable in Settings) for interactive learning only—not individualized tax, legal, or investment advice.
