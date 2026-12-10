import { useState } from "react";
import { useRouteError } from "react-router";

import logo from "@/assets/images/logo.svg";
import { buildSnapshot, exportToJson } from "@/services";
import { useSettingsStore } from "@/store";

interface ErrorScreenProps {
    /** What failed, shown folded under "Detalles del error". */
    error?: unknown;
}

const describe = (error: unknown) => {
    if (error instanceof Error) return error.message || error.name;
    if (typeof error === "string") return error;
    if (error && typeof error === "object" && "statusText" in error) return String((error as { statusText: unknown }).statusText);
    return null;
};

/**
 * The incident screen: shown when a screen breaks, inside or outside the
 * router. Says the data is safe, then offers three ways out, from the usual
 * to the cautious: reload, keep a copy of the data, go to the start.
 * Downloads without a toast: the Toaster may be what broke.
 */
export const ErrorScreen = ({ error }: ErrorScreenProps) => {
    const [backup, setBackup] = useState<"idle" | "done" | "failed">("idle");
    const detail = describe(error);

    const download = () => {
        try {
            exportToJson(buildSnapshot());
            useSettingsStore.getState().markBackup();
            setBackup("done");
        } catch {
            setBackup("failed");
        }
    };

    return (
        <div className="min-h-dvh bg-background font-sans text-board">
            <header className="bg-board text-board-glyph">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center px-5 md:px-8">
                    <span className="flex items-center gap-1">
                        <img src={logo} alt="" className="-my-1 w-10 object-contain" />
                        <span className="font-display text-[28px] font-semibold leading-none tracking-[0.01em]">Forecash</span>
                    </span>
                </div>
            </header>

            <main className="mx-auto max-w-[1200px] px-5 pt-14 pb-16 md:px-8 md:pt-24">
                <div className="max-w-[600px]">
                    <span className="inline-block rounded-[2px] bg-destructive px-2 py-0.5 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white">
                        Incidencia
                    </span>
                    <h1 className="mt-4 font-display text-[44px] font-bold uppercase leading-[0.98] tracking-[0.01em] md:text-[60px]">
                        Algo ha fallado
                    </h1>
                    <p className="mt-4 text-[18px] leading-relaxed text-hall-700">
                        Tus datos siguen guardados en este navegador. Recargar suele bastar.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="h-12 rounded-[3px] bg-board px-6 font-display text-[17px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                        >
                            Recargar
                        </button>
                        <button
                            type="button"
                            onClick={download}
                            className="h-12 rounded-[3px] border border-board px-5 font-display text-[17px] font-semibold uppercase tracking-[0.08em] hover:bg-hall-100 cursor-pointer"
                        >
                            Descargar una copia de tus datos
                        </button>
                        <a
                            href="/"
                            className="px-2 text-[15px] font-semibold underline decoration-hall-500 underline-offset-4 hover:decoration-board"
                        >
                            Ir al inicio
                        </a>
                    </div>

                    <p role="status" className="mt-3 min-h-6 text-[15px] font-semibold">
                        {backup === "done" && (
                            <span className="flex items-center gap-2">
                                <span aria-hidden className="h-3 w-3 rounded-[2px] bg-on-time" />
                                Copia descargada. Guárdala en un sitio seguro.
                            </span>
                        )}
                        {backup === "failed" && (
                            <span className="flex items-center gap-2 text-destructive">
                                <span aria-hidden className="h-3 w-3 rounded-[2px] bg-destructive" />
                                No se pudo crear la copia.
                            </span>
                        )}
                    </p>

                    {detail && (
                        <details className="mt-8 border-t border-hall-300 pt-4">
                            <summary className="cursor-pointer font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700 hover:text-board">
                                Detalles del error
                            </summary>
                            <pre className="mt-3 whitespace-pre-wrap break-words rounded-[3px] bg-hall-100 p-3 font-mono text-[13px] text-hall-700">{detail}</pre>
                        </details>
                    )}
                </div>
            </main>
        </div>
    );
};

/** The router's errorElement: the same screen, with the route's error. */
export const RouteErrorScreen = () => <ErrorScreen error={useRouteError()} />;
