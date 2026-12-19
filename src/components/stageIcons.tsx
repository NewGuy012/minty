import type { ReactNode } from "react";
import type { StageId } from "../data/types.ts";

export const STAGE_ICONS: Record<StageId, ReactNode> = {
	"stage-1": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M3 9V6a2 2 0 0 1 2-2h12a1 1 0 0 1 1 1v2" />
			<rect x={3} y={7} width={18} height={13} rx={2} />
			<path d="M16 12h5v3h-5a1.5 1.5 0 0 1 0-3z" />
		</svg>
	),
	"stage-2": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<rect x={2} y={5} width={20} height={14} rx={2} />
			<line x1={2} y1={10} x2={22} y2={10} />
			<line x1={6} y1={15} x2={10} y2={15} />
		</svg>
	),
	"stage-3": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M6 3h9l4 4v14H6z" />
			<path d="M15 3v4h4" />
			<line x1={9} y1={12} x2={16} y2={12} />
			<line x1={9} y1={16} x2={14} y2={16} />
		</svg>
	),
	"stage-4": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<rect x={3} y={7} width={18} height={13} rx={2} />
			<path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
		</svg>
	),
	"stage-5": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
		</svg>
	),
	"stage-6": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<polyline points="3 17 9 11 13 15 21 7" />
			<polyline points="16 7 21 7 21 12" />
		</svg>
	),
	"stage-7": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<polygon points="12 2.5 14.9 8.6 21.6 9.5 16.7 14.2 17.9 20.8 12 17.6 6.1 20.8 7.3 14.2 2.4 9.5 9.1 8.6" />
		</svg>
	),
	"stage-8": (
		<svg
			viewBox="0 0 24 24"
			width={20}
			height={20}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.9}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M12 20.5s-7-4.5-9-9a5.4 5.4 0 0 1 9-5.7 5.4 5.4 0 0 1 9 5.7c-2 4.5-9 9-9 9Z" />
		</svg>
	),
};
