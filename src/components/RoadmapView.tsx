import { useMemo, useState } from "react";
import mintyLogo from "../assets/minty-logo.svg";
import { LESSONS, LESSONS_BY_STAGE, STAGES } from "../data/curriculum.ts";
import type { ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";

interface RoadmapViewProps {
	progress: ProgressState;
	onNavigate: (path: string) => void;
	onResetProgress: () => void;
}

export function RoadmapView({ progress, onNavigate, onResetProgress }: RoadmapViewProps) {
	const [query, setQuery] = useState("");
	const [confirmReset, setConfirmReset] = useState(false);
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

	const normalizedQuery = query.trim().toLowerCase();

	const filteredStages = useMemo(() => {
		return STAGES.map((stage) => {
			const stageLessons = LESSONS_BY_STAGE.get(stage.id) ?? [];
			const stageMatches =
				!normalizedQuery ||
				stage.title.toLowerCase().includes(normalizedQuery) ||
				stage.summary.toLowerCase().includes(normalizedQuery);
			const lessons = stageMatches
				? stageLessons
				: stageLessons.filter(
						(lesson) =>
							lesson.title.toLowerCase().includes(normalizedQuery) ||
							lesson.subtitle.toLowerCase().includes(normalizedQuery),
					);
			return { stage, lessons };
		}).filter((group) => group.lessons.length > 0);
	}, [normalizedQuery]);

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
					401(k) matches, auto loans, mortgages, and risk sizing. Make a choice first, then stress-test the numbers.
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
						Browse Jargon Glossary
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
				</div>
			</section>

			<div className="search-bar-row">
				<label className="search-field">
					<span className="sr-only">Search 20 financial topics</span>
					<input
						type="search"
						placeholder="Search topics (e.g. roommate, W-2, Roth, credit card, property tax)..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				</label>
			</div>

			{filteredStages.length === 0 ? (
				<div className="empty-state">
					No lessons matched "{query}". Try searching "tax", "credit", "401(k)", or clear the search box.
				</div>
			) : (
				<div className="stage-stack">
					{filteredStages.map(({ stage, lessons }) => (
						<section key={stage.id} className="stage-section" aria-labelledby={`stage-${stage.id}`}>
							<div className="stage-header">
								<div>
									<div className="stage-eyebrow">
										<span className="stage-num">Stage {stage.number}</span>
										<span className="stage-age">{stage.ageRange}</span>
									</div>
									<h2 id={`stage-${stage.id}`} className="stage-title">
										{stage.title}
									</h2>
									<p className="stage-summary">{stage.summary}</p>
								</div>
							</div>

							<div className="lesson-grid">
								{lessons.map((lesson) => {
									const done = completedSet.has(lesson.slug);
									return (
										<AppLink
											key={lesson.slug}
											to={`/lesson/${lesson.slug}`}
											className={`lesson-card${done ? " is-done" : ""}`}
											onNavigate={onNavigate}
										>
											<span className="lesson-card-top">
												<span className="lesson-num tnum">#{lesson.number}</span>
												<span className={`lesson-badge${done ? " is-done" : ""}`}>
													{done ? "Completed" : `${lesson.readMinutes} min`}
												</span>
											</span>
											<span className="lesson-card-title">{lesson.title}</span>
											<span className="lesson-card-sub">{lesson.subtitle}</span>
										</AppLink>
									);
								})}
							</div>
						</section>
					))}
				</div>
			)}
		</div>
	);
}
