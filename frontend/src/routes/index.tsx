import { lazy } from "react"
import { createBrowserRouter, Navigate } from "react-router"
import { ErrorScreen } from "@/ui/components/errors/ErrorScreen"
import { RootRedirect } from "./RootRedirect"
import { ScenarioLayout } from "./ScenarioLayout"
import { LandingPage } from "@/pages/LandingPage"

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

export const router = createBrowserRouter([
    {
        path: "/",
        element: <RootRedirect />
    },
    {
        path: "/escenario/:id",
        element: <ScenarioLayout />,
        errorElement: <ErrorScreen />,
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
    {
        path: "*",
        element: <Navigate to="/" replace />
    }
]);
