import { useCallback, useEffect, useState } from "react";
import mintyLogo from "./assets/minty-logo.svg";
import { AppLink } from "./components/AppLink.tsx";
import { GlossaryView } from "./components/GlossaryView.tsx";
import { LessonView } from "./components/LessonView.tsx";
import { RoadmapView } from "./components/RoadmapView.tsx";
import { LESSON_BY_SLUG, LESSONS } from "./data/curriculum.ts";
import { useProgress } from "./state/progress.ts";

function parseRoute(pathname: string) {
	if (pathname === "/glossary") return { view: "glossary" as const, slug: null };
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
	}));
	const { progress, toggleCompleted, markCompleted, setLastVisited, resetProgress } = useProgress();

	const route = parseRoute(location.pathname);
	const activeLesson = route.view === "lesson" && route.slug ? LESSON_BY_SLUG.get(route.slug) : undefined;
	const highlightTermId =
		route.view === "glossary" && location.hash.length > 1
			? decodeURIComponent(location.hash.slice(1))
			: null;

	useEffect(() => {
		const handlePop = () =>
			setLocation({ pathname: window.location.pathname, hash: window.location.hash });
		window.addEventListener("popstate", handlePop);
		window.addEventListener("hashchange", handlePop);
		return () => {
			window.removeEventListener("popstate", handlePop);
			window.removeEventListener("hashchange", handlePop);
		};
	}, []);

	useEffect(() => {
		if (activeLesson) {
			setLastVisited(activeLesson.slug);
			document.title = `${activeLesson.title} — Minty`;
		} else if (route.view === "glossary") {
			document.title = "Glossary — Minty";
		} else {
			document.title = "Minty — Personal Finance Simulator";
		}
	}, [activeLesson, route.view, setLastVisited]);

	const navigate = useCallback((nextPath: string) => {
		const { pathname, hash } = splitPathAndHash(nextPath);
		const nextFull = `${pathname}${hash}`;
		const currFull = `${window.location.pathname}${window.location.hash}`;
		if (nextFull !== currFull) {
			window.history.pushState(null, "", nextFull);
			setLocation({ pathname, hash });
		}
		if (!hash) {
			window.scrollTo({ top: 0, behavior: "smooth" });
		}
	}, []);

	return (
		<div className="app-shell">
			<header className="site-header">
				<div className="header-inner">
					<AppLink to="/" className="brand-btn" onNavigate={navigate}>
						<img src={mintyLogo} alt="" width={32} height={32} />
						<span className="brand-name">Minty</span>
					</AppLink>

					<nav className="top-nav" aria-label="Primary navigation">
						<AppLink
							to="/"
							className={`nav-link${route.view === "roadmap" ? " is-active" : ""}`}
							onNavigate={navigate}
						>
							Roadmap
						</AppLink>
						<AppLink
							to="/glossary"
							className={`nav-link${route.view === "glossary" ? " is-active" : ""}`}
							onNavigate={navigate}
						>
							Glossary
						</AppLink>
						<span className="nav-progress tnum">
							{progress.completedSlugs.length}/{LESSONS.length} done
						</span>
					</nav>
				</div>
			</header>

			<main className="page-container">
				{activeLesson ? (
					<LessonView
						lesson={activeLesson}
						progress={progress}
						onNavigate={navigate}
						onToggleComplete={toggleCompleted}
						onMarkComplete={markCompleted}
					/>
				) : route.view === "glossary" ? (
					<GlossaryView highlightTermId={highlightTermId} onNavigate={navigate} />
				) : (
					<RoadmapView progress={progress} onNavigate={navigate} onResetProgress={resetProgress} />
				)}
			</main>

			<footer className="site-footer">
				<div className="footer-inner">
					<span>Minty · Interactive Personal Finance</span>
					<span>
						2026 US tax & rate benchmarks for educational simulation only — not individualized tax, legal, or investment advice.
					</span>
				</div>
			</footer>
		</div>
	);
}
