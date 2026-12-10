import { useWindowWidth } from "./useWindowWidth";

const calcXAxisInterval = (selectedMonths: number, isMobile: boolean, isNarrow: boolean): number => {
    if (!isMobile) {
        if (selectedMonths <= 12) return 0;
        if (selectedMonths <= 24) return 2;
        if (selectedMonths <= 60) return 5;
        return 11;
    }
    // Below 400px a "MAR 27" label needs about three months of room.
    if (isNarrow) {
        if (selectedMonths <= 6) return 1;
        if (selectedMonths <= 12) return 2;
        if (selectedMonths <= 24) return 5;
        return 11;
    }
    if (selectedMonths <= 6) return 0;
    if (selectedMonths <= 12) return 1;
    if (selectedMonths <= 24) return 3;
    return 11;
};

export const useXAxisInterval = (selectedMonths: number): number => {
    const width = useWindowWidth();
    return calcXAxisInterval(selectedMonths, width < 640, width < 400);
};