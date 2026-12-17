# Minty Architecture

Minty is a static, client-side personal finance learning web application built with **React 19**, **TypeScript (strict mode)**, and **Bun**, deployed to **Cloudflare Workers Static Assets**. It has no backend server, no database, and only two runtime dependencies (`react` and `react-dom`)—routing, interactive SVG charts, inline glossary markup, financial simulations, and theming are all implemented directly in the codebase.

## Design Principles

- **Static SPA, zero backend:** All content, 2026 & 2027 US tax/IRS benchmarks, and interactive calculations run locally in the browser; user learning/preference state persists in `localStorage`, while the `/checkup` diagnostic runs strictly in ephemeral React component memory with zero persistence.
- **Data-driven curriculum:** Lessons, scenarios, costly mistakes, myths, FAQs, real-world case studies, glossary terms, and the Next-Dollar ladder are authored as strongly typed TypeScript modules and indexed in memory via `Map` lookups.
- **Pure calculation core:** Financial math (`src/finance/math.ts`) and 2026/2027 regulatory constants (`src/finance/benchmarks.ts`) are pure functions completely decoupled from React components.
- **Declarative UI specifications:** Scenario evaluators return structured `ScenarioResult` objects—including declarative `ScenarioChartSpec` payloads—that `ScenarioPlayer` and `ChartRenderer` render without embedding math inside UI components.
- **Defensive trust boundaries:** URL routes/hashes, `localStorage` JSON payloads, scenario inputs, and static preview file paths are all validated and clamped before use.

---

## High-Level System Architecture

```mermaid
flowchart TB
    subgraph Delivery["Delivery & Hosting"]
        CF["Cloudflare Workers Static Assets (wrangler.json)"]
        DevSrv["Local Bun Server (scripts/serve.ts)"]
    end

    subgraph Shell["Application Shell"]
        HTML["index.html + src/main.tsx"]
        App["App.tsx (History API Router & Layout)"]
        Header["SiteHeader (Roadmap/Tools Menus, Search, Settings)"]
        CSS["styles.css (CSS Variables + light-dark() Tokens)"]
    end

    subgraph Views["Route Views"]
        Roadmap["RoadmapView (/)"]
        Lesson["LessonView (/lesson/:slug & /stage-8)"]
        NextDollar["NextDollarView (/next-dollar)"]
        Checkup["CheckupView (/checkup · Zero Storage)"]
        Glossary["GlossaryView (/glossary)"]
    end

    subgraph Primitives["Interactive UI Primitives"]
        Player["ScenarioPlayer (Choices, Sliders/Inputs, Table)"]
        Charts["Charts.tsx (7 Accessible SVG Chart Types)"]
        RichText["RichText (Inline Glossary Popovers)"]
        Link["AppLink (SPA Navigation Anchor)"]
    end

    subgraph Core["Domain, Math & State Layers"]
        Data["Curriculum, Glossary & Next-Dollar Data (src/data/*)"]
        Finance["2026/2027 Benchmarks & Pure Math Engine (src/finance/*)"]
        State["Persistence Hooks (src/state/*)"]
        LS[("Browser localStorage")]
    end

    CF --> HTML
    DevSrv --> HTML
    HTML --> App
    App --> Header
    App --> CSS
    App --> Roadmap
    App --> Lesson
    App --> NextDollar
    App --> Checkup
    App --> Glossary

    Lesson --> Player
    Lesson --> RichText
    Player --> Charts
    Checkup --> Charts
    Header --> Link
    Roadmap --> Link
    Lesson --> Link
    NextDollar --> Link
    Glossary --> Link

    Views --> Data
    Header --> Data
    RichText --> Data
    Data --> Finance
    NextDollar --> Finance
    App --> State
    NextDollar --> State
    State <--> LS
```

---

## Routing & Navigation

Minty uses a custom History API router in `src/App.tsx` instead of a third-party routing library.

- **Server-side SPA fallback:** Both Cloudflare (`wrangler.json` with `"not_found_handling": "single-page-application"`) and `scripts/serve.ts` serve `index.html` for non-asset routes so deep links work on reload.
- **Route resolution:** `parseRoute(pathname)` maps incoming paths to one of six routes (`/`, `/lesson/:slug`, `/stage-8`, `/next-dollar`, `/checkup`, `/glossary`), rendering `LessonView` for both `/lesson/:slug` (validated against `LESSON_BY_SLUG`) and `/stage-8` (`Stage8Article`), and falling back to the roadmap for unrecognized paths. `safeDecodeHash(hash)` safely decodes anchor fragments without throwing on malformed URI encoding, and `resolveRoadmapHash(hash)` resolves `#tools`, `#timeline`, `#extracurricular`, and `#generosity` scroll targets.
- **Link interception:** `AppLink` (`src/components/AppLink.tsx`) renders standard `<a href>` tags and only intercepts unmodified primary-button clicks (`pushState` + React state update), preserving Cmd/Ctrl-click, middle-click, and URL previews.
- **Browser history sync:** `App` listens to `popstate` and `hashchange` to stay synchronized with browser back/forward navigation and fragment links.

```mermaid
flowchart LR
    URL["Browser URL / Link Click"] --> AppLink["AppLink / popstate / hashchange"]
    AppLink --> Parse["parseRoute(pathname) + safeDecodeHash(hash)"]

    Parse -->|"Home, /#tools, /#timeline, /#extracurricular, /#generosity, or fallback"| V1["RoadmapView"]
    Parse -->|"/lesson/:slug (in LESSON_BY_SLUG) or /stage-8"| V2["LessonView"]
    Parse -->|"/next-dollar"| V3["NextDollarView"]
    Parse -->|"/checkup"| V4["CheckupView (In-Memory Only)"]
    Parse -->|"/glossary (#termId)"| V5["GlossaryView"]
```

---

## Interactive Scenario Pipeline

Every lesson embeds a declarative `ScenarioSpec` (`src/data/types.ts`) containing a prompt, preset decision choices (`choices`), interactive inputs (`controls`: `range` sliders with inline editable numbers, or `select` dropdowns), and a pure `evaluate(choiceId, inputs)` function.

1. **At-a-Glance Primer:** When `LessonArticle` mounts, it evaluates `primerChoiceId` (or the first choice) with normalized defaults to render the summary card directly above the interactive lab.
2. **Live Recalculation:** Inside `ScenarioPlayer`, selecting a choice tab loads and clamps its `defaults` via `normalizeScenarioInputs()`. Dragging sliders, typing exact figures, or changing dropdowns updates local component state and synchronously recomputes `ScenarioResult` inside `useMemo`.
3. **Math Delegation:** Each stage file's `evaluate()` calls pure calculators in `src/finance/math.ts` (backed by `src/finance/benchmarks.ts`) and returns verdict metadata, KPI metrics, a side-by-side comparison table, a primary `ScenarioChartSpec`, and an optional `alternateChart` tab.
4. **Accessible SVG Rendering:** `ChartRenderer` (`src/components/Charts.tsx`) dispatches `spec.kind` to one of 7 bespoke SVG chart components:
   - `bar` (grouped or stacked, positive/negative values, hover/focus inspect bar)
   - `line` (multi-series with optional shaded spread gap, event annotations, pointer/keyboard scrub)
   - `area` (stacked cumulative area with pointer/keyboard scrub)
   - `waterfall` (running-total step bridge)
   - `breakdown` (interactive donut chart + synced legend list)
   - `gauge` (semi-circular zoned meter, e.g., credit score tiers)
   - `buckets` (progressive federal tax bracket fill visualization)

   Time-series charts share `useChartScrub` (mouse hover, touch drag with pointer capture, and Arrow/Home/End keyboard navigation), and charts include `<desc>` summaries plus visually hidden `sr-only` data tables for screen readers.

```mermaid
sequenceDiagram
    actor User
    participant LV as LessonView
    participant SP as ScenarioPlayer
    participant Spec as Lesson.scenario
    participant Math as finance/math.ts + benchmarks.ts
    participant Chart as Charts.tsx (ChartRenderer)

    LV->>Spec: evaluate(primerChoiceId, normalizedDefaults)
    Spec->>Math: Pure financial calculations
    Math-->>Spec: Computed numbers & series
    Spec-->>LV: Primer ScenarioResult (At a Glance card)

    User->>SP: Select choice tab or adjust slider / select input
    SP->>SP: normalizeScenarioInputs() clamps bounds & validates options
    SP->>Spec: evaluate(choiceId, inputs)
    Spec->>Math: Run calculators with 2026/2027 benchmarks
    Math-->>Spec: Totals, schedules, brackets, series
    Spec-->>SP: ScenarioResult (verdict, metrics, table, chart specs)
    SP->>Chart: Render primary or alternate ScenarioChartSpec
    Chart-->>User: Interactive SVG + live inspect bar + sr-only table
```

---

## Domain Model & Content Cross-Linking

All curriculum content lives under `src/data/` and is cached in memory via indexed lookup maps (`STAGE_BY_ID`, `LESSON_BY_SLUG`, `LESSONS_BY_STAGE`, `getCurriculum(year, defaultState)`, `getGlossaryIndex(year)`, `NEXT_DOLLAR_STEP_IDS`).

```mermaid
erDiagram
    STAGE ||--|{ LESSON : contains
    STAGE ||--o{ GLOSSARY_TERM : categorizes
    LESSON ||--|| SCENARIO_SPEC : embeds
    LESSON ||--|{ GLOSSARY_TERM : defines
    NEXT_DOLLAR_STEP }o--|{ LESSON : references

    STAGE {
        StageId id
        number number
        string title
        string ageRange
        boolean optional
        boolean special
    }

    LESSON {
        string slug
        number number
        StageId stageId
        string title
        number readMinutes
    }

    SCENARIO_SPEC {
        string prompt
        string primerChoiceId
        array choices
        array controls
        function evaluate
    }

    GLOSSARY_TERM {
        string id
        string term
        string short
        string example
        string lessonSlug
    }

    NEXT_DOLLAR_STEP {
        string id
        number number
        string title
        string singleTip
        string coupleTip
    }
```

### Content Inventory

| Domain | Source | Details |
| --- | --- | --- |
| **Core Curriculum** | `src/data/stages/stage1.ts` – `stage6.ts` | 6 chronological life stages, 22 core decisions (`CORE_LESSONS`) tracked in roadmap progress. |
| **Extracurriculars** | `src/data/stages/stage7.ts` | Optional Stage 7 with 6 deep-dive lessons (`EXTRA_LESSONS`: HSA, capital gains, RSUs, marriage taxes, childcare/529, FIRE), tracked independently of core progress. |
| **Beyond Wealth (Special)** | `src/data/curriculum.ts`, `src/components/LessonView.tsx` | Special Stage 8 (`SPECIAL_STAGE`, `/stage-8`) rendered via `Stage8Article` and linked from the `#generosity` roadmap card and curriculum sidebar; carries zero lessons and is excluded from progress counters. |
| **Glossary & Inline RichText** | `src/data/glossary.ts`, `src/components/RichText.tsx` | 97 plain-English terms. Prose, analogy callouts, costly mistake guidance, myth realities, FAQs, and real-world stories embed `[[term-id]]` or `[[Display Text|term-id]]` tokens; `RichText` parses them into accessible, viewport-clamped inline definition popovers that deep-link to `/glossary#<id>`. |
| **Next-Dollar Ladder** | `src/data/nextDollar.ts`, `src/components/NextDollarView.tsx` | 8-step Money Order of Operations with Single vs. Newlywed/Couple tips, lesson deep links, and live monthly surplus allocation. |
| **Financial Checkup** | `src/data/checkup.ts`, `src/components/CheckupView.tsx` | Ephemeral 9-step preset-range checkup (zero storage) evaluating cash flow, emergency runway, debt, and 401(k) match into a 5-pillar Bento dashboard with charts and ranked action cards. |
| **Global Search** | `src/components/SiteHeader.tsx` | In-memory case-insensitive filtering across all 28 lessons (title, subtitle, tag, stage) and 97 glossary terms, returning up to 6 lessons and 4 terms instantaneously. |

---

## Financial Calculation Engine (`src/finance/`)

- **`benchmarks.ts`** centralizes 2026 & 2027 US financial parameters (`getBenchmarks(year)`): federal ordinary and LTCG brackets (`single` and `mfj`), standard deductions (`$16,100`/`$32,200` in 2026; `$16,600`/`$33,200` in 2027), FICA rates & Social Security wage base (`$184,500` / `$192,300`), 401(k) (`$24,500` / `$25,500`) and IRA (`$7,500`) limits, HSA caps (`$4,400`/`$8,750` vs. `$4,500`/`$9,000`), Child Tax Credit (`$2,200` / `$2,300`) & DCFSA (`$7,500`), NIIT (`3.8%`), supplemental withholding (`22%`), EITC, student loan rate (`6.52%`), representative state income tax schedules (`tx`, `fl`, `co`, `il`, `ca`, `ny`, defaulting to `ca`, including Colorado's 2027 Amendment 87 progressive shift and NY's 2027 rate reductions), and property tax profiles.
- **`math.ts`** exports formatting utilities (`clamp`, `fmtUSD`, `fmtPct`, `fmtCompact`) and 21 pure financial engines covering:
  - **Taxes & Paychecks:** `calcMarginalTax`, `calcPaycheck`, `calcDeductionVsCredit`, `calcSafetyNet`, `calcCapitalGains`, `calcRsuVesting`, `calcMarriageTaxes`.
  - **Compounding, Debt & Credit:** `calcCompound`, `calcSimpleInterest`, `calcAmortizedLoan`, `calcCreditCardPayoff`, `calcDeferredInterestPayoff`, `calcCreditScore`, `calcDebtPayoffStrategies`.
  - **Housing, Retirement & Life Goals:** `calcRentVsBuy`, `calcRothVsTrad`, `calcHsaVsPpo`, `calcFireTimeline`, `calcBudgetPlan`, `calcChildcareAnd529`.
  - **Priority Allocation:** `calcNextDollarAllocation` enforces strict sequential gating (100% of surplus to the first unchecked foundational step in Steps 1–5: checking buffer → starter emergency → employer match → 8%+ debt → full emergency fund), then waterfalls surplus across Steps 6–8 using 2026/2027 Single or Couple HSA + Roth IRA monthly caps before splitting overflow between near-term goals (65%) and wealth acceleration (35%).

---

## Client State, Persistence & Theming

State is scoped to lightweight React hooks in `src/state/`, each backed by a versioned `localStorage` key, a pure JSON parser that discards corrupt or out-of-range data, and `usePersistStorage` (`storage.ts`), which writes lazily only after state mutates (keeping untouched visits such as `/checkup` completely storage-free) and degrades gracefully under private-mode or quota errors.

```mermaid
flowchart LR
    subgraph Hooks["React State Hooks (src/state/)"]
        P["useProgress (progress.ts)"]
        N["useNextDollar (nextDollar.ts)"]
        Pr["usePreferences (preferences.ts)"]
    end

    subgraph Storage["Browser localStorage"]
        K1["minty_progress_v1"]
        K2["minty_next_dollar_v1"]
        K3["minty_preferences_v1"]
    end

    subgraph Effects["Runtime Effects"]
        C["Roadmap Progress + Continue Target"]
        W["Next-Dollar Surplus Waterfall"]
        DOM["html data-theme & data-font-size + CSS light-dark()"]
    end

    P <-->|"parseProgressJson (validates slugs)"| K1
    N <-->|"parseNextDollarJson (validates steps, clamps $100-$5,000)"| K2
    Pr <-->|"parsePreferencesJson + prefers-color-scheme"| K3

    P --> C
    N --> W
    Pr --> DOM
```

- **Progress (`minty_progress_v1`):** Stores `completedSlugs` (marked when answering a lesson's Quick Check correctly or clicking the Next/Finish footer action) and `lastSlug` (updated on lesson visit). `getContinueLesson()` resumes an uncompleted core `lastSlug` or advances to the next uncompleted core lesson, skipping optional Stage 7 lessons.
- **Next-Dollar (`minty_next_dollar_v1`):** Persists checked step IDs (canonicalized to ladder order), household lens (`single` | `couple`), and `monthlySurplus` (`$100`–`$5,000`).
- **Preferences (`minty_preferences_v1`):** Persists optional `theme` override (`light` | `dark` | `null` for OS `prefers-color-scheme`), `fontSize` (`sm` | `md` | `lg`), `taxYear` (`2026` | `2027` | `null` for calendar-year default, auto-switching to `2027` starting Jan 1, 2027), and `defaultState` (`ca` | `tx` | `fl` | `co` | `il` | `ny`, defaulting to `ca`), synced to `document.documentElement.dataset`, `TaxYearContext`, and `DefaultStateContext`. `src/styles.css` uses native CSS `color-scheme` and `light-dark()` custom properties to switch light/dark themes without runtime style recomputation.
- **Checkup (`CheckupView`):** Strictly ephemeral in-memory `useState` only—never reads or writes `localStorage`, `sessionStorage`, cookies, or URL params; answers clear on refresh, navigation away, or **Clear & Start Over**.

---

## Repository Structure

```text
minty/
├── index.html                  # SPA HTML entry point
├── wrangler.json               # Cloudflare Workers Static Assets SPA config
├── scripts/
│   └── serve.ts                # Bun HMR dev server (:3000) & static prod preview (:4173)
└── src/
    ├── main.tsx                # React 19 root mount
    ├── App.tsx                 # History API router, shell layout, top-level state wiring
    ├── styles.css              # Design tokens (light-dark()), responsive layout, chart & view CSS
    ├── assets/                 # SVG logo & asset type declarations
    ├── components/
    │   ├── AppLink.tsx         # Semantic SPA anchor wrapper
    │   ├── SiteHeader.tsx      # Top nav (Roadmap stage dropdown & Tools menu), global search, settings popover
    │   ├── RoadmapView.tsx     # Hero, core progress bar, Tools cards, 6-stage timeline, Stage 7 list, Stage 8 card
    │   ├── LessonView.tsx      # Collapsible curriculum sidebar (incl. Stage 8) + LessonArticle & Stage8Article
    │   ├── ScenarioPlayer.tsx  # Decision tabs, range/numeric & select controls, verdict, metrics, comparison table
    │   ├── Charts.tsx          # 7 custom interactive/accessible SVG charts + scrub hook
    │   ├── NextDollarView.tsx  # Interactive 8-step priority ladder & allocation bar
    │   ├── CheckupView.tsx     # Ephemeral 9-step preset wizard & Bento dashboard (zero storage)
    │   ├── GlossaryView.tsx    # Searchable, sortable, paginated, stage-filterable glossary table with hash highlight
    │   ├── RichText.tsx        # [[term-id]] / [[Display|term-id]] parser & inline popover
    │   └── stageIcons.tsx      # Inline SVG icons per stage
    ├── data/
    │   ├── types.ts            # Shared interfaces, chart specs, input normalizer
    │   ├── curriculum.ts       # 8-stage definitions (core/optional/special), core/extra splits, Map indexes
    │   ├── glossary.ts         # 97 terms + ID/lesson Map indexes
    │   ├── nextDollar.ts       # 8-step ladder metadata
    │   ├── checkup.ts          # Guided checkup ranges & pure dashboard evaluator
    │   ├── checkup.test.ts     # Checkup range scaling, scoring, chart & zero-storage tests
    │   ├── stages/stage1..7.ts # 28 lessons and their ScenarioSpec evaluators
    │   └── integrity.test.ts   # Cross-reference & extreme-input fuzz tests
    ├── finance/
    │   ├── benchmarks.ts       # 2026 & 2027 IRS, FICA, state, and property tax constants
    │   ├── math.ts             # 21 pure financial engines + currency/percent formatters
    │   └── math.test.ts        # Quantitative & edge-case unit tests
    └── state/
        ├── storage.ts          # Shared JSON record parser and lazy/safe localStorage persistence
        ├── progress.ts         # Lesson completion & continue-target hook
        ├── nextDollar.ts       # Priority ladder checklist & surplus hook
        ├── preferences.ts      # Theme, font size, tax year & default state hook
        └── progress.test.ts    # Storage parsers, RichText, routing, glossary & input boundary tests
```

---

## Build, Verification & Deployment Pipeline

All tooling runs natively through **Bun** (`package.json`), with Cloudflare Wrangler handling edge asset deployment.

```mermaid
flowchart LR
    Src["src/ + index.html"] --> TC["bun run typecheck (strict TS)"]
    TC --> Lint["bun run lint (--max-warnings=0)"]
    Lint --> Test["bun test (4 suites)"]
    Test --> Build["bun build index.html -> dist/client/"]
    Build --> DryRun["wrangler deploy --dry-run"]
    DryRun --> Deploy["bun run deploy -> Cloudflare Workers Static Assets"]
```

- **Local Development (`bun run dev`):** Runs `scripts/serve.ts` under `bun --hot` using Bun's native HTML route bundling (`routes: { "/*": indexHtml }`) with HMR and browser console forwarding on port `3000`.
- **Production Build & Preview (`bun run preview`):** Bundles `index.html` into `dist/client/` (`--production --public-path=/ --sourcemap=linked`), then serves `dist/client/` on port `4173` via `scripts/serve.ts --prod` with path-traversal protection and SPA fallback to `index.html`.
- **Verification Gate (`bun run check`):** Chains strict TypeScript checking, zero-warning linting, the full test suite, production bundle build, and a Wrangler dry-run.
- **Test Coverage (`bun test`):**
  - `src/finance/math.test.ts` verifies 2026 & 2027 tax brackets, FICA caps, California HSA state-tax non-conformity, DCFSA Additional Medicare Tax, loan amortization, negative amortization / deferred-interest cliffs, credit scores, Roth vs. Traditional crossover, Stage 7 calculators, and the Next-Dollar waterfall.
  - `src/data/integrity.test.ts` guarantees structural integrity across all 8 stages (6 core + 1 optional + 1 special), 28 lessons (including 2 `mistakes` cards per lesson), 97 glossary terms (zero broken or unreferenced `[[term]]` markers), and 8 Next-Dollar steps across both benchmark years and all 6 default states, and evaluates every scenario choice across default, minimum, and maximum input extremes to ensure finite, `NaN`-free, sign-clean outputs.
  - `src/data/checkup.test.ts` verifies income-scaled ranges, finite dashboard metrics/charts across all benchmark years, valid lesson slug references, and strict zero-storage compliance.
  - `src/state/progress.test.ts` validates defensive JSON parsing, route/hash decoding, `RichText` tokenization, glossary table sorting/pagination/page lookup, and scenario input normalization.
