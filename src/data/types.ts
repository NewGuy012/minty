export type StageId =
	| "stage-1"
	| "stage-2"
	| "stage-3"
	| "stage-4"
	| "stage-5"
	| "stage-6";

export interface GlossaryTerm {
	id: string;
	term: string;
	short: string;
	example: string;
	stageId: StageId;
	lessonSlug: string;
}

export interface Stage {
	id: StageId;
	number: number;
	title: string;
	ageRange: string;
	summary: string;
}

export interface LessonSection {
	heading: string;
	body: string[];
	bullets?: string[];
}

export type ScenarioInputValue = number | string;
export type ScenarioInputs = Record<string, ScenarioInputValue>;

export type ScenarioControl =
	| {
			id: string;
			kind: "range";
			label: string;
			min: number;
			max: number;
			step: number;
			unit?: "$" | "%" | "yrs" | "mo" | "pts";
	  }
	| {
			id: string;
			kind: "select";
			label: string;
			options: { value: string; label: string }[];
	  };

export interface ScenarioChoice {
	id: string;
	label: string;
	summary: string;
	defaults: ScenarioInputs;
}

export type ScenarioChartSpec =
	| {
			kind: "bar";
			title: string;
			subtitle?: string;
			unit: "$" | "%" | "mo";
			stacked?: boolean;
			items: {
				label: string;
				values: { name: string; value: number; color?: string }[];
			}[];
	  }
	| {
			kind: "line";
			title: string;
			subtitle?: string;
			xLabel?: string;
			yFormat: "$" | "%";
			series: {
				name: string;
				color?: string;
				points: { x: number; y: number }[];
			}[];
	  }
	| {
			kind: "breakdown";
			title: string;
			subtitle?: string;
			totalLabel?: string;
			unit: "$" | "%";
			items: {
				label: string;
				value: number;
				color?: string;
			}[];
	  };

export interface ScenarioResult {
	verdictTitle: string;
	verdictBody: string;
	verdictTone: "good" | "caution" | "warn";
	metrics: { label: string; value: string; hint?: string }[];
	comparison: {
		label: string;
		primaryValue: string;
		secondaryValue?: string;
		highlight?: boolean;
	}[];
	chart: ScenarioChartSpec;
}

export interface ScenarioSpec {
	prompt: string;
	choices: ScenarioChoice[];
	controls: ScenarioControl[];
	evaluate: (choiceId: string, inputs: ScenarioInputs) => ScenarioResult;
}

export interface QuickCheckQuestion {
	question: string;
	options: string[];
	correctIndex: number;
	explanation: string;
}

export interface Lesson {
	slug: string;
	number: number;
	stageId: StageId;
	title: string;
	subtitle: string;
	readMinutes: number;
	sections: LessonSection[];
	myth: {
		myth: string;
		reality: string;
	};
	scenario: ScenarioSpec;
	quickCheck: QuickCheckQuestion[];
}

export function getNumInput(inputs: ScenarioInputs, key: string, fallback: number): number {
	const raw = inputs[key];
	return typeof raw === "number" && Number.isFinite(raw) ? raw : fallback;
}

export function getStrInput(inputs: ScenarioInputs, key: string, fallback: string): string {
	const raw = inputs[key];
	return typeof raw === "string" ? raw : fallback;
}
