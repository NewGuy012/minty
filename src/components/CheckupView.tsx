import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import {
	CHECKUP_STEPS,
	type CheckupAnswers,
	type CheckupStepId,
	evaluateCheckup,
	formatAnswerSummary,
	getStepOptions,
	INITIAL_CHECKUP_ANSWERS,
	type SpendLeakId,
} from "../data/checkup.ts";
import { formatLessonTag, LESSON_BY_SLUG } from "../data/curriculum.ts";
import { getScrollBehavior, useTaxYear } from "../state/preferences.ts";
import { ChartRenderer } from "./Charts.tsx";

type CashFlowTab = "benchmark" | "waterfall" | "mix";
type ActionFilter = "all" | "spending" | "planning";

const CASH_FLOW_TABS: ReadonlyArray<{ id: CashFlowTab; label: string }> = [
	{ id: "benchmark", label: "vs. 50/30/20" },
	{ id: "waterfall", label: "Cash Bridge" },
	{ id: "mix", label: "Spend Mix" },
];

const CATEGORY_LABELS = {
	urgent: "Urgent",
	spending: "Spending",
	planning: "Planning",
} as const;

export function CheckupView() {
	const taxYear = useTaxYear();
	const [answers, setAnswers] = useState<CheckupAnswers>(
		INITIAL_CHECKUP_ANSWERS,
	);
	const [stepIndex, setStepIndex] = useState(0);
	const [viewMode, setViewMode] = useState<"wizard" | "results">("wizard");
	const [editingFromResults, setEditingFromResults] = useState(false);
	const [cashFlowTab, setCashFlowTab] = useState<CashFlowTab>("benchmark");
	const [actionFilter, setActionFilter] = useState<ActionFilter>("all");
	const preEditAnswersRef = useRef<CheckupAnswers | null>(null);

	const currentStep = CHECKUP_STEPS[stepIndex] ?? CHECKUP_STEPS[0]!;
	const currentOptions = useMemo(
		() => getStepOptions(currentStep.id, answers),
		[currentStep.id, answers],
	);

	const evaluation = useMemo(
		() => (viewMode === "results" ? evaluateCheckup(answers, taxYear) : null),
		[answers, taxYear, viewMode],
	);

	const hasAnyAnswer = Object.values(answers).some((v) =>
		Array.isArray(v) ? v.length > 0 : v !== null,
	);

	const isStepValid =
		currentStep.kind === "multi" || answers[currentStep.id] !== null;

	const scrollToTop = () => {
		window.scrollTo({ top: 0, behavior: getScrollBehavior() });
	};

	const selectOption = (optionId: string) => {
		if (currentStep.id === "leaks") {
			const leakId = optionId as SpendLeakId;
			setAnswers((prev) => {
				const exists = prev.leaks.includes(leakId);
				if (exists) {
					return { ...prev, leaks: prev.leaks.filter((id) => id !== leakId) };
				}
				const max = currentStep.maxSelect ?? 3;
				if (prev.leaks.length >= max) {
					return { ...prev, leaks: [...prev.leaks.slice(1), leakId] };
				}
				return { ...prev, leaks: [...prev.leaks, leakId] };
			});
			return;
		}

		const stepKey = currentStep.id;
		setAnswers((prev) => ({ ...prev, [stepKey]: optionId }));
	};

	const handleContinue = () => {
		if (!isStepValid) return;
		if (editingFromResults || stepIndex >= CHECKUP_STEPS.length - 1) {
			preEditAnswersRef.current = null;
			setEditingFromResults(false);
			setViewMode("results");
			scrollToTop();
			return;
		}
		setStepIndex((prev) => Math.min(CHECKUP_STEPS.length - 1, prev + 1));
		scrollToTop();
	};

	const handleBack = () => {
		if (editingFromResults) {
			if (preEditAnswersRef.current) {
				setAnswers(preEditAnswersRef.current);
				preEditAnswersRef.current = null;
			}
			setEditingFromResults(false);
			setViewMode("results");
			scrollToTop();
			return;
		}
		if (stepIndex > 0) {
			setStepIndex((prev) => prev - 1);
			scrollToTop();
		}
	};

	const handleSkipOptional = () => {
		if (currentStep.id === "leaks") {
			setAnswers((prev) => ({ ...prev, leaks: [] }));
		}
		if (editingFromResults) {
			preEditAnswersRef.current = null;
			setEditingFromResults(false);
			setViewMode("results");
		} else {
			setStepIndex((prev) => Math.min(CHECKUP_STEPS.length - 1, prev + 1));
		}
		scrollToTop();
	};

	const handleEditStep = (targetStepId: CheckupStepId) => {
		const idx = CHECKUP_STEPS.findIndex((s) => s.id === targetStepId);
		if (idx < 0) return;
		preEditAnswersRef.current = answers;
		setStepIndex(idx);
		setEditingFromResults(true);
		setViewMode("wizard");
		scrollToTop();
	};

	const handleClearAll = () => {
		preEditAnswersRef.current = null;
		setAnswers(INITIAL_CHECKUP_ANSWERS);
		setStepIndex(0);
		setEditingFromResults(false);
		setCashFlowTab("benchmark");
		setActionFilter("all");
		setViewMode("wizard");
		scrollToTop();
	};

	const handleCardKeyDown = (e: KeyboardEvent<HTMLElement>) => {
		if (e.key !== "Enter" || !isStepValid) return;
		const target = e.target as HTMLElement;
		if (
			target.closest("button") &&
			(currentStep.kind !== "single" ||
				!target.closest(".checkup-option.is-selected"))
		) {
			return;
		}
		e.preventDefault();
		handleContinue();
	};

	if (viewMode === "results" && evaluation) {
		const spendingSuggestions = evaluation.suggestions.filter(
			(s) => s.category === "spending" || s.category === "urgent",
		);
		const planningSuggestions = evaluation.suggestions.filter(
			(s) => s.category === "planning",
		);
		const visibleSuggestions =
			actionFilter === "spending"
				? spendingSuggestions
				: actionFilter === "planning"
					? planningSuggestions
					: evaluation.suggestions;

		const activeCashFlowChart =
			cashFlowTab === "waterfall"
				? evaluation.cashFlowWaterfall
				: cashFlowTab === "mix"
					? evaluation.spendMixDonut
					: evaluation.benchmarkBarChart;

		return (
			<div className="checkup-dashboard">
				<header className="dash-topbar">
					<div>
						<h1 className="dash-title">Your Financial Checkup Dashboard</h1>
						<div className="dash-badges">
							<span className="pill pill-mint">
								Private · Nothing Stored (In-Memory Only)
							</span>
							<span className="pill pill-neutral tnum">{taxYear} US Rules</span>
						</div>
						<p className="dash-subtitle">
							Built strictly in memory from your selected ranges — refresh or
							leave this page anytime to wipe everything.
						</p>
					</div>
					<button
						type="button"
						className="btn-secondary"
						onClick={handleClearAll}
					>
						Clear &amp; Start Over
					</button>
				</header>

				<section
					className="dash-panel dash-chips-panel"
					aria-label="Edit checkup answers"
				>
					<div className="dash-chips-head">
						<span className="glance-eyebrow">Your Selected Ranges</span>
						<span className="dash-chips-hint">
							Click any chip to adjust and recalculate
						</span>
					</div>
					<div className="dash-chips">
						{CHECKUP_STEPS.map((step) => (
							<button
								key={step.id}
								type="button"
								className="dash-chip"
								onClick={() => handleEditStep(step.id)}
							>
								<span className="dash-chip-key">{step.chipLabel}:</span>{" "}
								<strong className="dash-chip-val tnum">
									{formatAnswerSummary(step.id, answers)}
								</strong>
								<span className="dash-chip-edit" aria-hidden="true">
									✎
								</span>
							</button>
						))}
					</div>
				</section>

				<section
					className="dash-hero-grid"
					aria-label="Score and headline metrics"
				>
					<div className="dash-panel dash-gauge-card">
						<ChartRenderer spec={evaluation.scoreGauge} />
					</div>

					<div className="dash-panel dash-summary-card">
						<div className={`verdict-callout tone-${evaluation.verdictTone}`}>
							<h2 className="verdict-title">{evaluation.verdictTitle}</h2>
							<p className="verdict-body">{evaluation.verdictBody}</p>
						</div>

						<div className="dash-kpi-grid">
							{evaluation.kpis.map((kpi) => (
								<div key={kpi.label} className="dash-kpi-card">
									<div className="dash-kpi-top">
										<span
											className={`dash-kpi-dot tone-${kpi.tone}`}
											aria-hidden="true"
										/>
										<span className="dash-kpi-label">{kpi.label}</span>
									</div>
									<strong className="dash-kpi-val tnum">{kpi.value}</strong>
									<span className="dash-kpi-hint">{kpi.hint}</span>
								</div>
							))}
						</div>
					</div>
				</section>

				<section className="dash-panel" aria-labelledby="scorecard-heading">
					<div>
						<h2 id="scorecard-heading" className="dash-section-title">
							5-Pillar Financial Health Scorecard
						</h2>
						<p className="dash-panel-sub">
							Each pillar carries 20 points toward your 100-point snapshot
							score.
						</p>
					</div>

					<div className="dash-pillar-grid">
						{evaluation.pillars.map((pillar) => (
							<div key={pillar.id} className="dash-pillar-card">
								<div className="dash-pillar-top">
									<span className="dash-pillar-name">{pillar.label}</span>
									<span className={`dash-pillar-pill tone-${pillar.tone}`}>
										{pillar.status}
									</span>
								</div>
								<strong className="dash-pillar-val tnum">
									{pillar.currentLabel}
								</strong>
								<div
									className="dash-pillar-track"
									role="progressbar"
									aria-valuenow={Math.round(pillar.fillPct)}
									aria-valuemin={0}
									aria-valuemax={100}
									aria-label={`${pillar.label}: ${pillar.status}`}
								>
									<div
										className={`dash-pillar-fill tone-${pillar.tone}`}
										style={{ width: `${pillar.fillPct}%` }}
									/>
								</div>
								<span className="dash-pillar-target">
									Target: {pillar.targetLabel}
								</span>
							</div>
						))}
					</div>
				</section>

				<section
					className="dash-analytics-grid"
					aria-label="Cash-flow and 10-year projections"
				>
					<div className="dash-panel">
						<div className="dash-chart-toolbar">
							<span className="glance-eyebrow">Monthly Cash-Flow Lens</span>
							<div
								className="segmented-control"
								role="group"
								aria-label="Cash-flow chart view"
							>
								{CASH_FLOW_TABS.map((tab) => (
									<button
										key={tab.id}
										type="button"
										className={`segment-btn${cashFlowTab === tab.id ? " is-active" : ""}`}
										aria-pressed={cashFlowTab === tab.id}
										onClick={() => setCashFlowTab(tab.id)}
									>
										{tab.label}
									</button>
								))}
							</div>
						</div>
						<ChartRenderer spec={activeCashFlowChart} />
					</div>

					<div className="dash-panel">
						<div className="dash-chart-toolbar">
							<span className="glance-eyebrow">Compounding Outlook</span>
						</div>
						<ChartRenderer spec={evaluation.projectionChart} />
					</div>
				</section>

				<section
					className="dash-actions-section"
					aria-labelledby="action-plan-heading"
				>
					<div className="dash-actions-head">
						<div>
							<h2 id="action-plan-heading" className="dash-section-title">
								Prioritized Spending &amp; Planning Moves
							</h2>
							<p className="dash-panel-sub">
								Ranked by urgency and estimated dollar impact. Lesson links open
								in a new tab so your temporary dashboard stays visible.
							</p>
						</div>
						<div
							className="segmented-control"
							role="group"
							aria-label="Filter suggestions by category"
						>
							{(
								[
									{
										id: "all",
										label: `All (${evaluation.suggestions.length})`,
									},
									{
										id: "spending",
										label: `Spending (${spendingSuggestions.length})`,
									},
									{
										id: "planning",
										label: `Planning (${planningSuggestions.length})`,
									},
								] as const
							).map((opt) => (
								<button
									key={opt.id}
									type="button"
									className={`segment-btn${actionFilter === opt.id ? " is-active" : ""}`}
									aria-pressed={actionFilter === opt.id}
									onClick={() => setActionFilter(opt.id)}
								>
									{opt.label}
								</button>
							))}
						</div>
					</div>

					{visibleSuggestions.length === 0 ? (
						<div className="dash-panel dash-empty-filter">
							{actionFilter === "planning" ? (
								<p>
									Your top priorities right now focus on immediate cash-flow and
									spending wins. Switch back to{" "}
									<button
										type="button"
										className="btn-reset-link"
										onClick={() => setActionFilter("all")}
									>
										All suggestions
									</button>{" "}
									to review them.
								</p>
							) : (
								<p>
									No urgent spending cuts flagged in this filter — your
									essentials and wants look well balanced. Switch back to{" "}
									<button
										type="button"
										className="btn-reset-link"
										onClick={() => setActionFilter("all")}
									>
										All suggestions
									</button>{" "}
									to review planning optimizations.
								</p>
							)}
						</div>
					) : (
						<ol className="dash-actions-list">
							{visibleSuggestions.map((item, idx) => (
								<li
									key={item.id}
									className={`dash-action-card cat-${item.category}`}
								>
									<div className="dash-action-top">
										<div className="dash-action-meta">
											<span className="dash-action-rank tnum">#{idx + 1}</span>
											<span className={`dash-cat-pill cat-${item.category}`}>
												{CATEGORY_LABELS[item.category]}
											</span>
										</div>
										<span className="dash-impact-pill tnum">
											{item.impactBadge}
										</span>
									</div>

									<h3 className="dash-action-title">{item.title}</h3>
									<p className="dash-action-why">{item.why}</p>
									<p className="dash-action-move">
										<strong>Next move:</strong> {item.nextMove}
									</p>

									<div className="ladder-lesson-links">
										{item.lessonSlugs.map((slug) => {
											const lesson = LESSON_BY_SLUG.get(slug);
											if (!lesson) return null;
											return (
												<a
													key={slug}
													href={`/lesson/${lesson.slug}`}
													target="_blank"
													rel="noopener noreferrer"
													className="ladder-lesson-pill"
												>
													<span className="tnum">
														{formatLessonTag(lesson)}
													</span>{" "}
													{lesson.title} ↗
												</a>
											);
										})}
										{item.includeNextDollar ? (
											<a
												href="/next-dollar"
												target="_blank"
												rel="noopener noreferrer"
												className="ladder-lesson-pill"
											>
												Next-Dollar Priority Ladder ↗
											</a>
										) : null}
									</div>
								</li>
							))}
						</ol>
					)}
				</section>
			</div>
		);
	}

	const pctDone = Math.round(((stepIndex + 1) / CHECKUP_STEPS.length) * 100);
	const isLastStep = stepIndex >= CHECKUP_STEPS.length - 1;

	return (
		<div className="checkup-wizard">
			<header className="glossary-header checkup-wizard-header">
				<h1>Guided Financial Checkup</h1>
				<span className="pill pill-mint">
					Private · Nothing Stored — In-Memory Only
				</span>
				<p>
					Pick the ranges that fit you best — zero typing required. Your answers
					stay in temporary browser memory and clear the moment you refresh or
					leave.
				</p>
			</header>

			<section
				className="checkup-card"
				aria-labelledby="checkup-step-title"
				onKeyDown={handleCardKeyDown}
			>
				<div className="checkup-progress-meta">
					<span className="tnum">
						Step <strong>{stepIndex + 1}</strong> of {CHECKUP_STEPS.length} ·{" "}
						{currentStep.chipLabel}
					</span>
					{hasAnyAnswer && !editingFromResults ? (
						<button
							type="button"
							className="btn-reset-link"
							onClick={handleClearAll}
						>
							Start over
						</button>
					) : null}
				</div>

				<div
					className="progress-track checkup-progress-track"
					aria-hidden="true"
				>
					<div className="progress-fill" style={{ width: `${pctDone}%` }} />
				</div>

				<h2 id="checkup-step-title" className="checkup-step-title">
					{currentStep.title}
				</h2>
				<p className="checkup-step-sub">{currentStep.subtitle}</p>

				<div
					className="checkup-options-grid"
					role={currentStep.kind === "single" ? "radiogroup" : "group"}
					aria-labelledby="checkup-step-title"
				>
					{currentOptions.map((opt) => {
						const isSelected =
							currentStep.id === "leaks"
								? answers.leaks.includes(opt.id as SpendLeakId)
								: answers[currentStep.id] === opt.id;

						return (
							<button
								key={opt.id}
								type="button"
								role={currentStep.kind === "single" ? "radio" : undefined}
								aria-checked={
									currentStep.kind === "single" ? isSelected : undefined
								}
								aria-pressed={
									currentStep.kind === "multi" ? isSelected : undefined
								}
								className={`checkup-option${isSelected ? " is-selected" : ""}`}
								onClick={() => selectOption(opt.id)}
							>
								<div className="checkup-option-head">
									<div className="checkup-option-labels">
										{opt.badge ? (
											<span className="checkup-opt-badge tnum">
												{opt.badge}
											</span>
										) : null}
										<strong className="checkup-option-title">
											{opt.label}
										</strong>
									</div>
									<span
										className={`checkup-option-check${isSelected ? " is-selected" : ""}`}
										aria-hidden="true"
									>
										{isSelected ? "✓" : ""}
									</span>
								</div>
								<span className="checkup-option-desc">{opt.description}</span>
							</button>
						);
					})}
				</div>

				<div className="checkup-footer-nav">
					<div>
						{editingFromResults ? (
							<button
								type="button"
								className="btn-secondary"
								onClick={handleBack}
							>
								Cancel
							</button>
						) : stepIndex > 0 ? (
							<button
								type="button"
								className="btn-secondary"
								onClick={handleBack}
							>
								← Back
							</button>
						) : null}
					</div>

					<div className="checkup-footer-actions">
						{currentStep.optional ? (
							<button
								type="button"
								className="btn-ghost"
								onClick={handleSkipOptional}
							>
								{answers.leaks.length > 0 ? "Clear & Skip" : "Skip"}
							</button>
						) : null}

						<button
							type="button"
							className="btn-primary"
							disabled={!isStepValid}
							onClick={handleContinue}
						>
							{editingFromResults
								? "Update Dashboard"
								: isLastStep
									? "See My Dashboard →"
									: "Continue →"}
						</button>
					</div>
				</div>
			</section>
		</div>
	);
}
