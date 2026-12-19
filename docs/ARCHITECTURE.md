# Minty Architecture

Minty is a static, client-side personal finance learning app built with **React 19**, **TypeScript (strict mode)**, and **Bun**, hosted on **Cloudflare Workers Static Assets**. It has no backend, no database, and only two runtime dependencies (`react` and `react-dom`)—routing, SVG charts, glossary popovers, financial calculators, and theming all live in `src/`.

## Key Design Decisions

- **Zero-backend SPA:** Lessons, 2026–2027 US tax estimates, and interactive simulations run locally in the browser. Progress and preferences persist in `localStorage`, while `/checkup` stays strictly in memory with zero storage.
- **Data-driven curriculum:** Stages, lessons, glossary terms, and priority steps are strongly typed TypeScript modules indexed in memory with `Map` lookups (`src/data/`).
- **Pure calculation core:** Financial math (`src/finance/math.ts`) and regulatory constants (`src/finance/benchmarks.ts`) are pure functions completely decoupled from React.
- **Declarative scenarios:** Lesson evaluators return structured `ScenarioResult` objects (verdict, KPIs, comparison rows, and `ScenarioChartSpec`) that `ScenarioPlayer` and `ChartRenderer` render without embedding math in UI components.
- **Defensive boundaries:** Routes, URL hashes, `localStorage` JSON payloads, scenario inputs, and static preview file paths are validated or clamped before use.

## System Overview

```mermaid
flowchart TB
    Host["Cloudflare Workers / scripts/serve.ts"] --> App["App.tsx (History API Router & Shell)"]
    App --> Views["Views: Roadmap · Lesson · Next-Dollar · Checkup · Glossary"]
    App --> Header["SiteHeader (Nav, Search, Settings)"]
    Views --> UI["Interactive UI: ScenarioPlayer · Charts · RichText"]
    Views --> Data["src/data/* (Curriculum, Glossary, Tools)"]
    UI --> Data
    Data --> Finance["src/finance/* (2026/2027 Benchmarks & 23 Calculators)"]
    Views --> Finance
    App --> State["src/state/* (Lazy localStorage; Checkup in-memory)"]
```

## Routing & Views

Minty uses a custom History API router in `src/App.tsx`. Both Cloudflare (`wrangler.json` SPA fallback) and `scripts/serve.ts` serve `index.html` for non-asset routes so deep links work on reload. `AppLink` renders standard `<a href>` tags and intercepts only unmodified primary clicks, preserving Cmd/Ctrl-click and middle-click behavior.

| Route                 | View             | Purpose                                                                                                                                                                                   |
| --------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | `RoadmapView`    | Hero, core progress bar, 8-stage timeline (Stages 1–6 + `#extracurricular` Stage 7 & `#generosity` Stage 8), and `#tools` grid (`#timeline`, `#extracurricular`, `#generosity`, `#tools`) |
| `/stage-1`–`/stage-7` | `LessonView`     | Collapsible curriculum sidebar and stage table of contents (`StageTocArticle`) listing all decisions in that stage                                                                        |
| `/lesson/:slug`       | `LessonView`     | Collapsible curriculum sidebar, reading guide, interactive scenario lab, and Quick Check (`LessonArticle`)                                                                                |
| `/stage-8`            | `LessonView`     | Special _Beyond Wealth_ reflection (`Stage8Article`), excluded from progress counters                                                                                                     |
| `/next-dollar`        | `NextDollarView` | 8-step priority checklist with Single/Couple tips and live monthly surplus allocation                                                                                                     |
| `/checkup`            | `CheckupView`    | Ephemeral 9-step diagnostic wizard and 5-pillar Bento dashboard (zero storage)                                                                                                            |
| `/glossary`           | `GlossaryView`   | Searchable, sortable, paginated, stage-filterable term table with `#termId` highlight                                                                                                     |

Unrecognized paths fall back to `RoadmapView`, and `safeDecodeHash()` guards against malformed URI fragments.

## Interactive Scenarios & Charts

```mermaid
flowchart LR
    Inputs["Choice tabs, sliders & dropdowns"] --> Norm["normalizeScenarioInputs()"]
    Norm --> Eval["lesson.scenario.evaluate()"]
    Eval --> Math["finance/math.ts + benchmarks.ts"]
    Math --> Result["ScenarioResult (verdict, metrics, table, chart)"]
    Result --> Chart["ChartRenderer (7 accessible SVG charts)"]
```

1. **Primer on load:** `LessonArticle` evaluates `primerChoiceId` (or the first choice) with normalized defaults to render the _At a Glance_ summary card right above `ScenarioPlayer`.
2. **Live recalculation:** Inside `ScenarioPlayer`, selecting a choice tab or adjusting sliders, manual numeric inputs (accepted above slider `max` up to `inputMax`), or dropdowns clamps inputs via `normalizeScenarioInputs()` and recomputes `ScenarioResult` inside `useMemo`.
3. **Custom SVG charts:** `ChartRenderer` (`src/components/Charts.tsx`) renders 7 bespoke chart types (`bar`, `line`, `area`, `waterfall`, `breakdown`, `gauge`, `buckets`) with pointer/keyboard scrubbing (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `<desc>` summaries, and `sr-only` data tables.

## Content & Domain Modules

| Domain                    | Source                                                | Summary                                                                                                                                                                                                              |
| ------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core Curriculum**       | `src/data/stages/stage1.ts`–`6.ts`                    | 6 chronological life stages with 27 tracked core lessons (`CORE_LESSONS`): Starting Out (3), College & Credit (5), Taxes & Debt (6), Benefits & Cars (5), Marriage, Home & Kids (5), and Investing & Retirement (3). |
| **Miscellaneous**         | `src/data/stages/stage7.ts`                           | Optional Stage 7 (_Miscellaneous_) with 3 deep-dive lessons (`EXTRA_LESSONS`: going solo & starting a business, FIRE savings-rate math, and high-risk crypto speculation sizing).                                    |
| **Beyond Wealth**         | `src/data/curriculum.ts`                              | Special Stage 8 (`SPECIAL_STAGE`, `/stage-8`), carrying zero lessons and excluded from completion totals.                                                                                                            |
| **Glossary & `RichText`** | `src/data/glossary.ts`, `src/components/RichText.tsx` | 105 plain-English terms. Prose embeds `[[term-id]]` or `[[Display\|term-id]]` tokens parsed into viewport-clamped popovers linking to `/glossary#<id>`.                                                              |
| **Tools**                 | `src/data/nextDollar.ts`, `src/data/checkup.ts`       | 8-step Next-Dollar ladder and 9-step income-scaled Financial Checkup.                                                                                                                                                |
| **Global Search**         | `src/components/SiteHeader.tsx`                       | Instant in-memory filtering across all 30 lessons (top 6) and 105 glossary terms (top 4).                                                                                                                            |

## Financial Engine (`src/finance/`)

- **`benchmarks.ts`:** Centralizes 2026 and 2027 US parameters (`getBenchmarks(year)`): federal ordinary and LTCG brackets (`single` and `mfj`), standard deductions, FICA caps, 401(k)/Solo 401(k)/IRA/HSA limits, self-employment SE/QBI thresholds, Child Tax Credit, DCFSA, NIIT, EITC, student loan baseline, property tax profiles, and 6 representative state tax schedules (`ca` default, `tx`, `fl`, `co`, `il`, `ny`).
- **`math.ts`:** Exports display formatters (`fmtUSD`, `fmtSignedUSD`, `fmtPct`, `fmtCompact`, `clamp`) and 23 pure calculators covering:
  - **Taxes & paychecks:** marginal brackets, W-2 withholding, credits vs. deductions, side-hustle 1099 SE/QBI taxes, safety nets, capital gains, RSU vesting, marriage taxes.
  - **Debt, credit & compounding:** compound vs. simple interest, loan amortization, credit card & deferred-interest cliffs, credit score factors, Avalanche vs. Snowball payoff.
  - **Life goals & allocation:** rent vs. buy, Roth vs. Traditional, HSA vs. PPO, going solo vs. W-2 break-even, FIRE timelines, budgeting, childcare/529s, and the Next-Dollar sequential + waterfall allocator.

## Client State, Persistence & Theming

Hooks in `src/state/` use `usePersistStorage` (`storage.ts`) to write lazily to `localStorage` only after state changes—keeping untouched visits storage-free—and discard corrupt or out-of-range JSON via pure parsers.

| State           | `localStorage` Key     | Behavior                                                                                                                                                                                                                                                                                              |
| --------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Progress**    | `minty_progress_v1`    | Stores valid `completedSlugs` and `lastSlug`. `getContinueLesson()` resumes the last uncompleted core lesson, skipping Stage 7.                                                                                                                                                                       |
| **Next-Dollar** | `minty_next_dollar_v1` | Persists canonicalized step IDs, household lens (`single` \| `couple`), and `monthlySurplus` (`$100`–`$5,000`).                                                                                                                                                                                       |
| **Preferences** | `minty_preferences_v1` | Persists optional `theme` (`light` \| `dark`), `fontSize` (`sm` \| `md` \| `lg`), `taxYear` (`2026` \| `2027`, auto-switching in 2027), and `defaultState` (default `ca`). Theme and font size sync to `<html data-*>`; `src/styles.css` uses CSS `light-dark()` with no runtime style recomputation. |
| **Checkup**     | _None_                 | Strictly ephemeral `useState` in `CheckupView`—never reads or writes checkup answers to storage, cookies, or URL params.                                                                                                                                                                              |

## Repository Layout

```text
minty/
├── index.html & wrangler.json   # SPA HTML entry point & Cloudflare static asset config
├── scripts/serve.ts             # Bun HMR dev server (:3000) & static prod preview (:4173)
└── src/
    ├── App.tsx & main.tsx       # History API router, shell layout & React 19 mount
    ├── styles.css               # Design tokens (light-dark()), responsive layout & chart CSS
    ├── assets/                  # SVG logo & asset type declarations
    ├── components/              # Views (Roadmap, Lesson, NextDollar, Checkup, Glossary),
    │                            # SiteHeader, AppLink, ScenarioPlayer, Charts, RichText, stageIcons
    ├── data/                    # Shared types, curriculum/glossary/tool data, stages/stage1..7.ts,
    │                            # integrity.test.ts, checkup.test.ts
    ├── finance/                 # benchmarks.ts, math.ts, math.test.ts
    └── state/                   # storage.ts, progress.ts, nextDollar.ts, preferences.ts, progress.test.ts
```

## Build, Verification & Deployment

All tooling runs natively through **Bun** (`package.json`):

| Command           | Purpose                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `bun run dev`     | Start Bun HMR dev server on `:3000` with browser console forwarding.                                          |
| `bun run check`   | Run strict `typecheck`, zero-warning `lint`, `bun test`, production `build`, and `wrangler deploy --dry-run`. |
| `bun run preview` | Bundle into `dist/client/` and serve locally on `:4173` with path-traversal protection and SPA fallback.      |
| `bun run deploy`  | Build production assets and deploy to Cloudflare Workers Static Assets.                                       |

**Test coverage (`bun test` across 4 suites):**

- `src/finance/math.test.ts` — 2026/2027 tax brackets, FICA caps, state conformity, loans, credit traps, benefits/family/extracurricular calculators, and Next-Dollar allocation.
- `src/data/integrity.test.ts` — Structural integrity (8 stages, 30 lessons, 105 glossary terms, zero broken `[[term]]` links) and extreme-input fuzzing across years and states.
- `src/data/checkup.test.ts` — Income-scaled checkup ranges, finite dashboard metrics/charts, and zero-storage compliance.
- `src/state/progress.test.ts` — Defensive JSON parsing, route/hash decoding, `RichText` parsing, glossary table sorting/pagination, and scenario input clamping.
