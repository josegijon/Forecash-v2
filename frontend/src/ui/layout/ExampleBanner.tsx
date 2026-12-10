import { useNavigate } from "react-router";
import { ArrowRight } from "lucide-react";

import { leaveSampleScenario, SAMPLE_NAME } from "@/services";
import { useActiveScenario } from "@/store";

/**
 * While the example scenario is open, a signal strip on top of every
 * section says so and offers the way out: start with your own data
 * (keeping the example in the scenario menu) or remove the example.
 */
export const ExampleBanner = () => {
    const scenario = useActiveScenario();
    const navigate = useNavigate();
    if (scenario?.name !== SAMPLE_NAME) return null;

    const leave = (remove: boolean) => navigate(`/escenario/${leaveSampleScenario(scenario.id, remove)}/planificacion`);

    return (
        <div role="region" aria-label="Escenario de ejemplo" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-md bg-signal px-5 py-3 text-board md:px-6">
            <p className="text-[15px]">
                <span className="font-display text-[18px] font-bold uppercase tracking-[0.06em]">Estás viendo un ejemplo.</span>{" "}
                Los datos son inventados; tócalos todo lo que quieras.
            </p>
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => leave(false)}
                    className="inline-flex h-10 items-center gap-2 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                >
                    Empezar con mis datos
                    <ArrowRight size={16} aria-hidden />
                </button>
                <button
                    type="button"
                    onClick={() => leave(true)}
                    className="h-10 rounded-[3px] px-3 text-sm font-semibold underline decoration-board/40 underline-offset-4 hover:decoration-board cursor-pointer"
                >
                    Quitar el ejemplo
                </button>
            </div>
        </div>
    );
};
