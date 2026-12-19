import { expect } from "bun:test";
import type { ScenarioChartSpec } from "./types.ts";

export const BAD_SIGN_RE = /-\$0\b|--\$|\+-\$/;

export function assertFiniteChart(chart: ScenarioChartSpec) {
	if (chart.kind === "bar") {
		expect(chart.items.length).toBeGreaterThan(0);
		for (const item of chart.items) {
			for (const val of item.values) {
				expect(Number.isFinite(val.value)).toBe(true);
			}
		}
	} else if (chart.kind === "line") {
		expect(chart.series.length).toBeGreaterThan(0);
		for (const s of chart.series) {
			expect(s.points.length).toBeGreaterThan(0);
			for (const pt of s.points) {
				expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true);
			}
		}
		for (const ann of chart.annotations ?? []) {
			expect(Number.isFinite(ann.x) && Number.isFinite(ann.y)).toBe(true);
			expect(ann.label.length).toBeGreaterThan(0);
		}
	} else if (chart.kind === "area") {
		expect(chart.series.length).toBeGreaterThan(0);
		for (const s of chart.series) {
			expect(s.points.length).toBeGreaterThan(0);
			for (const pt of s.points) {
				expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true);
			}
		}
	} else if (chart.kind === "waterfall") {
		expect(chart.steps.length).toBeGreaterThan(0);
		for (const step of chart.steps) {
			expect(step.label.length).toBeGreaterThan(0);
			expect(Number.isFinite(step.value)).toBe(true);
		}
	} else if (chart.kind === "gauge") {
		expect(
			Number.isFinite(chart.value) &&
				Number.isFinite(chart.min) &&
				Number.isFinite(chart.max),
		).toBe(true);
		expect(chart.max).toBeGreaterThan(chart.min);
		expect(chart.zones.length).toBeGreaterThan(0);
	} else if (chart.kind === "buckets") {
		expect(
			Number.isFinite(chart.taxableIncome) &&
				Number.isFinite(chart.marginalRate),
		).toBe(true);
		expect(chart.buckets.length).toBeGreaterThan(0);
		for (const b of chart.buckets) {
			expect(Number.isFinite(b.filled) && Number.isFinite(b.tax)).toBe(true);
		}
	} else {
		expect(chart.items.length).toBeGreaterThan(0);
		for (const item of chart.items) {
			expect(Number.isFinite(item.value)).toBe(true);
		}
	}
}
