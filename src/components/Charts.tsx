import { useId, useRef, useState } from "react";
import type { ScenarioChartSpec } from "../data/types.ts";
import { clamp, fmtCompact, fmtPct, fmtUSD } from "../finance/math.ts";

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

type BarSpec = Extract<ScenarioChartSpec, { kind: "bar" }>;
type LineSpec = Extract<ScenarioChartSpec, { kind: "line" }>;
type BreakdownSpec = Extract<ScenarioChartSpec, { kind: "breakdown" }>;

export function BarChart({ spec }: { spec: BarSpec }) {
	const width = 620;
	const height = 282;
	const pad = { top: 22, right: 20, bottom: 58, left: 62 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const [activeIdx, setActiveIdx] = useState<number | null>(null);

	const groupTotals = spec.items.map((item) =>
		spec.stacked
			? item.values.reduce((sum, v) => sum + Math.max(0, v.value), 0)
			: Math.max(0, ...item.values.map((v) => v.value)),
	);
	const rawMax = Math.max(1, ...groupTotals);
	const maxVal = rawMax * 1.14;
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
		? inspectedItem.values.reduce((sum, v) => sum + Math.max(0, v.value), 0)
		: 0;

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
					const lines = wrapLabelLines(item.label, groupCount >= 4 ? 13 : 16);
					const isDimmed = activeIdx !== null && activeIdx !== idx;

					if (spec.stacked) {
						const barW = Math.min(64, slotW * 0.56);
						let runningY = pad.top + innerH;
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
								<text x={groupCenter} y={height - 34} textAnchor="middle" className="chart-x-text">
									{lines.map((line, lIdx) => (
										<tspan key={`${item.label}-l-${lIdx}`} x={groupCenter} dy={lIdx === 0 ? 0 : 13}>
											{line}
										</tspan>
									))}
								</text>
							</g>
						);
					}

					const subCount = Math.max(1, item.values.length);
					const barW = Math.min(66, (slotW * 0.66) / subCount);
					const totalGroupW = barW * subCount + (subCount - 1) * 6;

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
							{item.values.map((bar, bIdx) => {
								const h = totalH(bar.value);
								const x = groupCenter - totalGroupW / 2 + bIdx * (barW + 6);
								const y = pad.top + innerH - h;
								const fill = bar.color ?? PALETTE[bIdx % PALETTE.length] ?? "#0f766e";
								return (
									<g key={bar.name}>
										<rect
											className="chart-bar-rect"
											x={x}
											y={y}
											width={barW}
											height={Math.max(0, h)}
											rx={6}
											fill={fill}
										/>
										<text x={x + barW / 2} y={Math.max(14, y - 6)} textAnchor="middle" className="chart-val-text">
											{formatMetric(bar.value, spec.unit)}
										</text>
									</g>
								);
							})}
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

export function LineChart({ spec }: { spec: LineSpec }) {
	const width = 620;
	const height = 278;
	const pad = { top: 28, right: 24, bottom: 44, left: 64 };
	const innerW = width - pad.left - pad.right;
	const innerH = height - pad.top - pad.bottom;

	const areaGradId = useId();
	const svgRef = useRef<SVGSVGElement>(null);
	const [hoverIdx, setHoverIdx] = useState<number | null>(null);
	const [dragging, setDragging] = useState(false);

	const allPoints = spec.series.flatMap((s) => s.points);
	const xMin = Math.min(...allPoints.map((p) => p.x));
	const xMax = Math.max(...allPoints.map((p) => p.x));
	const yMinRaw = Math.min(0, ...allPoints.map((p) => p.y));
	const yMaxRaw = Math.max(1, ...allPoints.map((p) => p.y));
	const yRange = Math.max(1, yMaxRaw * 1.15 - yMinRaw);
	const xRange = Math.max(1, xMax - xMin);

	const mapX = (x: number) => pad.left + ((x - xMin) / xRange) * innerW;
	const mapY = (y: number) => pad.top + innerH - ((y - yMinRaw) / yRange) * innerH;

	const uniqueXs = Array.from(new Set(allPoints.map((p) => p.x))).sort((a, b) => a - b);
	const activeIdx = hoverIdx !== null && hoverIdx < uniqueXs.length ? hoverIdx : Math.max(0, uniqueXs.length - 1);
	const activeX = uniqueXs[activeIdx] ?? xMax;

	const nearestForSeries = (points: { x: number; y: number }[]) =>
		points.reduce(
			(best, pt) => (Math.abs(pt.x - activeX) < Math.abs(best.x - activeX) ? pt : best),
			points[0] ?? { x: activeX, y: 0 },
		);

	const formatLineVal = (y: number) => (spec.yFormat === "$" ? fmtUSD(y) : fmtPct(y / 100));

	const updateScrubFromClientX = (clientX: number) => {
		const svg = svgRef.current;
		if (!svg || uniqueXs.length === 0) return;
		const rect = svg.getBoundingClientRect();
		if (rect.width <= 0) return;
		const svgX = clamp(((clientX - rect.left) / rect.width) * width, pad.left, width - pad.right);
		const dataX = xMin + ((svgX - pad.left) / innerW) * xRange;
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

	const yTicks = [0, 0.25, 0.5, 0.75, 1];
	const xTicks = [xMin, Math.round((xMin + xMax) / 2), xMax];

	const primarySeries = spec.series[0];
	const primaryColor = primarySeries?.color ?? PALETTE[0] ?? "#0f766e";
	const baseZeroY = mapY(yMinRaw < 0 ? 0 : yMinRaw);
	const primaryAreaPts =
		primarySeries && primarySeries.points.length > 0
			? [
					`${mapX(primarySeries.points[0]!.x).toFixed(1)},${baseZeroY.toFixed(1)}`,
					...primarySeries.points.map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`),
					`${mapX(primarySeries.points[primarySeries.points.length - 1]!.x).toFixed(1)},${baseZeroY.toFixed(1)}`,
				].join(" ")
			: "";

	const valueSummary = `${formatXBadge(spec.xLabel, activeX)}: ${spec.series
		.map((s) => `${s.name} ${formatLineVal(nearestForSeries(s.points).y)}`)
		.join(", ")}`;

	return (
		<figure className="chart-card">
			<figcaption className="chart-header">
				<div>
					<h4 className="chart-title">{spec.title}</h4>
					{spec.subtitle ? <p className="chart-subtitle">{spec.subtitle}</p> : null}
				</div>
				<div className="chart-header-right">
					<span className="chart-x-badge tnum">{formatXBadge(spec.xLabel, activeX)}</span>
					<div className="chart-legend">
						{spec.series.map((s, idx) => {
							const color = s.color ?? PALETTE[idx % PALETTE.length] ?? "#0f766e";
							const nearest = nearestForSeries(s.points);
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
				ref={svgRef}
				viewBox={`0 0 ${width} ${height}`}
				className="chart-svg chart-svg-scrub"
				role="img"
				tabIndex={0}
				aria-label={`${spec.title}. Use left or right arrow keys or drag to scrub values. ${valueSummary}`}
				aria-valuetext={valueSummary}
				onKeyDown={handleKeyDown}
				onPointerDown={(e) => {
					setDragging(true);
					e.currentTarget.setPointerCapture?.(e.pointerId);
					updateScrubFromClientX(e.clientX);
				}}
				onPointerMove={(e) => {
					if (dragging || e.pointerType === "mouse") {
						updateScrubFromClientX(e.clientX);
					}
				}}
				onPointerUp={() => setDragging(false)}
				onPointerCancel={() => setDragging(false)}
				onPointerLeave={() => {
					if (!dragging) setHoverIdx(null);
				}}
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
					<line
						x1={pad.left}
						x2={width - pad.right}
						y1={mapY(0)}
						y2={mapY(0)}
						className="chart-zero-line"
					/>
				) : null}

				{xTicks.map((xVal, i) => (
					<text key={`${xVal}-${i}`} x={mapX(xVal)} y={height - 12} textAnchor="middle" className="chart-x-text">
						{formatXBadge(spec.xLabel, xVal)}
					</text>
				))}

				{primaryAreaPts ? <polygon points={primaryAreaPts} fill={`url(#${areaGradId})`} /> : null}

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
					const nearest = nearestForSeries(s.points);
					return (
						<g key={s.name}>
							<polyline fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={pts} />
							<circle
								cx={mapX(nearest.x)}
								cy={mapY(nearest.y)}
								r={5}
								fill={color}
								className="chart-dot-ring"
								strokeWidth={2}
							/>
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

export function BreakdownChart({ spec }: { spec: BreakdownSpec }) {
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
		<figure className="chart-card">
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

export function ChartRenderer({ spec }: { spec: ScenarioChartSpec }) {
	if (spec.kind === "bar") return <BarChart spec={spec} />;
	if (spec.kind === "line") return <LineChart spec={spec} />;
	return <BreakdownChart spec={spec} />;
}
