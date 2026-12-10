import { lazy } from "react"
import { createBrowserRouter, Navigate } from "react-router"
import { RouteErrorScreen } from "@/ui/components/errors/ErrorScreen"
import { RootRedirect } from "./RootRedirect"
import { ScenarioLayout } from "./ScenarioLayout"
import { LandingPage } from "@/pages/LandingPage"
import { BrokenOnPurpose } from "./BrokenOnPurpose"
import { OgCard } from "./OgCard"

const PlanningPage = lazy(() =>
    import("@/pages/PlanningPage").then((m) => ({ default: m.PlanningPage }))
);
const SimulationPage = lazy(() =>
    import("@/pages/SimulationPage").then((m) => ({ default: m.SimulationPage }))
);
const ProjectionPage = lazy(() =>
    import("@/pages/ProjectionPage").then((m) => ({ default: m.ProjectionPage }))
);
const DataPage = lazy(() =>
    import("@/pages/DataPage").then((m) => ({ default: m.DataPage }))
);

/**
 * Every route sits under one pathless parent whose errorElement catches
 * any screen that breaks, the landing included.
 */
export const router = createBrowserRouter([
    {
        errorElement: <RouteErrorScreen />,
        children: [
            {
                path: "/",
                element: <RootRedirect />
            },
            {
                path: "/escenario/:id",
                element: <ScenarioLayout />,
                children: [
                    { index: true, element: <Navigate to="planificacion" replace /> },
                    { path: "planificacion", element: <PlanningPage /> },
                    { path: "simulaciones", element: <SimulationPage /> },
                    { path: "proyeccion", element: <ProjectionPage /> },
                    { path: "datos", element: <DataPage /> },
                ]
            },
            {
                path: "/landing",
                element: <LandingPage />
            },
            // Development only: /dev/error breaks on purpose; /dev/og is the sharing image.
            ...(import.meta.env.DEV ? [{ path: "/dev/error", element: <BrokenOnPurpose /> }, { path: "/dev/og", element: <OgCard /> }] : []),
            {
                path: "*",
                element: <Navigate to="/" replace />
            }
        ]
    }
]);
