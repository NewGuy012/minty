import { describe, expect, test } from "bun:test";
import { parseRichText } from "../components/RichText.tsx";
import { parsePreferencesJson } from "./preferences.ts";
import { parseProgressJson } from "./progress.ts";

describe("progress persistence parser", () => {
	test("handles null, malformed JSON, and non-object payloads safely", () => {
		expect(parseProgressJson(null)).toEqual({ completedSlugs: [], lastSlug: null });
		expect(parseProgressJson("{bad-json")).toEqual({ completedSlugs: [], lastSlug: null });
		expect(parseProgressJson("[]")).toEqual({ completedSlugs: [], lastSlug: null });
		expect(parseProgressJson('"hello"')).toEqual({ completedSlugs: [], lastSlug: null });
		expect(parseProgressJson("123")).toEqual({ completedSlugs: [], lastSlug: null });
	});

	test("deduplicates valid slugs and strips unknown slugs", () => {
		const parsed = parseProgressJson(
			JSON.stringify({
				completedSlugs: [
					"first-job-paycheck",
					"unknown-lesson",
					"first-job-paycheck",
					42,
					"crypto-speculation",
				],
				lastSlug: "does-not-exist",
			}),
		);
		expect(parsed).toEqual({
			completedSlugs: ["first-job-paycheck", "crypto-speculation"],
			lastSlug: null,
		});

		const validLast = parseProgressJson(
			JSON.stringify({
				completedSlugs: ["property-tax"],
				lastSlug: "property-tax",
			}),
		);
		expect(validLast).toEqual({
			completedSlugs: ["property-tax"],
			lastSlug: "property-tax",
		});
	});
});

describe("preferences persistence parser", () => {
	test("handles malformed payloads and clamps invalid theme or fontSize values", () => {
		expect(parsePreferencesJson(null)).toEqual({ theme: null, fontSize: "md" });
		expect(parsePreferencesJson("{bad")).toEqual({ theme: null, fontSize: "md" });
		expect(parsePreferencesJson(JSON.stringify({ theme: "sepia", fontSize: "xl" }))).toEqual({
			theme: null,
			fontSize: "md",
		});
		expect(parsePreferencesJson(JSON.stringify({ theme: "dark", fontSize: "lg" }))).toEqual({
			theme: "dark",
			fontSize: "lg",
		});
	});
});

describe("RichText inline glossary parser", () => {
	test("parses [[id]], [[Display|id]], unknown term fallback, and multiple terms", () => {
		const segments = parseRichText(
			"Compare [[apr]] vs [[Effective Yield|apy]] and [[Missing Term|nonexistent-term]] today.",
		);

		expect(segments).toHaveLength(7);
		expect(segments[0]).toEqual({ kind: "text", value: "Compare " });
		expect(segments[1]).toMatchObject({ kind: "term", label: "apr", term: { id: "apr" } });
		expect(segments[2]).toEqual({ kind: "text", value: " vs " });
		expect(segments[3]).toMatchObject({
			kind: "term",
			label: "Effective Yield",
			term: { id: "apy" },
		});
		expect(segments[4]).toEqual({ kind: "text", value: " and " });
		expect(segments[5]).toEqual({ kind: "text", value: "Missing Term" });
		expect(segments[6]).toEqual({ kind: "text", value: " today." });
	});
});
