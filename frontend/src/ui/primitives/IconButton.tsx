import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/ui/utils/cn";

/**
 * Botón cuadrado con borde para acciones en línea (editar, borrar, confirmar,
 * cancelar) dentro de listas y tarjetas. Para cerrar modales usa
 * `<Button intent="ghost" size="icon">`.
 */
const iconButtonVariants = cva(
    [
        "inline-flex items-center justify-center shrink-0",
        "rounded-lg border transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:opacity-40 disabled:cursor-not-allowed",
    ],
    {
        variants: {
            /**
             * tone
             *
             * default           → Acción neutra (editar, cancelar)
             * success           → Confirmar un cambio
             * destructive       → Confirmar un borrado
             * ghost-destructive → Iniciar un borrado; solo se tiñe en hover
             */
            tone: {
                default: "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                success: "border-success/30 bg-success/10 text-success hover:bg-success/20",
                destructive: "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20",
                "ghost-destructive":
                    "border-border bg-background text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30",
            },
            size: {
                sm: "h-6 w-6",
                md: "h-7 w-7",
            },
        },
        defaultVariants: {
            tone: "default",
            size: "md",
        },
    },
);

export interface IconButtonProps
    extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label">,
    VariantProps<typeof iconButtonVariants> {
    /** Obligatorio: el botón solo muestra un icono. */
    "aria-label": string;
}

export const IconButton = ({ className, tone, size, type = "button", ...props }: IconButtonProps) => (
    <button
        type={type}
        className={cn(iconButtonVariants({ tone, size }), className)}
        {...props}
    />
);
