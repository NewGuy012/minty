import { useEffect, useMemo, useState } from "react";
import mintyLogo from "../assets/minty-logo.svg";
import {
	CORE_LESSONS,
	CORE_STAGES,
	EXTRA_LESSONS,
	EXTRA_STAGE,
	LESSONS_BY_STAGE,
	SPECIAL_STAGE,
} from "../data/curriculum.ts";
import type { StageId } from "../data/types.ts";
import { STATE_LABELS } from "../finance/benchmarks.ts";
import { useDefaultState, useTaxYear } from "../state/preferences.ts";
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
	"stage-1": "First Job",
	"stage-2": "Credit & College",
	"stage-3": "Taxes & Support",
	"stage-4": "Big Purchases",
	"stage-5": "Investing",
	"stage-6": "Speculation",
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

	useEffect(() => {
		if (!scrollTarget || scrollKey < 0) return;
		const raf = requestAnimationFrame(() => {
			document.getElementById(scrollTarget)?.scrollIntoView({
				behavior: "smooth",
				block: "start",
			});
		});
		return () => cancelAnimationFrame(raf);
	}, [scrollTarget, scrollKey]);
	const completedSet = useMemo(() => new Set(progress.completedSlugs), [progress.completedSlugs]);
	const completedCount = CORE_LESSONS.filter((l) => completedSet.has(l.slug)).length;
	const extraDoneCount = EXTRA_LESSONS.filter((l) => completedSet.has(l.slug)).length;
	const totalAnyCompleted = completedSet.size;
	const pct = Math.round((completedCount / CORE_LESSONS.length) * 100);

	const nextLesson = useMemo(
		() => getContinueLesson(progress, completedSet),
		[progress, completedSet],
	);

	const stageSummaries = useMemo(
		() =>
			CORE_STAGES.map((stage) => {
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
		<div>
			<section className="hero-section">
				<div className="hero-head">
					<img src={mintyLogo} alt="" className="hero-logo" width={52} height={52} />
					<div>
						<span className="glance-eyebrow">
							{CORE_LESSONS.length} Real-World Decisions · {taxYear} US Rules · {STATE_LABELS[defaultState]}
						</span>
						<h1 className="hero-title">Money decisions, played out before they cost you.</h1>
					</div>
				</div>
				<p className="hero-copy">
					Explore major financial decisions in life chronologically—from your first paycheck and splitting rent to tax brackets,
					auto loans, mortgages, 401(k) matches, and risk sizing. Make a choice first, then stress-test the numbers.
				</p>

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

				<div className="hero-teasers">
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
										tabIndex={-1}
										aria-hidden="true"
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

			<hr className="md-rule roadmap-rule" />

			<section id="extracurricular" className="extra-section" aria-labelledby="extra-section-title">
				<p className="lesson-doc-meta tnum">
					<span>Stage 7 · Optional Extracurricular</span>
					<span aria-hidden="true">·</span>
					<span>
						{extraDoneCount}/{EXTRA_LESSONS.length} explored
					</span>
				</p>
				<h2 id="extra-section-title" className="md-h2">
					{EXTRA_STAGE?.title ?? "Advanced & Extracurricular"}
				</h2>
				<p className="extra-sub">
					Deep-dive topics you can explore in any order—tracked separately from the core {CORE_LESSONS.length}-decision roadmap.
				</p>

				<div className="extra-list">
					{EXTRA_LESSONS.map((item) => {
						const done = completedSet.has(item.slug);
						return (
							<AppLink
								key={item.slug}
								to={`/lesson/${item.slug}`}
								className={`extra-row${done ? " is-done" : ""}`}
								onNavigate={onNavigate}
							>
								<span className="extra-row-left">
									<span className="extra-row-node tnum">{done ? "✓" : item.number}</span>
									<span className="extra-row-title">{item.title}</span>
								</span>
								<span className="extra-row-right">
									<span className={`extra-row-meta tnum${done ? " is-done" : ""}`}>
										{done ? "Explored" : `${item.readMinutes} min`}
									</span>
									<span className="extra-row-arrow" aria-hidden="true">
										→
									</span>
								</span>
							</AppLink>
						);
					})}
				</div>
			</section>

			<hr className="md-rule roadmap-rule" />

			<section
				id="generosity"
				aria-label={`Stage ${SPECIAL_STAGE?.number ?? 8}: ${SPECIAL_STAGE?.title ?? "Beyond Wealth"}`}
			>
				<AppLink to="/stage-8" className="next-dollar-teaser beyond-wealth-btn" onNavigate={onNavigate}>
					<div>
						<span className="glance-eyebrow">Stage {SPECIAL_STAGE?.number ?? 8} · Special</span>
						<strong className="next-dollar-teaser-title">
							{SPECIAL_STAGE?.title ?? "Beyond Wealth"}
						</strong>
					</div>
					<span className="next-dollar-teaser-cta">
						Open Stage {SPECIAL_STAGE?.number ?? 8} →
					</span>
				</AppLink>
			</section>

			<hr className="md-rule roadmap-rule" />

			<section className="about-section" aria-labelledby="about-minty-title">
				<span className="glance-eyebrow">About Minty</span>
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
