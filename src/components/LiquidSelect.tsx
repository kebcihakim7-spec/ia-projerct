import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface LiquidSelectOption {
  value: string;
  label: string;
}

interface LiquidSelectProps {
  value: string;
  options: LiquidSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
  /** Compact rounded-xl form input style (default) or pill trigger */
  shape?: "input" | "pill";
}

export function LiquidSelect({
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
  shape = "input",
}: LiquidSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: globalThis.PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDocDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onDocDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const active = options.find((o) => o.value === value);
  const triggerShape =
    shape === "pill"
      ? "liquid-glass-btn rounded-full px-4 py-2 text-xs font-medium"
      : "lg-input rounded-xl px-3 py-2.5 text-sm font-normal";

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`${triggerShape} w-full flex items-center justify-between gap-2 text-left text-[#161B1A] dark:text-[#EDF0F1] transition cursor-pointer ${
          open ? "border-[#145937]/55 ring-2 ring-[#145937]/15 dark:border-[#6EE7B7]/45 dark:ring-[#6EE7B7]/15" : ""
        }`}
      >
        <span className="truncate">{active ? active.label : value}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#586361] dark:text-[#98A4A8] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[#145937] dark:text-[#6EE7B7]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="animate-dropdown-liquid absolute left-0 right-0 mt-1.5 p-1.5 rounded-[20px] lg-panel z-50 max-h-56 overflow-y-auto space-y-0.5 shadow-[0_20px_48px_rgba(12,16,20,0.22)] dark:shadow-[0_24px_56px_rgba(0,0,0,0.62)]"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs sm:text-[13px] text-left transition cursor-pointer ${
                  selected
                    ? "bg-[#145937]/12 dark:bg-[#34D399]/18 text-[#145937] dark:text-[#6EE7B7] font-semibold"
                    : "text-[#222B29] dark:text-[#DCE4E6] hover:bg-black/5 dark:hover:bg-white/10 font-medium"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
