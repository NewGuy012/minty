import { useEffect, useRef } from "react";

export function parseJsonRecord(
	raw: string | null,
): Record<string, unknown> | null {
	if (!raw) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
			return null;
		return parsed as Record<string, unknown>;
	} catch {
		return null;
	}
}

export function readStorage<T>(
	key: string,
	parse: (raw: string | null) => T,
	fallback: T,
): T {
	try {
		return parse(window.localStorage.getItem(key));
	} catch {
		return fallback;
	}
}

function writeStorage(key: string, value: unknown): void {
	try {
		window.localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Ignore storage quota or private-mode restrictions.
	}
}

/** Persists `value` to `localStorage` only after it changes from its initial value. */
export function usePersistStorage(key: string, value: unknown): void {
	const lastPersistedRef = useRef(value);
	useEffect(() => {
		if (Object.is(lastPersistedRef.current, value)) return;
		lastPersistedRef.current = value;
		writeStorage(key, value);
	}, [key, value]);
}
