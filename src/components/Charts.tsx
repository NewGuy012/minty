import { useId, useRef, useState } from "react";
import type { ScenarioChartSpec } from "../data/types.ts";
import { clamp, fmtCompact, fmtPct, fmtUSD } from "../finance/math.ts";

const PALETTE = ["#0f766e", "#10b981", "#0284c7", "#d97706", "#64748b", "#dc2626"];

function formatMetric(value: number, unit: "$" | "%" | "mo" | "yrs"): string {
	if (unit === "$") return fmtUSD(value);
	if (unit === "%") return `${Math.round(value)}%`;
	if (unit === "yrs") return `${Number.isInteger(value) ? value : value.toFixed(1)} yrs`;
	return `${Math.round(value)} mo`;
}

function formatAxis(value: number, unit: "$" | "%" | "mo" | "yrs"): string {
	if (unit === "$") return fmtCompact(value);
	if (unit === "%") return `${Math.round(value)}%`;
	if (unit === "yrs") return `${Math.round(value)}y`;
	return `${Math.round(value)}m`;
}

function wrapLabelLines(label: string, maxChars = 14): string[] {
	if (label.length <= maxChars) return [label];
	const words = label.split(/\s+/);
	const lines: string[] = [];
	let current = "";
	for (const word of words) {
		if (!current) {
			current = word;
		} else if (current.length + 1 + word.length <= maxChars) {
			current = `${current} ${word}`;
		} else {
			lines.push(current);
			current = word;
		}
	}
	if (current) lines.push(current);
	return lines;
}

function formatXBadge(xLabel: string | undefined, xVal: number): string {
	if (!xLabel) return String(xVal);
	const singular =
		xLabel === "Years" ? "Year" : xLabel === "Months" ? "Month" : xLabel;
	return `${singular} ${xVal}`;
}

function nearestPoint(points: { x: number; y: number }[], targetX: number): { x: number; y: number } {
	return points.reduce(
		(best, pt) => (Math.abs(pt.x - targetX) < Math.abs(best.x - targetX) ? pt : best),
		points[0] ?? { x: targetX, y: 0 },
	);
}

/** Shared pointer/keyboard scrub hook for multi-point time-series SVG charts. */
function useChartScrub(uniqueXs: number[], width: number, padLeft: number, innerW: number) {
	const svgRef = useRef<SVGSVGElement>(null);
	const [hoverIdx, setHoverIdx] = useState<number | null>(null);
	const [dragging, setDragging] = useState(false);

	const xMin = uniqueXs[0] ?? 0;
	const xMax = uniqueXs[uniqueXs.length - 1] ?? 1;
	const xRange = Math.max(1, xMax - xMin);
	const activeIdx =
		hoverIdx !== null && hoverIdx < uniqueXs.length ? hoverIdx : Math.max(0, uniqueXs.length - 1);
	const activeX = uniqueXs[activeIdx] ?? xMax;

	const updateScrubFromClientX = (clientX: number) => {
		const svg = svgRef.current;
		if (!svg || uniqueXs.length === 0) return;
		const rect = svg.getBoundingClientRect();
		if (rect.width <= 0) return;
		const svgX = clamp(((clientX - rect.left) / rect.width) * width, padLeft, padLeft + innerW);
		const dataX = xMin + ((svgX - padLeft) / innerW) * xRange;
		let nearestIdx = 0;
		let bestDist = Infinity;
		uniqueXs.forEach((ux, i) => {
			const dist = Math.abs(ux - dataX);
			if (dist < bestDist) {
				bestDist = dist;
				nearestIdx = i;
			}
		});
		setHoverIdx(nearestIdx);
	};

	const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
		if (uniqueXs.length === 0) return;
		if (e.key === "ArrowLeft") {
			e.preventDefault();
			setHoverIdx(Math.max(0, activeIdx - 1));
		} else if (e.key === "ArrowRight") {
			e.preventDefault();
			setHoverIdx(Math.min(uniqueXs.length - 1, activeIdx + 1));
		} else if (e.key === "Home") {
			e.preventDefault();
			setHoverIdx(0);
		} else if (e.key === "End") {
			e.preventDefault();
			setHoverIdx(uniqueXs.length - 1);
		}
	};

	const svgScrubProps = {
		ref: svgRef,
		onKeyDown: handleKeyDown,
		onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => {
			setDragging(true);
			e.currentTarget.setPointerCapture?.(e.pointerId);
			updateScrubFromClientX(e.clientX);
		},
		onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => {
			if (dragging || e.pointerType === "mouse") {
				updateScrubFromClientX(e.clientX);
			}
		},
		onPointerUp: () => setDragging(false),
		onPointerCancel: () => setDragging(false),
		onPointerLeave: () => {
			if (!dragging) setHoverIdx(null);
		},
	};

	return { xMin, xMax, xRange, activeX, svgScrubProps };
}

type BarSpec = Extract<ScenarioChartSpec, { kind: "bar" }>;
type LineSpec = Extract<ScenarioChartSpec, { kind: "line" }>;
type BreakdownSpec = Extract<ScenarioChartSpec, { kind: "breakdown" }>;
type WaterfallSpec = Extract<ScenarioChartSpec, { kind: "waterfall" }>;
type GaugeSpec = Extract<ScenarioChartSpec, { kind: "gauge" }>;
type AreaSpec = Extract<ScenarioChartSpec, { kind: "area" }>;
type BucketsSpec = Extract<ScenarioChartSpec, { kind: "buckets" }>;

function BarChart({ spec }: { spec: BarSpec }) {
	const width = 620;
	const height = 282;
	const pad = { top: 22, right: 20, bottom: 58, left: 62 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const [activeIdx, setActiveIdx] = useState<number | null>(null);

	const rawMin = spec.stacked
		? 0
		: Math.min(0, ...spec.items.flatMap((item) => item.values.map((v) => v.value)));
	const groupTotals = spec.items.map((item) =>
		spec.stacked
			? item.values.reduce((sum, v) => sum + Math.max(0, v.value), 0)
			: Math.max(0, ...item.values.map((v) => v.value)),
	);
	const rawMax = Math.max(0, ...groupTotals);
	const minVal = rawMin < 0 ? rawMin * 1.24 : 0;
	const maxVal = rawMax > 0 ? rawMax * 1.14 : minVal < 0 ? 0 : 1;
	const valRange = Math.max(1, maxVal - minVal);
	const mapY = (v: number) => pad.top + ((maxVal - v) / valRange) * innerH;
	const zeroY = mapY(0);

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

	const inspectedIdx = activeIdx !== null && activeIdx < spec.items.length ? activeIdx : 0;
	const inspectedItem = spec.items[inspectedIdx];
	const inspectedTotal = inspectedItem
		? inspectedItem.values.reduce((sum, v) => sum + (spec.stacked ? Math.max(0, v.value) : v.value), 0)
		: 0;

	return (
		<figure className="chart-figure">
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

			{inspectedItem ? (
				<div className="chart-inspect-bar tnum" aria-live="polite">
					<strong>{inspectedItem.label}:</strong>{" "}
					{inspectedItem.values.map((v, vIdx) => (
						<span key={v.name}>
							{vIdx > 0 ? " · " : ""}
							{inspectedItem.values.length > 1 ? `${v.name}: ` : ""}
							{formatMetric(v.value, spec.unit)}
						</span>
					))}
					{spec.stacked && inspectedItem.values.length > 1 ? (
						<span className="chart-inspect-total"> (Total: {formatMetric(inspectedTotal, spec.unit)})</span>
					) : null}
				</div>
			) : null}

			<svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label={spec.title}>
				<desc>
					{spec.title}.{" "}
					{spec.items
						.map(
							(item) =>
								`${item.label}: ${item.values.map((v) => `${v.name} ${formatMetric(v.value, spec.unit)}`).join(", ")}`,
						)
						.join("; ")}
				</desc>

				{ticks.map((t) => {
					const val = minVal + valRange * t;
					const y = mapY(val);
					return (
						<g key={t}>
							<line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="chart-grid" />
							<text x={pad.left - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
								{formatAxis(val, spec.unit)}
							</text>
						</g>
					);
				})}

				{minVal < 0 ? (
					<line x1={pad.left} x2={width - pad.right} y1={zeroY} y2={zeroY} className="chart-zero-line" />
				) : null}

				{spec.items.map((item, idx) => {
					const groupCenter = pad.left + slotW * (idx + 0.5);
					const totalH = (v: number) => (Math.max(0, v) / valRange) * innerH;
					const lines = wrapLabelLines(item.label, groupCount >= 4 ? 13 : 16);
					const isDimmed = activeIdx !== null && activeIdx !== idx;
					const subCount = Math.max(1, item.values.length);
					const barW = spec.stacked
						? Math.min(64, slotW * 0.56)
						: Math.min(66, (slotW * 0.66) / subCount);
					const totalGroupW = barW * subCount + (subCount - 1) * 6;
					let runningY = zeroY;
					const totalVal = item.values.reduce((acc, v) => acc + Math.max(0, v.value), 0);

					return (
						<g
							key={item.label}
							className={`chart-bar-group${isDimmed ? " is-dimmed" : ""}`}
							tabIndex={0}
							onMouseEnter={() => setActiveIdx(idx)}
							onMouseLeave={() => setActiveIdx(null)}
							onFocus={() => setActiveIdx(idx)}
							onBlur={() => setActiveIdx(null)}
							onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
						>
							<rect
								x={pad.left + slotW * idx}
								y={pad.top}
								width={slotW}
								height={innerH}
								fill="transparent"
							/>
							{spec.stacked ? (
								<>
									{item.values.map((seg, sIdx) => {
										const h = totalH(seg.value);
										runningY -= h;
										const fill = seg.color ?? PALETTE[sIdx % PALETTE.length] ?? "#0f766e";
										return (
											<rect
												key={seg.name}
												className="chart-bar-rect"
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
								</>
							) : (
								item.values.map((bar, bIdx) => {
									const isNeg = bar.value < 0;
									const barY = isNeg ? zeroY : mapY(bar.value);
									const h = Math.max(0, isNeg ? mapY(bar.value) - zeroY : zeroY - barY);
									const x = groupCenter - totalGroupW / 2 + bIdx * (barW + 6);
									const fill = bar.color ?? PALETTE[bIdx % PALETTE.length] ?? "#0f766e";
									const labelY = isNeg ? barY + h + 13 : Math.max(14, barY - 6);
									return (
										<g key={bar.name}>
											<rect
												className="chart-bar-rect"
												x={x}
												y={barY}
												width={barW}
												height={h}
												rx={5}
												fill={fill}
											/>
											<text x={x + barW / 2} y={labelY} textAnchor="middle" className="chart-val-text">
												{formatMetric(bar.value, spec.unit)}
											</text>
										</g>
									);
								})
							)}
							<text x={groupCenter} y={height - 34} textAnchor="middle" className="chart-x-text">
								{lines.map((line, lIdx) => (
									<tspan key={`${item.label}-l-${lIdx}`} x={groupCenter} dy={lIdx === 0 ? 0 : 13}>
										{line}
									</tspan>
								))}
							</text>
						</g>
					);
				})}
			</svg>

			<table className="sr-only">
				<caption>{spec.title}</caption>
				<thead>
					<tr>
						<th scope="col">Category</th>
						<th scope="col">Values</th>
					</tr>
				</thead>
				<tbody>
					{spec.items.map((item) => (
						<tr key={item.label}>
							<th scope="row">{item.label}</th>
							<td>{item.values.map((v) => `${v.name}: ${formatMetric(v.value, spec.unit)}`).join(", ")}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

function LineChart({ spec }: { spec: LineSpec }) {
	const width = 620;
	const height = 278;
	const pad = { top: 28, right: 24, bottom: 44, left: 64 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const areaGradId = useId();
	const allPoints = spec.series.flatMap((s) => s.points);
	const ys = allPoints.map((p) => p.y);
	const yMinRaw = ys.length > 0 ? Math.min(0, ...ys) : 0;
	const yMaxRaw = ys.length > 0 ? Math.max(1, ...ys) : 1;
	const yRange = Math.max(1, yMaxRaw * 1.15 - yMinRaw);

	const uniqueXs = Array.from(new Set(allPoints.map((p) => p.x))).sort((a, b) => a - b);
	const { xMin, xMax, xRange, activeX, svgScrubProps } = useChartScrub(uniqueXs, width, pad.left, innerW);

	const mapX = (x: number) => pad.left + ((x - xMin) / xRange) * innerW;
	const mapY = (y: number) => pad.top + innerH - ((y - yMinRaw) / yRange) * innerH;
	const formatLineVal = (y: number) => (spec.yFormat === "$" ? fmtUSD(y) : fmtPct(y / 100));

	const yTicks = [0, 0.25, 0.5, 0.75, 1];
	const xTicks = [xMin, Math.round((xMin + xMax) / 2), xMax];

	const primarySeries = spec.series[0];
	const secondSeries = spec.series[1];
	const primaryColor = primarySeries?.color ?? PALETTE[0] ?? "#0f766e";
	const baseZeroY = mapY(yMinRaw < 0 ? 0 : yMinRaw);
	const primaryAreaPts =
		!spec.highlightSpread && primarySeries && primarySeries.points.length > 0
			? [
					`${mapX(primarySeries.points[0]!.x).toFixed(1)},${baseZeroY.toFixed(1)}`,
					...primarySeries.points.map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`),
					`${mapX(primarySeries.points[primarySeries.points.length - 1]!.x).toFixed(1)},${baseZeroY.toFixed(1)}`,
				].join(" ")
			: "";

	let spreadPolyPts = "";
	if (spec.highlightSpread && primarySeries && secondSeries) {
		const s0Min = primarySeries.points[0]?.x ?? xMin;
		const s0Max = primarySeries.points[primarySeries.points.length - 1]?.x ?? xMax;
		const s1Min = secondSeries.points[0]?.x ?? xMin;
		const s1Max = secondSeries.points[secondSeries.points.length - 1]?.x ?? xMax;
		const sharedXs = uniqueXs.filter(
			(x) => x >= Math.max(s0Min, s1Min) && x <= Math.min(s0Max, s1Max),
		);
		if (sharedXs.length >= 2) {
			const top = sharedXs.map(
				(x) => `${mapX(x).toFixed(1)},${mapY(nearestPoint(primarySeries.points, x).y).toFixed(1)}`,
			);
			const bottom = [...sharedXs]
				.reverse()
				.map(
					(x) => `${mapX(x).toFixed(1)},${mapY(nearestPoint(secondSeries.points, x).y).toFixed(1)}`,
				);
			spreadPolyPts = [...top, ...bottom].join(" ");
		}
	}

	const spreadDelta =
		spec.highlightSpread && primarySeries && secondSeries
			? nearestPoint(primarySeries.points, activeX).y - nearestPoint(secondSeries.points, activeX).y
			: null;

	const valueSummary = `${formatXBadge(spec.xLabel, activeX)}: ${spec.series
		.map((s) => `${s.name} ${formatLineVal(nearestPoint(s.points, activeX).y)}`)
		.join(", ")}`;

	return (
		<figure className="chart-figure">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				<div className="chart-header-right">
					<span className="chart-x-badge tnum">{formatXBadge(spec.xLabel, activeX)}</span>
					{spreadDelta !== null ? (
						<span className="chart-spread-badge tnum">
							Gap: {spreadDelta >= 0 ? "+" : "-"}
							{formatLineVal(Math.abs(spreadDelta))}
						</span>
					) : null}
					<div className="chart-legend">
						{spec.series.map((s, idx) => {
							const color = s.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e";
							const nearest = nearestPoint(s.points, activeX);
							return (
								<span key={s.name} className="legend-chip">
									<span className="legend-dot" style={{ backgroundColor: color }} />
									<span>{s.name}:</span>
									<strong className="tnum">{formatLineVal(nearest.y)}</strong>
								</span>
							);
						})}
					</div>
				</div>
			</figcaption>
			<svg
				{...svgScrubProps}
				viewBox={`0 0 ${width} ${height}`}
				className="chart-svg chart-svg-scrub"
				role="img"
				tabIndex={0}
				aria-label={`${spec.title}. Use left or right arrow keys or drag to scrub values. ${valueSummary}`}
				aria-valuetext={valueSummary}
			>
				<desc>{valueSummary}</desc>
				<defs>
					<linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor={primaryColor} stopOpacity={0.2} />
						<stop offset="100%" stopColor={primaryColor} stopOpacity={0.01} />
					</linearGradient>
				</defs>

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

				{yMinRaw < 0 ? (
					<line x1={pad.left} x2={width - pad.right} y1={mapY(0)} y2={mapY(0)} className="chart-zero-line" />
				) : null}

				{xTicks.map((xVal, i) => (
					<text key={`${xVal}-${i}`} x={mapX(xVal)} y={height - 12} textAnchor="middle" className="chart-x-text">
						{formatXBadge(spec.xLabel, xVal)}
					</text>
				))}

				{spreadPolyPts ? <polygon points={spreadPolyPts} fill={primaryColor} opacity={0.14} /> : null}
				{primaryAreaPts ? <polygon points={primaryAreaPts} fill={`url(#${areaGradId})`} /> : null}

				<line x1={mapX(activeX)} x2={mapX(activeX)} y1={pad.top} y2={pad.top + innerH} className="chart-crosshair" />

				{spec.series.map((s, idx) => {
					const color = s.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e";
					const pts = s.points.map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`).join(" ");
					const nearest = nearestPoint(s.points, activeX);
					return (
						<g key={s.name}>
							<polyline fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={pts} />
							<circle cx={mapX(nearest.x)} cy={mapY(nearest.y)} r={5} fill={color} className="chart-dot-ring" strokeWidth={2} />
						</g>
					);
				})}

				{(spec.annotations ?? []).map((ann) => {
					const ax = mapX(ann.x);
					const ay = mapY(ann.y);
					const aColor = ann.color ?? "#0f766e";
					const pillW = Math.min(200, Math.max(76, ann.label.length * 6.4 + 18));
					const pillH = 22;
					const pillX = clamp(ax - pillW / 2, pad.left + 2, width - pad.right - pillW - 2);
					const pillY = ay - pillH - 10 >= 4 ? ay - pillH - 10 : ay + 10;
					return (
						<g key={`${ann.x}-${ann.label}`} className="chart-annotation">
							<circle cx={ax} cy={ay} r={8} fill="none" stroke={aColor} strokeWidth={2} opacity={0.35} />
							<circle cx={ax} cy={ay} r={4.5} fill={aColor} className="chart-dot-ring" strokeWidth={2} />
							<rect x={pillX} y={pillY} width={pillW} height={pillH} rx={6} fill={aColor} />
							<text x={pillX + pillW / 2} y={pillY + 14.5} textAnchor="middle" className="chart-ann-text">
								{ann.label}
							</text>
						</g>
					);
				})}
			</svg>

			<table className="sr-only">
				<caption>{spec.title}</caption>
				<thead>
					<tr>
						<th scope="col">Series</th>
						<th scope="col">Start</th>
						<th scope="col">End</th>
					</tr>
				</thead>
				<tbody>
					{spec.series.map((s) => {
						const first = s.points[0];
						const last = s.points[s.points.length - 1];
						return (
							<tr key={s.name}>
								<th scope="row">{s.name}</th>
								<td>{first ? formatLineVal(first.y) : "-"}</td>
								<td>{last ? formatLineVal(last.y) : "-"}</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</figure>
	);
}

function BreakdownChart({ spec }: { spec: BreakdownSpec }) {
	const [activeIdx, setActiveIdx] = useState<number | null>(null);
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

	const activeSegment = activeIdx !== null ? segments[activeIdx] : undefined;

	return (
		<figure className="chart-figure">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
			</figcaption>
			<div className="breakdown-layout">
				<svg viewBox={`0 0 ${size} ${size}`} className="donut-svg" role="img" aria-label={spec.title}>
					<desc>
						{spec.title}.{" "}
						{segments
							.map(
								(s) =>
									`${s.label}: ${spec.unit === "$" ? fmtUSD(s.safeVal) : `${s.pct.toFixed(0)}%`} (${s.pct.toFixed(0)}%)`,
							)
							.join("; ")}
					</desc>
					<circle cx={cx} cy={cy} r={r} fill="none" className="donut-track" strokeWidth={24} />
					{segments.map((seg, idx) => {
						const isActive = activeIdx === idx;
						const isDimmed = activeIdx !== null && !isActive;
						return (
							<circle
								key={seg.label}
								cx={cx}
								cy={cy}
								r={r}
								fill="none"
								className="donut-slice"
								stroke={seg.color}
								strokeWidth={isActive ? 28 : 24}
								opacity={isDimmed ? 0.48 : 1}
								strokeDasharray={`${seg.dash} ${circumference}`}
								strokeDashoffset={seg.offset}
								transform={`rotate(-90 ${cx} ${cy})`}
								onMouseEnter={() => setActiveIdx(idx)}
								onMouseLeave={() => setActiveIdx(null)}
								onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
							/>
						);
					})}
					{activeSegment ? (
						<>
							<text x={cx} y={cy - 1} textAnchor="middle" className="donut-center-label tnum">
								{spec.unit === "$" ? fmtCompact(activeSegment.safeVal) : `${activeSegment.pct.toFixed(0)}%`}
							</text>
							<text x={cx} y={cy + 16} textAnchor="middle" className="donut-center-sub tnum">
								{activeSegment.pct.toFixed(0)}%
							</text>
						</>
					) : spec.totalLabel ? (
						<text x={cx} y={cy + 5} textAnchor="middle" className="donut-center-label tnum">
							{spec.totalLabel}
						</text>
					) : null}
				</svg>

				<ul className="breakdown-list">
					{segments.map((seg, idx) => (
						<li
							key={seg.label}
							className={`breakdown-row${activeIdx === idx ? " is-active" : ""}`}
							tabIndex={0}
							onMouseEnter={() => setActiveIdx(idx)}
							onMouseLeave={() => setActiveIdx(null)}
							onFocus={() => setActiveIdx(idx)}
							onBlur={() => setActiveIdx(null)}
							onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
						>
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

function WaterfallChart({ spec }: { spec: WaterfallSpec }) {
	const width = 620;
	const height = 286;
	const pad = { top: 24, right: 18, bottom: 58, left: 62 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const [activeIdx, setActiveIdx] = useState<number | null>(null);

	let running = 0;
	const boxes = spec.steps.map((step) => {
		if (step.isTotal) {
			running = step.value;
			return {
				...step,
				start: 0,
				end: step.value,
				runningAfter: running,
				color: step.color ?? "#0f766e",
			};
		}
		const start = running;
		const end = running + step.value;
		running = end;
		return {
			...step,
			start,
			end,
			runningAfter: running,
			color: step.color ?? (step.value >= 0 ? "#10b981" : "#d97706"),
		};
	});

	const allVals = boxes.flatMap((b) => [b.start, b.end, 0]);
	const rawMin = Math.min(...allVals);
	const rawMax = Math.max(1, ...allVals);
	const minVal = rawMin < 0 ? rawMin * 1.2 : 0;
	const maxVal = rawMax > 0 ? rawMax * 1.15 : 0;
	const range = Math.max(1, maxVal - minVal);
	const mapY = (v: number) => pad.top + ((maxVal - v) / range) * innerH;
	const zeroY = mapY(0);

	const stepCount = Math.max(1, boxes.length);
	const slotW = innerW / stepCount;
	const barW = Math.min(54, slotW * 0.62);
	const ticks = [0, 0.25, 0.5, 0.75, 1];
	const inspected = boxes[activeIdx !== null && activeIdx < boxes.length ? activeIdx : 0];

	return (
		<figure className="chart-figure">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
			</figcaption>

			{inspected ? (
				<div className="chart-inspect-bar tnum" aria-live="polite">
					<strong>{inspected.label}:</strong>{" "}
					{inspected.isTotal
						? fmtUSD(inspected.value)
						: `${inspected.value >= 0 ? "+" : "-"}${fmtUSD(Math.abs(inspected.value))}`}
					{!inspected.isTotal ? (
						<span className="chart-inspect-total"> (Running: {fmtUSD(inspected.runningAfter)})</span>
					) : null}
				</div>
			) : null}

			<svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label={spec.title}>
				<desc>
					{spec.title}.{" "}
					{boxes.map((b) => `${b.label}: ${fmtUSD(b.value)}`).join("; ")}
				</desc>

				{ticks.map((t) => {
					const val = minVal + range * t;
					const y = mapY(val);
					return (
						<g key={t}>
							<line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="chart-grid" />
							<text x={pad.left - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
								{fmtCompact(val)}
							</text>
						</g>
					);
				})}

				{minVal < 0 ? (
					<line x1={pad.left} x2={width - pad.right} y1={zeroY} y2={zeroY} className="chart-zero-line" />
				) : null}

				{boxes.map((box, idx) => {
					const cx = pad.left + slotW * (idx + 0.5);
					const topY = mapY(Math.max(box.start, box.end));
					const botY = mapY(Math.min(box.start, box.end));
					const h = Math.max(2, botY - topY);
					const isDimmed = activeIdx !== null && activeIdx !== idx;
					const lines = wrapLabelLines(box.label, stepCount >= 5 ? 11 : 14);
					const next = boxes[idx + 1];
					const endY = mapY(box.end);
					const valStr = box.isTotal
						? fmtCompact(box.value)
						: `${box.value >= 0 ? "+" : "-"}${fmtCompact(Math.abs(box.value))}`;
					const labelY = box.end < box.start && box.end < 0 ? botY + 13 : Math.max(14, topY - 6);

					return (
						<g
							key={`${box.label}-${idx}`}
							className={`chart-bar-group${isDimmed ? " is-dimmed" : ""}`}
							tabIndex={0}
							onMouseEnter={() => setActiveIdx(idx)}
							onMouseLeave={() => setActiveIdx(null)}
							onFocus={() => setActiveIdx(idx)}
							onBlur={() => setActiveIdx(null)}
							onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
						>
							<rect x={pad.left + slotW * idx} y={pad.top} width={slotW} height={innerH} fill="transparent" />
							{next ? (
								<line
									x1={cx + barW / 2}
									x2={pad.left + slotW * (idx + 1.5) - barW / 2}
									y1={endY}
									y2={endY}
									className="chart-waterfall-link"
								/>
							) : null}
							<rect
								className="chart-bar-rect"
								x={cx - barW / 2}
								y={topY}
								width={barW}
								height={h}
								rx={4}
								fill={box.color}
							/>
							<text x={cx} y={labelY} textAnchor="middle" className="chart-val-text">
								{valStr}
							</text>
							<text x={cx} y={height - 34} textAnchor="middle" className="chart-x-text">
								{lines.map((line, lIdx) => (
									<tspan key={`${box.label}-l-${lIdx}`} x={cx} dy={lIdx === 0 ? 0 : 13}>
										{line}
									</tspan>
								))}
							</text>
						</g>
					);
				})}
			</svg>

			<table className="sr-only">
				<caption>{spec.title}</caption>
				<thead>
					<tr>
						<th scope="col">Step</th>
						<th scope="col">Amount</th>
						<th scope="col">Running Total</th>
					</tr>
				</thead>
				<tbody>
					{boxes.map((b) => (
						<tr key={b.label}>
							<th scope="row">{b.label}</th>
							<td>{fmtUSD(b.value)}</td>
							<td>{fmtUSD(b.runningAfter)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

function GaugeChart({ spec }: { spec: GaugeSpec }) {
	const width = 520;
	const height = 228;
	const cx = width / 2;
	const cy = 184;
	const r = 132;
	const span = Math.max(1e-6, spec.max - spec.min);
	const toFraction = (v: number) => clamp((v - spec.min) / span, 0, 1);
	const polar = (t: number, rad = r) => ({
		x: cx + rad * Math.cos(Math.PI * (1 - t)),
		y: cy - rad * Math.sin(Math.PI * (1 - t)),
	});

	let prevT = 0;
	const arcs = spec.zones.map((zone) => {
		const nextT = Math.max(prevT, toFraction(zone.upTo));
		const start = polar(prevT);
		const end = polar(nextT);
		prevT = nextT;
		return {
			...zone,
			d: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${r} ${r} 0 0 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
		};
	});

	const valT = toFraction(spec.value);
	const dot = polar(valT, r);
	const tickInner = polar(valT, r - 18);
	const tickOuter = polar(valT, r + 10);
	const activeZone =
		spec.zones.find((z) => spec.value <= z.upTo) ?? spec.zones[spec.zones.length - 1];
	const markerColor = activeZone?.color ?? "#0f766e";

	return (
		<figure className="chart-figure">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				<div className="chart-legend" aria-hidden="true">
					{spec.zones.map((z) => (
						<span key={z.label} className="legend-chip">
							<span className="legend-dot" style={{ backgroundColor: z.color }} />
							{z.label}
						</span>
					))}
				</div>
			</figcaption>

			<svg viewBox={`0 0 ${width} ${height}`} className="chart-svg gauge-svg" role="img" aria-label={`${spec.title}: ${spec.valueLabel}`}>
				<desc>
					{spec.title}. Current value: {spec.valueLabel}
					{spec.subLabel ? ` (${spec.subLabel})` : ""}. Range {spec.min} to {spec.max}.
				</desc>

				{arcs.map((arc) => (
					<path
						key={arc.label}
						d={arc.d}
						fill="none"
						stroke={arc.color}
						strokeWidth={22}
						strokeLinecap="butt"
						opacity={0.86}
					/>
				))}

				<line
					x1={tickInner.x}
					y1={tickInner.y}
					x2={tickOuter.x}
					y2={tickOuter.y}
					stroke={markerColor}
					strokeWidth={4}
					strokeLinecap="round"
				/>
				<circle cx={dot.x} cy={dot.y} r={8} fill={markerColor} className="chart-dot-ring" strokeWidth={3} />

				<text x={cx} y={cy - 34} textAnchor="middle" className="gauge-value-text tnum">
					{spec.valueLabel}
				</text>
				{spec.subLabel ? (
					<text x={cx} y={cy - 12} textAnchor="middle" className="gauge-sub-text">
						{spec.subLabel}
					</text>
				) : null}

				<text x={cx - r} y={cy + 22} textAnchor="middle" className="chart-axis-text tnum">
					{spec.min}
				</text>
				<text x={cx + r} y={cy + 22} textAnchor="middle" className="chart-axis-text tnum">
					{spec.max}
				</text>
			</svg>
		</figure>
	);
}

function StackedAreaChart({ spec }: { spec: AreaSpec }) {
	const width = 620;
	const height = 278;
	const pad = { top: 28, right: 24, bottom: 44, left: 64 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const uniqueXs = Array.from(
		new Set(spec.series.flatMap((s) => s.points.map((p) => p.x))),
	).sort((a, b) => a - b);
	const { xMin, xMax, xRange, activeX, svgScrubProps } = useChartScrub(uniqueXs, width, pad.left, innerW);

	const layers: {
		name: string;
		color: string;
		pts: { x: number; baseY: number; topY: number; val: number }[];
	}[] = [];

	const runningTotals = new Array<number>(uniqueXs.length).fill(0);
	spec.series.forEach((s, sIdx) => {
		const color = s.color ?? PALETTE[sIdx % PALETTE.length] ?? "#0f766e";
		const pts = uniqueXs.map((x, xIdx) => {
			const val = Math.max(0, nearestPoint(s.points, x).y);
			const baseY = runningTotals[xIdx] ?? 0;
			const topY = baseY + val;
			runningTotals[xIdx] = topY;
			return { x, baseY, topY, val };
		});
		layers.push({ name: s.name, color, pts });
	});

	const yMaxRaw = Math.max(1, ...runningTotals);
	const yMax = yMaxRaw * 1.15;
	const mapX = (x: number) => pad.left + ((x - xMin) / xRange) * innerW;
	const mapY = (y: number) => pad.top + innerH - (y / yMax) * innerH;
	const yTicks = [0, 0.25, 0.5, 0.75, 1];
	const xTicks = [xMin, Math.round((xMin + xMax) / 2), xMax];

	const activeIdxInUnique = Math.max(0, uniqueXs.indexOf(activeX));
	const activeTotal = runningTotals[activeIdxInUnique] ?? 0;
	const valueSummary = `${formatXBadge(spec.xLabel, activeX)}: Total ${fmtUSD(activeTotal)}, ${layers
		.map((l) => `${l.name} ${fmtUSD(l.pts[activeIdxInUnique]?.val ?? 0)}`)
		.join(", ")}`;

	return (
		<figure className="chart-figure">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				<div className="chart-header-right">
					<span className="chart-x-badge tnum">
						{formatXBadge(spec.xLabel, activeX)} · {fmtUSD(activeTotal)}
					</span>
					<div className="chart-legend">
						{layers.map((l) => (
							<span key={l.name} className="legend-chip">
								<span className="legend-dot" style={{ backgroundColor: l.color }} />
								<span>{l.name}:</span>
								<strong className="tnum">{fmtUSD(l.pts[activeIdxInUnique]?.val ?? 0)}</strong>
							</span>
						))}
					</div>
				</div>
			</figcaption>

			<svg
				{...svgScrubProps}
				viewBox={`0 0 ${width} ${height}`}
				className="chart-svg chart-svg-scrub"
				role="img"
				tabIndex={0}
				aria-label={`${spec.title}. Use left or right arrow keys or drag to scrub values. ${valueSummary}`}
				aria-valuetext={valueSummary}
			>
				<desc>{valueSummary}</desc>

				{yTicks.map((t) => {
					const val = yMax * t;
					const y = mapY(val);
					return (
						<g key={t}>
							<line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="chart-grid" />
							<text x={pad.left - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
								{fmtCompact(val)}
							</text>
						</g>
					);
				})}

				{xTicks.map((xVal, i) => (
					<text key={`${xVal}-${i}`} x={mapX(xVal)} y={height - 12} textAnchor="middle" className="chart-x-text">
						{formatXBadge(spec.xLabel, xVal)}
					</text>
				))}

				{layers.map((layer) => {
					const topPts = layer.pts.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.topY).toFixed(1)}`);
					const basePts = [...layer.pts]
						.reverse()
						.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.baseY).toFixed(1)}`);
					const poly = [...topPts, ...basePts].join(" ");
					const activePt = layer.pts[activeIdxInUnique];
					return (
						<g key={layer.name}>
							<polygon points={poly} fill={layer.color} fillOpacity={0.28} />
							<polyline fill="none" stroke={layer.color} strokeWidth={2.5} points={topPts.join(" ")} />
							{activePt ? (
								<circle cx={mapX(activePt.x)} cy={mapY(activePt.topY)} r={4.5} fill={layer.color} className="chart-dot-ring" strokeWidth={2} />
							) : null}
						</g>
					);
				})}

				<line x1={mapX(activeX)} x2={mapX(activeX)} y1={pad.top} y2={pad.top + innerH} className="chart-crosshair" />
			</svg>

			<table className="sr-only">
				<caption>{spec.title}</caption>
				<thead>
					<tr>
						<th scope="col">Series</th>
						<th scope="col">Start</th>
						<th scope="col">End</th>
					</tr>
				</thead>
				<tbody>
					{layers.map((l) => (
						<tr key={l.name}>
							<th scope="row">{l.name}</th>
							<td>{fmtUSD(l.pts[0]?.val ?? 0)}</td>
							<td>{fmtUSD(l.pts[l.pts.length - 1]?.val ?? 0)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

function TaxBucketsChart({ spec }: { spec: BucketsSpec }) {
	const width = 620;
	const height = 278;
	const pad = { top: 28, right: 18, bottom: 52, left: 18 };
	const innerW = width - pad.left - pad.right;
	const bucketH = height - pad.top - pad.bottom;

	const [activeIdx, setActiveIdx] = useState<number | null>(null);
	const count = Math.max(1, spec.buckets.length);
	const slotW = innerW / count;
	const boxW = Math.min(82, slotW * 0.72);
	const inspectedIdx = activeIdx !== null && activeIdx < spec.buckets.length ? activeIdx : 0;
	const inspected = spec.buckets[inspectedIdx];

	return (
		<figure className="chart-figure">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				<span className="chart-x-badge tnum">
					Taxable: {fmtUSD(spec.taxableIncome)} · Marginal {fmtPct(spec.marginalRate, 0)}
				</span>
			</figcaption>

			{inspected ? (
				<div className="chart-inspect-bar tnum" aria-live="polite">
					<strong>{inspected.label} Bucket:</strong>{" "}
					{fmtUSD(inspected.filled)} filled
					{inspected.capacity !== null ? ` of ${fmtUSD(inspected.capacity)} capacity` : " (no cap)"}
					{" -> "}
					<strong>{fmtUSD(inspected.tax)} tax</strong>
				</div>
			) : null}

			<svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label={spec.title}>
				<desc>
					{spec.title}.{" "}
					{spec.buckets
						.map((b) => `${b.label}: ${fmtUSD(b.filled)} taxed for ${fmtUSD(b.tax)}`)
						.join("; ")}
				</desc>

				{spec.buckets.map((bucket, idx) => {
					const cx = pad.left + slotW * (idx + 0.5);
					const x = cx - boxW / 2;
					const hasCap = bucket.capacity !== null && Number.isFinite(bucket.capacity);
					const fillRatio =
						hasCap && bucket.capacity! > 0
							? clamp(bucket.filled / bucket.capacity!, 0, 1)
							: bucket.filled > 0
								? clamp(bucket.filled / 120_000, 0.2, 0.92)
								: 0;
					const fillH = fillRatio * bucketH;
					const isMarginal = bucket.rate === spec.marginalRate && bucket.filled > 0;
					const isDimmed = activeIdx !== null && activeIdx !== idx;
					const color = isMarginal ? "#0f766e" : bucket.filled > 0 ? "#10b981" : "#64748b";

					return (
						<g
							key={bucket.label}
							className={`chart-bar-group${isDimmed ? " is-dimmed" : ""}`}
							tabIndex={0}
							onMouseEnter={() => setActiveIdx(idx)}
							onMouseLeave={() => setActiveIdx(null)}
							onFocus={() => setActiveIdx(idx)}
							onBlur={() => setActiveIdx(null)}
							onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
						>
							<rect x={x} y={pad.top} width={boxW} height={bucketH} rx={8} className="bucket-shell" />
							{fillH > 0 ? (
								<rect
									x={x + 2}
									y={pad.top + bucketH - fillH}
									width={boxW - 4}
									height={Math.max(4, fillH)}
									rx={6}
									fill={color}
									className="chart-bar-rect"
								/>
							) : null}
							<text x={cx} y={18} textAnchor="middle" className="chart-val-text tnum">
								{bucket.tax > 0 ? fmtUSD(bucket.tax) : "$0"}
							</text>
							<text x={cx} y={height - 30} textAnchor="middle" className="chart-val-text tnum">
								{bucket.label}
							</text>
							<text x={cx} y={height - 14} textAnchor="middle" className="chart-axis-text tnum">
								{hasCap ? fmtCompact(bucket.capacity!) : "Top"}
							</text>
						</g>
					);
				})}
			</svg>

			<table className="sr-only">
				<caption>{spec.title}</caption>
				<thead>
					<tr>
						<th scope="col">Bracket</th>
						<th scope="col">Income in Bucket</th>
						<th scope="col">Tax</th>
					</tr>
				</thead>
				<tbody>
					{spec.buckets.map((b) => (
						<tr key={b.label}>
							<th scope="row">{b.label}</th>
							<td>{fmtUSD(b.filled)}</td>
							<td>{fmtUSD(b.tax)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

export function ChartRenderer({ spec }: { spec: ScenarioChartSpec }) {
	if (spec.kind === "bar") return <BarChart spec={spec} />;
	if (spec.kind === "line") return <LineChart spec={spec} />;
	if (spec.kind === "waterfall") return <WaterfallChart spec={spec} />;
	if (spec.kind === "gauge") return <GaugeChart spec={spec} />;
	if (spec.kind === "area") return <StackedAreaChart spec={spec} />;
	if (spec.kind === "buckets") return <TaxBucketsChart spec={spec} />;
	return <BreakdownChart spec={spec} />;
}
