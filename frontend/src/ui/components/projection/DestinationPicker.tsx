import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Stop } from "./destinations";

const keyClass =
    "grid h-11 w-11 place-items-center rounded-[3px] sm:h-8 sm:w-7 text-hall-700 hover:bg-hall-100 hover:text-board " +
    "disabled:pointer-events-none disabled:opacity-30 cursor-pointer";

interface DestinationPickerProps {
    stops: Stop[];
    index: number;
    /** "diciembre de 2027" */
    label: string;
    onChange: (stop: Stop) => void;
    /** Announce the label when it changes; off where the surrounding band already says it. */
    announce?: boolean;
}

/** "‹ DICIEMBRE DE 2027 ›": the destination month inside a sentence, stepped with chevrons. */
export const DestinationPicker = ({ stops, index, label, onChange, announce = true }: DestinationPickerProps) => (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
        <button
            type="button"
            onClick={() => onChange(stops[index - 1])}
            disabled={index === 0}
            aria-label="Destino más cercano"
            className={keyClass}
        >
            <ChevronLeft size={18} aria-hidden />
        </button>
        <span
            aria-live={announce ? "polite" : undefined}
            // A fixed minimum, so the right chevron stays under the pointer between clicks.
            className="min-w-[10.25rem] max-[359px]:min-w-0 rounded-[3px] px-1.5 py-0.5 text-center font-display text-[15px] font-bold uppercase tracking-[0.12em] text-board"
        >
            {label}
        </span>
        <button
            type="button"
            onClick={() => onChange(stops[index + 1])}
            disabled={index === stops.length - 1}
            aria-label="Destino más lejano"
            className={keyClass}
        >
            <ChevronRight size={18} aria-hidden />
        </button>
        {/* Outside the fixed slot, so the chevrons stay put when the goal is the stop. */}
        {stops[index].kind === "goal" && (
            <span className="ml-1 font-display text-[15px] font-bold uppercase tracking-[0.12em] text-on-time">· tu objetivo</span>
        )}
    </span>
);
