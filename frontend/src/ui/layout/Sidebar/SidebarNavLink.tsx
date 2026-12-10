import { NavLink } from "react-router";
import { cn } from "@/ui/utils/cn";

interface SidebarNavLinkProps {
    to: string;
    label: string;
    /** Tailwind bg class for the section's track colour. */
    trackClass: string;
    onClick?: () => void;
}

export const SidebarNavLink = ({ to, label, trackClass, onClick }: SidebarNavLinkProps) => (
    <NavLink
        to={to}
        onClick={onClick}
        className={({ isActive }) =>
            cn(
                "mx-3 flex items-center gap-3 rounded-sm px-3 py-2.5",
                "font-display text-lg font-semibold uppercase tracking-[0.06em]",
                "transition-colors duration-150 focus-visible:outline-signal",
                isActive
                    ? cn(trackClass, "text-board")
                    : "text-board-muted hover:bg-board-line hover:text-board-glyph",
            )
        }
    >
        {({ isActive }) => (
            <>
                <span
                    aria-hidden
                    className={cn(
                        "h-5 w-2 shrink-0 rounded-[2px]",
                        isActive ? "bg-board" : trackClass,
                    )}
                />
                <span className="truncate">{label}</span>
            </>
        )}
    </NavLink>
);
