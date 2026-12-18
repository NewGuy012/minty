import { useEffect, useMemo, useState } from "react";
import mintyLogo from "../assets/minty-logo.svg";
import {
	CORE_LESSONS,
	LESSONS_BY_STAGE,
	STAGES,
} from "../data/curriculum.ts";
import { getGlossaryIndex } from "../data/glossary.ts";
import type { StageId } from "../data/types.ts";
import { STATE_LABELS } from "../finance/benchmarks.ts";
import { getScrollBehavior, useDefaultState, useTaxYear } from "../state/preferences.ts";
import { getContinueLesson, type ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";
import { STAGE_ICONS } from "./stageIcons.tsx";

interface RoadmapViewProps {
	progress: ProgressState;
	scrollTarget?: string | null;
	scrollKey?: number;
	onNavigate: (path: string) => void;
	onResetProgress: () => void;
}

const STAGE_SHORT_LABELS: Partial<Record<StageId, string>> = {
	"stage-1": "Starting Out",
	"stage-2": "College & Credit",
	"stage-3": "Taxes & Debt",
	"stage-4": "Benefits & Cars",
	"stage-5": "Marriage & Home",
	"stage-6": "Investing",
};

export function RoadmapView({
	progress,
	scrollTarget = null,
	scrollKey = 0,
	onNavigate,
	onResetProgress,
}: RoadmapViewProps) {
	const [confirmReset, setConfirmReset] = useState(false);
	const taxYear = useTaxYear();
	const defaultState = useDefaultState();
	const glossaryCount = getGlossaryIndex(taxYear).terms.length;

	useEffect(() => {
		if (!scrollTarget || scrollKey < 0) return;
		const raf = requestAnimationFrame(() => {
			document.getElementById(scrollTarget)?.scrollIntoView({
				behavior: getScrollBehavior(),
				block: "start",
			});
		});
		return () => cancelAnimationFrame(raf);
	}, [scrollTarget, scrollKey]);
	const completedSet = useMemo(() => new Set(progress.completedSlugs), [progress.completedSlugs]);
	const completedCount = CORE_LESSONS.filter((l) => completedSet.has(l.slug)).length;
	const totalAnyCompleted = completedSet.size;
	const pct = Math.round((completedCount / CORE_LESSONS.length) * 100);

	const nextLesson = useMemo(
		() => getContinueLesson(progress, completedSet),
		[progress, completedSet],
	);

	const stageSummaries = useMemo(
		() =>
			STAGES.map((stage) => {
				const stageLessons = LESSONS_BY_STAGE.get(stage.id) ?? [];
				const doneCount = stageLessons.filter((l) => completedSet.has(l.slug)).length;
				const allDone = !stage.special && stageLessons.length > 0 && doneCount === stageLessons.length;
				return { stage, stageLessons, doneCount, allDone };
			}),
		[completedSet],
	);

	return (
		<div>
			<section className="hero-section">
				<div className="hero-banner">
					<div className="hero-head">
						<img src={mintyLogo} alt="" className="hero-logo" width={52} height={52} />
						<h1 className="hero-title">Minty</h1>
					</div>
					<div className="hero-banner-tagline">
						<span className="glance-eyebrow">
							{CORE_LESSONS.length} Real-World Decisions · {taxYear} US Rules · {STATE_LABELS[defaultState]}
						</span>
						<p className="hero-banner-title">Money decisions, played out before they cost you.</p>
					</div>
				</div>
				<div className="hero-copy">
					<p>
						Minty is an interactive personal finance app built to improve financial literacy in young adults in a fun,
						educational way—without dry spreadsheets or guesswork.
					</p>
					<p>
						Explore major financial decisions chronologically—from your first paycheck and roommates to taxes, side
						hustles, debt payoff, job benefits, cars, marriage, homes, kids, and retirement investing. Make a choice
						first, test trade-offs with live sliders, and bust common myths.
					</p>
				</div>

				<div className="progress-panel" aria-label="Learning progress">
					<div className="progress-meta">
						<div className="progress-meta-info">
							<span>Roadmap Progress</span>
							<span className="progress-meta-sep" aria-hidden="true">
								·
							</span>
							<strong className="tnum">
								{completedCount}/{CORE_LESSONS.length} explored ({pct}%)
							</strong>
							{totalAnyCompleted > 0 ? (
								confirmReset ? (
									<span className="progress-reset-row">
										<span>Reset all?</span>
										<button
											type="button"
											className="btn-reset-confirm"
											onClick={() => {
												onResetProgress();
												setConfirmReset(false);
											}}
										>
											Confirm
										</button>
										<button
											type="button"
											className="btn-reset-cancel"
											onClick={() => setConfirmReset(false)}
										>
											Cancel
										</button>
									</span>
								) : (
									<button
										type="button"
										className="btn-reset-link"
										onClick={() => setConfirmReset(true)}
									>
										Reset
									</button>
								)
							) : null}
						</div>
						{nextLesson ? (
							<AppLink
								to={`/lesson/${nextLesson.slug}`}
								className="btn-primary progress-continue"
								onNavigate={onNavigate}
							>
								Continue
							</AppLink>
						) : null}
					</div>
					<div className="progress-track">
						<div className="progress-fill" style={{ width: `${pct}%` }} />
					</div>
					<div className="progress-steps" aria-label="Stage milestones">
						{stageSummaries
							.filter(({ stage }) => !stage.optional && !stage.special)
							.map(({ stage, stageLessons, doneCount, allDone }) => (
								<AppLink
									key={stage.id}
									to={`/${stage.id}`}
									className={`progress-step${allDone ? " is-done" : doneCount > 0 ? " is-partial" : ""}`}
									onNavigate={onNavigate}
								>
									<span className="progress-step-node tnum">
										{allDone ? "✓" : stage.number}
									</span>
									<span className="progress-step-label">{STAGE_SHORT_LABELS[stage.id]}</span>
									<span className="progress-step-count tnum">
										{doneCount}/{stageLessons.length}
									</span>
								</AppLink>
							))}
					</div>
				</div>
			</section>

			<section id="timeline" className="stages-overview" aria-labelledby="stages-overview-title">
				<div className="stages-overview-head">
					<h2 id="stages-overview-title" className="stages-overview-title">
						Roadmap
					</h2>
					<p className="stages-overview-sub">
						Follow life money milestones chronologically—open any stage to test decisions in the interactive lab.
					</p>
				</div>

				<div className="timeline">
					{stageSummaries.map(({ stage, stageLessons, doneCount, allDone }) => {
						const rowId = stage.optional ? "extracurricular" : stage.special ? "generosity" : undefined;
						const badgeText = stage.special
							? "Special"
							: allDone
								? "Completed"
								: doneCount > 0
									? `${doneCount}/${stageLessons.length} done`
									: `${stageLessons.length} ${stageLessons.length === 1 ? "decision" : "decisions"}`;
						const ctaText = allDone
							? "Review stage →"
							: doneCount > 0
								? "Continue stage →"
								: "Explore stage →";

						return (
							<div
								key={stage.id}
								id={rowId}
								className={`timeline-row${allDone ? " is-done" : doneCount > 0 ? " is-partial" : ""}`}
							>
								<div className="timeline-age-side">
									<span className="timeline-age-pill">{stage.ageRange}</span>
									<span className="timeline-age-stage">Stage {stage.number}</span>
								</div>

								<div className="timeline-node-wrap">
									<AppLink
										to={`/${stage.id}`}
										className="timeline-node"
										tabIndex={-1}
										aria-hidden="true"
										onNavigate={onNavigate}
									>
										{STAGE_ICONS[stage.id]}
									</AppLink>
								</div>

								<AppLink
									to={`/${stage.id}`}
									className={`timeline-card${allDone ? " is-done" : ""}`}
									onNavigate={onNavigate}
								>
									<span className="timeline-card-top">
										<span className="stage-eyebrow">
											<span className="stage-num">Stage {stage.number}</span>
											<span className="stage-age">{stage.ageRange}</span>
										</span>
										<span className={`stage-badge tnum${allDone ? " is-done" : ""}`}>
											{badgeText}
										</span>
									</span>
									<span className="timeline-card-title">{stage.title}</span>
									<span className="timeline-card-summary">{stage.summary}</span>
									<span className="timeline-card-foot">
										{stageLessons.length > 0 ? (
											<span className="timeline-dots" aria-hidden="true">
												{stageLessons.map((item) => (
													<span
														key={item.slug}
														className={`timeline-dot${completedSet.has(item.slug) ? " is-done" : ""}`}
														title={`${stage.optional ? "Extra " : ""}#${item.number}: ${item.title}`}
													/>
												))}
											</span>
										) : (
											<span aria-hidden="true" />
										)}
										<span className="timeline-card-cta">{ctaText}</span>
									</span>
								</AppLink>
							</div>
						);
					})}
				</div>
			</section>

			<section id="tools" className="tools-section" aria-labelledby="tools-section-title">
				<h2 id="tools-section-title" className="stages-overview-title">
					Tools
				</h2>

				<div className="tools-grid">
					<AppLink to="/checkup" className="next-dollar-teaser" onNavigate={onNavigate}>
						<div>
							<span className="glance-eyebrow">Guided Checkup · Nothing Stored</span>
							<strong className="next-dollar-teaser-title">
								Want spending &amp; planning tips? Get your 60-second preset dashboard
							</strong>
						</div>
						<span className="next-dollar-teaser-cta">Start Checkup →</span>
					</AppLink>

					<AppLink to="/next-dollar" className="next-dollar-teaser" onNavigate={onNavigate}>
						<div>
							<span className="glance-eyebrow">Money Order of Operations</span>
							<strong className="next-dollar-teaser-title">
								Not sure what to fund next? Check off your 8-step Next-Dollar Priority Ladder
							</strong>
						</div>
						<span className="next-dollar-teaser-cta">Open Next Dollar →</span>
					</AppLink>

					<AppLink to="/glossary" className="next-dollar-teaser" onNavigate={onNavigate}>
						<div>
							<span className="glance-eyebrow tnum">{glossaryCount} Plain-English Terms</span>
							<strong className="next-dollar-teaser-title">
								Stuck on financial jargon? Browse plain-English terms with real examples
							</strong>
						</div>
						<span className="next-dollar-teaser-cta">Open Glossary →</span>
					</AppLink>
				</div>
			</section>
		</div>
	);
}
