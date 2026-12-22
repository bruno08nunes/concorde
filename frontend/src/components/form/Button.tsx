import type { MouseEventHandler } from "react";

interface ToggleButtonProps {
    onClick: MouseEventHandler<HTMLButtonElement>;
    text: string;
    disabled?: boolean;
}

export default function Button({
    onClick,
    text,
    disabled
}: ToggleButtonProps) {
    return (
        <button
            className="py-1 px-2 rounded-xl enabled:cursor-pointer hover:bg-indigo-600 border-3 border-indigo-600 duration-[.4s] disabled:border-slate-700 disabled:hover:bg-transparent disabled:text-slate-400"
            onClick={onClick}
            disabled={disabled}
        >
            {text}
        </button>
    );
}
