import { NavLink, useParams } from "react-router";

import logo from "@/assets/images/logo.svg";
import { ScenarioSelector } from "./ScenarioSelector";

/**
 * Mobile only (the rail holds both on wide screens): a black bar with the
 * logo, which goes to Planificación, and the scenario selector. The
 * sections are in the bottom bar.
 */
export const Header = () => {
    const { id } = useParams();

    return (
        <header className="sticky top-0 z-30 bg-board lg:hidden">
            <div className="mx-auto flex max-w-[1344px] items-center gap-2 px-3 py-2.5 md:px-8">
                <NavLink
                    to={`/escenario/${id}/planificacion`}
                    aria-label="Forecash, ir a Planificación"
                    className="shrink-0 rounded-sm focus-visible:outline-signal"
                >
                    <img src={logo} alt="" className="w-10" />
                </NavLink>
                <ScenarioSelector placement="bar" />
            </div>
        </header>
    );
};
