import { cn } from "@/ui/utils/cn";
import type { MonthStatus } from "./status";

const STATUS: Record<MonthStatus, { label: string; className: string }> = {
    "on-time": { label: "En hora", className: "bg-on-time text-board-glyph" },
    "below-cushion": { label: "Bajo colchón", className: "bg-signal text-board" },
    "no-funds": { label: "Sin fondos", className: "bg-destructive text-board-glyph" },
};

/** The status plate of a departures board row. */
export const StatusPlate = ({ status, className }: { status: MonthStatus; className?: string }) => (
    <span
        className={cn(
            "inline-block rounded-[3px] px-2.5 py-1 font-display text-sm font-bold uppercase tracking-[0.1em] whitespace-nowrap",
            STATUS[status].className,
            className,
        )}
    >
        {STATUS[status].label}
    </span>
);
