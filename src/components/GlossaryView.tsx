import { useEffect, useMemo, useState } from "react";
import { formatLessonTag, LESSON_BY_SLUG, STAGE_BY_ID, STAGES } from "../data/curriculum.ts";
import { getGlossaryIndex } from "../data/glossary.ts";
import type { StageId } from "../data/types.ts";
import { useTaxYear } from "../state/preferences.ts";
import { AppLink } from "./AppLink.tsx";

export function GlossaryView({
	highlightTermId,
	highlightKey = 0,
	onNavigate,
}: {
	highlightTermId?: string | null;
	highlightKey?: number;
	onNavigate: (path: string) => void;
}) {
	const [query, setQuery] = useState("");
	const [stageFilter, setStageFilter] = useState<StageId | "all">("all");
	const taxYear = useTaxYear();
	const glossary = getGlossaryIndex(taxYear);

	const activeTargetId = highlightTermId && glossary.byId.has(highlightTermId) ? highlightTermId : null;

	useEffect(() => {
		if (!activeTargetId || highlightKey < 0) return;
		setStageFilter("all");
		setQuery("");
		const raf = requestAnimationFrame(() => {
			document.getElementById(`term-${activeTargetId}`)?.scrollIntoView({
				behavior: "smooth",
				block: "center",
			});
		});
		return () => cancelAnimationFrame(raf);
	}, [activeTargetId, highlightKey]);

	const normalized = query.trim().toLowerCase();
	const filtered = useMemo(() => {
		return glossary.terms.filter((term) => {
			if (stageFilter !== "all" && term.stageId !== stageFilter) return false;
			if (!normalized) return true;
			return (
				term.term.toLowerCase().includes(normalized) ||
				term.short.toLowerCase().includes(normalized) ||
				term.example.toLowerCase().includes(normalized)
			);
		}).sort((a, b) => a.term.localeCompare(b.term));
	}, [glossary.terms, normalized, stageFilter]);

	return (
		<div>
			<header className="glossary-header">
				<span className="pill pill-mint">
					{filtered.length} Plain-English {filtered.length === 1 ? "Term" : "Terms"} · {taxYear} Rules
				</span>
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
						aria-pressed={stageFilter === "all"}
						onClick={() => setStageFilter("all")}
					>
						All Stages
					</button>
					{STAGES.filter((stage) => !stage.special).map((stage) => (
						<button
							key={stage.id}
							type="button"
							className={`filter-pill${stageFilter === stage.id ? " is-active" : ""}`}
							aria-pressed={stageFilter === stage.id}
							onClick={() => setStageFilter(stage.id)}
						>
							{stage.optional ? "Extra" : `Stage ${stage.number}`}
						</button>
					))}
				</div>
			</div>

			{filtered.length === 0 ? (
				<div className="empty-state">No glossary terms matched "{query}".</div>
			) : (
				<div className="glossary-table-wrap">
					<table className="glossary-table">
						<thead>
							<tr>
								<th scope="col">Term</th>
								<th scope="col">Stage</th>
								<th scope="col">Definition &amp; Example</th>
								<th scope="col">Lesson</th>
							</tr>
						</thead>
						<tbody>
							{filtered.map((term) => {
								const stage = STAGE_BY_ID.get(term.stageId);
								const lesson = LESSON_BY_SLUG.get(term.lessonSlug);
								const isHighlighted = term.id === activeTargetId;
								return (
									<tr
										key={term.id}
										id={`term-${term.id}`}
										className={isHighlighted ? "is-highlighted" : undefined}
									>
										<td className="glossary-cell-term">
											<strong className="glossary-term">{term.term}</strong>
										</td>
										<td className="glossary-cell-stage">
											<span className="pill pill-neutral glossary-stage-pill">
												{stage?.optional ? "Extra" : `Stage ${stage?.number}`}
											</span>
										</td>
										<td>
											<p className="glossary-short">{term.short}</p>
											<p className="glossary-example">
												<strong>Example:</strong> {term.example}
											</p>
										</td>
										<td className="glossary-cell-lesson">
											{lesson ? (
												<AppLink
													to={`/lesson/${lesson.slug}`}
													className="glossary-jump"
													onNavigate={onNavigate}
												>
													{formatLessonTag(lesson)}: {lesson.title} →
												</AppLink>
											) : null}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
