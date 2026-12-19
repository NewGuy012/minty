import {
	Fragment,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { getGlossaryIndex } from "../data/glossary.ts";
import type { GlossaryTerm } from "../data/types.ts";
import type { BenchmarkYear } from "../finance/benchmarks.ts";
import { useTaxYear } from "../state/preferences.ts";
import { AppLink } from "./AppLink.tsx";

type RichTextSegment =
	| { kind: "text"; value: string }
	| { kind: "term"; label: string; term: GlossaryTerm };

/** Parses inline `[[term-id]]` and `[[Display Text|term-id]]` markers into text and glossary segments. */
export function parseRichText(
	text: string,
	year: BenchmarkYear = 2026,
): RichTextSegment[] {
	const segments: RichTextSegment[] = [];
	const re = /\[\[([^\]]+)\]\]/g;
	const glossaryById = getGlossaryIndex(year).byId;
	let cursor = 0;

	for (const match of text.matchAll(re)) {
		const idx = match.index ?? 0;
		if (idx > cursor) {
			segments.push({ kind: "text", value: text.slice(cursor, idx) });
		}
		const raw = match[1] ?? "";
		const pipeIdx = raw.indexOf("|");
		const display = (pipeIdx >= 0 ? raw.slice(0, pipeIdx) : raw).trim();
		const id = (pipeIdx >= 0 ? raw.slice(pipeIdx + 1) : raw)
			.trim()
			.toLowerCase();
		const term = glossaryById.get(id);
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

	return segments;
}

interface InlineGlossaryTermProps {
	label: string;
	term: GlossaryTerm;
	onNavigate: (path: string) => void;
}

function InlineGlossaryTerm({
	label,
	term,
	onNavigate,
}: InlineGlossaryTermProps) {
	const [open, setOpen] = useState(false);
	const [shiftX, setShiftX] = useState(0);
	const wrapRef = useRef<HTMLSpanElement>(null);
	const popoverRef = useRef<HTMLSpanElement>(null);
	const popoverId = useId();

	const closePopover = useCallback(() => {
		setOpen(false);
		setShiftX(0);
	}, []);

	useLayoutEffect(() => {
		if (!open || !popoverRef.current) return;
		const rect = popoverRef.current.getBoundingClientRect();
		const vw = document.documentElement.clientWidth || window.innerWidth;
		const margin = 12;
		let delta = 0;
		if (rect.right > vw - margin) {
			delta = vw - margin - rect.right;
		}
		if (rect.left + delta < margin) {
			delta += margin - (rect.left + delta);
		}
		if (delta !== 0) {
			setShiftX(Math.round(delta));
		}
	}, [open]);

	useEffect(() => {
		if (!open) return;
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") closePopover();
		};
		const handleOutside = (e: Event) => {
			const target = e.target as Node | null;
			if (target && wrapRef.current && !wrapRef.current.contains(target)) {
				closePopover();
			}
		};
		window.addEventListener("keydown", handleKey);
		window.addEventListener("pointerdown", handleOutside);
		window.addEventListener("focusin", handleOutside);
		return () => {
			window.removeEventListener("keydown", handleKey);
			window.removeEventListener("pointerdown", handleOutside);
			window.removeEventListener("focusin", handleOutside);
		};
	}, [open, closePopover]);

	const togglePopover = () => {
		if (open) {
			closePopover();
		} else {
			setShiftX(0);
			setOpen(true);
		}
	};

	return (
		<span className="term-wrap" ref={wrapRef}>
			<button
				type="button"
				className={`term-trigger${open ? " is-open" : ""}`}
				aria-expanded={open}
				aria-haspopup="dialog"
				aria-controls={open ? popoverId : undefined}
				onClick={togglePopover}
			>
				{label}
			</button>
			{open ? (
				<span
					ref={popoverRef}
					role="dialog"
					aria-label={term.term}
					id={popoverId}
					className="term-popover"
					style={
						shiftX !== 0 ? { transform: `translateX(${shiftX}px)` } : undefined
					}
				>
					<span className="term-popover-title">{term.term}</span>
					<span>{term.short}</span>
					<span className="term-popover-example">Example: {term.example}</span>
					<AppLink
						to={`/glossary#${term.id}`}
						className="term-popover-link"
						onNavigate={(path) => {
							closePopover();
							onNavigate(path);
						}}
					>
						View in Glossary →
					</AppLink>
				</span>
			) : null}
		</span>
	);
}

/** Renders prose containing inline `[[term-id]]` or `[[Display Text|term-id]]` glossary markers. */
export function RichText({
	text,
	onNavigate,
}: {
	text: string;
	onNavigate: (path: string) => void;
}) {
	const taxYear = useTaxYear();
	const segments = parseRichText(text, taxYear);

	return (
		<>
			{segments.map((seg, i) =>
				seg.kind === "text" ? (
					<Fragment key={`txt-${i}`}>{seg.value}</Fragment>
				) : (
					<InlineGlossaryTerm
						key={`term-${seg.term.id}-${i}`}
						label={seg.label}
						term={seg.term}
						onNavigate={onNavigate}
					/>
				),
			)}
		</>
	);
}
