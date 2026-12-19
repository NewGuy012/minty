import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
	formatLessonTag,
	isExtraLesson,
	LESSON_BY_SLUG,
	STAGE_BY_ID,
	STAGES,
} from "../data/curriculum.ts";
import { getGlossaryIndex } from "../data/glossary.ts";
import type { GlossaryTerm, StageId } from "../data/types.ts";
import { getScrollBehavior, useTaxYear } from "../state/preferences.ts";
import { AppLink } from "./AppLink.tsx";

type GlossarySortKey = "stage" | "term" | "lesson";
type SortDirection = "asc" | "desc";
const GLOSSARY_PAGE_SIZE = 10;

const FILTER_STAGES = STAGES.filter((stage) => !stage.special);

const COLUMNS: Array<{
	key: GlossarySortKey | "definition";
	label: string;
	thClassName?: string;
}> = [
	{ key: "term", label: "Term" },
	{ key: "stage", label: "Stage", thClassName: "glossary-cell-stage" },
	{ key: "definition", label: "Definition & Example" },
	{ key: "lesson", label: "Lesson" },
];

function getLessonOrder(slug: string): number {
	const lesson = LESSON_BY_SLUG.get(slug);
	if (!lesson) return Number.MAX_SAFE_INTEGER;
	return (isExtraLesson(lesson) ? 1000 : 0) + lesson.number;
}

/** Compares two glossary terms by the active sort column and direction, defaulting to stage + term ascending. */
export function compareGlossaryTerms(
	a: GlossaryTerm,
	b: GlossaryTerm,
	sortKey: GlossarySortKey = "stage",
	sortDir: SortDirection = "asc",
): number {
	const dir = sortDir === "asc" ? 1 : -1;
	if (sortKey === "term") {
		const termDiff = a.term.localeCompare(b.term);
		if (termDiff !== 0) return termDiff * dir;
		return (
			(STAGE_BY_ID.get(a.stageId)?.number ?? 99) -
			(STAGE_BY_ID.get(b.stageId)?.number ?? 99)
		);
	}
	if (sortKey === "lesson") {
		const lessonDiff =
			getLessonOrder(a.lessonSlug) - getLessonOrder(b.lessonSlug);
		if (lessonDiff !== 0) return lessonDiff * dir;
		return a.term.localeCompare(b.term);
	}
	const stageDiff =
		(STAGE_BY_ID.get(a.stageId)?.number ?? 99) -
		(STAGE_BY_ID.get(b.stageId)?.number ?? 99);
	if (stageDiff !== 0) return stageDiff * dir;
	return a.term.localeCompare(b.term);
}

/** Returns the 1-based glossary page containing `termId` under the given sort order. */
export function findGlossaryTermPage(
	terms: readonly GlossaryTerm[],
	termId: string,
	sortKey: GlossarySortKey = "stage",
	sortDir: SortDirection = "asc",
): number {
	const index = [...terms]
		.sort((a, b) => compareGlossaryTerms(a, b, sortKey, sortDir))
		.findIndex((term) => term.id === termId);
	return index >= 0 ? Math.floor(index / GLOSSARY_PAGE_SIZE) + 1 : 1;
}

/** Builds compact page numbers and ellipses for pagination controls. */
export function getPaginationItems(
	currentPage: number,
	totalPages: number,
): Array<number | "ellipsis"> {
	if (totalPages <= 7) {
		return Array.from({ length: totalPages }, (_, i) => i + 1);
	}
	let start = Math.max(2, currentPage - 1);
	let end = Math.min(totalPages - 1, currentPage + 1);
	if (currentPage <= 3) end = Math.max(end, 4);
	if (currentPage >= totalPages - 2) start = Math.min(start, totalPages - 3);
	// Avoid rendering an ellipsis that would hide only a single page number.
	if (start === 3) start = 2;
	if (end === totalPages - 2) end = totalPages - 1;

	const items: Array<number | "ellipsis"> = [1];
	if (start > 2) items.push("ellipsis");
	for (let p = start; p <= end; p++) items.push(p);
	if (end < totalPages - 1) items.push("ellipsis");
	items.push(totalPages);
	return items;
}

function SortIndicator({
	active,
	dir,
}: {
	active: boolean;
	dir: SortDirection;
}) {
	return (
		<svg
			className="glossary-sort-icon"
			viewBox="0 0 12 14"
			width={10}
			height={12}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.8}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{active ? (
				dir === "asc" ? (
					<path d="M2.5 9 6 5 9.5 9" />
				) : (
					<path d="M2.5 5 6 9 9.5 5" />
				)
			) : (
				<>
					<path d="M2.5 5 6 1.5 9.5 5" />
					<path d="M2.5 9 6 12.5 9.5 9" />
				</>
			)}
		</svg>
	);
}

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
	const [selectedStages, setSelectedStages] = useState<Set<StageId>>(
		() => new Set(),
	);
	const [sortKey, setSortKey] = useState<GlossarySortKey>("stage");
	const [sortDir, setSortDir] = useState<SortDirection>("asc");
	const [page, setPage] = useState(1);
	const tableWrapRef = useRef<HTMLDivElement>(null);
	const pendingScrollRef = useRef<{ id: string; page: number } | null>(null);
	const taxYear = useTaxYear();
	const glossary = getGlossaryIndex(taxYear);

	const activeTargetId =
		highlightTermId && glossary.byId.has(highlightTermId)
			? highlightTermId
			: null;

	const handleSort = (key: GlossarySortKey) => {
		pendingScrollRef.current = null;
		if (sortKey === key) {
			setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
		} else {
			setSortKey(key);
			setSortDir("asc");
		}
		setPage(1);
	};

	const toggleStage = (stageId: StageId) => {
		pendingScrollRef.current = null;
		setSelectedStages((prev) => {
			const next = new Set(prev);
			if (next.has(stageId)) {
				next.delete(stageId);
			} else {
				next.add(stageId);
			}
			return next;
		});
		setPage(1);
	};

	const normalized = query.trim().toLowerCase();
	const filtered = useMemo(() => {
		return glossary.terms
			.filter((term) => {
				if (selectedStages.size > 0 && !selectedStages.has(term.stageId))
					return false;
				if (!normalized) return true;
				return (
					term.term.toLowerCase().includes(normalized) ||
					term.short.toLowerCase().includes(normalized) ||
					term.example.toLowerCase().includes(normalized)
				);
			})
			.sort((a, b) => compareGlossaryTerms(a, b, sortKey, sortDir));
	}, [glossary.terms, normalized, selectedStages, sortKey, sortDir]);

	const totalPages = Math.max(
		1,
		Math.ceil(filtered.length / GLOSSARY_PAGE_SIZE),
	);
	const safePage = Math.min(page, totalPages);
	const pageStart = (safePage - 1) * GLOSSARY_PAGE_SIZE;
	const pagedTerms = useMemo(
		() => filtered.slice(pageStart, pageStart + GLOSSARY_PAGE_SIZE),
		[filtered, pageStart],
	);
	const pageItems = useMemo(
		() => getPaginationItems(safePage, totalPages),
		[safePage, totalPages],
	);

	const jumpToTarget = useEffectEvent((targetId: string) => {
		const targetPage = findGlossaryTermPage(
			glossary.terms,
			targetId,
			sortKey,
			sortDir,
		);
		pendingScrollRef.current = { id: targetId, page: targetPage };
		setSelectedStages((prev) => (prev.size === 0 ? prev : new Set()));
		setQuery("");
		setPage(targetPage);
	});

	useEffect(() => {
		if (!activeTargetId || highlightKey < 0) return;
		jumpToTarget(activeTargetId);
	}, [activeTargetId, highlightKey]);

	useEffect(() => {
		const pending = pendingScrollRef.current;
		if (
			!pending ||
			safePage !== pending.page ||
			query !== "" ||
			selectedStages.size > 0
		)
			return;
		const el = document.getElementById(`term-${pending.id}`);
		if (!el) return;
		const raf = requestAnimationFrame(() => {
			pendingScrollRef.current = null;
			el.scrollIntoView({ behavior: getScrollBehavior(), block: "center" });
		});
		return () => cancelAnimationFrame(raf);
	}, [activeTargetId, highlightKey, safePage, selectedStages, query]);

	const handlePageChange = (nextPage: number) => {
		pendingScrollRef.current = null;
		const clamped = Math.max(1, Math.min(totalPages, nextPage));
		if (clamped === safePage) return;
		setPage(clamped);
		const wrap = tableWrapRef.current;
		if (wrap && wrap.getBoundingClientRect().top < 72) {
			wrap.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
		}
	};

	return (
		<div>
			<header className="glossary-header">
				<h1>Personal Finance Glossary</h1>
				<span className="pill pill-mint">
					{filtered.length} Plain-English{" "}
					{filtered.length === 1 ? "Term" : "Terms"} · {taxYear} Rules
				</span>
				<p>
					Every financial acronym and piece of fine print translated into
					everyday English with real examples.
				</p>
			</header>

			<div className="glossary-controls">
				<label className="search-field">
					<span className="sr-only">Search glossary terms</span>
					<input
						type="search"
						placeholder="Search terms (e.g. APR, FICA, escrow, Roth, deductible)..."
						value={query}
						onChange={(e) => {
							pendingScrollRef.current = null;
							setQuery(e.target.value);
							setPage(1);
						}}
					/>
				</label>

				<div
					className="filter-pills"
					role="group"
					aria-label="Filter glossary by life stage"
				>
					<button
						type="button"
						className={`filter-pill${selectedStages.size === 0 ? " is-active" : ""}`}
						aria-pressed={selectedStages.size === 0}
						onClick={() => {
							pendingScrollRef.current = null;
							setSelectedStages(new Set());
							setPage(1);
						}}
					>
						All Stages
					</button>
					{FILTER_STAGES.map((stage) => {
						const isSelected = selectedStages.has(stage.id);
						return (
							<button
								key={stage.id}
								type="button"
								className={`filter-pill${isSelected ? " is-active" : ""}`}
								aria-pressed={isSelected}
								onClick={() => toggleStage(stage.id)}
							>
								{stage.optional ? "Extra" : `Stage ${stage.number}`}
							</button>
						);
					})}
				</div>
			</div>

			{filtered.length === 0 ? (
				<div className="empty-state">
					No glossary terms matched "{query.trim()}".
				</div>
			) : (
				<div className="glossary-table-wrap" ref={tableWrapRef}>
					<table className="glossary-table">
						<thead>
							<tr>
								{COLUMNS.map((col) => {
									if (col.key === "definition") {
										return (
											<th key={col.key} scope="col">
												{col.label}
											</th>
										);
									}
									const sortCol = col.key;
									const isActive = sortKey === sortCol;
									return (
										<th
											key={col.key}
											scope="col"
											className={
												col.thClassName
													? `${col.thClassName} glossary-th-sortable`
													: "glossary-th-sortable"
											}
											aria-sort={
												isActive
													? sortDir === "asc"
														? "ascending"
														: "descending"
													: "none"
											}
										>
											<button
												type="button"
												className={`glossary-sort-btn${isActive ? " is-active" : ""}`}
												onClick={() => handleSort(sortCol)}
											>
												<span>{col.label}</span>
												<SortIndicator active={isActive} dir={sortDir} />
											</button>
										</th>
									);
								})}
							</tr>
						</thead>
						<tbody>
							{pagedTerms.map((term) => {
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
											<span className="pill pill-neutral">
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
					{totalPages > 1 ? (
						<nav className="glossary-pagination" aria-label="Glossary pages">
							<div className="glossary-page-nav">
								<button
									type="button"
									className="glossary-page-btn"
									disabled={safePage <= 1}
									onClick={() => handlePageChange(safePage - 1)}
								>
									Prev
								</button>
								{pageItems.map((item, idx) =>
									item === "ellipsis" ? (
										<span
											key={`ellipsis-${idx}`}
											className="glossary-page-ellipsis"
											aria-hidden="true"
										>
											…
										</span>
									) : (
										<button
											key={item}
											type="button"
											className={`glossary-page-btn tnum${item === safePage ? " is-active" : ""}`}
											aria-current={item === safePage ? "page" : undefined}
											aria-label={`Page ${item}`}
											onClick={() => handlePageChange(item)}
										>
											{item}
										</button>
									),
								)}
								<button
									type="button"
									className="glossary-page-btn"
									disabled={safePage >= totalPages}
									onClick={() => handlePageChange(safePage + 1)}
								>
									Next
								</button>
							</div>
							<span className="glossary-page-summary tnum">
								Showing {pageStart + 1}–{pageStart + pagedTerms.length} of{" "}
								{filtered.length}
							</span>
						</nav>
					) : null}
				</div>
			)}
		</div>
	);
}
