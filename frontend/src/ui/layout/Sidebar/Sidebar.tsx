import { NavLink, useParams } from "react-router";
import { X } from "lucide-react";

import { useBackupStatus } from "@/ui/components/data/backupStatus";
import { ScenarioSelector } from "@/ui/layout/Header/ScenarioSelector";
import { SidebarNavLink } from "./SidebarNavLink";
import logo from "@/assets/images/logo.svg";

/**
 * Each section owns a track colour (see --color-track-* in index.css):
 * the active item is painted in it, like a platform sign.
 */
const NAV_ITEMS = [
    { path: "planificacion", label: "Planificación", track: "bg-track-planificacion" },
    { path: "simulaciones", label: "Simulaciones", track: "bg-track-simulaciones" },
    { path: "proyeccion", label: "Proyección", track: "bg-track-proyeccion" },
    { path: "datos", label: "Datos", track: "bg-track-datos" },
] as const;

interface SidebarProps {
    onClose: () => void;
}

export const Sidebar = ({ onClose }: SidebarProps) => {
    const { id } = useParams();
    const { nudge, backupAge } = useBackupStatus();

    return (
        <div className="flex h-dvh flex-col bg-board text-board-glyph">
            <div className="flex items-center justify-between px-5 pt-6 pb-6">
                <NavLink
                    to={`/escenario/${id}/planificacion`}
                    className="flex items-center gap-1 rounded-sm focus-visible:outline-signal"
                >
                    <img src={logo} alt="" className="-my-1 w-10 object-contain" />
                    <span className="font-display text-[28px] font-semibold leading-none tracking-[0.01em]">
                        Forecash
                    </span>
                </NavLink>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar menú"
                    className="grid h-9 w-9 place-items-center rounded-sm text-board-muted hover:bg-board-line hover:text-board-glyph lg:hidden cursor-pointer focus-visible:outline-signal"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="mb-6 hidden lg:block">
                <ScenarioSelector placement="rail" onNavigate={onClose} />
            </div>

            <nav aria-label="Secciones" className="flex flex-1 flex-col gap-1">
                {NAV_ITEMS.map(({ path, label, track }) => (
                    <SidebarNavLink
                        key={path}
                        to={`/escenario/${id}/${path}`}
                        label={label}
                        trackClass={track}
                        onClick={onClose}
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
                        onClick={onClose}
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
