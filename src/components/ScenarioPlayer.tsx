import { useId, useMemo, useState } from "react";
import {
	normalizeScenarioInputs,
	type ScenarioControl,
	type ScenarioInputs,
	type ScenarioSpec,
} from "../data/types.ts";
import { clamp, fmtUSD } from "../finance/math.ts";
import { ChartRenderer } from "./Charts.tsx";

type RangeControl = Extract<ScenarioControl, { kind: "range" }>;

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

	const commitDraft = () => {
		const cleaned = draft.replace(/[$,%\s]/g, "");
		const parsed = Number(cleaned);
		if (cleaned !== "" && Number.isFinite(parsed)) {
			onChange(clamp(parsed, ctrl.min, ctrl.max));
		}
		setEditing(false);
	};

	const handleTextChange = (raw: string) => {
		setDraft(raw);
		const cleaned = raw.replace(/[$,%\s]/g, "");
		if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
			const parsed = Number(cleaned);
			if (Number.isFinite(parsed) && parsed >= ctrl.min && parsed <= ctrl.max) {
				onChange(parsed);
			}
		}
	};

	const maxChars = Math.max(4, formatNumDisplay(ctrl.max).length + (ctrl.min < 0 ? 1 : 0));

	return (
		<div className="control-field">
			<div className="control-top">
				<label htmlFor={inputId}>{ctrl.label}</label>
				<span className="control-num-wrap">
					{ctrl.unit === "$" ? <span className="control-unit">$</span> : null}
					<input
						type="text"
						inputMode="decimal"
						className="control-num-input tnum"
						aria-label={`${ctrl.label} numeric value`}
						style={{ width: `${maxChars + 1.2}ch` }}
						value={editing ? draft : formatNumDisplay(value)}
						onFocus={(e) => {
							setEditing(true);
							setDraft(String(Number(value.toFixed(4))));
							e.currentTarget.select();
						}}
						onChange={(e) => handleTextChange(e.target.value)}
						onBlur={commitDraft}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								commitDraft();
								e.currentTarget.blur();
							} else if (e.key === "Escape") {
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
				value={value}
				onChange={(e) => onChange(clamp(Number(e.target.value), ctrl.min, ctrl.max))}
			/>
			<span className="control-bounds tnum">
				<span>{formatControlBound(ctrl, ctrl.min)}</span>
				<span>{formatControlBound(ctrl, ctrl.max)}</span>
			</span>
		</div>
	);
}

export function ScenarioPlayer({ scenario }: { scenario: ScenarioSpec }) {
	const baseId = useId();
	const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(
		() => scenario.choices[0]?.id ?? null,
	);
	const [inputs, setInputs] = useState<ScenarioInputs>(() =>
		normalizeScenarioInputs(scenario.controls, scenario.choices[0]?.defaults ?? {}),
	);
	const [chartView, setChartView] = useState<"primary" | "alternate">("primary");

	const selectedChoice = useMemo(
		() => scenario.choices.find((c) => c.id === selectedChoiceId) ?? null,
		[scenario.choices, selectedChoiceId],
	);

	const result = useMemo(() => {
		if (!selectedChoiceId) return null;
		return scenario.evaluate(selectedChoiceId, inputs);
	}, [scenario, selectedChoiceId, inputs]);

	const handleSelectChoice = (choiceId: string, defaults: ScenarioInputs) => {
		setSelectedChoiceId(choiceId);
		setInputs(normalizeScenarioInputs(scenario.controls, defaults));
	};

	const handleRangeValue = (id: string, nextVal: number) => {
		setInputs((prev) => ({ ...prev, [id]: nextVal }));
	};

	const handleSelectChange = (id: string, value: string) => {
		setInputs((prev) => ({ ...prev, [id]: value }));
	};

	const showingAlt = chartView === "alternate" && Boolean(result?.alternateChart);
	const displayedChart =
		showingAlt && result?.alternateChart ? result.alternateChart.chart : result?.chart;

	return (
		<section id="scenario-lab" className="scenario-box" aria-labelledby="scenario-heading">
			<div className="scenario-top">
				<span className="pill pill-mint">Interactive Decision Lab</span>
				<h2 id="scenario-heading" className="scenario-prompt">
					{scenario.prompt}
				</h2>
			</div>

			<div className="choice-grid" role="group" aria-label="Decision options">
				{scenario.choices.map((choice) => {
					const active = choice.id === selectedChoiceId;
					return (
						<button
							key={choice.id}
							type="button"
							className={`choice-card${active ? " is-selected" : ""}`}
							aria-pressed={active}
							onClick={() => handleSelectChoice(choice.id, choice.defaults)}
						>
							<span className="choice-label">{choice.label}</span>
							<span className="choice-summary">{choice.summary}</span>
							<span className="choice-cta">{active ? "Active choice" : "Test this choice →"}</span>
						</button>
					);
				})}
			</div>

			{!result || !displayedChart ? null : (
				<div className="scenario-output">
					<div className={`verdict-banner tone-${result.verdictTone}`}>
						<h3 className="verdict-title">{result.verdictTitle}</h3>
						<p className="verdict-body">{result.verdictBody}</p>
					</div>

					<div className="kpi-grid">
						{result.metrics.map((metric) => (
							<div key={metric.label} className="kpi-card">
								<span className="kpi-label">{metric.label}</span>
								<strong className="kpi-value tnum">{metric.value}</strong>
								{metric.hint ? <span className="kpi-hint">{metric.hint}</span> : null}
							</div>
						))}
					</div>

					<div className="scenario-workbench">
						<div className="controls-card">
							<div className="controls-header">
								<div>
									<h4 className="controls-title">Tweak the numbers</h4>
									<p className="controls-sub">Drag sliders or type exact values.</p>
								</div>
								{selectedChoice ? (
									<button
										type="button"
										className="btn-ghost"
										onClick={() =>
											setInputs(normalizeScenarioInputs(scenario.controls, selectedChoice.defaults))
										}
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
										const num = clamp(typeof raw === "number" ? raw : ctrl.min, ctrl.min, ctrl.max);
										return (
											<RangeControlField
												key={ctrl.id}
												inputId={inputId}
												ctrl={ctrl}
												value={num}
												onChange={(nextVal) => handleRangeValue(ctrl.id, nextVal)}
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
												onChange={(e) => handleSelectChange(ctrl.id, e.target.value)}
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
								<div className="chart-tabs" role="group" aria-label="Chart views">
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

					<div className="comparison-card">
						<h4 className="comparison-heading">Side-by-Side Comparison</h4>
						<div className="comparison-table">
							{result.comparison.map((row) => (
								<div key={row.label} className={`comparison-row${row.highlight ? " is-highlight" : ""}`}>
									<span className="comparison-label">{row.label}</span>
									<span className="comparison-vals tnum">
										<strong>{row.primaryValue}</strong>
										{row.secondaryValue ? <span className="comparison-vs">vs {row.secondaryValue}</span> : null}
									</span>
								</div>
							))}
						</div>
					</div>
				</div>
			)}
		</section>
	);
}
