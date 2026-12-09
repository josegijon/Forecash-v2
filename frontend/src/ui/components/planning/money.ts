/** es-ES digits with thousands dots always (Intl skips them for 4-digit numbers). */
export const euros = (n: number, decimals: number) => {
    const [int, frac] = Math.abs(n).toFixed(decimals).split(".");
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return frac ? `${grouped},${frac}` : grouped;
};

/** "1.240,50 €", or "−1.240,50 €" for negatives (true minus sign). */
export const money = (n: number, symbol: string, decimals = 2) =>
    `${n < 0 ? "−" : ""}${euros(n, decimals)} ${symbol}`;

/** Signed unless zero: "+600,52 €" / "−120,00 €" / "0,00 €". */
export const signedMoney = (n: number, symbol: string, decimals = 2) =>
    `${n < 0 ? "−" : n > 0 ? "+" : ""}${euros(n, decimals)} ${symbol}`;

/** What a screen reader should hear for a signed amount. */
export const spokenMoney = (n: number, symbol: string) =>
    `${n < 0 ? "menos " : ""}${euros(n, 2)} ${symbol === "€" ? "euros" : symbol}`;
