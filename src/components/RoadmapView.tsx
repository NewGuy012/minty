import { type ReactNode, useEffect, useMemo, useState } from "react";
import mintyLogo from "../assets/minty-logo.svg";
import { LESSONS, LESSONS_BY_STAGE, STAGES } from "../data/curriculum.ts";
import type { StageId } from "../data/types.ts";
import type { ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";

interface RoadmapViewProps {
	progress: ProgressState;
	scrollToTimeline?: boolean;
	onNavigate: (path: string) => void;
	onResetProgress: () => void;
}

const STAGE_SHORT_LABELS: Record<StageId, string> = {
	"stage-1": "First Job",
	"stage-2": "Credit",
	"stage-3": "Taxes",
	"stage-4": "Big Buys",
	"stage-5": "Investing",
	"stage-6": "Risk",
};

const STAGE_ICONS: Record<StageId, ReactNode> = {
	"stage-1": (
		<svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<rect x={3} y={7} width={18} height={13} rx={2} />
			<path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
		</svg>
	),
	"stage-2": (
		<svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<rect x={2} y={5} width={20} height={14} rx={2} />
			<line x1={2} y1={10} x2={22} y2={10} />
			<line x1={6} y1={15} x2={10} y2={15} />
		</svg>
	),
	"stage-3": (
		<svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d="M6 3h9l4 4v14H6z" />
			<path d="M15 3v4h4" />
			<line x1={9} y1={12} x2={16} y2={12} />
			<line x1={9} y1={16} x2={14} y2={16} />
		</svg>
	),
	"stage-4": (
		<svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
		</svg>
	),
	"stage-5": (
		<svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<polyline points="3 17 9 11 13 15 21 7" />
			<polyline points="16 7 21 7 21 12" />
		</svg>
	),
	"stage-6": (
		<svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<polyline points="2 12 6 12 9 4 15 20 18 12 22 12" />
		</svg>
	),
};

export function RoadmapView({
	progress,
	scrollToTimeline = false,
	onNavigate,
	onResetProgress,
}: RoadmapViewProps) {
	const [confirmReset, setConfirmReset] = useState(false);

	useEffect(() => {
		if (!scrollToTimeline) return;
		const raf = requestAnimationFrame(() => {
			document.getElementById("timeline")?.scrollIntoView({
				behavior: "smooth",
				block: "start",
			});
		});
		return () => cancelAnimationFrame(raf);
	}, [scrollToTimeline]);
	const completedSet = useMemo(() => new Set(progress.completedSlugs), [progress.completedSlugs]);
	const completedCount = completedSet.size;
	const pct = Math.round((completedCount / LESSONS.length) * 100);

	const nextLesson = useMemo(() => {
		if (progress.lastSlug) {
			const last = LESSONS.find((l) => l.slug === progress.lastSlug);
			if (last && !completedSet.has(last.slug)) return last;
		}
		return LESSONS.find((l) => !completedSet.has(l.slug)) ?? LESSONS[0];
	}, [progress.lastSlug, completedSet]);

	const stageSummaries = useMemo(
		() =>
			STAGES.map((stage) => {
				const stageLessons = LESSONS_BY_STAGE.get(stage.id) ?? [];
				const targetLesson =
					stageLessons.find((l) => l.slug === progress.lastSlug && !completedSet.has(l.slug)) ??
					stageLessons.find((l) => !completedSet.has(l.slug)) ??
					stageLessons[0];
				const doneCount = stageLessons.filter((l) => completedSet.has(l.slug)).length;
				const allDone = stageLessons.length > 0 && doneCount === stageLessons.length;
				return { stage, stageLessons, targetLesson, doneCount, allDone };
			}),
		[completedSet, progress.lastSlug],
	);

	return (
		<div className="roadmap-page">
			<section className="hero-card">
				<div className="hero-head">
					<img src={mintyLogo} alt="" className="hero-logo" width={52} height={52} />
					<div>
						<span className="pill pill-mint">20 Real-World Decisions · 2026 US Rules</span>
						<h1 className="hero-title">Money decisions, played out before they cost you.</h1>
					</div>
				</div>
				<p className="hero-copy">
					Explore your financial life chronologically—from your first paycheck and splitting rent to tax brackets,
					auto loans, mortgages, 401(k) matches, and risk sizing. Make a choice first, then stress-test the numbers.
				</p>

				<div className="hero-actions">
					{nextLesson ? (
						<AppLink
							to={`/lesson/${nextLesson.slug}`}
							className="btn-primary"
							onNavigate={onNavigate}
						>
							{completedCount > 0 ? `Continue #${nextLesson.number}: ${nextLesson.title}` : `Start #1: ${nextLesson.title}`}
						</AppLink>
					) : null}
					<AppLink to="/glossary" className="btn-secondary" onNavigate={onNavigate}>
						Browse Finance Terms
					</AppLink>
				</div>

				<div className="progress-panel" aria-label="Learning progress">
					<div className="progress-meta">
						<span>Roadmap Progress</span>
						<div className="progress-meta-right">
							<strong className="tnum">
								{completedCount} / {LESSONS.length} explored ({pct}%)
							</strong>
							{completedCount > 0 ? (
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
										Reset progress
									</button>
								)
							) : null}
						</div>
					</div>
					<div className="progress-track">
						<div className="progress-fill" style={{ width: `${pct}%` }} />
					</div>
					<div className="progress-steps" aria-label="Stage milestones">
						{stageSummaries.map(({ stage, stageLessons, targetLesson, doneCount, allDone }) =>
							targetLesson ? (
								<AppLink
									key={stage.id}
									to={`/lesson/${targetLesson.slug}`}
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
							) : null,
						)}
					</div>
				</div>
			</section>

			<section id="timeline" className="stages-overview" aria-labelledby="stages-overview-title">
				<div className="stages-overview-head">
					<h2 id="stages-overview-title" className="stages-overview-title">
						Life Money Timeline
					</h2>
					<p className="stages-overview-sub">
						Follow the milestones chronologically—open any stage to test decisions in the interactive lab.
					</p>
				</div>

				<div className="timeline">
					{stageSummaries.map(({ stage, stageLessons, targetLesson, doneCount, allDone }) => {
						if (!targetLesson) return null;

						const badgeText = allDone
							? "Completed"
							: doneCount > 0
								? `${doneCount}/${stageLessons.length} done`
								: `${stageLessons.length} ${stageLessons.length === 1 ? "decision" : "decisions"}`;
						const ctaText = allDone
							? "Review stage →"
							: doneCount > 0
								? `Continue #${targetLesson.number} →`
								: "Explore stage →";

						return (
							<div
								key={stage.id}
								className={`timeline-row${allDone ? " is-done" : doneCount > 0 ? " is-partial" : ""}`}
							>
								<div className="timeline-age-side">
									<span className="timeline-age-pill">{stage.ageRange}</span>
									<span className="timeline-age-stage">Stage {stage.number}</span>
								</div>

								<div className="timeline-node-wrap">
									<AppLink
										to={`/lesson/${targetLesson.slug}`}
										className="timeline-node"
										aria-label={`Stage ${stage.number}: ${stage.title}`}
										onNavigate={onNavigate}
									>
										{STAGE_ICONS[stage.id]}
									</AppLink>
								</div>

								<AppLink
									to={`/lesson/${targetLesson.slug}`}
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
										<span className="timeline-dots" aria-hidden="true">
											{stageLessons.map((item) => (
												<span
													key={item.slug}
													className={`timeline-dot${completedSet.has(item.slug) ? " is-done" : ""}`}
													title={`#${item.number}: ${item.title}`}
												/>
											))}
										</span>
										<span className="timeline-card-cta">{ctaText}</span>
									</span>
								</AppLink>
							</div>
						);
					})}
				</div>
			</section>

			<section className="about-card" aria-labelledby="about-minty-title">
				<span className="pill pill-neutral">About Minty</span>
				<h2 id="about-minty-title" className="about-title">
					Built to improve financial literacy in young adults in an interactive, fun, and educational way.
				</h2>
				<p className="about-copy">
					Instead of dry spreadsheets or guesswork, Minty lets you test real money trade-offs with live sliders,
					bust common myths, and see the math play out before real dollars are on the line.
				</p>
			</section>
		</div>
	);
}
