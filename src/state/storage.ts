export function parseJsonRecord(raw: string | null): Record<string, unknown> | null {
	if (!raw) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
		return parsed as Record<string, unknown>;
	} catch {
		return null;
	}
}

export function readStorage<T>(key: string, parse: (raw: string | null) => T, fallback: T): T {
	try {
		return parse(window.localStorage.getItem(key));
	} catch {
		return fallback;
	}
}

export function writeStorage(key: string, value: unknown): void {
	try {
		window.localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Ignore storage quota or private-mode restrictions.
	}
}
