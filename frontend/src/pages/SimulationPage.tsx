import { Link } from "react-router";
import { ArrowRight } from "lucide-react";

import { useActiveScenario } from "@/store";
import { useProjectionStop } from "@/ui/components/projection/useProjectionStop";
import { ChangesPanel } from "@/ui/components/simulation/ChangesPanel";
import { CompareLine } from "@/ui/components/simulation/CompareLine";
import { DifferenceBand } from "@/ui/components/simulation/DifferenceBand";
import { useSimulationModel } from "@/ui/components/simulation/useSimulationModel";

/**
 * Simulaciones: "¿y si…?" on the plan. Changes are tried here without
 * touching the plan; the band says how much more or less you arrive with,
 * each change shows its own effect, and the result can be saved as a new
 * scenario or applied. The destination is shared with Proyección.
 */
export const SimulationPage = () => {
    const scenarioId = useActiveScenario()?.id ?? "";
    const requested = useProjectionStop((s) => s.byScenario[scenarioId] ?? null);
    const setStop = useProjectionStop((s) => s.setStop);
    const model = useSimulationModel(requested);

    if (model.isEmpty) {
        return (
            <section aria-label="Sin plan" className="rounded-md bg-hall-50 px-5 py-6 md:px-7">
                <h2 className="font-display text-[24px] font-bold uppercase tracking-[0.04em]">Aún no hay nada que simular</h2>
                <p className="mt-1 max-w-[60ch] text-[15px] text-hall-700">
                    Primero apunta en Planificación lo que entra y sale cada mes. Luego vuelve aquí a probar cambios sin tocarlo.
                </p>
                <Link
                    to={`/escenario/${model.scenarioId}/planificacion`}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line"
                >
                    Ir a Planificación
                    <ArrowRight size={16} aria-hidden />
                </Link>
            </section>
        );
    }

    return (
        <div className="flex flex-col gap-5">
            <DifferenceBand model={model} onStopChange={(stop) => setStop(model.scenarioId, stop)} />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
                <ChangesPanel key={model.scenarioId} model={model} />
                <CompareLine model={model} />
            </div>
        </div>
    );
};
