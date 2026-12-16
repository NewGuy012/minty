import { useId, useMemo, useState } from "react";
import type { ScenarioControl, ScenarioInputs, ScenarioSpec } from "../data/types.ts";
import { clamp, fmtUSD } from "../finance/math.ts";
import { ChartRenderer } from "./Charts.tsx";

function formatControlValue(ctrl: Extract<ScenarioControl, { kind: "range" }>, val: number): string {
	if (ctrl.unit === "$") return fmtUSD(val);
	if (ctrl.unit === "%") return `${val}%`;
	if (ctrl.unit === "yrs") return `${val} yr${val === 1 ? "" : "s"}`;
	if (ctrl.unit === "mo") return `${val} mo`;
	return String(val);
}

export function ScenarioPlayer({ scenario }: { scenario: ScenarioSpec }) {
	const baseId = useId();
	const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
	const [inputs, setInputs] = useState<ScenarioInputs>(() => ({
		...(scenario.choices[0]?.defaults ?? {}),
	}));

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
		setInputs({ ...defaults });
	};

	const handleRangeChange = (ctrl: Extract<ScenarioControl, { kind: "range" }>, raw: string) => {
		const parsed = Number(raw);
		const safe = clamp(Number.isFinite(parsed) ? parsed : ctrl.min, ctrl.min, ctrl.max);
		setInputs((prev) => ({ ...prev, [ctrl.id]: safe }));
	};

	const handleSelectChange = (id: string, value: string) => {
		setInputs((prev) => ({ ...prev, [id]: value }));
	};

	return (
		<section className="scenario-box" aria-labelledby="scenario-heading">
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
							<span className="choice-cta">{active ? "Active choice" : "Test this choice ->"}</span>
						</button>
					);
				})}
			</div>

			{!result ? (
				<div className="scenario-empty">
					Pick an option above to reveal the financial breakdown, interactive chart, and live sliders.
				</div>
			) : (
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

					<ChartRenderer spec={result.chart} />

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

					<div className="controls-card">
						<div className="controls-header">
							<div>
								<h4 className="controls-title">Tweak the numbers yourself</h4>
								<p className="controls-sub">Slide any assumption to see how outcomes shift in real time.</p>
							</div>
							{selectedChoice ? (
								<button
									type="button"
									className="btn-ghost"
									onClick={() => setInputs({ ...selectedChoice.defaults })}
								>
									Reset defaults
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
										<div key={ctrl.id} className="control-field">
											<div className="control-top">
												<label htmlFor={inputId}>{ctrl.label}</label>
												<strong className="control-val tnum">{formatControlValue(ctrl, num)}</strong>
											</div>
											<input
												id={inputId}
												type="range"
												min={ctrl.min}
												max={ctrl.max}
												step={ctrl.step}
												value={num}
												onChange={(e) => handleRangeChange(ctrl, e.target.value)}
											/>
											<span className="control-bounds tnum">
												<span>{formatControlValue(ctrl, ctrl.min)}</span>
												<span>{formatControlValue(ctrl, ctrl.max)}</span>
											</span>
										</div>
									);
								}

								const val = typeof inputs[ctrl.id] === "string" ? String(inputs[ctrl.id]) : (ctrl.options[0]?.value ?? "");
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
				</div>
			)}
		</section>
	);
}
