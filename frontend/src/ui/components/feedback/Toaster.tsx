import { Toaster as SonnerToaster } from "sonner";
import { CheckCircle, XCircle } from "lucide-react";

/**
 * Contenedor global de notificaciones. Se monta una vez en `main.tsx`;
 * desde cualquier sitio se lanzan con `toast.success()` / `toast.error()` de "sonner".
 */
export const Toaster = () => (
    <SonnerToaster
        position="bottom-right"
        closeButton
        duration={5000}
        icons={{
            success: <CheckCircle size={16} className="text-success" />,
            error: <XCircle size={16} className="text-destructive" />,
        }}
        toastOptions={{
            unstyled: true,
            classNames: {
                toast: "flex items-start gap-3 w-full px-4 py-3 rounded-2xl shadow-lg border border-border bg-card text-card-foreground",
                error: "border-destructive/30",
                icon: "mt-0.5 shrink-0",
                content: "flex-1 min-w-0",
                title: "text-sm font-semibold text-foreground",
                description: "text-xs text-muted-foreground mt-0.5",
                closeButton:
                    "order-last !static !transform-none !border-0 !bg-transparent text-muted-foreground hover:text-foreground cursor-pointer",
            },
        }}
    />
);
