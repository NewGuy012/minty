import { useEffect, useId, useRef, useState } from "react";
import { GLOSSARY_BY_ID } from "../data/glossary.ts";
import type { GlossaryTerm } from "../data/types.ts";

interface InlineGlossaryTermProps {
	label: string;
	term: GlossaryTerm;
}

function InlineGlossaryTerm({ label, term }: InlineGlossaryTermProps) {
	const [open, setOpen] = useState(false);
	const wrapRef = useRef<HTMLSpanElement>(null);
	const tooltipId = useId();

	useEffect(() => {
		if (!open) return;
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		const handleClickOutside = (e: PointerEvent) => {
			if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		window.addEventListener("keydown", handleKey);
		window.addEventListener("pointerdown", handleClickOutside);
		return () => {
			window.removeEventListener("keydown", handleKey);
			window.removeEventListener("pointerdown", handleClickOutside);
		};
	}, [open]);

	return (
		<span className="term-wrap" ref={wrapRef}>
			<button
				type="button"
				className={`term-trigger${open ? " is-open" : ""}`}
				aria-expanded={open}
				aria-describedby={open ? tooltipId : undefined}
				onClick={() => setOpen((prev) => !prev)}
			>
				{label}
			</button>
			{open ? (
				<span role="tooltip" id={tooltipId} className="term-popover">
					<span className="term-popover-title">{term.term}</span>
					<span className="term-popover-body">{term.short}</span>
					<span className="term-popover-example">Example: {term.example}</span>
				</span>
			) : null}
		</span>
	);
}

/** Renders prose containing inline `[[term-id]]` or `[[Display Text|term-id]]` glossary markers. */
export function RichText({ text }: { text: string }) {
	const segments: ({ kind: "text"; value: string } | { kind: "term"; label: string; term: GlossaryTerm })[] = [];
	const re = /\[\[([^\]]+)\]\]/g;
	let cursor = 0;

	for (const match of text.matchAll(re)) {
		const idx = match.index ?? 0;
		if (idx > cursor) {
			segments.push({ kind: "text", value: text.slice(cursor, idx) });
		}
		const raw = match[1] ?? "";
		const pipeIdx = raw.indexOf("|");
		const display = (pipeIdx >= 0 ? raw.slice(0, pipeIdx) : raw).trim();
		const id = (pipeIdx >= 0 ? raw.slice(pipeIdx + 1) : raw).trim().toLowerCase();
		const term = GLOSSARY_BY_ID.get(id);
		if (term) {
			segments.push({ kind: "term", label: display || term.term, term });
		} else {
			segments.push({ kind: "text", value: display || raw });
		}
		cursor = idx + match[0].length;
	}

	if (cursor < text.length) {
		segments.push({ kind: "text", value: text.slice(cursor) });
	}

	return (
		<>
			{segments.map((seg, i) =>
				seg.kind === "text" ? (
					<span key={`txt-${i}`}>{seg.value}</span>
				) : (
					<InlineGlossaryTerm key={`term-${seg.term.id}-${i}`} label={seg.label} term={seg.term} />
				),
			)}
		</>
	);
}
