import { useCallback, useState } from "react";
import { NEXT_DOLLAR_STEP_IDS, NEXT_DOLLAR_STEPS } from "../data/nextDollar.ts";
import { clamp } from "../finance/math.ts";
import { parseJsonRecord, readStorage, usePersistStorage } from "./storage.ts";

const STORAGE_KEY = "minty_next_dollar_v1";

export type HouseholdMode = "single" | "couple";

interface NextDollarState {
	completedStepIds: string[];
	household: HouseholdMode;
	monthlySurplus: number;
}

const DEFAULT_NEXT_DOLLAR: NextDollarState = {
	completedStepIds: [],
	household: "single",
	monthlySurplus: 800,
};

export function parseNextDollarJson(raw: string | null): NextDollarState {
	const record = parseJsonRecord(raw);
	if (!record) return DEFAULT_NEXT_DOLLAR;

	const rawIds = Array.isArray(record.completedStepIds)
		? record.completedStepIds
		: [];
	const validSet = new Set(
		rawIds.filter(
			(id): id is string =>
				typeof id === "string" && NEXT_DOLLAR_STEP_IDS.has(id),
		),
	);
	const orderedIds = NEXT_DOLLAR_STEPS.filter((s) => validSet.has(s.id)).map(
		(s) => s.id,
	);
	const household: HouseholdMode =
		record.household === "couple" ? "couple" : "single";
	const rawSurplus =
		typeof record.monthlySurplus === "number"
			? record.monthlySurplus
			: DEFAULT_NEXT_DOLLAR.monthlySurplus;
	const monthlySurplus = Math.round(clamp(rawSurplus, 100, 5_000));

	return { completedStepIds: orderedIds, household, monthlySurplus };
}

export function useNextDollar() {
	const [state, setState] = useState<NextDollarState>(() =>
		readStorage(STORAGE_KEY, parseNextDollarJson, DEFAULT_NEXT_DOLLAR),
	);

	usePersistStorage(STORAGE_KEY, state);

	const toggleStep = useCallback((stepId: string) => {
		if (!NEXT_DOLLAR_STEP_IDS.has(stepId)) return;
		setState((prev) => {
			const has = prev.completedStepIds.includes(stepId);
			const nextSet = new Set(prev.completedStepIds);
			if (has) nextSet.delete(stepId);
			else nextSet.add(stepId);
			return {
				...prev,
				completedStepIds: NEXT_DOLLAR_STEPS.filter((s) =>
					nextSet.has(s.id),
				).map((s) => s.id),
			};
		});
	}, []);

	const setHousehold = useCallback((household: HouseholdMode) => {
		setState((prev) =>
			prev.household === household ? prev : { ...prev, household },
		);
	}, []);

	const setMonthlySurplus = useCallback((monthlySurplus: number) => {
		const clean = Math.round(clamp(monthlySurplus, 100, 5_000));
		setState((prev) =>
			prev.monthlySurplus === clean ? prev : { ...prev, monthlySurplus: clean },
		);
	}, []);

	const resetLadder = useCallback(() => {
		setState((prev) =>
			prev.completedStepIds.length === 0
				? prev
				: { ...prev, completedStepIds: [] },
		);
	}, []);

	return { state, toggleStep, setHousehold, setMonthlySurplus, resetLadder };
}
