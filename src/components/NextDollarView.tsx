import { useMemo } from "react";
import { formatLessonTag, LESSON_BY_SLUG } from "../data/curriculum.ts";
import { getNextDollarSteps } from "../data/nextDollar.ts";
import { calcNextDollarAllocation, fmtUSD } from "../finance/math.ts";
import { type HouseholdMode, useNextDollar } from "../state/nextDollar.ts";
import { useTaxYear } from "../state/preferences.ts";
import { AppLink } from "./AppLink.tsx";

const HOUSEHOLD_OPTIONS: Array<{ id: HouseholdMode; label: string }> = [
	{ id: "single", label: "Single" },
	{ id: "couple", label: "Newlywed / Couple" },
];

export function NextDollarView({
	onNavigate,
}: {
	onNavigate: (path: string) => void;
}) {
	const { state, toggleStep, setHousehold, setMonthlySurplus, resetLadder } =
		useNextDollar();
	const taxYear = useTaxYear();
	const steps = getNextDollarSteps(taxYear);
	const completedSet = useMemo(
		() => new Set(state.completedStepIds),
		[state.completedStepIds],
	);

	const plan = useMemo(
		() =>
			calcNextDollarAllocation({
				completedStepIds: state.completedStepIds,
				monthlySurplus: state.monthlySurplus,
				household: state.household,
				year: taxYear,
			}),
		[state.completedStepIds, state.monthlySurplus, state.household, taxYear],
	);

	const activeStep = useMemo(
		() => steps.find((s) => s.id === plan.activeStepId) ?? null,
		[steps, plan.activeStepId],
	);

	const doneCount = state.completedStepIds.length;

	return (
		<div className="next-dollar-page">
			<header className="glossary-header">
				<h1>Next-Dollar Priority Ladder</h1>
				<span className="pill pill-mint tnum">8 Steps · {taxYear} Rules</span>
				<p>
					Check off the milestones you already have covered to see your
					mathematical priority—and simulate where every spare monthly dollar
					belongs.
				</p>
			</header>

			<section className="next-dollar-overview" aria-label="8-step overview">
				<table className="next-dollar-table">
					<thead>
						<tr>
							<th scope="col" className="next-dollar-col-step">
								Step
							</th>
							<th scope="col" className="next-dollar-col-priority">
								Priority
							</th>
							<th scope="col">Target</th>
							<th scope="col" className="next-dollar-col-status">
								Status
							</th>
						</tr>
					</thead>
					<tbody>
						{steps.map((step) => {
							const isDone = completedSet.has(step.id);
							const isActive = plan.activeStepId === step.id;
							const statusText = isDone
								? "Done"
								: isActive
									? "Current Focus"
									: "Up Next";

							return (
								<tr
									key={step.id}
									className={
										isDone ? "is-done" : isActive ? "is-active" : undefined
									}
								>
									<td className="next-dollar-col-step tnum">{step.number}</td>
									<td className="next-dollar-col-priority">{step.title}</td>
									<td className="next-dollar-col-target tnum">
										{step.targetSummary}
									</td>
									<td className="next-dollar-col-status">
										<span
											className={`ladder-status-pill${isDone ? " is-done" : isActive ? " is-active" : ""}`}
										>
											{statusText}
										</span>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</section>

			<section
				className="next-dollar-controls"
				aria-label="Household and monthly surplus settings"
			>
				<div className="next-dollar-ctrl-row">
					<div className="next-dollar-household">
						<span className="settings-label">Household Lens</span>
						<div
							className="segmented-control"
							role="group"
							aria-label="Household mode"
						>
							{HOUSEHOLD_OPTIONS.map((opt) => (
								<button
									key={opt.id}
									type="button"
									className={`segment-btn${state.household === opt.id ? " is-active" : ""}`}
									aria-pressed={state.household === opt.id}
									onClick={() => setHousehold(opt.id)}
								>
									{opt.label}
								</button>
							))}
						</div>
					</div>

					<div className="next-dollar-surplus-ctrl">
						<div className="control-top">
							<label htmlFor="next-dollar-surplus">
								Monthly Spare Cash After Bills
							</label>
							<strong className="tnum next-dollar-surplus-val">
								{fmtUSD(state.monthlySurplus)}/mo
							</strong>
						</div>
						<input
							id="next-dollar-surplus"
							type="range"
							min={100}
							max={5_000}
							step={50}
							value={state.monthlySurplus}
							onChange={(e) => setMonthlySurplus(Number(e.target.value))}
						/>
						<span className="control-bounds tnum">
							<span>$100/mo</span>
							<span>$5,000/mo</span>
						</span>
					</div>
				</div>

				<div className="next-dollar-meta-bar">
					<span className="tnum">
						<strong>
							{doneCount}/{steps.length}
						</strong>{" "}
						rungs completed · {taxYear} HSA + Roth space:{" "}
						<strong className="tnum">{fmtUSD(plan.taxAdvCapMonthly)}/mo</strong>
					</span>
					{doneCount > 0 ? (
						<button
							type="button"
							className="btn-reset-link"
							onClick={resetLadder}
						>
							Clear all checkmarks
						</button>
					) : null}
				</div>
			</section>

			<section
				className="next-dollar-plan"
				aria-live="polite"
				aria-labelledby="next-dollar-plan-title"
			>
				<div>
					<span className="glance-eyebrow">
						{activeStep
							? `Step ${activeStep.number} of 8 · Current Focus`
							: "All 8 Foundation Rungs Complete"}
					</span>
					<h2 id="next-dollar-plan-title" className="next-dollar-plan-title">
						{activeStep
							? `Next ${fmtUSD(state.monthlySurplus)}/mo Plan → ${activeStep.title}`
							: `Full ${fmtUSD(state.monthlySurplus)}/mo Surplus → Wealth Acceleration`}
					</h2>
				</div>

				<div
					className="alloc-bar"
					role="img"
					aria-label="Monthly surplus allocation bar"
				>
					{plan.allocations.map((alloc) => (
						<div
							key={alloc.stepId}
							className="alloc-bar-seg"
							style={{
								flex: `${alloc.sharePct} 1 0%`,
								backgroundColor: alloc.color,
							}}
							title={`${alloc.title}: ${fmtUSD(alloc.monthlyAmount)}/mo`}
						/>
					))}
				</div>

				<div className="alloc-list">
					{plan.allocations.map((alloc) => (
						<div key={alloc.stepId} className="alloc-card">
							<div className="alloc-card-top">
								<span className="alloc-card-label">
									<span
										className="legend-dot"
										style={{ backgroundColor: alloc.color }}
									/>
									<strong>{alloc.title}</strong>
								</span>
								<strong className="alloc-card-amt tnum">
									{fmtUSD(alloc.monthlyAmount)}/mo
								</strong>
							</div>
							<p className="alloc-card-note">{alloc.note}</p>
						</div>
					))}
				</div>
			</section>

			<section
				className="next-dollar-ladder"
				aria-labelledby="ladder-steps-heading"
			>
				<h2 id="ladder-steps-heading" className="md-h2">
					Step-by-Step Checklist
				</h2>
				<ol className="ladder-list">
					{steps.map((step) => {
						const isDone = completedSet.has(step.id);
						const isActive = plan.activeStepId === step.id;
						const statusText = isDone
							? "Done"
							: isActive
								? "Current Focus"
								: "Up Next";

						return (
							<li
								key={step.id}
								className={`ladder-card${isDone ? " is-done" : ""}${isActive ? " is-active" : ""}`}
							>
								<div className="ladder-card-head">
									<button
										type="button"
										role="checkbox"
										aria-checked={isDone}
										aria-label={`Mark step ${step.number}: ${step.title} as ${isDone ? "incomplete" : "complete"}`}
										className={`ladder-check${isDone ? " is-done" : ""}`}
										onClick={() => toggleStep(step.id)}
									>
										<span className="tnum">{isDone ? "✓" : step.number}</span>
									</button>

									<div className="ladder-card-title-wrap">
										<div className="ladder-card-top-meta">
											<span className="ladder-step-tag tnum">
												Step {step.number}
											</span>
											<span
												className={`ladder-status-pill${isDone ? " is-done" : isActive ? " is-active" : ""}`}
											>
												{statusText}
											</span>
										</div>
										<h3 className="ladder-card-title">{step.title}</h3>
										<p className="ladder-card-target">{step.targetSummary}</p>
									</div>
								</div>

								<p className="ladder-card-rule">{step.rule}</p>

								<p className="ladder-card-tip">
									<strong>
										{state.household === "couple"
											? "Newlywed / Couple Tip:"
											: "Single Tip:"}
									</strong>{" "}
									{state.household === "couple"
										? step.coupleTip
										: step.singleTip}
								</p>

								<div className="ladder-lesson-links">
									{step.lessonSlugs.map((slug) => {
										const lesson = LESSON_BY_SLUG.get(slug);
										if (!lesson) return null;
										return (
											<AppLink
												key={slug}
												to={`/lesson/${lesson.slug}`}
												className="ladder-lesson-pill"
												onNavigate={onNavigate}
											>
												<span className="tnum">{formatLessonTag(lesson)}</span>{" "}
												{lesson.title} →
											</AppLink>
										);
									})}
								</div>
							</li>
						);
					})}
				</ol>
			</section>
		</div>
	);
}
