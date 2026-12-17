import { Fragment, type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import mintyLogo from "../assets/minty-logo.svg";
import { formatLessonTag, getCurriculum, LESSONS_BY_STAGE, STAGE_BY_ID, STAGES } from "../data/curriculum.ts";
import { getGlossaryIndex } from "../data/glossary.ts";
import type { StageId } from "../data/types.ts";
import {
	BENCHMARK_YEARS,
	type BenchmarkYear,
	STATE_IDS,
	STATE_LABELS,
	type StateId,
} from "../finance/benchmarks.ts";
import { type FontSize, type ThemeMode } from "../state/preferences.ts";
import { AppLink } from "./AppLink.tsx";
import { STAGE_ICONS } from "./stageIcons.tsx";

interface SiteHeaderProps {
	activeNav: "home" | "roadmap" | "checkup" | "next-dollar" | "glossary" | "lesson" | "stage-8";
	activeStageId?: StageId | null;
	completedCount: number;
	totalLessons: number;
	theme: ThemeMode;
	fontSize: FontSize;
	taxYear: BenchmarkYear;
	defaultState: StateId;
	onSelectTheme: (theme: ThemeMode) => void;
	onSelectFontSize: (fontSize: FontSize) => void;
	onSelectTaxYear: (year: BenchmarkYear) => void;
	onSelectDefaultState: (stateId: StateId) => void;
	onNavigate: (path: string) => void;
}

const FONT_SIZE_OPTIONS: Array<{ id: FontSize; label: string }> = [
	{ id: "sm", label: "Small" },
	{ id: "md", label: "Medium" },
	{ id: "lg", label: "Large" },
];

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string }> = [
	{ id: "light", label: "Light" },
	{ id: "dark", label: "Dark" },
];

const TAX_YEAR_OPTIONS: Array<{ id: BenchmarkYear; label: string }> = BENCHMARK_YEARS.map((year) => ({
	id: year,
	label: String(year),
}));

const STATE_OPTIONS: Array<{ id: StateId; label: string }> = STATE_IDS.map((id) => ({
	id,
	label: STATE_LABELS[id],
}));

const TOOL_ITEMS = [
	{
		nav: "checkup" as const,
		to: "/checkup",
		label: "Checkup",
		sub: "60-second preset financial dashboard",
	},
	{
		nav: "next-dollar" as const,
		to: "/next-dollar",
		label: "Next Dollar",
		sub: "8-step money order of operations",
	},
	{
		nav: "glossary" as const,
		to: "/glossary",
		label: "Glossary",
		sub: "Plain-English terms & examples",
	},
];

export function SiteHeader({
	activeNav,
	activeStageId = null,
	completedCount,
	totalLessons,
	theme,
	fontSize,
	taxYear,
	defaultState,
	onSelectTheme,
	onSelectFontSize,
	onSelectTaxYear,
	onSelectDefaultState,
	onNavigate,
}: SiteHeaderProps) {
	const [query, setQuery] = useState("");
	const [searchOpen, setSearchOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [toolsOpen, setToolsOpen] = useState(false);
	const [roadmapOpen, setRoadmapOpen] = useState(false);
	const [roadmapHover, setRoadmapHover] = useState(false);
	const searchWrapRef = useRef<HTMLDivElement>(null);
	const settingsWrapRef = useRef<HTMLDivElement>(null);
	const toolsWrapRef = useRef<HTMLDivElement>(null);
	const roadmapWrapRef = useRef<HTMLDivElement>(null);

	const showRoadmapMenu = roadmapOpen || roadmapHover;
	const isToolActive = TOOL_ITEMS.some((item) => item.nav === activeNav);

	const closeAllMenus = (except?: "search" | "settings" | "tools" | "roadmap") => {
		if (except !== "search") setSearchOpen(false);
		if (except !== "settings") setSettingsOpen(false);
		if (except !== "tools") setToolsOpen(false);
		if (except !== "roadmap") {
			setRoadmapOpen(false);
			setRoadmapHover(false);
		}
	};

	const normalizedQuery = query.trim().toLowerCase();

	const { lessonMatches, glossaryMatches } = useMemo(() => {
		if (!normalizedQuery) return { lessonMatches: [], glossaryMatches: [] };

		const lessons = getCurriculum(taxYear, defaultState).lessons;
		const glossaryTerms = getGlossaryIndex(taxYear).terms;

		const matchedLessons = lessons.filter((lesson) => {
			const stageTitle = STAGE_BY_ID.get(lesson.stageId)?.title.toLowerCase() ?? "";
			return (
				lesson.title.toLowerCase().includes(normalizedQuery) ||
				lesson.subtitle.toLowerCase().includes(normalizedQuery) ||
				formatLessonTag(lesson).toLowerCase().includes(normalizedQuery) ||
				`#${lesson.number}`.includes(normalizedQuery) ||
				stageTitle.includes(normalizedQuery)
			);
		}).slice(0, 6);

		const matchedGlossary = glossaryTerms.filter(
			(term) =>
				term.term.toLowerCase().includes(normalizedQuery) ||
				term.short.toLowerCase().includes(normalizedQuery),
		).slice(0, 4);

		return { lessonMatches: matchedLessons, glossaryMatches: matchedGlossary };
	}, [normalizedQuery, taxYear, defaultState]);

	const showResults = searchOpen && normalizedQuery.length > 0;

	useEffect(() => {
		if (!searchOpen && !settingsOpen && !toolsOpen && !showRoadmapMenu) return;

		const handleKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				closeAllMenus();
			}
		};
		const handlePointerDown = (e: PointerEvent) => {
			const target = e.target as Node;
			if (searchOpen && searchWrapRef.current && !searchWrapRef.current.contains(target)) {
				setSearchOpen(false);
			}
			if (settingsOpen && settingsWrapRef.current && !settingsWrapRef.current.contains(target)) {
				setSettingsOpen(false);
			}
			if (toolsOpen && toolsWrapRef.current && !toolsWrapRef.current.contains(target)) {
				setToolsOpen(false);
			}
			if (showRoadmapMenu && roadmapWrapRef.current && !roadmapWrapRef.current.contains(target)) {
				setRoadmapOpen(false);
				setRoadmapHover(false);
			}
		};

		window.addEventListener("keydown", handleKey);
		window.addEventListener("pointerdown", handlePointerDown);
		return () => {
			window.removeEventListener("keydown", handleKey);
			window.removeEventListener("pointerdown", handlePointerDown);
		};
	}, [searchOpen, settingsOpen, toolsOpen, showRoadmapMenu]);

	const closeAndClearSearch = () => {
		setSearchOpen(false);
		setQuery("");
	};

	const handleSearchSubmit = (e: FormEvent) => {
		e.preventDefault();
		const firstLesson = lessonMatches[0];
		if (firstLesson) {
			closeAndClearSearch();
			onNavigate(`/lesson/${firstLesson.slug}`);
			return;
		}
		const firstTerm = glossaryMatches[0];
		if (firstTerm) {
			closeAndClearSearch();
			onNavigate(`/glossary#${firstTerm.id}`);
		}
	};

	return (
		<header className="site-header">
			<div className="header-inner">
				<div className="header-left">
					<AppLink to="/" className="brand-btn" onClick={() => closeAllMenus()} onNavigate={onNavigate}>
						<img src={mintyLogo} alt="" width={28} height={28} />
						<span className="brand-name">Minty</span>
					</AppLink>

					<nav className="top-nav" aria-label="Primary navigation">
						<AppLink
							to="/"
							className={`nav-link${activeNav === "home" ? " is-active" : ""}`}
							onClick={() => closeAllMenus()}
							onNavigate={onNavigate}
						>
							Home
						</AppLink>
						<div
							className="nav-dropdown-wrap"
							ref={roadmapWrapRef}
							onPointerEnter={(e) => {
								if (e.pointerType === "mouse") {
									closeAllMenus("roadmap");
									setRoadmapHover(true);
								}
							}}
							onPointerLeave={(e) => {
								if (e.pointerType === "mouse") {
									setRoadmapHover(false);
								}
							}}
						>
							<div
								className={`nav-link nav-split-pill${activeNav === "roadmap" ? " is-active" : ""}${showRoadmapMenu ? " is-open" : ""}`}
							>
								<AppLink
									to="/#timeline"
									className="nav-split-link"
									onClick={() => closeAllMenus()}
									onNavigate={onNavigate}
								>
									Roadmap
								</AppLink>
								<button
									type="button"
									className="nav-split-toggle"
									aria-label="Roadmap stages menu"
									aria-expanded={showRoadmapMenu}
									aria-haspopup="menu"
									aria-controls={showRoadmapMenu ? "header-roadmap-menu" : undefined}
									onClick={() => {
										closeAllMenus("roadmap");
										if (roadmapOpen) {
											setRoadmapOpen(false);
											setRoadmapHover(false);
										} else {
											setRoadmapOpen(true);
										}
									}}
								>
									<span className="nav-dropdown-caret" aria-hidden="true">
										▾
									</span>
								</button>
							</div>

							{showRoadmapMenu ? (
								<div
									id="header-roadmap-menu"
									className="nav-dropdown-menu nav-roadmap-menu"
									role="menu"
									aria-label="Roadmap stages"
								>
									<div className="nav-roadmap-list">
										{STAGES.map((stage, idx) => {
											const stageLessons = LESSONS_BY_STAGE.get(stage.id) ?? [];
											const firstLesson = stageLessons[0];
											const to = stage.special
												? "/stage-8"
												: firstLesson
													? `/lesson/${firstLesson.slug}`
													: null;
											if (!to) return null;

											const countLabel = `${stageLessons.length} ${stageLessons.length === 1 ? "decision" : "decisions"}`;
											const subText = stage.special
												? `Stage ${stage.number} · ${stage.ageRange}`
												: stage.optional
													? `Stage ${stage.number} · Optional · ${countLabel}`
													: `Stage ${stage.number} · ${stage.ageRange} · ${countLabel}`;
											const showDivider =
												!stage.optional && !stage.special && STAGES[idx + 1]?.optional;

											return (
												<Fragment key={stage.id}>
													<AppLink
														to={to}
														role="menuitem"
														className={`nav-dropdown-item nav-roadmap-item${activeStageId === stage.id ? " is-active" : ""}`}
														onClick={() => closeAllMenus()}
														onNavigate={onNavigate}
													>
														<span className="nav-roadmap-icon" aria-hidden="true">
															{STAGE_ICONS[stage.id]}
														</span>
														<span className="nav-roadmap-text">
															<span className="nav-dropdown-title">{stage.title}</span>
															<span className="nav-dropdown-sub">{subText}</span>
														</span>
													</AppLink>
													{showDivider ? (
														<div className="nav-dropdown-divider" aria-hidden="true" />
													) : null}
												</Fragment>
											);
										})}
									</div>
								</div>
							) : null}
						</div>
						<div className="nav-dropdown-wrap" ref={toolsWrapRef}>
							<button
								type="button"
								className={`nav-link nav-dropdown-btn${isToolActive ? " is-active" : ""}${toolsOpen ? " is-open" : ""}`}
								aria-expanded={toolsOpen}
								aria-haspopup="menu"
								aria-controls={toolsOpen ? "header-tools-menu" : undefined}
								onClick={() => {
									closeAllMenus("tools");
									setToolsOpen((prev) => !prev);
								}}
							>
								<span>Tools</span>
								<span className="nav-dropdown-caret" aria-hidden="true">
									▾
								</span>
							</button>

							{toolsOpen ? (
								<div id="header-tools-menu" className="nav-dropdown-menu" role="menu" aria-label="Tools">
									{TOOL_ITEMS.map((item) => (
										<AppLink
											key={item.nav}
											to={item.to}
											role="menuitem"
											className={`nav-dropdown-item${activeNav === item.nav ? " is-active" : ""}`}
											onClick={() => setToolsOpen(false)}
											onNavigate={onNavigate}
										>
											<span className="nav-dropdown-title">{item.label}</span>
											<span className="nav-dropdown-sub">{item.sub}</span>
										</AppLink>
									))}
								</div>
							) : null}
						</div>
					</nav>
				</div>

				<div className="header-right">
					<div className="header-search-wrap" ref={searchWrapRef}>
						<form className="header-search-form" role="search" onSubmit={handleSearchSubmit}>
							<label className="header-search-field">
								<span className="sr-only">Search decisions and glossary terms</span>
								<svg
									className="header-search-icon"
									viewBox="0 0 20 20"
									width={16}
									height={16}
									fill="none"
									stroke="currentColor"
									strokeWidth={1.8}
									aria-hidden="true"
								>
									<circle cx={9} cy={9} r={5.75} />
									<path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
								</svg>
								<input
									type="search"
									placeholder="Search topics..."
									value={query}
									aria-expanded={showResults}
									aria-controls={showResults ? "header-search-results" : undefined}
									onFocus={() => {
										closeAllMenus("search");
										if (query.trim()) setSearchOpen(true);
									}}
									onChange={(e) => {
										const next = e.target.value;
										setQuery(next);
										setSearchOpen(next.trim().length > 0);
										closeAllMenus("search");
									}}
								/>
							</label>
						</form>

						{showResults ? (
							<div id="header-search-results" className="header-search-menu">
								{lessonMatches.length === 0 && glossaryMatches.length === 0 ? (
									<div className="header-search-empty">No matches for "{query.trim()}".</div>
								) : (
									<>
										{lessonMatches.length > 0 ? (
											<div className="header-search-group">
												<div className="header-search-heading">Decisions</div>
												{lessonMatches.map((lesson) => {
													const stage = STAGE_BY_ID.get(lesson.stageId);
													return (
														<AppLink
															key={lesson.slug}
															to={`/lesson/${lesson.slug}`}
															className="header-search-item"
															onClick={closeAndClearSearch}
															onNavigate={onNavigate}
														>
															<span className="header-search-title">
																<span className="tnum">{formatLessonTag(lesson)}</span> {lesson.title}
															</span>
															<span className="header-search-meta">
																{stage?.optional ? "Optional" : `Stage ${stage?.number}`}
															</span>
														</AppLink>
													);
												})}
											</div>
										) : null}

										{glossaryMatches.length > 0 ? (
											<div className="header-search-group">
												<div className="header-search-heading">Glossary</div>
												{glossaryMatches.map((term) => (
													<AppLink
														key={term.id}
														to={`/glossary#${term.id}`}
														className="header-search-item"
														onClick={closeAndClearSearch}
														onNavigate={onNavigate}
													>
														<span className="header-search-title">{term.term}</span>
														<span className="header-search-sub">{term.short}</span>
													</AppLink>
												))}
											</div>
										) : null}
									</>
								)}
							</div>
						) : null}
					</div>

					<div className="settings-wrap" ref={settingsWrapRef}>
						<button
							type="button"
							className={`settings-btn${settingsOpen ? " is-open" : ""}`}
							aria-label="Settings"
							aria-expanded={settingsOpen}
							aria-haspopup="dialog"
							onClick={() => {
								closeAllMenus("settings");
								setSettingsOpen((prev) => !prev);
							}}
						>
							<svg
								viewBox="0 0 24 24"
								width={18}
								height={18}
								fill="none"
								stroke="currentColor"
								strokeWidth={1.9}
								strokeLinecap="round"
								strokeLinejoin="round"
								aria-hidden="true"
							>
								<circle cx={12} cy={12} r={3} />
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
							</svg>
						</button>

						{settingsOpen ? (
							<div className="settings-menu" role="dialog" aria-label="Settings">
								<div className="settings-group">
									<span className="settings-label">Font size</span>
									<div className="segmented-control" role="group" aria-label="Font size">
										{FONT_SIZE_OPTIONS.map((option) => (
											<button
												key={option.id}
												type="button"
												className={`segment-btn${fontSize === option.id ? " is-active" : ""}`}
												aria-pressed={fontSize === option.id}
												onClick={() => onSelectFontSize(option.id)}
											>
												{option.label}
											</button>
										))}
									</div>
								</div>

								<div className="settings-group">
									<span className="settings-label">Theme</span>
									<div className="segmented-control" role="group" aria-label="Theme">
										{THEME_OPTIONS.map((option) => (
											<button
												key={option.id}
												type="button"
												className={`segment-btn${theme === option.id ? " is-active" : ""}`}
												aria-pressed={theme === option.id}
												onClick={() => onSelectTheme(option.id)}
											>
												{option.label}
											</button>
										))}
									</div>
								</div>

								<div className="settings-group">
									<span className="settings-label">Tax benchmarks</span>
									<div className="segmented-control" role="group" aria-label="Tax benchmarks">
										{TAX_YEAR_OPTIONS.map((option) => (
											<button
												key={option.id}
												type="button"
												className={`segment-btn tnum${taxYear === option.id ? " is-active" : ""}`}
												aria-pressed={taxYear === option.id}
												onClick={() => onSelectTaxYear(option.id)}
											>
												{option.label}
											</button>
										))}
									</div>
								</div>

								<div className="settings-group">
									<span className="settings-label">Default state</span>
									<div className="segmented-control segmented-grid" role="group" aria-label="Default state">
										{STATE_OPTIONS.map((option) => (
											<button
												key={option.id}
												type="button"
												className={`segment-btn${defaultState === option.id ? " is-active" : ""}`}
												aria-pressed={defaultState === option.id}
												onClick={() => onSelectDefaultState(option.id)}
											>
												{option.label}
											</button>
										))}
									</div>
								</div>

								<div className="settings-progress">
									<span className="settings-label">Progress</span>
									<span className="settings-progress-value tnum">
										{completedCount}/{totalLessons} done
									</span>
								</div>
							</div>
						) : null}
					</div>
				</div>
			</div>
		</header>
	);
}
