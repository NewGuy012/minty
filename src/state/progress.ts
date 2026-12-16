import { useCallback, useEffect, useState } from "react";
import { CORE_LESSONS, isExtraLesson, LESSON_BY_SLUG } from "../data/curriculum.ts";
import type { Lesson } from "../data/types.ts";
import { parseJsonRecord, readStorage, writeStorage } from "./storage.ts";

const STORAGE_KEY = "minty_progress_v1";

export interface ProgressState {
	completedSlugs: string[];
	lastSlug: string | null;
}

const EMPTY_PROGRESS: ProgressState = { completedSlugs: [], lastSlug: null };

export function parseProgressJson(raw: string | null): ProgressState {
	const record = parseJsonRecord(raw);
	if (!record) return EMPTY_PROGRESS;

	const rawList = Array.isArray(record.completedSlugs) ? record.completedSlugs : [];
	const validSlugs = Array.from(
		new Set(rawList.filter((s): s is string => typeof s === "string" && LESSON_BY_SLUG.has(s))),
	);
	const lastSlug =
		typeof record.lastSlug === "string" && LESSON_BY_SLUG.has(record.lastSlug)
			? record.lastSlug
			: null;

	return { completedSlugs: validSlugs, lastSlug };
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
	const [progress, setProgress] = useState<ProgressState>(() =>
		readStorage(STORAGE_KEY, parseProgressJson, EMPTY_PROGRESS),
	);

	useEffect(() => {
		writeStorage(STORAGE_KEY, progress);
	}, [progress]);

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

	return { progress, markCompleted, setLastVisited, resetProgress };
}
