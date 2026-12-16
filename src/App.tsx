import { useCallback, useEffect, useState } from "react";
import mintyLogo from "./assets/minty-logo.svg";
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

export function App() {
	const [pathname, setPathname] = useState(() => window.location.pathname);
	const { progress, toggleCompleted, markCompleted, setLastVisited } = useProgress();

	const route = parseRoute(pathname);
	const activeLesson = route.view === "lesson" && route.slug ? LESSON_BY_SLUG.get(route.slug) : undefined;

	useEffect(() => {
		const handlePop = () => setPathname(window.location.pathname);
		window.addEventListener("popstate", handlePop);
		return () => window.removeEventListener("popstate", handlePop);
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
		if (nextPath !== window.location.pathname) {
			window.history.pushState(null, "", nextPath);
			setPathname(nextPath);
		}
		window.scrollTo({ top: 0, behavior: "smooth" });
	}, []);

	return (
		<div className="app-shell">
			<header className="site-header">
				<div className="header-inner">
					<button type="button" className="brand-btn" onClick={() => navigate("/")}>
						<img src={mintyLogo} alt="" width={32} height={32} />
						<span className="brand-name">Minty</span>
					</button>

					<nav className="top-nav" aria-label="Primary navigation">
						<button
							type="button"
							className={`nav-link${route.view === "roadmap" ? " is-active" : ""}`}
							onClick={() => navigate("/")}
						>
							Roadmap
						</button>
						<button
							type="button"
							className={`nav-link${route.view === "glossary" ? " is-active" : ""}`}
							onClick={() => navigate("/glossary")}
						>
							Glossary
						</button>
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
					<GlossaryView onNavigate={navigate} />
				) : (
					<RoadmapView progress={progress} onNavigate={navigate} />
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
