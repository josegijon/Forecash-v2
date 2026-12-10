import { useLocation } from "react-router";

import { BottomNav } from "./BottomNav";
import { ExampleBanner } from "./ExampleBanner";
import { Header } from "./Header/Header";
import { Sidebar } from "./Sidebar/Sidebar";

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
    const location = useLocation();
    const lastSegment = location.pathname.split("/").filter(Boolean).pop() ?? "";
    const title = SECTION_NAMES[lastSegment];

    return (
        <div className="flex min-h-dvh bg-background font-sans text-foreground">
            {/* Wide screens: the black rail. Below lg: header on top, sections in the bottom bar. */}
            <aside className="sticky top-0 hidden h-dvh w-58 shrink-0 lg:block">
                <Sidebar />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <Header />
                <main className="flex-1 px-4 pt-4 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 lg:pt-8 lg:pb-12">
                    <div className="mx-auto max-w-[1280px] space-y-6">
                        {title && <h1 className="sr-only">{title}</h1>}
                        <ExampleBanner />
                        {children}
                    </div>
                </main>
            </div>
            <BottomNav />
        </div>
    );
};
