import { useCallback, useEffect, useState } from "react";
import { CheckupView } from "./components/CheckupView.tsx";
import { GlossaryView } from "./components/GlossaryView.tsx";
import { LessonView } from "./components/LessonView.tsx";
import { NextDollarView } from "./components/NextDollarView.tsx";
import { RoadmapView } from "./components/RoadmapView.tsx";
import { SiteHeader } from "./components/SiteHeader.tsx";
import {
	CORE_LESSONS,
	getCurriculum,
	isExtraLesson,
	LESSON_BY_SLUG,
	STAGE_BY_ID,
} from "./data/curriculum.ts";
import type { StageId } from "./data/types.ts";
import { STATE_LABELS } from "./finance/benchmarks.ts";
import {
	DefaultStateContext,
	getScrollBehavior,
	TaxYearContext,
	usePreferences,
} from "./state/preferences.ts";
import { useProgress } from "./state/progress.ts";

export function safeDecodeHash(hash: string): string | null {
	if (hash.length <= 1) return null;
	try {
		return decodeURIComponent(hash.slice(1));
	} catch {
		return null;
	}
}

const ROADMAP_HASH_TARGETS = new Set([
	"tools",
	"timeline",
	"extracurricular",
	"generosity",
]);

export function resolveRoadmapHash(hash: string): string | null {
	const decoded = safeDecodeHash(hash);
	return decoded && ROADMAP_HASH_TARGETS.has(decoded) ? decoded : null;
}

export function parseRoute(pathname: string) {
	if (pathname === "/glossary" || pathname === "/glossary/") {
		return { view: "glossary" as const, slug: null };
	}
	if (pathname === "/next-dollar" || pathname === "/next-dollar/") {
		return { view: "next-dollar" as const, slug: null };
	}
	if (pathname === "/checkup" || pathname === "/checkup/") {
		return { view: "checkup" as const, slug: null };
	}
	if (pathname === "/stage-8" || pathname === "/stage-8/") {
		return { view: "stage-8" as const, slug: null };
	}
	const stageMatch = /^\/(stage-[1-7])\/?$/.exec(pathname);
	if (stageMatch?.[1]) {
		return { view: "stage" as const, slug: stageMatch[1] as StageId };
	}
	const match = /^\/lesson\/([a-z0-9-]+)\/?$/.exec(pathname);
	if (match?.[1]) {
		const lesson = LESSON_BY_SLUG.get(match[1]);
		if (lesson) return { view: "lesson" as const, slug: lesson.slug };
	}
	return { view: "roadmap" as const, slug: null };
}

function splitPathAndHash(target: string): { pathname: string; hash: string } {
	const hashIdx = target.indexOf("#");
	if (hashIdx < 0) return { pathname: target || "/", hash: "" };
	return {
		pathname: target.slice(0, hashIdx) || "/",
		hash: target.slice(hashIdx),
	};
}

export function App() {
	const [location, setLocation] = useState(() => ({
		pathname: window.location.pathname,
		hash: window.location.hash,
		navSeq: 0,
	}));
	const { progress, markCompleted, setLastVisited, resetProgress } =
		useProgress();
	const {
		theme,
		fontSize,
		taxYear,
		defaultState,
		setTheme,
		setFontSize,
		setTaxYear,
		setDefaultState,
	} = usePreferences();

	const route = parseRoute(location.pathname);
	const curriculum = getCurriculum(taxYear, defaultState);
	const activeLesson =
		route.view === "lesson" && route.slug
			? curriculum.lessonBySlug.get(route.slug)
			: undefined;
	const isStage8 = route.view === "stage-8";
	const activeStage =
		route.view === "stage" ? STAGE_BY_ID.get(route.slug) : undefined;
	const highlightTermId =
		route.view === "glossary" ? safeDecodeHash(location.hash) : null;
	const scrollTarget =
		route.view === "roadmap" ? resolveRoadmapHash(location.hash) : null;
	const activeNav =
		route.view === "roadmap"
			? scrollTarget === "timeline"
				? "roadmap"
				: "home"
			: route.view;
	const activeStageId =
		activeLesson?.stageId ?? activeStage?.id ?? (isStage8 ? "stage-8" : null);
	const completedCoreCount = progress.completedSlugs.filter((slug) => {
		const item = LESSON_BY_SLUG.get(slug);
		return item !== undefined && !isExtraLesson(item);
	}).length;

	useEffect(() => {
		const handlePop = () =>
			setLocation((prev) => ({
				pathname: window.location.pathname,
				hash: window.location.hash,
				navSeq: prev.navSeq + 1,
			}));
		window.addEventListener("popstate", handlePop);
		window.addEventListener("hashchange", handlePop);
		return () => {
			window.removeEventListener("popstate", handlePop);
			window.removeEventListener("hashchange", handlePop);
		};
	}, []);

	const activeLessonSlug = activeLesson?.slug;
	useEffect(() => {
		if (activeLessonSlug) {
			setLastVisited(activeLessonSlug);
		}
	}, [activeLessonSlug, setLastVisited]);

	const navigate = useCallback((nextPath: string) => {
		const { pathname, hash } = splitPathAndHash(nextPath);
		const nextFull = `${pathname}${hash}`;
		const currFull = `${window.location.pathname}${window.location.hash}`;
		if (nextFull !== currFull) {
			window.history.pushState(null, "", nextFull);
			setLocation((prev) => ({ pathname, hash, navSeq: prev.navSeq + 1 }));
		} else if (hash) {
			setLocation((prev) => ({ ...prev, navSeq: prev.navSeq + 1 }));
		}
		if (!hash) {
			window.scrollTo({ top: 0, behavior: getScrollBehavior() });
		}
	}, []);

	return (
		<TaxYearContext.Provider value={taxYear}>
			<DefaultStateContext.Provider value={defaultState}>
				<div className="app-shell">
					<SiteHeader
						activeNav={activeNav}
						activeStageId={activeStageId}
						completedCount={completedCoreCount}
						totalLessons={CORE_LESSONS.length}
						theme={theme}
						fontSize={fontSize}
						taxYear={taxYear}
						defaultState={defaultState}
						onSelectTheme={setTheme}
						onSelectFontSize={setFontSize}
						onSelectTaxYear={setTaxYear}
						onSelectDefaultState={setDefaultState}
						onNavigate={navigate}
					/>

					<main
						className={`page-container${activeLesson || activeStage || isStage8 ? " is-lesson-page" : ""}`}
					>
						{activeLesson || activeStage || isStage8 ? (
							<LessonView
								lesson={activeLesson}
								stage={activeStage}
								progress={progress}
								onNavigate={navigate}
								onMarkComplete={markCompleted}
							/>
						) : route.view === "glossary" ? (
							<GlossaryView
								highlightTermId={highlightTermId}
								highlightKey={location.navSeq}
								onNavigate={navigate}
							/>
						) : route.view === "next-dollar" ? (
							<NextDollarView onNavigate={navigate} />
						) : route.view === "checkup" ? (
							<CheckupView />
						) : (
							<RoadmapView
								progress={progress}
								scrollTarget={scrollTarget}
								scrollKey={location.navSeq}
								onNavigate={navigate}
								onResetProgress={resetProgress}
							/>
						)}
					</main>

					<footer className="site-footer">
						<div className="footer-inner">
							<span>Minty · Interactive Personal Finance</span>
							<span>
								{taxYear} US tax & rate benchmarks ({STATE_LABELS[defaultState]}{" "}
								default) for educational simulation only — not individualized
								tax, legal, or investment advice.
							</span>
							<p className="footer-verse">
								“Wealth gained hastily will dwindle, but whoever gathers little
								by little will increase it.” — Proverbs 13:11 (ESV)
							</p>
						</div>
					</footer>
				</div>
			</DefaultStateContext.Provider>
		</TaxYearContext.Provider>
	);
}
