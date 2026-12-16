import type { AnchorHTMLAttributes, MouseEvent } from "react";

interface AppLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
	to: string;
	onNavigate: (path: string) => void;
}

/** Semantic SPA link preserving native Cmd/Ctrl-click, middle-click, and URL previews. */
export function AppLink({ to, onNavigate, onClick, ...rest }: AppLinkProps) {
	const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
		onClick?.(e);
		if (
			e.defaultPrevented ||
			e.button !== 0 ||
			e.metaKey ||
			e.ctrlKey ||
			e.shiftKey ||
			e.altKey
		) {
			return;
		}
		e.preventDefault();
		onNavigate(to);
	};

	return <a href={to} onClick={handleClick} {...rest} />;
}
