import { CategoriesPanel } from "@/ui/components/data/CategoriesPanel";
import { CurrencyRow } from "@/ui/components/data/CurrencyRow";
import { EraseAll } from "@/ui/components/data/EraseAll";
import { YourData } from "@/ui/components/data/YourData";

/**
 * Datos: the data lives only in this browser, so the backup leads. Then
 * categories, currency, and wiping everything. Scenarios are managed from
 * the scenario menu on the rail, not here.
 */
export const DataPage = () => (
    <div className="mx-auto flex max-w-[880px] flex-col gap-5">
        <YourData />
        <CategoriesPanel />
        <CurrencyRow />
        <EraseAll />
    </div>
);
