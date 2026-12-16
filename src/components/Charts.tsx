import { useState } from "react";
import type { ScenarioChartSpec } from "../data/types.ts";
import { fmtCompact, fmtPct, fmtUSD } from "../finance/math.ts";

const PALETTE = ["#0f766e", "#10b981", "#0284c7", "#d97706", "#64748b", "#dc2626"];

function formatMetric(value: number, unit: "$" | "%" | "mo"): string {
	if (unit === "$") return fmtUSD(value);
	if (unit === "%") return `${Math.round(value)}%`;
	return `${Math.round(value)} mo`;
}

function formatAxis(value: number, unit: "$" | "%" | "mo"): string {
	if (unit === "$") return fmtCompact(value);
	if (unit === "%") return `${Math.round(value)}%`;
	return `${Math.round(value)}m`;
}

type BarSpec = Extract<ScenarioChartSpec, { kind: "bar" }>;
type LineSpec = Extract<ScenarioChartSpec, { kind: "line" }>;
type BreakdownSpec = Extract<ScenarioChartSpec, { kind: "breakdown" }>;

export function BarChart({ spec }: { spec: BarSpec }) {
	const width = 620;
	const height = 270;
	const pad = { top: 20, right: 20, bottom: 52, left: 62 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const groupTotals = spec.items.map((item) =>
		spec.stacked
			? item.values.reduce((sum, v) => sum + Math.max(0, v.value), 0)
			: Math.max(0, ...item.values.map((v) => v.value)),
	);
	const rawMax = Math.max(1, ...groupTotals);
	const maxVal = rawMax * 1.12;
	const groupCount = Math.max(1, spec.items.length);
	const slotW = innerW / groupCount;
	const ticks = [0, 0.25, 0.5, 0.75, 1];

	const legendItems = new Map<string, string>();
	for (const item of spec.items) {
		item.values.forEach((v, idx) => {
			if (!legendItems.has(v.name)) {
				legendItems.set(v.name, v.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e");
			}
		});
	}

	return (
		<figure className="chart-card">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				{legendItems.size > 1 ? (
					<div className="chart-legend" aria-hidden="true">
						{Array.from(legendItems.entries()).map(([name, color]) => (
							<span key={name} className="legend-chip">
								<span className="legend-dot" style={{ backgroundColor: color }} />
								{name}
							</span>
						))}
					</div>
				) : null}
			</figcaption>
			<svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label={spec.title}>
				{ticks.map((t) => {
					const val = maxVal * t;
					const y = pad.top + innerH - t * innerH;
					return (
						<g key={t}>
							<line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="chart-grid" />
							<text x={pad.left - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
								{formatAxis(val, spec.unit)}
							</text>
						</g>
					);
				})}

				{spec.items.map((item, idx) => {
					const groupCenter = pad.left + slotW * (idx + 0.5);
					const totalH = (v: number) => (Math.max(0, v) / maxVal) * innerH;

					if (spec.stacked) {
						const barW = Math.min(64, slotW * 0.56);
						let runningY = pad.top + innerH;
						const totalVal = item.values.reduce((acc, v) => acc + Math.max(0, v.value), 0);
						return (
							<g key={item.label}>
								{item.values.map((seg, sIdx) => {
									const h = totalH(seg.value);
									runningY -= h;
									const fill = seg.color ?? PALETTE[sIdx % PALETTE.length] ?? "#0f766e";
									return (
										<rect
											key={seg.name}
											x={groupCenter - barW / 2}
											y={runningY}
											width={barW}
											height={Math.max(0, h)}
											rx={sIdx === item.values.length - 1 ? 5 : 0}
											fill={fill}
										/>
									);
								})}
								<text x={groupCenter} y={Math.max(14, runningY - 6)} textAnchor="middle" className="chart-val-text">
									{formatMetric(totalVal, spec.unit)}
								</text>
								<text x={groupCenter} y={height - 16} textAnchor="middle" className="chart-x-text">
									{item.label}
								</text>
							</g>
						);
					}

					const subCount = Math.max(1, item.values.length);
					const barW = Math.min(66, (slotW * 0.66) / subCount);
					const totalGroupW = barW * subCount + (subCount - 1) * 6;

					return (
						<g key={item.label}>
							{item.values.map((bar, bIdx) => {
								const h = totalH(bar.value);
								const x = groupCenter - totalGroupW / 2 + bIdx * (barW + 6);
								const y = pad.top + innerH - h;
								const fill = bar.color ?? PALETTE[bIdx % PALETTE.length] ?? "#0f766e";
								return (
									<g key={bar.name}>
										<rect x={x} y={y} width={barW} height={Math.max(0, h)} rx={6} fill={fill} />
										<text x={x + barW / 2} y={Math.max(14, y - 6)} textAnchor="middle" className="chart-val-text">
											{formatMetric(bar.value, spec.unit)}
										</text>
									</g>
								);
							})}
							<text x={groupCenter} y={height - 16} textAnchor="middle" className="chart-x-text">
								{item.label}
							</text>
						</g>
					);
				})}
			</svg>
		</figure>
	);
}

export function LineChart({ spec }: { spec: LineSpec }) {
	const width = 620;
	const height = 270;
	const pad = { top: 20, right: 24, bottom: 44, left: 64 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const allPoints = spec.series.flatMap((s) => s.points);
	const xMin = Math.min(...allPoints.map((p) => p.x));
	const xMax = Math.max(...allPoints.map((p) => p.x));
	const yMinRaw = Math.min(0, ...allPoints.map((p) => p.y));
	const yMaxRaw = Math.max(1, ...allPoints.map((p) => p.y));
	const yRange = Math.max(1, yMaxRaw * 1.1 - yMinRaw);
	const xRange = Math.max(1, xMax - xMin);

	const mapX = (x: number) => pad.left + ((x - xMin) / xRange) * innerW;
	const mapY = (y: number) => pad.top + innerH - ((y - yMinRaw) / yRange) * innerH;

	const uniqueXs = Array.from(new Set(allPoints.map((p) => p.x))).sort((a, b) => a - b);
	const [hoverIdx, setHoverIdx] = useState<number | null>(null);
	const activeIdx = hoverIdx !== null && hoverIdx < uniqueXs.length ? hoverIdx : uniqueXs.length - 1;
	const activeX = uniqueXs[activeIdx] ?? xMax;

	const yTicks = [0, 0.25, 0.5, 0.75, 1];
	const xTicks = [xMin, Math.round((xMin + xMax) / 2), xMax];

	return (
		<figure className="chart-card">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				<div className="chart-legend">
					{spec.series.map((s, idx) => {
						const color = s.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e";
						const nearest = s.points.reduce(
							(best, pt) => (Math.abs(pt.x - activeX) < Math.abs(best.x - activeX) ? pt : best),
							s.points[0] ?? { x: activeX, y: 0 },
						);
						return (
							<span key={s.name} className="legend-chip">
								<span className="legend-dot" style={{ backgroundColor: color }} />
								<span>{s.name}:</span>
								<strong className="tnum">
									{spec.yFormat === "$" ? fmtUSD(nearest.y) : fmtPct(nearest.y / 100)}
								</strong>
							</span>
						);
					})}
				</div>
			</figcaption>
			<svg
				viewBox={`0 0 ${width} ${height}`}
				className="chart-svg"
				role="img"
				aria-label={spec.title}
				onMouseLeave={() => setHoverIdx(null)}
			>
				{yTicks.map((t) => {
					const val = yMinRaw + yRange * t;
					const y = mapY(val);
					return (
						<g key={t}>
							<line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="chart-grid" />
							<text x={pad.left - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
								{spec.yFormat === "$" ? fmtCompact(val) : `${Math.round(val)}%`}
							</text>
						</g>
					);
				})}

				{xTicks.map((xVal, i) => (
					<text key={`${xVal}-${i}`} x={mapX(xVal)} y={height - 12} textAnchor="middle" className="chart-x-text">
						{spec.xLabel ? `${spec.xLabel} ${xVal}` : String(xVal)}
					</text>
				))}

				<line
					x1={mapX(activeX)}
					x2={mapX(activeX)}
					y1={pad.top}
					y2={pad.top + innerH}
					className="chart-crosshair"
				/>

				{spec.series.map((s, idx) => {
					const color = s.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e";
					const pts = s.points.map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`).join(" ");
					const nearest = s.points.reduce(
						(best, pt) => (Math.abs(pt.x - activeX) < Math.abs(best.x - activeX) ? pt : best),
						s.points[0] ?? { x: activeX, y: 0 },
					);
					return (
						<g key={s.name}>
							<polyline fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={pts} />
							<circle cx={mapX(nearest.x)} cy={mapY(nearest.y)} r={5} fill={color} stroke="#ffffff" strokeWidth={2} />
						</g>
					);
				})}

				{uniqueXs.map((xVal, idx) => {
					const bandW = innerW / Math.max(1, uniqueXs.length);
					const xPos = Math.max(pad.left, mapX(xVal) - bandW / 2);
					return (
						<rect
							key={xVal}
							x={xPos}
							y={pad.top}
							width={bandW}
							height={innerH}
							fill="transparent"
							onMouseEnter={() => setHoverIdx(idx)}
						/>
					);
				})}
			</svg>
		</figure>
	);
}

export function BreakdownChart({ spec }: { spec: BreakdownSpec }) {
	const total = Math.max(1, spec.items.reduce((sum, item) => sum + Math.max(0, item.value), 0));
	const size = 196;
	const cx = size / 2;
	const cy = size / 2;
	const r = 70;
	const circumference = 2 * Math.PI * r;

	let cumulativeOffset = 0;
	const segments = spec.items.map((item, idx) => {
		const safeVal = Math.max(0, item.value);
		const fraction = safeVal / total;
		const dash = fraction * circumference;
		const offset = -cumulativeOffset;
		cumulativeOffset += dash;
		return {
			...item,
			safeVal,
			pct: fraction * 100,
			dash,
			offset,
			color: item.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e",
		};
	});

	return (
		<figure className="chart-card">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
			</figcaption>
			<div className="breakdown-layout">
				<svg viewBox={`0 0 ${size} ${size}`} className="donut-svg" role="img" aria-label={spec.title}>
					<circle cx={cx} cy={cy} r={r} fill="none" stroke="#ece9df" strokeWidth={24} />
					{segments.map((seg) => (
						<circle
							key={seg.label}
							cx={cx}
							cy={cy}
							r={r}
							fill="none"
							stroke={seg.color}
							strokeWidth={24}
							strokeDasharray={`${seg.dash} ${circumference}`}
							strokeDashoffset={seg.offset}
							transform={`rotate(-90 ${cx} ${cy})`}
						/>
					))}
					{spec.totalLabel ? (
						<text x={cx} y={cy + 5} textAnchor="middle" className="donut-center-label">
							{spec.totalLabel}
						</text>
					) : null}
				</svg>

				<ul className="breakdown-list">
					{segments.map((seg) => (
						<li key={seg.label} className="breakdown-row">
							<span className="breakdown-label">
								<span className="legend-dot" style={{ backgroundColor: seg.color }} />
								{seg.label}
							</span>
							<span className="breakdown-val tnum">
								{spec.unit === "$" ? fmtUSD(seg.safeVal) : `${seg.pct.toFixed(0)}%`}
								{spec.unit === "$" ? <span className="breakdown-pct"> ({seg.pct.toFixed(0)}%)</span> : null}
							</span>
						</li>
					))}
				</ul>
			</div>
		</figure>
	);
}

export function ChartRenderer({ spec }: { spec: ScenarioChartSpec }) {
	if (spec.kind === "bar") return <BarChart spec={spec} />;
	if (spec.kind === "line") return <LineChart spec={spec} />;
	return <BreakdownChart spec={spec} />;
}
