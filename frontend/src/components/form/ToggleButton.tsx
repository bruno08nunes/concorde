import type { MouseEventHandler } from "react";

interface ToggleButtonProps {
    onClick: MouseEventHandler<HTMLButtonElement>;
    condition: boolean;
    text: string;
}

export default function ToggleButton({
    condition,
    onClick,
    text,
}: ToggleButtonProps) {
    return (
        <button
            className={`sm:py-1 sm:px-2 px-1 rounded-xl cursor-pointer hover:bg-indigo-600 border-3 border-indigo-600 duration-[.4s] ${condition ? "bg-indigo-600" : ""}`}
            onClick={onClick}
        >
            {text}
        </button>
    );
}
