import { useMemo, useState } from "react";
import mintyLogo from "../assets/minty-logo.svg";
import { LESSONS, STAGES } from "../data/curriculum.ts";
import type { ProgressState } from "../state/progress.ts";

interface RoadmapViewProps {
	progress: ProgressState;
	onNavigate: (path: string) => void;
}

export function RoadmapView({ progress, onNavigate }: RoadmapViewProps) {
	const [query, setQuery] = useState("");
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
			const stageMatches =
				!normalizedQuery ||
				stage.title.toLowerCase().includes(normalizedQuery) ||
				stage.summary.toLowerCase().includes(normalizedQuery);
			const lessons = LESSONS.filter((lesson) => {
				if (lesson.stageId !== stage.id) return false;
				if (stageMatches) return true;
				return (
					lesson.title.toLowerCase().includes(normalizedQuery) ||
					lesson.subtitle.toLowerCase().includes(normalizedQuery)
				);
			});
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
						<button
							type="button"
							className="btn-primary"
							onClick={() => onNavigate(`/lesson/${nextLesson.slug}`)}
						>
							{completedCount > 0 ? `Continue #${nextLesson.number}: ${nextLesson.title}` : `Start #1: ${nextLesson.title}`}
						</button>
					) : null}
					<button type="button" className="btn-secondary" onClick={() => onNavigate("/glossary")}>
						Browse Jargon Glossary
					</button>
				</div>

				<div className="progress-panel" aria-label="Learning progress">
					<div className="progress-meta">
						<span>Roadmap Progress</span>
						<strong className="tnum">
							{completedCount} / {LESSONS.length} explored ({pct}%)
						</strong>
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
										<button
											key={lesson.slug}
											type="button"
											className={`lesson-card${done ? " is-done" : ""}`}
											onClick={() => onNavigate(`/lesson/${lesson.slug}`)}
										>
											<span className="lesson-card-top">
												<span className="lesson-num tnum">#{lesson.number}</span>
												<span className={`lesson-badge${done ? " is-done" : ""}`}>
													{done ? "Completed" : `${lesson.readMinutes} min`}
												</span>
											</span>
											<span className="lesson-card-title">{lesson.title}</span>
											<span className="lesson-card-sub">{lesson.subtitle}</span>
										</button>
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
