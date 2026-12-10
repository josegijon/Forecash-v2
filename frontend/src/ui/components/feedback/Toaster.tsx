import { Toaster as SonnerToaster } from "sonner";
import { X } from "lucide-react";

/** Status mark: the 12px square the board uses for "on time" and "no funds". */
const mark = (color: string) => <span aria-hidden className={`block h-3 w-3 rounded-[2px] ${color}`} />;

/**
 * The app's notifications: board-black strips with a status square, the
 * message in board glyphs and, when there is one, a signal-yellow key
 * ("DESHACER", "ABRIR"). Mounted once in `main.tsx`; fired anywhere with
 * `toast()`, `toast.success()` or `toast.error()` from "sonner". A toast
 * with an action should last ACTION_TOAST_MS, to leave time to use it.
 */
export const Toaster = () => (
    <SonnerToaster
        position="bottom-right"
        // Below lg the toasts sit above the bottom bar (see --toast-bottom).
        offset={{ bottom: "var(--toast-bottom)", right: 24 }}
        mobileOffset={{ bottom: "var(--toast-bottom)", left: 12, right: 12 }}
        expand
        gap={8}
        closeButton
        duration={5000}
        icons={{
            success: mark("bg-on-time"),
            error: mark("bg-destructive"),
            close: <X size={16} aria-hidden />,
        }}
        toastOptions={{
            unstyled: true,
            classNames: {
                toast: "flex w-full items-center gap-3 rounded-[3px] border border-board-line bg-board px-4 py-2 font-sans text-board-glyph shadow-[0_8px_24px_-8px_rgb(22_22_22/0.35)] sm:w-[380px]",
                // The content is always at least as tall as the 32px keys, so its first
                // line always starts 6px down: the square sits centred on that line.
                icon: "shrink-0 self-start mt-[10px]",
                content: "min-w-0 flex-1 py-1.5",
                title: "text-[15px] font-semibold leading-snug",
                description: "mt-0.5 text-[13px] leading-snug text-board-muted",
                actionButton:
                    "shrink-0 h-8 rounded-[3px] border border-signal px-3 font-display text-[14px] font-semibold uppercase tracking-[0.08em] text-signal hover:bg-signal hover:text-board cursor-pointer",
                closeButton:
                    "order-last !static !transform-none grid h-8 w-8 shrink-0 place-items-center rounded-[3px] !border-0 !bg-transparent text-board-muted hover:!bg-board-line hover:text-board-glyph cursor-pointer",
            },
        }}
    />
);
