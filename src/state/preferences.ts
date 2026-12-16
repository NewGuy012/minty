import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "minty_preferences_v1";

export type ThemeMode = "light" | "dark";
export type FontSize = "sm" | "md" | "lg";

export interface PreferencesState {
	theme: ThemeMode | null;
	fontSize: FontSize;
}

const DEFAULT_PREFERENCES: PreferencesState = {
	theme: null,
	fontSize: "md",
};

export function parsePreferencesJson(raw: string | null): PreferencesState {
	try {
		if (!raw) return DEFAULT_PREFERENCES;
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return DEFAULT_PREFERENCES;

		const record = parsed as Record<string, unknown>;
		const theme = record.theme === "light" || record.theme === "dark" ? record.theme : null;
		const fontSize =
			record.fontSize === "sm" || record.fontSize === "md" || record.fontSize === "lg"
				? record.fontSize
				: "md";

		return { theme, fontSize };
	} catch {
		return DEFAULT_PREFERENCES;
	}
}

function loadPreferences(): PreferencesState {
	try {
		return parsePreferencesJson(window.localStorage.getItem(STORAGE_KEY));
	} catch {
		return DEFAULT_PREFERENCES;
	}
}

export function getSystemTheme(): ThemeMode {
	try {
		return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
	} catch {
		return "light";
	}
}

export function usePreferences() {
	const [preferences, setPreferences] = useState<PreferencesState>(loadPreferences);
	const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme);

	useEffect(() => {
		const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
		if (!mql) return;
		const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
		mql.addEventListener("change", onChange);
		return () => mql.removeEventListener("change", onChange);
	}, []);

	useEffect(() => {
		const root = document.documentElement;
		if (preferences.theme) {
			root.dataset.theme = preferences.theme;
		} else {
			delete root.dataset.theme;
		}

		if (preferences.fontSize === "md") {
			delete root.dataset.fontSize;
		} else {
			root.dataset.fontSize = preferences.fontSize;
		}

		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
		} catch {
			// Ignore storage quota or private-mode restrictions.
		}
	}, [preferences]);

	const setTheme = useCallback((theme: ThemeMode) => {
		setPreferences((prev) => (prev.theme === theme ? prev : { ...prev, theme }));
	}, []);

	const setFontSize = useCallback((fontSize: FontSize) => {
		setPreferences((prev) => (prev.fontSize === fontSize ? prev : { ...prev, fontSize }));
	}, []);

	const effectiveTheme: ThemeMode = preferences.theme ?? systemTheme;

	return {
		theme: effectiveTheme,
		fontSize: preferences.fontSize,
		setTheme,
		setFontSize,
	};
}
