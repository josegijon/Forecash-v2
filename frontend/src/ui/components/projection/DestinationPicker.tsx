import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Stop } from "./destinations";

// The same key as Planificación's month picker. At either end the key is
// aria-disabled, not disabled, so it keeps the focus it just used.
const keyClass =
    "grid h-11 w-11 place-items-center rounded-[3px] lg:h-10 lg:w-10 text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer " +
    "aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent aria-disabled:hover:text-hall-700";

interface DestinationPickerProps {
    stops: Stop[];
    index: number;
    /** "diciembre de 2027" */
    label: string;
    onChange: (stop: Stop) => void;
    /** Announce the label when it changes; off where the surrounding band already says it. */
    announce?: boolean;
}

/**
 * "‹ DICIEMBRE DE 2027 ›": the destination month inside a sentence, stepped
 * with chevrons or, while focus is on them, with the arrow keys (Home and
 * End jump to the nearest and the farthest stop).
 */
export const DestinationPicker = ({ stops, index, label, onChange, announce = true }: DestinationPickerProps) => {
    const atFirst = index === 0;
    const atLast = index === stops.length - 1;
    const back = () => !atFirst && onChange(stops[index - 1]);
    const forward = () => !atLast && onChange(stops[index + 1]);

    return (
        <span
            role="group"
            aria-label="Destino"
            onKeyDown={(e) => {
                if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
                if (e.key === "ArrowRight") { e.preventDefault(); forward(); }
                if (e.key === "Home" && !atFirst) { e.preventDefault(); onChange(stops[0]); }
                if (e.key === "End" && !atLast) { e.preventDefault(); onChange(stops[stops.length - 1]); }
            }}
            // Wraps only to put the goal tag on its own line on phones.
            className="inline-flex flex-wrap items-center gap-x-1 whitespace-nowrap"
        >
            <button type="button" onClick={back} aria-disabled={atFirst || undefined} aria-label="Destino más cercano" className={keyClass}>
                <ChevronLeft size={18} aria-hidden />
            </button>
            <span
                aria-live={announce ? "polite" : undefined}
                // A fixed minimum, so the right chevron stays under the pointer between clicks.
                className="min-w-[10.25rem] max-[359px]:min-w-0 rounded-[3px] px-1.5 py-0.5 text-center font-display text-[15px] font-bold uppercase tracking-[0.12em] text-board"
            >
                {label}
            </span>
            <button type="button" onClick={forward} aria-disabled={atLast || undefined} aria-label="Destino más lejano" className={keyClass}>
                <ChevronRight size={18} aria-hidden />
            </button>
            {/* Outside the fixed slot, so the chevrons stay put when the goal is the stop; under the month on phones. */}
            {stops[index].kind === "goal" && (
                <span className="basis-full pl-12 font-display text-[15px] font-bold uppercase tracking-[0.12em] text-on-time sm:ml-1 sm:basis-auto sm:pl-0">
                    · tu objetivo
                </span>
            )}
        </span>
    );
};
