import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Stop } from "./destinations";

const keyClass =
    "grid h-8 w-7 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board " +
    "disabled:pointer-events-none disabled:opacity-30 cursor-pointer";

interface DestinationPickerProps {
    stops: Stop[];
    index: number;
    /** "diciembre de 2027" */
    label: string;
    onChange: (stop: Stop) => void;
}

/** "‹ DICIEMBRE DE 2027 ›": the destination month inside a sentence, stepped with chevrons. */
export const DestinationPicker = ({ stops, index, label, onChange }: DestinationPickerProps) => (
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
            aria-live="polite"
            className="rounded-[3px] px-1.5 py-0.5 font-display text-[15px] font-bold uppercase tracking-[0.12em] text-board"
        >
            {label}
            {stops[index].kind === "goal" && <span className="ml-1.5 text-on-time">· tu objetivo</span>}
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
    </span>
);
