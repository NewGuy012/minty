import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useState,
} from "react";
import {
	type BenchmarkYear,
	parseStateId,
	type StateId,
} from "../finance/benchmarks.ts";
import { parseJsonRecord, readStorage, usePersistStorage } from "./storage.ts";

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

export function getDefaultBenchmarkYear(
	calendarYear = new Date().getFullYear(),
): BenchmarkYear {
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
	const record = parseJsonRecord(raw);
	if (!record) return DEFAULT_PREFERENCES;

	const theme =
		record.theme === "light" || record.theme === "dark" ? record.theme : null;
	const fontSize =
		record.fontSize === "sm" ||
		record.fontSize === "md" ||
		record.fontSize === "lg"
			? record.fontSize
			: "md";
	const taxYear: BenchmarkYear | null =
		record.taxYear === 2026 || record.taxYear === 2027 ? record.taxYear : null;
	const defaultState: StateId =
		typeof record.defaultState === "string"
			? parseStateId(record.defaultState)
			: "ca";

	return { theme, fontSize, taxYear, defaultState };
}

export function getScrollBehavior(): ScrollBehavior {
	try {
		return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
			? "auto"
			: "smooth";
	} catch {
		return "smooth";
	}
}

function getSystemTheme(): ThemeMode {
	try {
		return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
			? "dark"
			: "light";
	} catch {
		return "light";
	}
}

export function usePreferences() {
	const [preferences, setPreferences] = useState<PreferencesState>(() =>
		readStorage(STORAGE_KEY, parsePreferencesJson, DEFAULT_PREFERENCES),
	);
	const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme);

	useEffect(() => {
		const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
		if (!mql) return;
		const onChange = (e: MediaQueryListEvent) =>
			setSystemTheme(e.matches ? "dark" : "light");
		mql.addEventListener("change", onChange);
		return () => mql.removeEventListener("change", onChange);
	}, []);

	useLayoutEffect(() => {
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
	}, [preferences.theme, preferences.fontSize]);

	usePersistStorage(STORAGE_KEY, preferences);

	const setTheme = useCallback((theme: ThemeMode) => {
		setPreferences((prev) =>
			prev.theme === theme ? prev : { ...prev, theme },
		);
	}, []);

	const setFontSize = useCallback((fontSize: FontSize) => {
		setPreferences((prev) =>
			prev.fontSize === fontSize ? prev : { ...prev, fontSize },
		);
	}, []);

	const setTaxYear = useCallback((taxYear: BenchmarkYear) => {
		setPreferences((prev) =>
			prev.taxYear === taxYear ? prev : { ...prev, taxYear },
		);
	}, []);

	const setDefaultState = useCallback((defaultState: StateId) => {
		setPreferences((prev) =>
			prev.defaultState === defaultState ? prev : { ...prev, defaultState },
		);
	}, []);

	const effectiveTheme: ThemeMode = preferences.theme ?? systemTheme;
	const effectiveTaxYear: BenchmarkYear =
		preferences.taxYear ?? getDefaultBenchmarkYear();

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
