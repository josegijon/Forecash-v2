import { useNavigate } from "react-router";
import { ArrowRight } from "lucide-react";

import logo from "@/assets/images/logo.svg";
import { openSampleScenario } from "@/services";
import { useCashflowStore, useScenarioStore } from "@/store";
import { SampleBoard } from "@/ui/components/landing/SampleBoard";

type Section = "planificacion" | "simulaciones" | "proyeccion";

const SECTIONS: Record<Section, { name: string; track: string }> = {
    planificacion: { name: "Planificación", track: "bg-track-planificacion" },
    simulaciones: { name: "Simulaciones", track: "bg-track-simulaciones" },
    proyeccion: { name: "Proyección", track: "bg-track-proyeccion" },
};

/** The questions people arrive with, each with the section of the app that answers it. */
const QUESTIONS: { q: string; section: Section }[] = [
    { q: "¿Cuánto me queda libre cada mes?", section: "planificacion" },
    { q: "¿Llego a fin de mes si me mudo a un piso más caro?", section: "simulaciones" },
    { q: "¿Puedo cambiar de trabajo aunque cobre menos?", section: "simulaciones" },
    { q: "¿Cuánto aguanto si me quedo sin trabajo?", section: "simulaciones" },
    { q: "¿En qué mes me quedo sin dinero si sigo así?", section: "proyeccion" },
    { q: "¿Cuándo tendré ahorrada la entrada del piso?", section: "proyeccion" },
];

const STEPS: { section: Section; what: string }[] = [
    { section: "planificacion", what: "Apunta lo que tienes hoy en la cuenta y lo que entra y sale: nómina, alquiler, suscripciones, pagos de una vez." },
    { section: "simulaciones", what: "Prueba un cambio sin tocar tu plan y mira cuánto ganas o pierdes, y qué partida lo explica." },
    { section: "proyeccion", what: "Ve adónde llegas, cuál será tu punto más bajo y en qué mes alcanzas tu objetivo." },
];

const PROMISES = ["Sin cuenta ni contraseña", "Tus datos no salen de tu navegador", "Gratis, sin anuncios ni partes de pago"];

const sectionTitle = "font-display text-[28px] font-bold uppercase leading-tight tracking-[0.04em] md:text-[34px]";

/**
 * The way into the station: the question, a live example board built from
 * the app's own pieces, the questions it answers by section, how the three
 * sections work, and each promise said once.
 */
export const LandingPage = () => {
    const navigate = useNavigate();
    const hasData = useCashflowStore((s) => Object.values(s.items).some((list) => list.length > 0));

    const start = () => {
        const { activeScenarioId } = useScenarioStore.getState();
        navigate(`/escenario/${activeScenarioId}/planificacion`);
    };
    const tryExample = () => navigate(`/escenario/${openSampleScenario()}/proyeccion`);

    return (
        <div className="min-h-dvh bg-background font-sans text-board">
            {/* ── Top bar ── */}
            <header className="bg-board text-board-glyph">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 md:px-8">
                    <span className="flex items-center gap-1">
                        <img src={logo} alt="" className="-my-1 w-10 object-contain" />
                        <span className="font-display text-[28px] font-semibold leading-none tracking-[0.01em]">Forecash</span>
                    </span>
                    <button
                        type="button"
                        onClick={start}
                        className="h-10 rounded-[3px] border border-board-line px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] hover:bg-board-line cursor-pointer focus-visible:outline-signal"
                    >
                        {hasData ? "Volver a mi plan" : "Entrar"}
                    </button>
                </div>
            </header>

            <main>
                {/* ── Hero ── */}
                <section aria-labelledby="hero-title" className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-12 pb-16 md:px-8 md:pt-20 md:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-16">
                    <div>
                        <h1 id="hero-title" className="font-display text-[44px] font-bold uppercase leading-[0.98] tracking-[0.01em] text-balance md:text-[68px]">
                            ¿Llego a fin de mes si hago este cambio?
                        </h1>
                        <p className="mt-5 max-w-[46ch] text-[18px] leading-relaxed text-hall-700 text-pretty">
                            Apunta lo que entra y lo que sale, y mira mes a mes hasta dónde te lleva. Sin cuenta, en tu navegador.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={start}
                                className="inline-flex h-12 items-center gap-2 rounded-[3px] bg-signal px-6 font-display text-[18px] font-bold uppercase tracking-[0.08em] text-board hover:brightness-95 cursor-pointer"
                            >
                                {hasData ? "Volver a mi plan" : "Empezar"}
                                <ArrowRight size={18} aria-hidden />
                            </button>
                            <button
                                type="button"
                                onClick={tryExample}
                                className="inline-flex h-12 items-center rounded-[3px] border border-board px-5 font-display text-[17px] font-semibold uppercase tracking-[0.08em] hover:bg-hall-50 cursor-pointer"
                            >
                                Probar con un ejemplo
                            </button>
                        </div>
                    </div>
                    <SampleBoard />
                </section>

                {/* ── Questions ── */}
                <section aria-labelledby="questions-title" className="bg-board text-board-glyph">
                    <div className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
                        <h2 id="questions-title" className={`${sectionTitle} text-signal`}>Preguntas que responde</h2>
                        <ul className="mt-6">
                            {QUESTIONS.map(({ q, section }) => (
                                <li key={q} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-t border-board-line py-3.5 last:border-b">
                                    <span className="text-[18px] font-semibold md:text-[20px]">{q}</span>
                                    <span className="flex items-center gap-2 font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-board-muted">
                                        <span aria-hidden className={`h-4 w-1.5 rounded-[1px] ${SECTIONS[section].track}`} />
                                        {SECTIONS[section].name}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* ── How it works ── */}
                <section aria-labelledby="how-title" className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
                    <h2 id="how-title" className={sectionTitle}>Cómo funciona</h2>
                    <ol className="mt-6 grid gap-4 md:grid-cols-3">
                        {STEPS.map(({ section, what }) => (
                            <li key={section} className="rounded-md bg-hall-50 px-5 pt-0 pb-5">
                                <span aria-hidden className={`block h-1.5 w-12 rounded-b-[2px] ${SECTIONS[section].track}`} />
                                <h3 className="mt-4 font-display text-[24px] font-bold uppercase tracking-[0.04em]">{SECTIONS[section].name}</h3>
                                <p className="mt-1.5 text-[16px] leading-relaxed text-hall-700 text-pretty">{what}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* ── Promises ── */}
                <section aria-label="Promesas" className="border-y border-hall-300">
                    <ul className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-3 px-5 py-8 md:grid-cols-3 md:px-8">
                        {PROMISES.map((p) => (
                            <li key={p} className="flex items-center gap-3 font-display text-[20px] font-semibold uppercase tracking-[0.04em]">
                                <span aria-hidden className="h-3 w-3 shrink-0 rounded-[2px] bg-on-time" />
                                {p}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Last call ── */}
                <section className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-5 py-14 md:px-8">
                    <p className={sectionTitle}>Tu próxima decisión, antes de tomarla.</p>
                    <button
                        type="button"
                        onClick={start}
                        className="inline-flex h-12 items-center gap-2 rounded-[3px] bg-signal px-6 font-display text-[18px] font-bold uppercase tracking-[0.08em] text-board hover:brightness-95 cursor-pointer"
                    >
                        {hasData ? "Volver a mi plan" : "Empezar"}
                        <ArrowRight size={18} aria-hidden />
                    </button>
                </section>
            </main>

            {/* ── Footer ── */}
            <footer className="bg-board text-board-muted">
                <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-6 text-sm md:px-8">
                    <span className="flex items-center gap-2">
                        <img src={logo} alt="" className="w-8 object-contain" />
                        <span className="font-display text-[20px] font-semibold text-board-glyph">Forecash</span>
                    </span>
                    <span>Forecash no es asesoramiento financiero.</span>
                    <span className="tabular-nums">© {new Date().getFullYear()}</span>
                </div>
            </footer>
        </div>
    );
};
