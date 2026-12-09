import { Menu } from "lucide-react";

import { ScenarioSelector } from "./ScenarioSelector";

interface HeaderProps {
    onMenuClick: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => (
    // Mobile only: on wide screens the rail holds the scenario.
    <header className="sticky top-0 z-30 bg-background lg:hidden">
        <div className="mx-auto flex max-w-[1344px] items-center gap-3 px-4 py-4 md:px-8">
            <button
                type="button"
                onClick={onMenuClick}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-board text-board-glyph cursor-pointer"
                aria-label="Abrir menú"
            >
                <Menu size={20} />
            </button>

            <ScenarioSelector placement="bar" />
        </div>
    </header>
);
