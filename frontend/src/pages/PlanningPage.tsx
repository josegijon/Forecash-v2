import { useScenarioStore } from "@/store";
import { cn } from "@/ui/utils/cn";
import { ItemsPanel } from "@/ui/components/planning/ItemsPanel";
import { MonthsBoard } from "@/ui/components/planning/MonthsBoard";
import { PlanBand } from "@/ui/components/planning/PlanBand";
import { PlanGoals } from "@/ui/components/planning/PlanGoals";
import { MONTH_NAMES, usePlanningModel } from "@/ui/components/planning/usePlanningModel";

/**
 * Planificación: the lowest point ahead and the browsed month on top, the
 * departures board of coming months on the left, the items on the right,
 * and the cushion and goals below the board.
 */
export const PlanningPage = () => {
    const m = usePlanningModel();
    const monthName = MONTH_NAMES[m.activeMonth];
    const setInitialBalance = useScenarioStore((s) => s.setInitialBalance);

    return (
        <div className="flex flex-col gap-5">
            <PlanBand
                scenarioId={m.scenarioId}
                needsBalance={m.needsBalance}
                isEmpty={m.isEmpty}
                income={m.income}
                expenses={m.expenses}
                margin={m.margin}
                lowest={m.lowest}
                cushion={m.cushion}
                isBrowsing={m.isBrowsing}
                browsedBalance={m.browsedBalance}
                currencySymbol={m.currencySymbol}
            />

            {/* Desktop: board and goals on the left, items on the right.
                Mobile: the board right under the band once there is a plan;
                on first run the items come first, so the visitor starts typing. */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:grid-rows-[auto_1fr]">
                <div className={m.isEmpty ? "order-2 lg:order-none" : undefined}>
                    <MonthsBoard rows={m.rows} preview={m.preview} currencySymbol={m.currencySymbol} isEmpty={m.isEmpty}
                        highlightKey={m.isBrowsing ? m.browsedKey : undefined}
                        cushion={m.cushion}
                        origin={m.needsBalance ? undefined : {
                            balance: m.initialBalance,
                            balanceDate: m.balanceDate,
                            onChange: (v) => setInitialBalance(m.scenarioId, v),
                        }}
                    />
                </div>

                {/* Step one asks for the balance: the items wait, visibly, until it's done. */}
                <div
                    inert={m.needsBalance}
                    aria-hidden={m.needsBalance || undefined}
                    className={cn(
                        "lg:col-start-2 lg:row-span-2 lg:row-start-1",
                        m.isEmpty && "order-1 lg:order-none",
                        m.needsBalance && "opacity-40 transition-opacity",
                    )}
                >
                    <ItemsPanel
                        scenarioId={m.scenarioId}
                        items={m.items}
                        categories={m.categories}
                        currencySymbol={m.currencySymbol}
                        income={m.income}
                        expenses={m.expenses}
                        split={m.split}
                        monthName={monthName}
                        isEmpty={m.isEmpty}
                        browsing={m.isBrowsing ? { year: m.activeYear, month: m.activeMonth } : undefined}
                    />
                </div>

                <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2">
                    {m.isEmpty ? (
                        // Goals mean nothing before there is a plan: one line until then.
                        <p className="rounded-md bg-hall-50 px-5 py-4 text-[15px] text-hall-700 md:px-6">
                            <b className="font-display text-[15px] font-bold uppercase tracking-[0.08em] text-board">Tu colchón y objetivos</b>{" "}
                            · los defines cuando tengas tus primeras partidas.
                        </p>
                    ) : (
                    <PlanGoals
                        scenarioId={m.scenarioId}
                        savingsGoal={m.savingsGoal}
                        cushion={m.cushion}
                        capitalGoal={m.capitalGoal}
                        margin={m.margin}
                        monthName={monthName}
                        balanceThisMonth={m.rows[0]?.balance ?? m.initialBalance}
                        currencySymbol={m.currencySymbol}
                    />
                    )}
                </div>
            </div>
        </div>
    );
};
