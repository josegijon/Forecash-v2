import { cn } from "@/ui/utils/cn";
import type { MonthStatus } from "./status";
import { StatusPlate } from "./StatusPlate";

const BY_STATUS = { "on-time": "text-on-time", "below-cushion": "text-board", "no-funds": "text-destructive" } as const;
const BY_TONE = { "on-time": "text-on-time", board: "text-board", destructive: "text-destructive" } as const;

interface VerdictProps {
    /** The plate that leads the sentence. */
    status: MonthStatus;
    /** Text colour; by default it follows the status (yellow text would fail on hall-50, so below the cushion is board). */
    tone?: "on-time" | "board" | "destructive";
    children: React.ReactNode;
    className?: string;
}

/**
 * A band's judgement, the same on every page: one sentence led by its status
 * plate, wrapping as text. The plate is hidden from screen readers because
 * the sentence already says it.
 */
export const Verdict = ({ status, tone, children, className }: VerdictProps) => (
    <p
        className={cn(
            "max-w-[56ch] text-[20px] font-semibold leading-snug text-balance sm:text-[22px]",
            tone ? BY_TONE[tone] : BY_STATUS[status],
            className,
        )}
    >
        <span aria-hidden>
            <StatusPlate status={status} className="mr-2.5 align-[3px]" />
        </span>
        {children}
    </p>
);
