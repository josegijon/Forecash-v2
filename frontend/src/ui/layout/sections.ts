/**
 * The app's four sections. Each owns a track colour (see --color-track-*
 * in index.css): the active item is painted in it, like a platform sign.
 * `short` is the label in the mobile bottom bar, where full names don't fit.
 */
export const SECTIONS = [
    { path: "planificacion", label: "Planificación", short: "Plan", track: "bg-track-planificacion" },
    { path: "simulaciones", label: "Simulaciones", short: "Simulaciones", track: "bg-track-simulaciones" },
    { path: "proyeccion", label: "Proyección", short: "Proyección", track: "bg-track-proyeccion" },
    { path: "datos", label: "Datos", short: "Datos", track: "bg-track-datos" },
] as const;
