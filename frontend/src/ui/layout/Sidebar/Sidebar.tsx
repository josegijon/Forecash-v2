import { NavLink, useParams } from "react-router";

import { useBackupStatus } from "@/ui/components/data/backupStatus";
import { ScenarioSelector } from "@/ui/layout/Header/ScenarioSelector";
import { SECTIONS } from "@/ui/layout/sections";
import { SidebarNavLink } from "./SidebarNavLink";
import logo from "@/assets/images/logo.svg";

/** The black rail, on wide screens only (below lg: Header and BottomNav). */
export const Sidebar = () => {
    const { id } = useParams();
    const { nudge, backupAge } = useBackupStatus();

    return (
        <div className="flex h-dvh flex-col bg-board text-board-glyph">
            <div className="px-5 pt-6 pb-6">
                <NavLink
                    to={`/escenario/${id}/planificacion`}
                    className="flex items-center gap-1 rounded-sm focus-visible:outline-signal"
                >
                    <img src={logo} alt="" className="-my-1 w-10 object-contain" />
                    <span className="font-display text-[28px] font-semibold leading-none tracking-[0.01em]">
                        Forecash
                    </span>
                </NavLink>
            </div>

            <div className="mb-6">
                <ScenarioSelector placement="rail" />
            </div>

            <nav aria-label="Secciones" className="flex flex-1 flex-col gap-1">
                {SECTIONS.map(({ path, label, track }) => (
                    <SidebarNavLink
                        key={path}
                        to={`/escenario/${id}/${path}`}
                        label={label}
                        trackClass={track}
                    />
                ))}
            </nav>

            {nudge ? (
                <div className="mx-3 mb-5 rounded-[3px] border border-signal/50 px-3 py-2.5 text-xs leading-relaxed text-signal">
                    <p>
                        Tus datos se guardan solo en este navegador.{" "}
                        {backupAge === null ? "Aún no tienes ninguna copia." : "Tu última copia es de hace más de un mes."}
                    </p>
                    <NavLink
                        to={`/escenario/${id}/datos`}
                        className="mt-1 inline-block font-semibold text-board-glyph underline decoration-signal underline-offset-4 hover:text-signal focus-visible:outline-signal"
                    >
                        Hacer una copia
                    </NavLink>
                </div>
            ) : (
                <p className="px-5 pb-6 text-xs leading-relaxed text-board-muted">
                    Tus datos se guardan solo en este navegador.
                </p>
            )}
        </div>
    );
};
