import { useState } from "react";

import { cn } from "@/ui/utils/cn";

/**
 * Split-flap figure, the departures board's signature.
 *
 * Every digit sits on its own flap; separators, signs and the currency
 * symbol are printed on the board between flaps. Flaps are keyed by their
 * position from the right, so only the digits that change move: the new
 * upper half folds down over the hinge. Nothing flips on first render, and
 * under prefers-reduced-motion nothing flips at all.
 *
 * Reserved for the one figure a screen is about (see DESIGN.md).
 * Everything else uses plain tabular figures.
 */

const SIZES = {
    sm: {
        flap: "h-11 w-[30px] text-[34px] rounded-[3px]",
        glyph: "text-[30px] px-0.5",
        gap: "gap-[3px]",
    },
    lg: {
        flap: "h-14 w-[36px] text-[44px] rounded-[3px] sm:h-[76px] sm:w-[50px] sm:text-[60px] sm:rounded-[4px]",
        glyph: "text-[38px] px-0.5 sm:text-[52px] sm:px-1",
        gap: "gap-[3px] sm:gap-1",
    },
} as const;

interface FlapNumberProps {
    /** The already formatted value, e.g. "+600,52 €". */
    value: string;
    /** What a screen reader hears; defaults to `value`. */
    label?: string;
    size?: keyof typeof SIZES;
    /** Glyph colour on the flaps. */
    tone?: "glyph" | "signal" | "no-funds";
    className?: string;
    /** The value this figure is replacing, when it mounts in place of an editor. */
    from?: string;
    /** What the flaps sit on: separators are printed in board black on the hall, in glyph white on the board. */
    surface?: "hall" | "board";
}

const TONES = {
    glyph: "text-board-glyph",
    signal: "text-signal",
    "no-funds": "text-no-funds-on-board",
} as const;

export const FlapNumber = ({ value, label, size = "lg", tone = "glyph", className, from, surface = "hall" }: FlapNumberProps) => {
    const s = SIZES[size];
    // The value shown before the last change: digits that differ from it flip.
    // Nothing to compare against on first render, so nothing flips on load.
    const [current, setCurrent] = useState(value);
    const [before, setBefore] = useState<string | null>(from !== undefined && from !== value ? from : null);
    if (value !== current) {
        setBefore(current);
        setCurrent(value);
    }
    const chars = Array.from(value);
    const beforeChars = before === null ? null : Array.from(before);
    const changed = (pos: number, char: string) =>
        beforeChars !== null && beforeChars[beforeChars.length - pos] !== char;
    let digitIndex = 0;

    return (
        <span
            role="img"
            aria-label={label ?? value}
            className={cn("inline-flex items-center font-display font-semibold leading-none", s.gap, className)}
        >
            {chars.map((char, i) => {
                const pos = chars.length - i;
                if (!/\d/.test(char)) {
                    if (char === " " || char === " ") return <span key={`sp-${pos}`} aria-hidden className="w-1.5" />;
                    return (
                        <span key={`g-${pos}`} aria-hidden className={cn(surface === "board" ? "text-board-glyph" : "text-board", s.glyph)}>
                            {char}
                        </span>
                    );
                }

                const order = digitIndex++;
                return (
                    <span
                        key={`d-${pos}`}
                        aria-hidden
                        className={cn(
                            "relative grid place-items-center overflow-hidden",
                            "bg-[linear-gradient(to_bottom,var(--color-board-flap)_50%,var(--color-board)_50%)]",
                            s.flap,
                            TONES[tone],
                            // On the board itself the lower half would vanish: outline each flap.
                            surface === "board" && "ring-1 ring-inset ring-board-line",
                        )}
                    >
                        {char}
                        {changed(pos, char) && (
                            // The new upper half, folding down onto the hinge
                            <span
                                key={char}
                                className="flap-leaf absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-board-flap"
                                style={{ animationDelay: `${order * 35}ms` }}
                            >
                                <span className="grid h-[200%] place-items-center">{char}</span>
                            </span>
                        )}
                        {/* The hinge between the two halves of the flap */}
                        <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/80" />
                    </span>
                );
            })}
        </span>
    );
};
