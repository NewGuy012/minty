import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { type BenchmarkYear, parseStateId, type StateId } from "../finance/benchmarks.ts";

const STORAGE_KEY = "minty_preferences_v1";

export type ThemeMode = "light" | "dark";
export type FontSize = "sm" | "md" | "lg";

interface PreferencesState {
	theme: ThemeMode | null;
	fontSize: FontSize;
	taxYear: BenchmarkYear | null;
	defaultState: StateId;
}

const DEFAULT_PREFERENCES: PreferencesState = {
	theme: null,
	fontSize: "md",
	taxYear: null,
	defaultState: "ca",
};

export function getDefaultBenchmarkYear(calendarYear = new Date().getFullYear()): BenchmarkYear {
	return calendarYear >= 2027 ? 2027 : 2026;
}

export const TaxYearContext = createContext<BenchmarkYear>(2026);

export function useTaxYear(): BenchmarkYear {
	return useContext(TaxYearContext);
}

export const DefaultStateContext = createContext<StateId>("ca");

export function useDefaultState(): StateId {
	return useContext(DefaultStateContext);
}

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
		const taxYear: BenchmarkYear | null =
			record.taxYear === 2026 || record.taxYear === 2027 ? record.taxYear : null;
		const defaultState: StateId =
			typeof record.defaultState === "string" ? parseStateId(record.defaultState) : "ca";

		return { theme, fontSize, taxYear, defaultState };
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

function getSystemTheme(): ThemeMode {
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

	const setTaxYear = useCallback((taxYear: BenchmarkYear) => {
		setPreferences((prev) => (prev.taxYear === taxYear ? prev : { ...prev, taxYear }));
	}, []);

	const setDefaultState = useCallback((defaultState: StateId) => {
		setPreferences((prev) => (prev.defaultState === defaultState ? prev : { ...prev, defaultState }));
	}, []);

	const effectiveTheme: ThemeMode = preferences.theme ?? systemTheme;
	const effectiveTaxYear: BenchmarkYear = preferences.taxYear ?? getDefaultBenchmarkYear();

	return {
		theme: effectiveTheme,
		fontSize: preferences.fontSize,
		taxYear: effectiveTaxYear,
		defaultState: preferences.defaultState,
		setTheme,
		setFontSize,
		setTaxYear,
		setDefaultState,
	};
}
