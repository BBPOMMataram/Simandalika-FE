"use client";

interface ToggleSwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
    size?: "sm" | "md";
    ariaLabel?: string;
    title?: string;
}

export default function ToggleSwitch({
    checked,
    onChange,
    disabled = false,
    size = "sm",
    ariaLabel,
    title,
}: ToggleSwitchProps) {
    const trackClasses =
        size === "md"
            ? "h-6 w-11"
            : "h-5 w-9";
    const knobClasses =
        size === "md"
            ? checked
                ? "h-5 w-5 translate-x-5"
                : "h-5 w-5 translate-x-0.5"
            : checked
            ? "h-4 w-4 translate-x-4"
            : "h-4 w-4 translate-x-0.5";

    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={ariaLabel}
            title={title}
            disabled={disabled}
            onClick={(e) => {
                e.stopPropagation();
                if (!disabled) onChange(!checked);
            }}
            className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${trackClasses} ${
                checked ? "bg-emerald-500" : "bg-slate-300"
            } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
            <span
                className={`inline-block rounded-full bg-white shadow-sm transition-transform duration-200 ${knobClasses}`}
            />
        </button>
    );
}
