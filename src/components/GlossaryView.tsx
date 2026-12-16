import { useEffect, useMemo, useState } from "react";
import { LESSON_BY_SLUG, STAGE_BY_ID, STAGES } from "../data/curriculum.ts";
import { GLOSSARY_BY_ID, GLOSSARY_TERMS } from "../data/glossary.ts";
import type { StageId } from "../data/types.ts";
import { AppLink } from "./AppLink.tsx";

export function GlossaryView({
	highlightTermId,
	onNavigate,
}: {
	highlightTermId?: string | null;
	onNavigate: (path: string) => void;
}) {
	const [query, setQuery] = useState("");
	const [stageFilter, setStageFilter] = useState<StageId | "all">("all");

	const activeTargetId = highlightTermId && GLOSSARY_BY_ID.has(highlightTermId) ? highlightTermId : null;

	useEffect(() => {
		if (!activeTargetId) return;
		setStageFilter("all");
		setQuery("");
		const raf = requestAnimationFrame(() => {
			document.getElementById(`term-${activeTargetId}`)?.scrollIntoView({
				behavior: "smooth",
				block: "center",
			});
		});
		return () => cancelAnimationFrame(raf);
	}, [activeTargetId]);

	const normalized = query.trim().toLowerCase();
	const filtered = useMemo(() => {
		return GLOSSARY_TERMS.filter((term) => {
			if (stageFilter !== "all" && term.stageId !== stageFilter) return false;
			if (!normalized) return true;
			return (
				term.term.toLowerCase().includes(normalized) ||
				term.short.toLowerCase().includes(normalized) ||
				term.example.toLowerCase().includes(normalized)
			);
		}).sort((a, b) => a.term.localeCompare(b.term));
	}, [normalized, stageFilter]);

	return (
		<div className="glossary-page">
			<header className="glossary-header">
				<span className="pill pill-mint">{GLOSSARY_TERMS.length} Plain-English Terms</span>
				<h1>Personal Finance Glossary</h1>
				<p>Every financial acronym and piece of fine print translated into everyday English with real examples.</p>
			</header>

			<div className="glossary-controls">
				<label className="search-field">
					<span className="sr-only">Search glossary terms</span>
					<input
						type="search"
						placeholder="Search terms (e.g. APR, FICA, escrow, Roth, deductible)..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				</label>

				<div className="filter-pills" role="group" aria-label="Filter glossary by life stage">
					<button
						type="button"
						className={`filter-pill${stageFilter === "all" ? " is-active" : ""}`}
						onClick={() => setStageFilter("all")}
					>
						All Stages
					</button>
					{STAGES.map((stage) => (
						<button
							key={stage.id}
							type="button"
							className={`filter-pill${stageFilter === stage.id ? " is-active" : ""}`}
							onClick={() => setStageFilter(stage.id)}
						>
							Stage {stage.number}
						</button>
					))}
				</div>
			</div>

			{filtered.length === 0 ? (
				<div className="empty-state">No glossary terms matched "{query}".</div>
			) : (
				<div className="glossary-grid">
					{filtered.map((term) => {
						const stage = STAGE_BY_ID.get(term.stageId);
						const lesson = LESSON_BY_SLUG.get(term.lessonSlug);
						const isHighlighted = term.id === activeTargetId;
						return (
							<article
								key={term.id}
								id={`term-${term.id}`}
								className={`glossary-card${isHighlighted ? " is-highlighted" : ""}`}
							>
								<div className="glossary-card-top">
									<h2 className="glossary-term">{term.term}</h2>
									<span className="pill pill-neutral">Stage {stage?.number}</span>
								</div>
								<p className="glossary-short">{term.short}</p>
								<p className="glossary-example">
									<strong>Example:</strong> {term.example}
								</p>
								{lesson ? (
									<AppLink
										to={`/lesson/${lesson.slug}`}
										className="glossary-jump"
										onNavigate={onNavigate}
									>
										Explore in #{lesson.number}: {lesson.title} →
									</AppLink>
								) : null}
							</article>
						);
					})}
				</div>
			)}
		</div>
	);
}
