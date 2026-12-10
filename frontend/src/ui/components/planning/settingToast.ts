import { toast } from "sonner";

import { ACTION_TOAST_MS } from "@/ui/components/feedback/toastTiming";
import { money } from "./money";

/**
 * Plan settings (today's balance, cushion, goals) save as soon as the field
 * is left. Say what changed and offer to undo it, like a deleted item.
 */
export const announceSetting = (
    label: string,
    before: number,
    after: number,
    currencySymbol: string,
    undo: () => void,
) => {
    if (before === after) return;
    const show = (n: number) => (n === 0 ? "sin definir" : money(n, currencySymbol, 0));
    toast(`${label}: ${show(before)} → ${show(after)}`, {
        duration: ACTION_TOAST_MS,
        action: { label: "Deshacer", onClick: undo },
    });
};
