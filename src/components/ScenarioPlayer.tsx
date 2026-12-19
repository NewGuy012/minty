import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
	clampRangeInput,
	normalizeScenarioInputs,
	type RangeControl,
	type ScenarioInputs,
	type ScenarioSpec,
} from "../data/types.ts";
import { clamp, fmtUSD } from "../finance/math.ts";
import { ChartRenderer } from "./Charts.tsx";

function cleanNumericDraft(raw: string): string {
	return raw.replace(/[$,%\s]/g, "");
}

function formatControlBound(ctrl: RangeControl, val: number): string {
	if (ctrl.unit === "$") return fmtUSD(val);
	if (ctrl.unit === "%") return `${val}%`;
	if (ctrl.unit === "yrs") return `${val} yr${val === 1 ? "" : "s"}`;
	if (ctrl.unit === "mo") return `${val} mo`;
	return String(val);
}

function formatNumDisplay(val: number): string {
	const clean = Number(val.toFixed(4));
	return clean.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

function RangeControlField({
	inputId,
	ctrl,
	value,
	onChange,
}: {
	inputId: string;
	ctrl: RangeControl;
	value: number;
	onChange: (nextVal: number) => void;
}) {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState("");
	const inputRef = useRef<HTMLInputElement>(null);
	const initialValRef = useRef(value);
	const skipBlurRef = useRef(false);
	const selectOnMouseUpRef = useRef(false);
	const aboveMaxPointerRef = useRef(false);
	const isAboveMax = value > ctrl.max;

	useLayoutEffect(() => {
		if (editing) {
			inputRef.current?.select();
		}
	}, [editing]);

	const commitDraft = () => {
		const cleaned = cleanNumericDraft(draft);
		if (/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
			const parsed = Number(cleaned);
			if (Number.isFinite(parsed)) {
				onChange(clampRangeInput(ctrl, parsed));
			}
		}
		setEditing(false);
	};

	const handleTextChange = (raw: string) => {
		setDraft(raw);
		const cleaned = cleanNumericDraft(raw);
		if (/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(cleaned)) {
			const parsed = Number(cleaned);
			if (Number.isFinite(parsed) && parsed >= ctrl.min) {
				onChange(clampRangeInput(ctrl, parsed));
			}
		}
	};

	const maxChars = Math.min(
		16,
		Math.max(
			4,
			formatNumDisplay(ctrl.max).length + (ctrl.min < 0 ? 1 : 0),
			formatNumDisplay(value).length,
			editing ? draft.length : 0,
		),
	);

	const maxBoundLabel = formatControlBound(ctrl, ctrl.max);

	return (
		<div className={`control-field${isAboveMax ? " is-above-max" : ""}`}>
			<div className="control-top">
				<label htmlFor={inputId}>{ctrl.label}</label>
				<span
					className="control-num-wrap"
					title={
						isAboveMax ? `Exceeds slider max (${maxBoundLabel})` : undefined
					}
				>
					{ctrl.unit === "$" ? <span className="control-unit">$</span> : null}
					<input
						ref={inputRef}
						type="text"
						inputMode="decimal"
						className="control-num-input tnum"
						aria-label={`${ctrl.label} numeric value`}
						aria-description={
							isAboveMax ? `Above slider max of ${maxBoundLabel}` : undefined
						}
						style={{ width: `${maxChars + 1.2}ch` }}
						value={editing ? draft : formatNumDisplay(value)}
						onMouseDown={() => {
							if (!editing) selectOnMouseUpRef.current = true;
						}}
						onMouseUp={(e) => {
							if (selectOnMouseUpRef.current) {
								selectOnMouseUpRef.current = false;
								e.preventDefault();
								e.currentTarget.select();
							}
						}}
						onFocus={() => {
							initialValRef.current = value;
							skipBlurRef.current = false;
							setEditing(true);
							setDraft(String(Number(value.toFixed(4))));
						}}
						onChange={(e) => handleTextChange(e.target.value)}
						onBlur={() => {
							if (skipBlurRef.current) {
								skipBlurRef.current = false;
								return;
							}
							commitDraft();
						}}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								skipBlurRef.current = true;
								commitDraft();
								e.currentTarget.blur();
							} else if (e.key === "Escape") {
								skipBlurRef.current = true;
								onChange(initialValRef.current);
								setEditing(false);
								e.currentTarget.blur();
							}
						}}
					/>
					{ctrl.unit && ctrl.unit !== "$" ? (
						<span className="control-unit">{ctrl.unit}</span>
					) : null}
				</span>
			</div>
			<input
				id={inputId}
				type="range"
				min={ctrl.min}
				max={ctrl.max}
				step={ctrl.step}
				value={clamp(value, ctrl.min, ctrl.max)}
				onPointerDown={() => {
					aboveMaxPointerRef.current = isAboveMax;
				}}
				onPointerCancel={() => {
					aboveMaxPointerRef.current = false;
				}}
				onChange={(e) => {
					aboveMaxPointerRef.current = false;
					onChange(clamp(Number(e.target.value), ctrl.min, ctrl.max));
				}}
				onClick={() => {
					if (aboveMaxPointerRef.current) {
						aboveMaxPointerRef.current = false;
						onChange(ctrl.max);
					}
				}}
			/>
			<span className="control-bounds tnum">
				<span>{formatControlBound(ctrl, ctrl.min)}</span>
				<span
					className={isAboveMax ? "control-bound-max is-above" : undefined}
					title={
						isAboveMax
							? `Entered value exceeds ${maxBoundLabel}; drag slider or click right end to return`
							: undefined
					}
				>
					{isAboveMax ? `${maxBoundLabel}+` : maxBoundLabel}
				</span>
			</span>
		</div>
	);
}

export function ScenarioPlayer({ scenario }: { scenario: ScenarioSpec }) {
	const baseId = useId();
	const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(
		() => scenario.choices[0]?.id ?? null,
	);
	const [overrides, setOverrides] = useState<ScenarioInputs>({});
	const [chartView, setChartView] = useState<"primary" | "alternate">(
		"primary",
	);

	const selectedChoice = useMemo(
		() =>
			scenario.choices.find((c) => c.id === selectedChoiceId) ??
			scenario.choices[0] ??
			null,
		[scenario.choices, selectedChoiceId],
	);

	const inputs = useMemo(
		() =>
			normalizeScenarioInputs(scenario.controls, {
				...selectedChoice?.defaults,
				...overrides,
			}),
		[scenario.controls, selectedChoice, overrides],
	);

	const result = useMemo(() => {
		if (!selectedChoice) return null;
		return scenario.evaluate(selectedChoice.id, inputs);
	}, [scenario, selectedChoice, inputs]);

	const handleSelectChoice = (choiceId: string) => {
		setSelectedChoiceId(choiceId);
		setOverrides({});
	};

	const setOverride = (id: string, value: number | string) => {
		setOverrides((prev) => ({ ...prev, [id]: value }));
	};

	const showingAlt =
		chartView === "alternate" && Boolean(result?.alternateChart);
	const displayedChart =
		showingAlt && result?.alternateChart
			? result.alternateChart.chart
			: result?.chart;
	const hasSecondary = Boolean(
		result?.comparison.some((row) => Boolean(row.secondaryValue)),
	);

	return (
		<section
			id="scenario-lab"
			className="scenario-lab"
			aria-labelledby="scenario-heading"
		>
			<div>
				<span className="lab-eyebrow">Interactive Decision Lab</span>
				<h2 id="scenario-heading" className="md-h2 scenario-prompt">
					{scenario.prompt}
				</h2>
			</div>

			<div className="choice-tabs" role="group" aria-label="Decision options">
				{scenario.choices.map((choice) => {
					const active = choice.id === selectedChoiceId;
					return (
						<button
							key={choice.id}
							type="button"
							className={`choice-tab${active ? " is-selected" : ""}`}
							aria-pressed={active}
							onClick={() => handleSelectChoice(choice.id)}
						>
							<span className="choice-label">{choice.label}</span>
							<span className="choice-summary">{choice.summary}</span>
						</button>
					);
				})}
			</div>

			{!result || !displayedChart ? null : (
				<div className="scenario-output">
					<div className={`verdict-callout tone-${result.verdictTone}`}>
						<h3 className="verdict-title">{result.verdictTitle}</h3>
						<p className="verdict-body">{result.verdictBody}</p>
					</div>

					<div className="stat-strip">
						{result.metrics.map((metric) => (
							<div key={metric.label} className="stat-cell">
								<span className="stat-label">{metric.label}</span>
								<strong className="stat-value tnum">{metric.value}</strong>
								{metric.hint ? (
									<span className="stat-hint">{metric.hint}</span>
								) : null}
							</div>
						))}
					</div>

					<div className="scenario-workbench">
						<div className="controls-panel">
							<div className="controls-header">
								<div>
									<h3 className="controls-title">Tweak the numbers</h3>
									<p className="controls-sub">
										Drag sliders or type exact values.
									</p>
								</div>
								{selectedChoice ? (
									<button
										type="button"
										className="btn-ghost"
										onClick={() => setOverrides({})}
									>
										Reset
									</button>
								) : null}
							</div>

							<div className="controls-grid">
								{scenario.controls.map((ctrl) => {
									const inputId = `${baseId}-${ctrl.id}`;
									if (ctrl.kind === "range") {
										const raw = inputs[ctrl.id];
										const num = clampRangeInput(
											ctrl,
											typeof raw === "number" ? raw : ctrl.min,
										);
										return (
											<RangeControlField
												key={ctrl.id}
												inputId={inputId}
												ctrl={ctrl}
												value={num}
												onChange={(nextVal) => setOverride(ctrl.id, nextVal)}
											/>
										);
									}

									const val =
										typeof inputs[ctrl.id] === "string"
											? String(inputs[ctrl.id])
											: (ctrl.options[0]?.value ?? "");
									return (
										<div key={ctrl.id} className="control-field">
											<div className="control-top">
												<label htmlFor={inputId}>{ctrl.label}</label>
											</div>
											<select
												id={inputId}
												className="control-select"
												value={val}
												onChange={(e) => setOverride(ctrl.id, e.target.value)}
											>
												{ctrl.options.map((opt) => (
													<option key={opt.value} value={opt.value}>
														{opt.label}
													</option>
												))}
											</select>
										</div>
									);
								})}
							</div>
						</div>

						<div className="chart-panel">
							{result.alternateChart ? (
								<div
									className="chart-tabs"
									role="group"
									aria-label="Chart views"
								>
									<button
										type="button"
										className={`chart-tab${!showingAlt ? " is-active" : ""}`}
										aria-pressed={!showingAlt}
										onClick={() => setChartView("primary")}
									>
										{result.chartLabel ?? "Primary View"}
									</button>
									<button
										type="button"
										className={`chart-tab${showingAlt ? " is-active" : ""}`}
										aria-pressed={showingAlt}
										onClick={() => setChartView("alternate")}
									>
										{result.alternateChart.label}
									</button>
								</div>
							) : null}
							<ChartRenderer spec={displayedChart} />
						</div>
					</div>

					<div className="comparison-block">
						<h3 className="comparison-heading">Side-by-Side Comparison</h3>
						<div className="md-table-wrap">
							<table className="md-table">
								<thead>
									<tr>
										<th scope="col">Metric</th>
										<th scope="col" className="tnum">
											{result.comparisonColumns?.[0] ?? "Active Plan"}
										</th>
										{hasSecondary ? (
											<th scope="col" className="tnum">
												{result.comparisonColumns?.[1] ?? "Baseline"}
											</th>
										) : null}
									</tr>
								</thead>
								<tbody>
									{result.comparison.map((row) => (
										<tr
											key={row.label}
											className={row.highlight ? "is-highlight" : undefined}
										>
											<th scope="row">{row.label}</th>
											<td className="tnum">
												<strong>{row.primaryValue}</strong>
											</td>
											{hasSecondary ? (
												<td className="tnum">{row.secondaryValue ?? "—"}</td>
											) : null}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			)}
		</section>
	);
}
