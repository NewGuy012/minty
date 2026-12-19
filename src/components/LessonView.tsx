import {
	type FocusEvent,
	type MouseEvent,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	CORE_LESSONS,
	EXTRA_LESSONS,
	formatLessonTag,
	getCurriculum,
	isExtraLesson,
	SPECIAL_STAGE,
	STAGE_BY_ID,
	STAGES,
} from "../data/curriculum.ts";
import { getGlossaryIndex } from "../data/glossary.ts";
import {
	type Lesson,
	type Stage,
	type StageId,
	normalizeScenarioInputs,
} from "../data/types.ts";
import { useDefaultState, useTaxYear } from "../state/preferences.ts";
import type { ProgressState } from "../state/progress.ts";
import { AppLink } from "./AppLink.tsx";
import { RichText } from "./RichText.tsx";
import { ScenarioPlayer } from "./ScenarioPlayer.tsx";
import { STAGE_ICONS } from "./stageIcons.tsx";

interface LessonViewProps {
	lesson?: Lesson;
	stage?: Stage;
	progress: ProgressState;
	onNavigate: (path: string) => void;
	onMarkComplete: (slug: string) => void;
}

function LessonArticle({
	lesson,
	onNavigate,
	onMarkComplete,
}: {
	lesson: Lesson;
	onNavigate: (path: string) => void;
	onMarkComplete: (slug: string) => void;
}) {
	const [answers, setAnswers] = useState<Map<number, number>>(() => new Map());
	const taxYear = useTaxYear();
	const defaultState = useDefaultState();
	const curriculum = getCurriculum(taxYear, defaultState);
	const stage = STAGE_BY_ID.get(lesson.stageId);
	const isExtra = isExtraLesson(lesson);
	const trackLessons = isExtra
		? curriculum.extraLessons
		: curriculum.coreLessons;
	const lessonTerms = getGlossaryIndex(taxYear).byLesson.get(lesson.slug) ?? [];
	const currentIndex = trackLessons.findIndex(
		(item) => item.slug === lesson.slug,
	);
	const prevLesson =
		currentIndex > 0 ? trackLessons[currentIndex - 1] : undefined;
	const nextLesson =
		currentIndex >= 0 && currentIndex < trackLessons.length - 1
			? trackLessons[currentIndex + 1]
			: undefined;
	const startLabel = isExtra ? "All Miscellaneous" : "Back to Roadmap";
	const finishLabel = isExtra ? "Finish Miscellaneous" : "Finish Roadmap";
	const primerChoice =
		lesson.scenario.choices.find(
			(c) => c.id === lesson.scenario.primerChoiceId,
		) ?? lesson.scenario.choices[0];
	const primerResult = useMemo(
		() =>
			primerChoice
				? lesson.scenario.evaluate(
						primerChoice.id,
						normalizeScenarioInputs(
							lesson.scenario.controls,
							primerChoice.defaults,
						),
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
				<AppLink
					to={isExtra ? "/#extracurricular" : "/"}
					className="link-crumb"
					onNavigate={onNavigate}
				>
					{isExtra
						? "Optional · Miscellaneous"
						: `All ${CORE_LESSONS.length} Decisions`}
				</AppLink>
				<span aria-hidden="true">/</span>
				{stage ? (
					<AppLink
						to={`/${stage.id}`}
						className="link-crumb"
						onNavigate={onNavigate}
					>
						Stage {stage.number}: {stage.title}
					</AppLink>
				) : null}
			</div>

			<header className="lesson-doc-header">
				<p className="lesson-doc-meta tnum">
					<span>
						{isExtra
							? `Optional #${lesson.number} of ${EXTRA_LESSONS.length}`
							: `Decision #${lesson.number} of ${CORE_LESSONS.length}`}
					</span>
					<span>· {stage?.ageRange}</span>
					<span>· {lesson.readMinutes} min read</span>
				</p>
				<h1 className="lesson-title">{lesson.title}</h1>
				<p className="lesson-subtitle">{lesson.subtitle}</p>
				<p className="glossary-hint">
					Tip: Click any{" "}
					<span className="term-hint-sample">underlined term</span> for a quick
					plain-English definition.
				</p>
			</header>

			<div className="lesson-prose">
				{lesson.sections.map((section) => (
					<section key={section.heading} className="guide-section">
						<h2>{section.heading}</h2>
						{section.body.map((paragraph, pIdx) => (
							<p key={`${section.heading}-p-${pIdx}`}>
								<RichText text={paragraph} onNavigate={onNavigate} />
							</p>
						))}
						{section.analogy ? (
							<aside
								className="analogy-callout"
								aria-label={`Analogy: ${section.analogy.title}`}
							>
								<p className="analogy-title">
									<span className="analogy-tag">Think of It Like</span>{" "}
									{section.analogy.title}
								</p>
								<p className="analogy-body">
									<RichText
										text={section.analogy.body}
										onNavigate={onNavigate}
									/>
								</p>
							</aside>
						) : null}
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
				<section
					className="lesson-section-block"
					aria-labelledby="key-concepts-title"
				>
					<h2 id="key-concepts-title" className="md-h2">
						Key Concepts in This Lesson
					</h2>
					<dl className="concepts-dl">
						{lessonTerms.map((term) => (
							<div key={term.id} className="concept-entry">
								<dt className="concept-top">
									<span className="concept-name">{term.term}</span>
									<AppLink
										to={`/glossary#${term.id}`}
										className="concept-link"
										onNavigate={onNavigate}
									>
										Glossary →
									</AppLink>
								</dt>
								<dd className="concept-def">
									<p className="concept-short">{term.short}</p>
									<p className="concept-example">
										<strong>Example:</strong> {term.example}
									</p>
								</dd>
							</div>
						))}
					</dl>
				</section>
			) : null}

			<section
				className="lesson-section-block"
				aria-labelledby="costly-mistakes-title"
			>
				<h2 id="costly-mistakes-title" className="md-h2">
					Costly Mistakes to Avoid
				</h2>
				<div className="mistake-grid">
					{lesson.mistakes.map((item) => (
						<article key={item.mistake} className="mistake-card">
							<span className="mistake-stakes-pill">{item.stakes}</span>
							<h3 className="mistake-title">{item.mistake}</h3>
							<p className="mistake-instead">
								<strong>Instead:</strong>{" "}
								<RichText text={item.instead} onNavigate={onNavigate} />
							</p>
						</article>
					))}
				</div>
			</section>

			<section
				className="lesson-section-block"
				aria-labelledby="common-myths-title"
			>
				<h2 id="common-myths-title" className="md-h2">
					Common Money Myths
				</h2>
				<div className="myth-list">
					{lesson.myths.map((item) => (
						<blockquote key={item.myth} className="myth-callout">
							<p className="myth-claim">
								<span className="myth-tag">Myth</span> "{item.myth}"
							</p>
							<p className="myth-reality">
								<strong>Reality:</strong>{" "}
								<RichText text={item.reality} onNavigate={onNavigate} />
							</p>
						</blockquote>
					))}
				</div>
			</section>

			{lesson.stories && lesson.stories.length > 0 ? (
				<section
					className="lesson-section-block"
					aria-labelledby="real-world-stories-title"
				>
					<h2 id="real-world-stories-title" className="md-h2">
						In the Real World
					</h2>
					<div className="story-list">
						{lesson.stories.map((story) => (
							<article
								key={`${story.era}-${story.title}`}
								className="story-card"
							>
								<div className="story-head">
									<span className="story-era-pill">{story.era}</span>
									<h3 className="story-title">{story.title}</h3>
								</div>
								<p className="story-summary">
									<RichText text={story.summary} onNavigate={onNavigate} />
								</p>
								<p className="story-takeaway">
									<strong>Lesson Learned:</strong>{" "}
									<RichText text={story.takeaway} onNavigate={onNavigate} />
								</p>
							</article>
						))}
					</div>
				</section>
			) : null}

			<hr className="md-rule" />

			{primerResult ? (
				<section
					className="lesson-glance"
					aria-labelledby="lesson-primer-heading"
				>
					<div className="glance-head">
						<div>
							<span className="glance-eyebrow">At a Glance</span>
							<h2 id="lesson-primer-heading" className="glance-title">
								{primerResult.verdictTitle}
							</h2>
						</div>
						<a href="#scenario-lab" className="glance-jump">
							Interactive Lab ↓
						</a>
					</div>
					<div className="glance-metrics">
						{primerResult.metrics.map((metric) => (
							<div key={metric.label} className="glance-stat">
								<span className="glance-stat-label">{metric.label}</span>
								<strong className="glance-stat-value tnum">
									{metric.value}
								</strong>
								{metric.hint ? (
									<span className="glance-stat-hint">{metric.hint}</span>
								) : null}
							</div>
						))}
					</div>
					<p className="glance-summary">{primerResult.verdictBody}</p>
				</section>
			) : null}

			<ScenarioPlayer scenario={lesson.scenario} />

			<hr className="md-rule" />

			<section
				className="lesson-section-block"
				aria-labelledby="lesson-faq-title"
			>
				<h2 id="lesson-faq-title" className="md-h2">
					Frequently Asked Questions
				</h2>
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

			<hr className="md-rule" />

			<section
				className="lesson-section-block lesson-quick-check"
				aria-labelledby="quick-check-title"
			>
				<h2 id="quick-check-title" className="md-h2">
					Quick Check
				</h2>
				<div className="quick-check-list">
					{lesson.quickCheck.map((q, qIdx) => {
						const picked = answers.get(qIdx);
						const isAnswered = picked !== undefined;
						const isCorrect = picked === q.correctIndex;
						return (
							<div key={q.question}>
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
												onClick={() =>
													handleAnswer(qIdx, optIdx, q.correctIndex)
												}
											>
												{opt}
											</button>
										);
									})}
								</div>
								{isAnswered ? (
									<p
										className={`quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`}
									>
										<strong>{isCorrect ? "Spot on:" : "Not quite:"}</strong>{" "}
										{q.explanation}
									</p>
								) : null}
							</div>
						);
					})}
				</div>
			</section>

			<hr className="md-rule" />

			<footer className="lesson-footer">
				<AppLink
					to={
						prevLesson
							? `/lesson/${prevLesson.slug}`
							: isExtra
								? "/#extracurricular"
								: "/"
					}
					className="btn-secondary lesson-footer-link"
					title={
						prevLesson
							? `Back: ${formatLessonTag(prevLesson)} ${prevLesson.title}`
							: startLabel
					}
					onNavigate={onNavigate}
				>
					<span aria-hidden="true">←</span>
					<span className="lesson-footer-label">
						{prevLesson ? "Back" : startLabel}
					</span>
				</AppLink>

				<AppLink
					to={
						nextLesson
							? `/lesson/${nextLesson.slug}`
							: isExtra
								? "/#extracurricular"
								: "/"
					}
					className="btn-primary lesson-footer-link lesson-footer-next"
					title={
						nextLesson
							? `Next: ${formatLessonTag(nextLesson)} ${nextLesson.title}`
							: finishLabel
					}
					onClick={() => onMarkComplete(lesson.slug)}
					onNavigate={onNavigate}
				>
					<span className="lesson-footer-label">
						{nextLesson ? "Next" : finishLabel}
					</span>
					<span aria-hidden="true">→</span>
				</AppLink>
			</footer>
		</article>
	);
}

function StageTocArticle({
	stage,
	lessons,
	completedSet,
	onNavigate,
}: {
	stage: Stage;
	lessons: Lesson[];
	completedSet: Set<string>;
	onNavigate: (path: string) => void;
}) {
	const isOptional = stage.optional === true;
	const doneCount = lessons.filter((item) =>
		completedSet.has(item.slug),
	).length;

	return (
		<article className="lesson-main">
			<div className="lesson-breadcrumb">
				<AppLink
					to={isOptional ? "/#extracurricular" : "/"}
					className="link-crumb"
					onNavigate={onNavigate}
				>
					{isOptional
						? "Optional · Miscellaneous"
						: `All ${CORE_LESSONS.length} Decisions`}
				</AppLink>
				<span aria-hidden="true">/</span>
				<span>
					Stage {stage.number}: {stage.title}
				</span>
			</div>

			<header className="lesson-doc-header">
				<p className="lesson-doc-meta tnum">
					<span>Stage {stage.number}</span>
					<span>· {stage.ageRange}</span>
					<span>
						· {doneCount}/{lessons.length} explored
					</span>
				</p>
				<h1 className="lesson-title">{stage.title}</h1>
				<p className="lesson-subtitle">{stage.summary}</p>
			</header>

			<nav aria-label={`Stage ${stage.number} decisions`}>
				<div className="extra-list">
					{lessons.map((item) => {
						const done = completedSet.has(item.slug);
						return (
							<AppLink
								key={item.slug}
								to={`/lesson/${item.slug}`}
								className={`extra-row${done ? " is-done" : ""}`}
								onNavigate={onNavigate}
							>
								<span className="extra-row-left">
									<span className="extra-row-node tnum">
										{done ? "✓" : isOptional ? `E${item.number}` : item.number}
									</span>
									<span className="stage-toc-text">
										<span className="extra-row-title">{item.title}</span>
										<span className="stage-toc-sub">{item.subtitle}</span>
									</span>
								</span>
								<span className="extra-row-right">
									<span
										className={`extra-row-meta tnum${done ? " is-done" : ""}`}
									>
										{done ? "Explored" : `${item.readMinutes} min`}
									</span>
									<span className="extra-row-arrow" aria-hidden="true">
										→
									</span>
								</span>
							</AppLink>
						);
					})}
				</div>
			</nav>

			<hr className="md-rule" />

			<footer className="lesson-footer">
				<AppLink
					to={isOptional ? "/#extracurricular" : "/"}
					className="btn-secondary lesson-footer-link"
					onNavigate={onNavigate}
				>
					<span aria-hidden="true">←</span>
					<span className="lesson-footer-label">
						{isOptional ? "All Miscellaneous" : "Back to Roadmap"}
					</span>
				</AppLink>
			</footer>
		</article>
	);
}

function Stage8Article({ onNavigate }: { onNavigate: (path: string) => void }) {
	const stage = SPECIAL_STAGE;
	return (
		<article className="lesson-main">
			<div className="lesson-breadcrumb">
				<AppLink to="/" className="link-crumb" onNavigate={onNavigate}>
					All {CORE_LESSONS.length} Decisions
				</AppLink>
				<span aria-hidden="true">/</span>
				<span>
					Stage {stage?.number ?? 8} (Special):{" "}
					{stage?.title ?? "Beyond Wealth"}
				</span>
			</div>

			<header className="lesson-doc-header">
				<p className="lesson-doc-meta tnum">
					<span>Stage {stage?.number ?? 8} · Special</span>
					<span>· Anytime</span>
				</p>
				<h1 className="lesson-title">{stage?.title ?? "Beyond Wealth"}</h1>
			</header>

			<section
				id="generosity"
				className="about-section"
				aria-labelledby="generosity-title"
			>
				<h2 id="generosity-title" className="about-title">
					After you acquire wealth, give and give generously.
				</h2>
				<p className="about-copy">
					Money cannot buy happiness, but giving brings joy.
				</p>
				<p className="generosity-verse">
					“It is more blessed to give than to receive.” — Acts 20:35 (ESV)
				</p>
			</section>

			<hr className="md-rule" />

			<footer className="lesson-footer">
				<AppLink
					to="/"
					className="btn-secondary lesson-footer-link"
					onNavigate={onNavigate}
				>
					<span aria-hidden="true">←</span>
					<span className="lesson-footer-label">Back to Roadmap</span>
				</AppLink>
			</footer>
		</article>
	);
}

export function LessonView({
	lesson,
	stage,
	progress,
	onNavigate,
	onMarkComplete,
}: LessonViewProps) {
	const currentStageId: StageId = lesson
		? lesson.stageId
		: stage
			? stage.id
			: "stage-8";
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [desktopExpanded, setDesktopExpanded] = useState(false);
	const [expandedStages, setExpandedStages] = useState<Set<StageId>>(
		() => new Set(currentStageId !== "stage-8" ? [currentStageId] : []),
	);
	const [tooltip, setTooltip] = useState<{
		label: string;
		meta?: string;
		top: number;
		left: number;
	} | null>(null);
	const taxYear = useTaxYear();
	const defaultState = useDefaultState();
	const lessonsByStage = getCurriculum(taxYear, defaultState).lessonsByStage;
	const completedSet = useMemo(
		() => new Set(progress.completedSlugs),
		[progress.completedSlugs],
	);
	const showFullSidebar = desktopExpanded || drawerOpen;
	const hasTooltip = tooltip !== null;

	const activeExpandStageId = lesson?.stageId ?? stage?.id;
	useEffect(() => {
		if (!activeExpandStageId) return;
		setExpandedStages((prev) => {
			if (prev.has(activeExpandStageId)) return prev;
			const next = new Set(prev);
			next.add(activeExpandStageId);
			return next;
		});
	}, [activeExpandStageId]);

	useEffect(() => {
		if (!drawerOpen) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setDrawerOpen(false);
		};
		window.addEventListener("keydown", onKey);
		const mql = window.matchMedia?.("(min-width: 901px)");
		if (mql?.matches) {
			setDrawerOpen(false);
			return () => window.removeEventListener("keydown", onKey);
		}
		const onChange = (e: MediaQueryListEvent) => {
			if (e.matches) setDrawerOpen(false);
		};
		mql?.addEventListener("change", onChange);
		return () => {
			window.removeEventListener("keydown", onKey);
			mql?.removeEventListener("change", onChange);
		};
	}, [drawerOpen]);

	useEffect(() => {
		if (!hasTooltip) return;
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
	}, [hasTooltip]);

	const showTooltip = (el: HTMLElement, label: string, meta?: string) => {
		if (showFullSidebar) return;
		const rect = el.getBoundingClientRect();
		setTooltip({
			label,
			meta,
			top: rect.top + rect.height / 2,
			left: rect.right + 10,
		});
	};

	const tooltipPropsFor = (label: string, meta?: string) => ({
		onMouseEnter: (e: MouseEvent<HTMLElement>) =>
			showTooltip(e.currentTarget, label, meta),
		onMouseLeave: () => setTooltip(null),
		onFocus: (e: FocusEvent<HTMLElement>) => {
			if (e.currentTarget.matches(":focus-visible")) {
				showTooltip(e.currentTarget, label, meta);
			}
		},
		onBlur: () => setTooltip(null),
	});

	const toggleStageExpanded = (stageId: StageId) => {
		setTooltip(null);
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
						: lesson
							? `Curriculum (${isExtraLesson(lesson) ? formatLessonTag(lesson) : `${lesson.number}/${CORE_LESSONS.length}`})`
							: stage
								? `Curriculum (Stage ${stage.number})`
								: "Curriculum (Stage 8)"}
				</button>
			</div>

			<aside
				id="lesson-sidebar"
				className={`lesson-sidebar${desktopExpanded ? " is-expanded" : ""}${drawerOpen ? " is-open" : ""}`}
				aria-label="Curriculum navigation"
			>
				<div className="sidebar-header">
					<button
						type="button"
						className="sidebar-toggle-btn"
						aria-controls="lesson-sidebar"
						aria-expanded={desktopExpanded}
						aria-label={
							desktopExpanded
								? "Collapse curriculum sidebar"
								: "Expand curriculum sidebar"
						}
						onClick={handleToggleDesktop}
						{...tooltipPropsFor("Expand sidebar")}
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
						{showFullSidebar ? (
							<span className="sidebar-toggle-label">Collapse</span>
						) : null}
					</button>
				</div>

				<div className="sidebar-inner" onScroll={() => setTooltip(null)}>
					{STAGES.map((stageItem, idx) => {
						const items = lessonsByStage.get(stageItem.id) ?? [];
						const isSpecial = stageItem.special === true;
						const isOpen =
							!isSpecial && showFullSidebar && expandedStages.has(stageItem.id);
						const isCurrentStage = stageItem.id === currentStageId;
						const isStagePageActive = !lesson && isCurrentStage;
						const doneCount = items.filter((item) =>
							completedSet.has(item.slug),
						).length;
						const allDone =
							!isSpecial && items.length > 0 && doneCount === items.length;
						const listId = `sidebar-stage-${stageItem.id}`;
						const stageLabel = isSpecial
							? `Stage ${stageItem.number} (Special): ${stageItem.title}`
							: stageItem.optional
								? `Stage ${stageItem.number} (Optional): ${stageItem.title}`
								: `Stage ${stageItem.number}: ${stageItem.title}`;
						const tooltipMeta = isSpecial
							? undefined
							: `${doneCount}/${items.length}`;
						const tooltipProps = tooltipPropsFor(stageLabel, tooltipMeta);
						const stageLinkContent = (
							<>
								<span className="sidebar-stage-icon" aria-hidden="true">
									{STAGE_ICONS[stageItem.id]}
								</span>
								{showFullSidebar ? (
									<>
										<span className="sidebar-stage-text">
											<span className="sidebar-stage-eyebrow">
												{isSpecial
													? `Special · Stage ${stageItem.number}`
													: stageItem.optional
														? `Optional · Stage ${stageItem.number}`
														: `Stage ${stageItem.number}`}
											</span>
											<span className="sidebar-stage-title">
												{stageItem.title}
											</span>
										</span>
										{!isSpecial ? (
											<span className="sidebar-stage-meta">
												<span className="sidebar-stage-count tnum">
													{doneCount}/{items.length}
												</span>
											</span>
										) : (
											<span className="sidebar-stage-meta">
												<span
													className="sidebar-stage-chevron"
													aria-hidden="true"
												>
													→
												</span>
											</span>
										)}
									</>
								) : null}
							</>
						);
						return (
							<div key={stageItem.id} className="sidebar-group">
								{isSpecial || !showFullSidebar ? (
									<AppLink
										to={`/${stageItem.id}`}
										className={`sidebar-stage-btn${isCurrentStage ? " is-current" : ""}${allDone ? " is-done" : ""}`}
										aria-label={
											showFullSidebar
												? undefined
												: isSpecial
													? stageLabel
													: `${stageLabel} (${doneCount}/${items.length})`
										}
										aria-current={isStagePageActive ? "page" : undefined}
										onClick={() => {
											setTooltip(null);
											setDrawerOpen(false);
										}}
										onNavigate={onNavigate}
										{...tooltipProps}
									>
										{stageLinkContent}
									</AppLink>
								) : (
									<div
										className={`sidebar-stage-row${isCurrentStage ? " is-current" : ""}`}
									>
										<AppLink
											to={`/${stageItem.id}`}
											className="sidebar-stage-link"
											aria-current={isStagePageActive ? "page" : undefined}
											onClick={() => {
												setTooltip(null);
												setDrawerOpen(false);
												setExpandedStages((prev) => {
													if (prev.has(stageItem.id)) return prev;
													const next = new Set(prev);
													next.add(stageItem.id);
													return next;
												});
											}}
											onNavigate={onNavigate}
										>
											{stageLinkContent}
										</AppLink>
										<button
											type="button"
											className="sidebar-stage-toggle"
											aria-expanded={isOpen}
											aria-controls={listId}
											aria-label={`${isOpen ? "Collapse" : "Expand"} ${stageLabel} lessons`}
											onClick={() => toggleStageExpanded(stageItem.id)}
										>
											<span
												className="sidebar-stage-chevron"
												aria-hidden="true"
											>
												{isOpen ? "▾" : "▸"}
											</span>
										</button>
									</div>
								)}
								{isOpen ? (
									<ul id={listId} className="sidebar-list">
										{items.map((item) => {
											const active = lesson?.slug === item.slug;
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
															{done
																? "✓"
																: stageItem.optional
																	? `E${item.number}`
																	: item.number}
														</span>
														<span>{item.title}</span>
													</AppLink>
												</li>
											);
										})}
									</ul>
								) : null}
								{!stageItem.optional &&
								!stageItem.special &&
								STAGES[idx + 1]?.optional ? (
									<div className="sidebar-divider" aria-hidden="true" />
								) : null}
							</div>
						);
					})}
				</div>
			</aside>

			{tooltip && !showFullSidebar ? (
				<div
					className="sidebar-tooltip"
					aria-hidden="true"
					style={{ top: tooltip.top, left: tooltip.left }}
				>
					<span>{tooltip.label}</span>
					{tooltip.meta ? (
						<span className="sidebar-tooltip-meta tnum">{tooltip.meta}</span>
					) : null}
				</div>
			) : null}

			<div className="lesson-main-wrap">
				{lesson ? (
					<LessonArticle
						key={lesson.slug}
						lesson={lesson}
						onNavigate={onNavigate}
						onMarkComplete={onMarkComplete}
					/>
				) : stage ? (
					<StageTocArticle
						key={stage.id}
						stage={stage}
						lessons={lessonsByStage.get(stage.id) ?? []}
						completedSet={completedSet}
						onNavigate={onNavigate}
					/>
				) : (
					<Stage8Article onNavigate={onNavigate} />
				)}
			</div>
		</div>
	);
}
