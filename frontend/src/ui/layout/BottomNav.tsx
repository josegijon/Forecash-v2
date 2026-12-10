import { NavLink, useParams } from "react-router";

import { useBackupStatus } from "@/ui/components/data/backupStatus";
import { cn } from "@/ui/utils/cn";
import { SECTIONS } from "./sections";

/**
 * Below lg, the sections live in a black bar at the bottom, within thumb
 * reach: each tab topped by its track colour, the active one filled with
 * it like the rail. When a backup is due, a signal square sits on Datos.
 */
export const BottomNav = () => {
    const { id } = useParams();
    const { nudge } = useBackupStatus();

    return (
        <nav
            aria-label="Secciones"
            className="fixed inset-x-0 bottom-0 z-20 bg-board pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] lg:hidden"
        >
            <ul className="mx-auto grid max-w-[640px] grid-cols-4 gap-1 px-1.5">
                {SECTIONS.map(({ path, label, short, track }) => (
                    <li key={path}>
                        <NavLink
                            to={`/escenario/${id}/${path}`}
                            aria-label={path === "datos" && nudge ? `${label} (te toca hacer una copia)` : label}
                            className={({ isActive }) =>
                                cn(
                                    "relative flex h-14 flex-col items-center justify-center gap-1.5 rounded-[3px]",
                                    "font-display text-[13px] font-semibold uppercase tracking-[0.05em] whitespace-nowrap max-[359px]:tracking-normal",
                                    "focus-visible:outline-signal",
                                    isActive ? cn(track, "text-board") : "text-board-muted active:bg-board-line",
                                )
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <span aria-hidden className={cn("h-1 w-6 rounded-[1px]", isActive ? "bg-board" : track)} />
                                    <span aria-hidden>{short}</span>
                                    {path === "datos" && nudge && (
                                        <span aria-hidden className="absolute top-2 right-[calc(50%-22px)] h-2 w-2 rounded-[1px] bg-signal" />
                                    )}
                                </>
                            )}
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
};
