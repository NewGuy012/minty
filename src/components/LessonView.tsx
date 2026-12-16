import { useEffect, useMemo, useState } from "react";
import {
	CORE_LESSONS,
	EXTRA_LESSONS,
	formatLessonTag,
	isExtraLesson,
	LESSONS_BY_STAGE,
	STAGE_BY_ID,
	STAGES,
} from "../data/curriculum.ts";
import { GLOSSARY_BY_LESSON } from "../data/glossary.ts";
import { type Lesson, type StageId, normalizeScenarioInputs } from "../data/types.ts";
import type { ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";
import { ChartRenderer } from "./Charts.tsx";
import { RichText } from "./RichText.tsx";
import { ScenarioPlayer } from "./ScenarioPlayer.tsx";
import { STAGE_ICONS } from "./stageIcons.tsx";

const STAGE_DIVIDER_AFTER = new Set<StageId>(["stage-3", "stage-5", "stage-6"]);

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
	const isExtra = isExtraLesson(lesson);
	const trackLessons = isExtra ? EXTRA_LESSONS : CORE_LESSONS;
	const lessonTerms = GLOSSARY_BY_LESSON.get(lesson.slug) ?? [];
	const currentIndex = trackLessons.findIndex((item) => item.slug === lesson.slug);
	const prevLesson = currentIndex > 0 ? trackLessons[currentIndex - 1] : undefined;
	const nextLesson =
		currentIndex >= 0 && currentIndex < trackLessons.length - 1
			? trackLessons[currentIndex + 1]
			: undefined;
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
				<AppLink to={isExtra ? "/#extracurricular" : "/"} className="link-crumb" onNavigate={onNavigate}>
					{isExtra ? "Optional Extracurriculars" : `All ${CORE_LESSONS.length} Decisions`}
				</AppLink>
				<span aria-hidden="true">/</span>
				<span>
					Stage {stage?.number}: {stage?.title}
				</span>
			</div>

			<header className="lesson-header">
				<div className="lesson-meta-row">
					<span className="pill pill-mint tnum">
						{isExtra
							? `Extracurricular #${lesson.number} of ${EXTRA_LESSONS.length}`
							: `Decision #${lesson.number} of ${CORE_LESSONS.length}`}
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
				{prevLesson ? (
					<AppLink
						to={`/lesson/${prevLesson.slug}`}
						className="btn-secondary lesson-footer-link lesson-footer-prev"
						title={`${formatLessonTag(prevLesson)} ${prevLesson.title}`}
						onNavigate={onNavigate}
					>
						<span aria-hidden="true">←</span>
						<span className="lesson-footer-label">
							{formatLessonTag(prevLesson)} {prevLesson.title}
						</span>
					</AppLink>
				) : (
					<AppLink
						to={isExtra ? "/#extracurricular" : "/"}
						className="btn-secondary lesson-footer-link lesson-footer-prev"
						title={isExtra ? "All Extracurriculars" : "Back to Roadmap"}
						onNavigate={onNavigate}
					>
						<span aria-hidden="true">←</span>
						<span className="lesson-footer-label">
							{isExtra ? "All Extracurriculars" : "Back to Roadmap"}
						</span>
					</AppLink>
				)}

				<button
					type="button"
					className={`btn-complete${isCompleted ? " is-done" : ""}`}
					onClick={() => onToggleComplete(lesson.slug)}
				>
					{isCompleted ? "✓ Marked Complete" : "Mark Decision Complete"}
				</button>

				{nextLesson ? (
					<AppLink
						to={`/lesson/${nextLesson.slug}`}
						className="btn-primary lesson-footer-link lesson-footer-next"
						title={`Next: ${formatLessonTag(nextLesson)} ${nextLesson.title}`}
						onNavigate={onNavigate}
					>
						<span className="lesson-footer-label">
							Next: {formatLessonTag(nextLesson)} {nextLesson.title}
						</span>
						<span aria-hidden="true">→</span>
					</AppLink>
				) : (
					<AppLink
						to={isExtra ? "/#extracurricular" : "/"}
						className="btn-primary lesson-footer-link lesson-footer-next"
						title={isExtra ? "Finish Extracurriculars" : "Finish Roadmap"}
						onNavigate={onNavigate}
					>
						<span className="lesson-footer-label">
							{isExtra ? "Finish Extracurriculars" : "Finish Roadmap"}
						</span>
						<span aria-hidden="true">→</span>
					</AppLink>
				)}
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
	const [desktopExpanded, setDesktopExpanded] = useState(false);
	const [expandedStages, setExpandedStages] = useState<Set<StageId>>(
		() => new Set([lesson.stageId]),
	);
	const [tooltip, setTooltip] = useState<{
		label: string;
		meta?: string;
		top: number;
		left: number;
	} | null>(null);
	const completedSet = useMemo(() => new Set(progress.completedSlugs), [progress.completedSlugs]);
	const showFullSidebar = desktopExpanded || drawerOpen;

	useEffect(() => {
		setExpandedStages((prev) => {
			if (prev.has(lesson.stageId)) return prev;
			const next = new Set(prev);
			next.add(lesson.stageId);
			return next;
		});
	}, [lesson.stageId]);

	useEffect(() => {
		if (!tooltip) return;
		const clear = () => setTooltip(null);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") clear();
		};
		window.addEventListener("keydown", onKey);
		window.addEventListener("resize", clear);
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("resize", clear);
		};
	}, [tooltip]);

	const showTooltip = (el: HTMLElement, label: string, meta?: string) => {
		if (showFullSidebar) return;
		const rect = el.getBoundingClientRect();
		setTooltip({ label, meta, top: rect.top + rect.height / 2, left: rect.right + 10 });
	};

	const handleStageClick = (stageId: StageId) => {
		setTooltip(null);
		if (!showFullSidebar) {
			setDesktopExpanded(true);
			setExpandedStages((prev) => {
				if (prev.has(stageId)) return prev;
				const next = new Set(prev);
				next.add(stageId);
				return next;
			});
			return;
		}
		setExpandedStages((prev) => {
			const next = new Set(prev);
			if (next.has(stageId)) next.delete(stageId);
			else next.add(stageId);
			return next;
		});
	};

	const handleToggleDesktop = () => {
		setTooltip(null);
		setDesktopExpanded((prev) => !prev);
		setDrawerOpen(false);
	};

	return (
		<div className="lesson-layout">
			<div className="mobile-rail-bar">
				<button
					type="button"
					className="btn-secondary"
					aria-controls="lesson-sidebar"
					aria-expanded={drawerOpen}
					onClick={() => setDrawerOpen((prev) => !prev)}
				>
					{drawerOpen
						? "Close Curriculum"
						: `Curriculum (${isExtraLesson(lesson) ? formatLessonTag(lesson) : `${lesson.number}/${CORE_LESSONS.length}`})`}
				</button>
			</div>

			<aside
				id="lesson-sidebar"
				className={`lesson-sidebar${desktopExpanded ? " is-expanded" : ""}${drawerOpen ? " is-open" : ""}`}
				aria-label="Curriculum navigation"
			>
				<div className="sidebar-inner" onScroll={() => setTooltip(null)}>
					{STAGES.map((stage) => {
						const items = LESSONS_BY_STAGE.get(stage.id) ?? [];
						const isOpen = showFullSidebar && expandedStages.has(stage.id);
						const isCurrentStage = stage.id === lesson.stageId;
						const doneCount = items.filter((item) => completedSet.has(item.slug)).length;
						const allDone = items.length > 0 && doneCount === items.length;
						const listId = `sidebar-stage-${stage.id}`;
						const stageLabel = stage.optional
							? `Stage 7 (Optional): ${stage.title}`
							: `Stage ${stage.number}: ${stage.title}`;
						return (
							<div key={stage.id} className="sidebar-group">
								<button
									type="button"
									className={`sidebar-stage-btn${isCurrentStage ? " is-current" : ""}${allDone ? " is-done" : ""}`}
									aria-label={showFullSidebar ? undefined : `${stageLabel} (${doneCount}/${items.length})`}
									aria-expanded={showFullSidebar ? isOpen : undefined}
									aria-controls={showFullSidebar ? listId : undefined}
									onClick={() => handleStageClick(stage.id)}
									onMouseEnter={(e) =>
										showTooltip(e.currentTarget, stageLabel, `${doneCount}/${items.length}`)
									}
									onMouseLeave={() => setTooltip(null)}
									onFocus={(e) => {
										if (e.currentTarget.matches(":focus-visible")) {
											showTooltip(e.currentTarget, stageLabel, `${doneCount}/${items.length}`);
										}
									}}
									onBlur={() => setTooltip(null)}
								>
									<span className="sidebar-stage-icon" aria-hidden="true">
										{STAGE_ICONS[stage.id]}
									</span>
									{showFullSidebar ? (
										<>
											<span className="sidebar-stage-text">
												<span className="sidebar-stage-eyebrow">
													{stage.optional ? "Optional · Stage 7" : `Stage ${stage.number}`}
												</span>
												<span className="sidebar-stage-title">{stage.title}</span>
											</span>
											<span className="sidebar-stage-meta">
												<span className="sidebar-stage-count tnum">
													{doneCount}/{items.length}
												</span>
												<span className="sidebar-stage-chevron" aria-hidden="true">
													{isOpen ? "▾" : "▸"}
												</span>
											</span>
										</>
									) : null}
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
														<span className="sidebar-num tnum">
															{done ? "✓" : stage.optional ? `E${item.number}` : item.number}
														</span>
														<span>{item.title}</span>
													</AppLink>
												</li>
											);
										})}
									</ul>
								) : null}
								{STAGE_DIVIDER_AFTER.has(stage.id) ? (
									<div className="sidebar-divider" aria-hidden="true" />
								) : null}
							</div>
						);
					})}
				</div>

				<div className="sidebar-footer">
					<button
						type="button"
						className="sidebar-toggle-btn"
						aria-controls="lesson-sidebar"
						aria-expanded={desktopExpanded}
						aria-label={desktopExpanded ? "Collapse curriculum sidebar" : "Expand curriculum sidebar"}
						onClick={handleToggleDesktop}
						onMouseEnter={(e) => showTooltip(e.currentTarget, "Expand sidebar")}
						onMouseLeave={() => setTooltip(null)}
						onFocus={(e) => {
							if (e.currentTarget.matches(":focus-visible")) {
								showTooltip(e.currentTarget, "Expand sidebar");
							}
						}}
						onBlur={() => setTooltip(null)}
					>
						<span className="sidebar-toggle-icon" aria-hidden="true">
							<svg
								viewBox="0 0 24 24"
								width={20}
								height={20}
								fill="none"
								stroke="currentColor"
								strokeWidth={1.75}
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<rect x={3} y={4.5} width={18} height={15} rx={3} />
								<line
									x1={desktopExpanded ? 9 : 15}
									y1={8}
									x2={desktopExpanded ? 9 : 15}
									y2={16}
								/>
							</svg>
						</span>
						{showFullSidebar ? <span className="sidebar-toggle-label">Collapse</span> : null}
					</button>
				</div>
			</aside>

			{tooltip && !showFullSidebar ? (
				<div
					className="sidebar-tooltip"
					aria-hidden="true"
					style={{ top: tooltip.top, left: tooltip.left }}
				>
					<span>{tooltip.label}</span>
					{tooltip.meta ? <span className="sidebar-tooltip-meta tnum">{tooltip.meta}</span> : null}
				</div>
			) : null}

			<div className="lesson-main-wrap">
				<LessonArticle
					key={lesson.slug}
					lesson={lesson}
					isCompleted={completedSet.has(lesson.slug)}
					onNavigate={onNavigate}
					onToggleComplete={onToggleComplete}
					onMarkComplete={onMarkComplete}
				/>
			</div>
		</div>
	);
}
