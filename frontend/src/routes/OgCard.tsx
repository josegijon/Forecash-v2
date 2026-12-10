import logo from "@/assets/images/logo.svg";
import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { buildSampleBoard } from "@/ui/components/landing/sampleBoardData";
import { money, signedMoney } from "@/ui/components/planning/money";
import { cn } from "@/ui/utils/cn";

/**
 * Development only: the image shown when the link is shared, at exactly
 * 1200×630, built from the app's own pieces and the "Ejemplo" figures.
 * Regenerate public/og/forecash-og.png with headless Chrome (see DESIGN.md).
 * Only the headline and the figure need to read at thumbnail size.
 */
export const OgCard = () => {
    const { rows, destination } = buildSampleBoard();

    return (
        <div className="grid h-[630px] w-[1200px] grid-cols-[minmax(0,1fr)_480px] items-center gap-14 overflow-hidden bg-hall-200 px-16 font-sans text-board">
            <div>
                <span className="flex items-center gap-1.5">
                    <img src={logo} alt="" className="-my-1 w-14" />
                    <span className="font-display text-[40px] font-semibold leading-none">Forecash</span>
                </span>
                <p className="mt-10 font-display text-[84px] font-bold uppercase leading-[0.95] tracking-[0.005em]">
                    ¿Llego a fin de mes si hago este cambio?
                </p>
            </div>

            <div className="rounded-md bg-board px-7 pt-6 pb-4 text-board-glyph">
                <p className="whitespace-nowrap font-display text-[17px] font-semibold uppercase tracking-[0.1em] text-board-muted">
                    Con este plan llegas a <span className="text-board-glyph">{destination.label}</span> con
                </p>
                <FlapNumber value={money(destination.balance, "€", 0)} surface="board" className="mt-4" />
                <table className="mt-5 w-full border-collapse">
                    <tbody>
                        {rows.slice(0, 4).map((r) => (
                            <tr key={r.key} className="border-t border-board-line">
                                <th scope="row" className="py-2.5 text-left font-display text-[22px] font-semibold tracking-[0.04em]">{r.label}</th>
                                <td className={cn("py-2.5 pl-3 text-right font-display text-[22px] font-semibold tabular-nums", r.margin < 0 && "text-no-funds-on-board")}>
                                    {signedMoney(r.margin, "€", 0)}
                                </td>
                                <td className="py-2.5 pl-3 text-right font-display text-[22px] font-semibold tabular-nums">{money(r.balance, "€", 0)}</td>
                                <td className="py-2.5 pl-3 text-right"><StatusPlate status={r.status} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
