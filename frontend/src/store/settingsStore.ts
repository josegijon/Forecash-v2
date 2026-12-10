import { create } from "zustand";
import { toISODateString, type ISODateString } from "@core";
import { persist } from "zustand/middleware";
import { SettingsPersistedSchema } from "@/schemas/store.schemas";
import { createValidatedMerge } from "./persist-validation";

export type Currency = "EUR" | "USD" | "GBP";

export const currencySymbols: Record<Currency, string> = {
    EUR: "€",
    USD: "$",
    GBP: "£",
};

const VALID_CURRENCIES = new Set<string>(["EUR", "USD", "GBP"]);
interface SettingsState {
    currency: Currency;
    /** The day the last backup file was downloaded. */
    lastBackupAt?: ISODateString;

    setCurrency: (currency: Currency) => void;
    /** Stamps today as the day of the last backup. */
    markBackup: () => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            currency: "EUR",

            setCurrency: (currency) => {
                if (!VALID_CURRENCIES.has(currency)) return;
                set({ currency });
            },

            markBackup: () => {
                const d = new Date();
                const pad = (n: number) => String(n).padStart(2, "0");
                set({ lastBackupAt: toISODateString(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`) });
            },
        }),
        {
            name: "settings-storage",
            partialize: (state) => ({
                currency: state.currency,
                lastBackupAt: state.lastBackupAt,
            }),
            // v2 drops "theme": the app is light-only, the setting was never read.
            version: 2,
            migrate: (persisted, version) => {
                if (version < 2 && persisted && typeof persisted === "object") {
                    const { theme: _theme, ...rest } = persisted as Record<string, unknown>;
                    void _theme;
                    return rest;
                }
                return persisted;
            },
            merge: createValidatedMerge<SettingsState>(
                SettingsPersistedSchema,
                "settingsStore",
            ),
        },
    ),
);

export const useCurrencySymbol = () =>
    useSettingsStore((state) => currencySymbols[state.currency]);