import { useCallback, useEffect, useState } from "react";
import { CORE_LESSONS, isExtraLesson, LESSON_BY_SLUG } from "../data/curriculum.ts";
import type { Lesson } from "../data/types.ts";

const STORAGE_KEY = "minty_progress_v1";

export interface ProgressState {
	completedSlugs: string[];
	lastSlug: string | null;
}

const EMPTY_PROGRESS: ProgressState = { completedSlugs: [], lastSlug: null };

export function parseProgressJson(raw: string | null): ProgressState {
	try {
		if (!raw) return EMPTY_PROGRESS;
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return EMPTY_PROGRESS;

		const record = parsed as Record<string, unknown>;
		const rawList = Array.isArray(record.completedSlugs) ? record.completedSlugs : [];
		const validSlugs = Array.from(
			new Set(rawList.filter((s): s is string => typeof s === "string" && LESSON_BY_SLUG.has(s))),
		);
		const lastSlug =
			typeof record.lastSlug === "string" && LESSON_BY_SLUG.has(record.lastSlug)
				? record.lastSlug
				: null;

		return { completedSlugs: validSlugs, lastSlug };
	} catch {
		return EMPTY_PROGRESS;
	}
}

function loadProgress(): ProgressState {
	try {
		return parseProgressJson(window.localStorage.getItem(STORAGE_KEY));
	} catch {
		return EMPTY_PROGRESS;
	}
}

export function getContinueLesson(
	progress: ProgressState,
	completedSet = new Set(progress.completedSlugs),
): Lesson | undefined {
	if (progress.lastSlug) {
		const last = LESSON_BY_SLUG.get(progress.lastSlug);
		if (last && !isExtraLesson(last) && !completedSet.has(last.slug)) return last;
	}
	return CORE_LESSONS.find((l) => !completedSet.has(l.slug)) ?? CORE_LESSONS[0];
}

export function useProgress() {
	const [progress, setProgress] = useState<ProgressState>(loadProgress);

	useEffect(() => {
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
		} catch {
			// Ignore storage quota or private-mode restrictions.
		}
	}, [progress]);

	const toggleCompleted = useCallback((slug: string) => {
		setProgress((prev) => {
			const exists = prev.completedSlugs.includes(slug);
			return {
				...prev,
				completedSlugs: exists
					? prev.completedSlugs.filter((item) => item !== slug)
					: [...prev.completedSlugs, slug],
			};
		});
	}, []);

	const markCompleted = useCallback((slug: string) => {
		setProgress((prev) =>
			prev.completedSlugs.includes(slug)
				? prev
				: { ...prev, completedSlugs: [...prev.completedSlugs, slug] },
		);
	}, []);

	const setLastVisited = useCallback((slug: string) => {
		setProgress((prev) => (prev.lastSlug === slug ? prev : { ...prev, lastSlug: slug }));
	}, []);

	const resetProgress = useCallback(() => {
		setProgress(EMPTY_PROGRESS);
	}, []);

	return { progress, toggleCompleted, markCompleted, setLastVisited, resetProgress };
}
