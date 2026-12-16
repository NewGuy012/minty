import { useMemo, useState } from "react";
import { LESSONS, LESSONS_BY_STAGE, STAGE_BY_ID, STAGES } from "../data/curriculum.ts";
import { GLOSSARY_BY_LESSON } from "../data/glossary.ts";
import { type Lesson, type StageId, normalizeScenarioInputs } from "../data/types.ts";
import type { ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";
import { ChartRenderer } from "./Charts.tsx";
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
	showSidebarButton,
	onShowSidebar,
	onNavigate,
	onToggleComplete,
	onMarkComplete,
}: {
	lesson: Lesson;
	isCompleted: boolean;
	showSidebarButton: boolean;
	onShowSidebar: () => void;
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
	const primerChoice =
		lesson.scenario.choices.find((c) => c.id === lesson.scenario.primerChoiceId) ??
		lesson.scenario.choices[0];
	const primerResult = useMemo(
		() =>
			primerChoice
				? lesson.scenario.evaluate(
						primerChoice.id,
						normalizeScenarioInputs(lesson.scenario.controls, primerChoice.defaults),
					)
				: null,
		[lesson.scenario, primerChoice],
	);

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
				{showSidebarButton ? (
					<>
						<button
							type="button"
							className="btn-sidebar-reopen"
							aria-controls="lesson-sidebar"
							aria-expanded={false}
							onClick={onShowSidebar}
						>
							Curriculum ({lesson.number}/{LESSONS.length}) »
						</button>
						<span className="desktop-only-sep" aria-hidden="true">
							·
						</span>
					</>
				) : null}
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

			{primerResult ? (
				<section className="lesson-primer" aria-labelledby="lesson-primer-heading">
					<div className="primer-head">
						<div className="primer-title-wrap">
							<span className="pill pill-mint">At a Glance</span>
							<h2 id="lesson-primer-heading" className="primer-title">
								{primerResult.verdictTitle}
							</h2>
						</div>
						<a href="#scenario-lab" className="primer-jump">
							Interactive Lab ↓
						</a>
					</div>
					<ChartRenderer spec={primerResult.chart} />
				</section>
			) : null}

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

			<aside className="myth-card" aria-labelledby="common-myths-title">
				<div className="myth-card-head">
					<span className="myth-label">Myth vs. Reality</span>
					<h2 id="common-myths-title" className="myths-heading">
						Common Money Myths
					</h2>
				</div>
				<div className="myth-list">
					{lesson.myths.map((item) => (
						<div key={item.myth} className="myth-item">
							<p className="myth-claim">"{item.myth}"</p>
							<p className="myth-reality">
								<RichText text={item.reality} onNavigate={onNavigate} />
							</p>
						</div>
					))}
				</div>
			</aside>

			<ScenarioPlayer key={lesson.slug} scenario={lesson.scenario} />

			<section className="faq-card" aria-labelledby="lesson-faq-title">
				<div className="faq-header">
					<span className="pill pill-neutral">FAQ</span>
					<h2 id="lesson-faq-title">Frequently Asked Questions</h2>
				</div>
				<div className="faq-list">
					{lesson.faqs.map((faq) => (
						<details key={faq.question} className="faq-item">
							<summary className="faq-question">
								<span>{faq.question}</span>
								<span className="faq-chevron" aria-hidden="true">
									▸
								</span>
							</summary>
							<p className="faq-answer">
								<RichText text={faq.answer} onNavigate={onNavigate} />
							</p>
						</details>
					))}
				</div>
			</section>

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
	const [desktopOpen, setDesktopOpen] = useState(true);
	const [expandedStages, setExpandedStages] = useState<Set<StageId>>(() => new Set());
	const completedSet = useMemo(() => new Set(progress.completedSlugs), [progress.completedSlugs]);

	const toggleStage = (stageId: StageId) => {
		setExpandedStages((prev) => {
			const next = new Set(prev);
			if (next.has(stageId)) next.delete(stageId);
			else next.add(stageId);
			return next;
		});
	};

	return (
		<div className={`lesson-layout${desktopOpen ? "" : " is-collapsed"}`}>
			<div className="mobile-rail-bar">
				<button
					type="button"
					className="btn-secondary"
					aria-controls="lesson-sidebar"
					aria-expanded={drawerOpen}
					onClick={() => setDrawerOpen((prev) => !prev)}
				>
					{drawerOpen ? "Close Curriculum" : `Curriculum (${lesson.number}/${LESSONS.length})`}
				</button>
			</div>

			<aside
				id="lesson-sidebar"
				className={`lesson-sidebar${drawerOpen ? " is-open" : ""}`}
				aria-label="Curriculum navigation"
			>
				<div className="sidebar-top">
					<span className="sidebar-heading tnum">
						Curriculum · {lesson.number}/{LESSONS.length}
					</span>
					<button
						type="button"
						className="btn-sidebar-toggle"
						aria-controls="lesson-sidebar"
						aria-expanded={desktopOpen}
						onClick={() => setDesktopOpen(false)}
					>
						« Hide
					</button>
				</div>

				<div className="sidebar-inner">
					{STAGES.map((stage) => {
						const items = LESSONS_BY_STAGE.get(stage.id) ?? [];
						const isOpen = expandedStages.has(stage.id);
						const isCurrentStage = stage.id === lesson.stageId;
						const doneCount = items.filter((item) => completedSet.has(item.slug)).length;
						const listId = `sidebar-stage-${stage.id}`;
						return (
							<div key={stage.id} className="sidebar-group">
								<button
									type="button"
									className={`sidebar-stage-btn${isCurrentStage ? " is-current" : ""}`}
									aria-expanded={isOpen}
									aria-controls={listId}
									onClick={() => toggleStage(stage.id)}
								>
									<span className="sidebar-stage-chevron" aria-hidden="true">
										{isOpen ? "▾" : "▸"}
									</span>
									<span className="sidebar-stage-title">
										Stage {stage.number}: {stage.title}
									</span>
									<span className="sidebar-stage-count tnum">
										{doneCount}/{items.length}
									</span>
								</button>
								{isOpen ? (
									<ul id={listId} className="sidebar-list">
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
								) : null}
							</div>
						);
					})}
				</div>
			</aside>

			<LessonArticle
				key={lesson.slug}
				lesson={lesson}
				isCompleted={completedSet.has(lesson.slug)}
				showSidebarButton={!desktopOpen}
				onShowSidebar={() => setDesktopOpen(true)}
				onNavigate={onNavigate}
				onToggleComplete={onToggleComplete}
				onMarkComplete={onMarkComplete}
			/>
		</div>
	);
}
