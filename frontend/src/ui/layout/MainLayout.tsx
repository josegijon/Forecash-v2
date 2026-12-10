import { useState } from "react";
import { useLocation } from "react-router";

import { ExampleBanner } from "./ExampleBanner";
import { Header } from "./Header/Header";
import { Sidebar } from "./Sidebar/Sidebar";
import { cn } from "@/ui/utils/cn";

/**
 * Each section's name, for screen readers only: on screen, a page's first
 * band already says what the screen is.
 */
const SECTION_NAMES: Record<string, string> = {
    planificacion: "Planificación",
    simulaciones: "Simulaciones",
    proyeccion: "Proyección",
    datos: "Datos",
};

interface MainLayoutProps {
    children: React.ReactNode;
}

export const MainLayout = ({ children }: MainLayoutProps) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const location = useLocation();
    const lastSegment = location.pathname.split("/").filter(Boolean).pop() ?? "";
    const title = SECTION_NAMES[lastSegment];

    return (
        <div
            className="flex min-h-dvh bg-background font-sans text-foreground"
            onKeyDown={(e) => e.key === "Escape" && setSidebarOpen(false)}
        >
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-board/60 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside
                className={cn(
                    "fixed top-0 z-50 h-dvh w-58 shrink-0 transition-transform duration-300 ease-out-expo lg:sticky lg:translate-x-0",
                    sidebarOpen ? "translate-x-0" : "-translate-x-full",
                )}
            >
                <Sidebar onClose={() => setSidebarOpen(false)} />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <Header onMenuClick={() => setSidebarOpen(true)} />
                <main className="flex-1 px-4 pb-12 md:px-8 lg:pt-8">
                    <div className="mx-auto max-w-[1280px] space-y-6">
                        {title && <h1 className="sr-only">{title}</h1>}
                        <ExampleBanner />
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};
