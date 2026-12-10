import { Link, useParams } from "react-router";
import { ArrowRight } from "lucide-react";

import { BalanceLine } from "@/ui/components/projection/BalanceLine";
import { DestinationBand } from "@/ui/components/projection/DestinationBand";
import { LongBoard } from "@/ui/components/projection/LongBoard";
import { useProjectionModel } from "@/ui/components/projection/useProjectionModel";
import { useProjectionStop } from "@/ui/components/projection/useProjectionStop";
import { money } from "@/ui/components/planning/money";
import { useActiveScenario } from "@/store";

/**
 * Proyección: where this plan takes you. The destination and the balance
 * you arrive with on top, the balance line with its dips explained, and
 * the departures board for every month on the way.
 */
export const ProjectionPage = () => {
    const scenarioId = useActiveScenario()?.id ?? "";
    const requested = useProjectionStop((s) => s.byScenario[scenarioId] ?? null);
    const setStop = useProjectionStop((s) => s.setStop);
    const model = useProjectionModel(requested);
    const { id } = useParams();

    if (model.isEmpty) {
        return (
            <div className="flex flex-col gap-5">
            <section aria-labelledby="empty-title" className="rounded-md bg-hall-50 px-5 py-6 md:px-7">
                <h2 id="empty-title" className="font-display text-[24px] font-bold uppercase tracking-[0.04em]">Aún no hay nada que proyectar</h2>
                <p className="mt-1 max-w-[60ch] text-[15px] text-hall-700">
                    Añade en Planificación lo que entra y lo que sale cada mes y aquí verás hasta dónde te lleva.
                </p>
                <Link
                    to={`/escenario/${id}/planificacion`}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line"
                >
                    Ir a Planificación
                    <ArrowRight size={16} aria-hidden />
                </Link>
            </section>

            {/* The board already stands, with only today on it: the trip starts here. */}
            <section aria-labelledby="empty-board-title" className="rounded-md bg-board px-5 pt-5 pb-4 text-board-glyph md:px-6">
                <h2 id="empty-board-title" className="mb-3 font-display text-2xl font-bold uppercase tracking-[0.08em] text-signal">
                    Mes a mes
                </h2>
                <dl className="flex items-baseline justify-between gap-4 border-t border-board-line py-2.5">
                    <dt className="font-display text-[20px] font-semibold tracking-[0.04em] text-board-muted">HOY</dt>
                    <dd className={"font-display text-[20px] font-semibold tabular-nums" + (model.initialBalance < 0 ? " text-no-funds-on-board" : "")}>
                        {money(model.initialBalance, model.currencySymbol, 0)}
                    </dd>
                </dl>
                <p className="border-t border-board-line pt-3 font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-board-muted">
                    Aún no hay meses que salgan
                </p>
            </section>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-5">
            <DestinationBand model={model} onStopChange={(stop) => setStop(scenarioId, stop)} />
            <BalanceLine model={model} />
            {/* Remount per horizon, so each destination opens with its own defaults. */}
            <LongBoard key={`${model.stop.kind}-${model.stop.months}`} model={model} />
        </div>
    );
};
