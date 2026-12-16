import { useMemo, useState } from "react";
import { LESSONS, LESSONS_BY_STAGE, STAGE_BY_ID, STAGES } from "../data/curriculum.ts";
import { GLOSSARY_BY_LESSON } from "../data/glossary.ts";
import type { Lesson } from "../data/types.ts";
import type { ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";
import { RichText } from "./RichText.tsx";
import { ScenarioPlayer } from "./ScenarioPlayer.tsx";

interface LessonViewProps {
	lesson: Lesson;
	progress: ProgressState;
	onNavigate: (path: string) => void;
	onToggleComplete: (slug: string) => void;
	onMarkComplete: (slug: string) => void;
}

function LessonArticle({
	lesson,
	isCompleted,
	onNavigate,
	onToggleComplete,
	onMarkComplete,
}: {
	lesson: Lesson;
	isCompleted: boolean;
	onNavigate: (path: string) => void;
	onToggleComplete: (slug: string) => void;
	onMarkComplete: (slug: string) => void;
}) {
	const [answers, setAnswers] = useState<Map<number, number>>(() => new Map());
	const stage = STAGE_BY_ID.get(lesson.stageId);
	const lessonTerms = GLOSSARY_BY_LESSON.get(lesson.slug) ?? [];
	const currentIndex = LESSONS.findIndex((item) => item.slug === lesson.slug);
	const prevLesson = currentIndex > 0 ? LESSONS[currentIndex - 1] : undefined;
	const nextLesson = currentIndex >= 0 && currentIndex < LESSONS.length - 1 ? LESSONS[currentIndex + 1] : undefined;

	const handleAnswer = (qIdx: number, optIdx: number, correctIdx: number) => {
		setAnswers((prev) => {
			const next = new Map(prev);
			next.set(qIdx, optIdx);
			return next;
		});
		if (optIdx === correctIdx) {
			onMarkComplete(lesson.slug);
		}
	};

	return (
		<article className="lesson-main">
			<div className="lesson-breadcrumb">
				<AppLink to="/" className="link-crumb" onNavigate={onNavigate}>
					All 20 Decisions
				</AppLink>
				<span aria-hidden="true">/</span>
				<span>
					Stage {stage?.number}: {stage?.title}
				</span>
			</div>

			<header className="lesson-header">
				<div className="lesson-meta-row">
					<span className="pill pill-mint tnum">
						Decision #{lesson.number} of {LESSONS.length}
					</span>
					<span className="pill pill-neutral">{stage?.ageRange}</span>
					<span className="pill pill-neutral">{lesson.readMinutes} min read</span>
				</div>
				<h1 className="lesson-title">{lesson.title}</h1>
				<p className="lesson-subtitle">{lesson.subtitle}</p>
				<p className="glossary-hint">
					Tip: Click any <span className="term-hint-sample">underlined term</span> for a quick plain-English definition.
				</p>
			</header>

			<div className="lesson-sections">
				{lesson.sections.map((section) => (
					<section key={section.heading} className="guide-section">
						<h2>{section.heading}</h2>
						{section.body.map((paragraph, pIdx) => (
							<p key={`${section.heading}-p-${pIdx}`}>
								<RichText text={paragraph} onNavigate={onNavigate} />
							</p>
						))}
						{section.bullets && section.bullets.length > 0 ? (
							<ul className="guide-bullets">
								{section.bullets.map((bullet, bIdx) => (
									<li key={`${section.heading}-b-${bIdx}`}>
										<RichText text={bullet} onNavigate={onNavigate} />
									</li>
								))}
							</ul>
						) : null}
					</section>
				))}
			</div>

			{lessonTerms.length > 0 ? (
				<section className="concepts-card" aria-labelledby="key-concepts-title">
					<div className="concepts-header">
						<span className="pill pill-mint">Glossary Preview</span>
						<h2 id="key-concepts-title" className="concepts-heading">
							Key Concepts in This Lesson
						</h2>
					</div>
					<div className="concepts-grid">
						{lessonTerms.map((term) => (
							<div key={term.id} className="concept-item">
								<div className="concept-top">
									<strong className="concept-name">{term.term}</strong>
									<AppLink
										to={`/glossary#${term.id}`}
										className="concept-link"
										onNavigate={onNavigate}
									>
										Glossary →
									</AppLink>
								</div>
								<p className="concept-short">{term.short}</p>
								<p className="concept-example">
									<strong>Example:</strong> {term.example}
								</p>
							</div>
						))}
					</div>
				</section>
			) : null}

			<aside className="myth-card" aria-label="Common money myth">
				<span className="myth-label">Myth vs. Reality</span>
				<p className="myth-claim">"{lesson.myth.myth}"</p>
				<p className="myth-reality">
					<RichText text={lesson.myth.reality} onNavigate={onNavigate} />
				</p>
			</aside>

			<ScenarioPlayer key={lesson.slug} scenario={lesson.scenario} />

			<section className="quick-check-card" aria-labelledby="quick-check-title">
				<div className="quick-check-header">
					<span className="pill pill-neutral">Quick Check</span>
					<h2 id="quick-check-title">Lock in the takeaway</h2>
				</div>
				<div className="quick-check-list">
					{lesson.quickCheck.map((q, qIdx) => {
						const picked = answers.get(qIdx);
						const isAnswered = picked !== undefined;
						const isCorrect = picked === q.correctIndex;
						return (
							<div key={q.question} className="quiz-item">
								<p className="quiz-question">{q.question}</p>
								<div className="quiz-options">
									{q.options.map((opt, optIdx) => {
										const isPicked = picked === optIdx;
										const showCorrect = isAnswered && optIdx === q.correctIndex;
										const showWrong = isPicked && optIdx !== q.correctIndex;
										return (
											<button
												key={opt}
												type="button"
												className={`quiz-option${showCorrect ? " is-correct" : ""}${showWrong ? " is-wrong" : ""}`}
												onClick={() => handleAnswer(qIdx, optIdx, q.correctIndex)}
											>
												{opt}
											</button>
										);
									})}
								</div>
								{isAnswered ? (
									<p className={`quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`}>
										<strong>{isCorrect ? "Spot on:" : "Not quite:"}</strong> {q.explanation}
									</p>
								) : null}
							</div>
						);
					})}
				</div>
			</section>

			<footer className="lesson-footer">
				<button
					type="button"
					className={`btn-complete${isCompleted ? " is-done" : ""}`}
					onClick={() => onToggleComplete(lesson.slug)}
				>
					{isCompleted ? "✓ Marked Complete" : "Mark Decision Complete"}
				</button>

				<div className="lesson-pager">
					{prevLesson ? (
						<AppLink
							to={`/lesson/${prevLesson.slug}`}
							className="btn-secondary"
							onNavigate={onNavigate}
						>
							← #{prevLesson.number} {prevLesson.title}
						</AppLink>
					) : (
						<AppLink to="/" className="btn-secondary" onNavigate={onNavigate}>
							← Back to Roadmap
						</AppLink>
					)}
					{nextLesson ? (
						<AppLink
							to={`/lesson/${nextLesson.slug}`}
							className="btn-primary"
							onNavigate={onNavigate}
						>
							Next: #{nextLesson.number} {nextLesson.title} →
						</AppLink>
					) : (
						<AppLink to="/" className="btn-primary" onNavigate={onNavigate}>
							Finish Roadmap →
						</AppLink>
					)}
				</div>
			</footer>
		</article>
	);
}

export function LessonView({
	lesson,
	progress,
	onNavigate,
	onToggleComplete,
	onMarkComplete,
}: LessonViewProps) {
	const [drawerOpen, setDrawerOpen] = useState(false);
	const completedSet = useMemo(() => new Set(progress.completedSlugs), [progress.completedSlugs]);

	return (
		<div className="lesson-layout">
			<div className="mobile-rail-bar">
				<button
					type="button"
					className="btn-secondary"
					aria-expanded={drawerOpen}
					onClick={() => setDrawerOpen((prev) => !prev)}
				>
					{drawerOpen ? "Close Curriculum" : `Curriculum (${lesson.number}/${LESSONS.length})`}
				</button>
			</div>

			<aside className={`lesson-sidebar${drawerOpen ? " is-open" : ""}`} aria-label="Curriculum navigation">
				<div className="sidebar-inner">
					{STAGES.map((stage) => {
						const items = LESSONS_BY_STAGE.get(stage.id) ?? [];
						return (
							<div key={stage.id} className="sidebar-group">
								<div className="sidebar-stage-title">
									Stage {stage.number}: {stage.title}
								</div>
								<ul className="sidebar-list">
									{items.map((item) => {
										const active = item.slug === lesson.slug;
										const done = completedSet.has(item.slug);
										return (
											<li key={item.slug}>
												<AppLink
													to={`/lesson/${item.slug}`}
													className={`sidebar-link${active ? " is-active" : ""}${done ? " is-done" : ""}`}
													aria-current={active ? "page" : undefined}
													onClick={() => setDrawerOpen(false)}
													onNavigate={onNavigate}
												>
													<span className="sidebar-num tnum">{done ? "✓" : item.number}</span>
													<span>{item.title}</span>
												</AppLink>
											</li>
										);
									})}
								</ul>
							</div>
						);
					})}
				</div>
			</aside>

			<LessonArticle
				key={lesson.slug}
				lesson={lesson}
				isCompleted={completedSet.has(lesson.slug)}
				onNavigate={onNavigate}
				onToggleComplete={onToggleComplete}
				onMarkComplete={onMarkComplete}
			/>
		</div>
	);
}
