import { useEffect, useRef, type TextareaHTMLAttributes } from "react";

export default function TextArea({
    onKeyDown,
    onInput,
    value,
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const textarea = textareaRef.current;

        if (!textarea) return;

        textarea.style.height = "auto";
        textarea.style.height = `${Math.min(textarea.scrollHeight, 100)}px`;

        return () => {
            textarea.style.height = "auto";
        };
    }, [value]);

    return (
        <textarea
            ref={textareaRef}
            id="message"
            name="message"
            className="flex-1 p-1 focus:outline-0 overflow-y-auto max-h-48 resize-none h-9.5 custom-scrollbar sm:text-base text-sm"
            onInput={onInput}
            placeholder="Digite..."
            rows={1}
            onKeyDown={onKeyDown}
            value={value}
        ></textarea>
    );
}
