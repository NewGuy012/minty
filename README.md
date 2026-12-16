<div align="center">
  <img src="./src/assets/minty-logo.svg" alt="Minty logo" width="76" height="76" />

  # Minty

  **Interactive personal finance learning app exploring 20 core money decisions—plus 5 optional advanced extracurriculars—under 2026 US rules.**

  Live App: **[https://minty.juyoung-m-yoo.workers.dev/](https://minty.juyoung-m-yoo.workers.dev/)**

  ![Bun](https://img.shields.io/badge/Bun-1.4%2B-000000?style=flat-square&logo=bun&logoColor=white)
  ![React 19](https://img.shields.io/badge/React-19-0f766e?style=flat-square&logo=react&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-Strict-10b981?style=flat-square&logo=typescript&logoColor=white)
  ![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Static%20Assets-f38020?style=flat-square&logo=cloudflare&logoColor=white)
  ![25 Scenarios](https://img.shields.io/badge/Scenarios-20%20Core%20%2B%205%20Extra-0f766e?style=flat-square)
  ![2026 US Rules](https://img.shields.io/badge/Benchmarks-2026%20US%20IRS%20%26%20FICA-0284c7?style=flat-square)
</div>

---

## What You Explore Across 6 Core Life Stages (+ Optional Stage 7)

1. **First Job & Everyday Money** — Job offer take-home vs. match, checking vs. HYSA emergency funds, and moving out solo vs. roommates.
2. **Interest, Credit & College** — Simple vs. compound math, credit cards/BNPL & 0% deferred-interest traps, 5 FICO factors, and college ROI + student loans.
3. **Taxes & Public Support** — Automatic W-2 withholding vs. April refunds, 2026 marginal brackets & FICA/state taxes, deductions vs. credits, and UI + EITC safety nets.
4. **Big Purchases: Cars, Insurance & Homes** — 6-year net cost of leases vs. buying used, auto liability limits vs. deductibles, rent-vs-buy horizons, mortgage amortization/PMI, and property tax escrow.
5. **Investing & Retirement** — 401(k) employer matches & Roth vs. Traditional, index fund fee drag, and why starting at 22 beats playing catch-up at 42.
6. **High-Risk & Speculation** — Position sizing speculative crypto bets (0% vs. 5% vs. 50%) across bull, flat, and crash regimes.
7. **Advanced & Extracurricular (Optional · Tracked Separately)** — HDHP + HSA triple tax advantage, 2026 capital gains & tax-loss harvesting, RSUs & 22% withholding gaps, MFJ marriage taxes & splitting bills, and FIRE savings rate / Coast FIRE math.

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

> **Educational Disclaimer:** Minty uses 2026 US federal tax brackets, standard deductions, FICA caps, and representative state rates for interactive learning only—not individualized tax, legal, or investment advice.
