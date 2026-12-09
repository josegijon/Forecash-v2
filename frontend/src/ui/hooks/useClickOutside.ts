import { useEffect, useRef, type RefObject } from "react";

/**
 * Llama a `onOutside` cuando se pulsa fuera del elemento referenciado.
 * Solo escucha mientras `active` es true (p. ej. mientras un menú está abierto).
 * El callback se lee siempre en su última versión, así que no hace falta memoizarlo.
 */
export const useClickOutside = <T extends HTMLElement>(
    ref: RefObject<T | null>,
    onOutside: () => void,
    active = true,
) => {
    const callbackRef = useRef(onOutside);

    useEffect(() => {
        callbackRef.current = onOutside;
    });

    useEffect(() => {
        if (!active) return;
        const handlePointerDown = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                callbackRef.current();
            }
        };
        document.addEventListener("mousedown", handlePointerDown);
        return () => document.removeEventListener("mousedown", handlePointerDown);
    }, [ref, active]);
};
