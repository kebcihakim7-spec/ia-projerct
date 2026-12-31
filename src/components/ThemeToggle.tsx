import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Monitor } from "lucide-react";
import { useTheme, type ThemeMode } from "../hooks/useTheme";
import { useLanguage } from "../hooks/useLanguage";

interface ThemeToggleProps {
  variant?: "pill" | "icon" | "full";
  className?: string;
}

function SunGlyph({ active, isDarkSurface }: { active: boolean; isDarkSurface: boolean }) {
  const gradId = useId();
  return (
    <span className="relative inline-flex items-center justify-center w-[18px] h-[18px]" aria-hidden="true">
      {active && (
        <span
          className={`absolute inset-[-3px] rounded-full pointer-events-none ${
            isDarkSurface
              ? "bg-[radial-gradient(circle,rgba(255,216,102,0.72)_0%,rgba(255,176,32,0.32)_48%,rgba(255,160,20,0)_76%)] animate-solar-pulse"
              : "bg-[radial-gradient(circle,rgba(255,198,64,0.62)_0%,rgba(245,158,11,0.28)_50%,rgba(245,158,11,0)_78%)] animate-solar-pulse"
          }`}
        />
      )}
      <svg
        viewBox="0 0 24 24"
        className={`relative w-[16px] h-[16px] transition-all duration-300 ${
          active
            ? "drop-shadow-[0_0_5px_rgba(255,196,46,0.95)]"
            : isDarkSurface
              ? "opacity-70 group-hover/slot:opacity-100"
              : "opacity-60 group-hover/slot:opacity-100"
        }`}
        fill="none"
      >
        <defs>
          <radialGradient id={gradId} cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor={active ? "#FFFDF0" : isDarkSurface ? "#FFE58F" : "#F59E0B"} />
            <stop offset="48%" stopColor={active ? "#FFD24C" : isDarkSurface ? "#E6B84A" : "#D97706"} />
            <stop offset="100%" stopColor={active ? "#F59E0B" : isDarkSurface ? "#B7811E" : "#B45309"} />
          </radialGradient>
        </defs>
        {/* 16 alternating futuristic precision rays */}
        <g
          className={active ? "animate-solar-spin origin-center" : ""}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          stroke={active ? (isDarkSurface ? "#FFE078" : "#F59E0B") : isDarkSurface ? "#D8B96A" : "#B45309"}
          strokeLinecap="round"
        >
          {/* 8 primary long rays */}
          <path
            d="M12 1.8v2.7M12 19.5v2.7M1.8 12h2.7M19.5 12h2.7M4.79 4.79l1.91 1.91M17.3 17.3l1.91 1.91M19.21 4.79l-1.91 1.91M6.7 17.3l-1.91 1.91"
            strokeWidth="1.65"
          />
          {/* 8 secondary fine rays */}
          <path
            d="M8.1 2.6l.75 1.8M15.9 2.6l-.75 1.8M2.6 8.1l1.8.75M2.6 15.9l1.8-.75M21.4 8.1l-1.8.75M21.4 15.9l-1.8-.75M8.1 21.4l.75-1.8M15.9 21.4l-.75-1.8"
            strokeWidth="1.15"
            opacity="0.88"
          />
        </g>
        {/* Luminous solar core + subtle futuristic outer ring */}
        <circle
          cx="12"
          cy="12"
          r="5.6"
          stroke={active ? (isDarkSurface ? "rgba(255,244,196,0.55)" : "rgba(251,191,36,0.55)") : "none"}
          strokeWidth="0.65"
        />
        <circle cx="12" cy="12" r="4.25" fill={`url(#${gradId})`} />
      </svg>
    </span>
  );
}

function MoonStarsGlyph({ active, isDarkSurface }: { active: boolean; isDarkSurface: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-[14px] h-[14px] transition-all duration-200 ${
        active
          ? "text-[#F8FBFF] drop-shadow-[0_0_5px_rgba(147,197,253,0.9)]"
          : isDarkSurface
            ? "text-[#B6CBEB]/65 group-hover/slot:text-[#F0F6FF]"
            : "text-[#3B5998]/60 group-hover/slot:text-[#1E3A8A]"
      }`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.6 3.5a8.6 8.6 0 1 0 6.9 13.7A7.2 7.2 0 0 1 13.6 3.5Z" />
      <path d="M17.2 5.4l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55.55-1.45Z" />
      <path d="M20.1 9.6l.38.95.95.38-.95.38-.38.95-.38-.95-.95-.38.95-.38.38-.95Z" />
      <path d="M15.5 9.8l.3.78.78.3-.78.3-.3.78-.3-.78-.78-.3.78-.3.3-.78Z" />
    </svg>
  );
}

const MODES: ThemeMode[] = ["light", "system", "dark"];
const LABELS: Record<ThemeMode, string> = {
  light: "Clair",
  system: "Système",
  dark: "Sombre",
};

const SLOT = 28;
const PAD = 3;
const EXPANDED_W = SLOT * 3 + PAD * 2; // 90px
const COLLAPSED_W = SLOT + PAD * 2; // 34px
const AUTO_CLOSE_MS = 2200; // Calm wait before retracting

export function ThemeToggle({ variant = "pill", className = "" }: ThemeToggleProps) {
  const { theme, isDark, setTheme } = useTheme();
  const { t } = useLanguage();
  const modeLabel = (m: ThemeMode) =>
    m === "light" ? t("Clair", "Light") : m === "system" ? t("Système", "System") : t("Sombre", "Dark");
  const [open, setOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const hoveringRef = useRef(false);

  const activeIdx = MODES.indexOf(theme);
  const currentOffset = open ? activeIdx * SLOT : 0;

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = (delay = AUTO_CLOSE_MS) => {
    clearCloseTimer();
    if (hoveringRef.current) return;
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, delay);
  };

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: globalThis.PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        clearCloseTimer();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDocDown);
    return () => document.removeEventListener("pointerdown", onDocDown);
  }, [open]);

  useEffect(() => () => clearCloseTimer(), []);

  const handleOpen = () => {
    setOpen(true);
    scheduleClose(AUTO_CLOSE_MS);
  };

  const handleSelect = (mode: ThemeMode) => {
    setTheme(mode);
    // Keep the bar open long enough to appreciate the sliding animation before retracting
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      if (!hoveringRef.current) {
        setOpen(false);
      }
      closeTimerRef.current = null;
    }, AUTO_CLOSE_MS);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      clearCloseTimer();
      setOpen(false);
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setOpen(true);
      handleSelect(MODES[Math.min(2, activeIdx + 1)]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setOpen(true);
      handleSelect(MODES[Math.max(0, activeIdx - 1)]);
    }
  };

  const renderGlyph = (mode: ThemeMode, isActive: boolean) => {
    if (mode === "light") return <SunGlyph active={isActive} isDarkSurface={isDark} />;
    if (mode === "system") {
      return (
        <Monitor
          className={`w-[13px] h-[13px] transition-all duration-200 ${
            isActive
              ? isDark
                ? "text-[#A7F3D0] drop-shadow-[0_0_4px_rgba(110,231,183,0.75)]"
                : "text-[#145937]"
              : isDark
                ? "text-[#A9BCB2]/60 group-hover/slot:text-[#A7F3D0]"
                : "text-[#4B5950]/65 group-hover/slot:text-[#145937]"
          }`}
        />
      );
    }
    return (
      <MoonStarsGlyph
        active={isActive}
        isDarkSurface={isDark || (isActive && theme === "dark")}
      />
    );
  };

  const control = (
    <div
      ref={rootRef}
      onMouseEnter={() => {
        hoveringRef.current = true;
        clearCloseTimer();
      }}
      onMouseLeave={() => {
        hoveringRef.current = false;
        if (open) scheduleClose(AUTO_CLOSE_MS);
      }}
      onKeyDown={handleKeyDown}
      className={`relative inline-flex items-center justify-end ${className}`}
      style={{ height: `${COLLAPSED_W}px` }}
    >
      <div
        data-mode={theme}
        data-open={open ? "true" : "false"}
        role={open ? "radiogroup" : undefined}
        aria-label={t("Choisir le thème", "Choose theme")}
        className="theme-slider-track relative flex items-center rounded-full overflow-hidden select-none"
        style={{
          width: `${open ? EXPANDED_W : COLLAPSED_W}px`,
          height: `${COLLAPSED_W}px`,
          padding: `${PAD}px`,
        }}
      >
        {/* Animated sliding glass orb */}
        <span
          aria-hidden="true"
          data-mode={theme}
          className="theme-slider-thumb pointer-events-none absolute top-[3px] left-[3px] flex items-center justify-center rounded-full"
          style={{
            width: `${SLOT}px`,
            height: `${SLOT}px`,
            transform: `translateX(${currentOffset}px)`,
          }}
        >
          {renderGlyph(theme, true)}
        </span>

        {/* Collapsed trigger button */}
        {!open ? (
          <button
            type="button"
            onClick={handleOpen}
            aria-label={t(`Thème : ${LABELS[theme]}. Cliquer pour changer.`, `Theme: ${modeLabel(theme)}. Click to change.`)}
            title={t(`Thème : ${LABELS[theme]}`, `Theme: ${modeLabel(theme)}`)}
            className="relative z-10 w-full h-full rounded-full cursor-pointer focus:outline-none"
          />
        ) : (
          /* Expanded simple clickable mode buttons — clicking slides the orb smoothly */
          <div className="relative z-10 grid grid-cols-3 items-center w-full h-full">
            {MODES.map((m) => {
              const active = theme === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={t(`Mode ${LABELS[m]}`, `${modeLabel(m)} mode`)}
                  title={t(`Mode ${LABELS[m]}`, `${modeLabel(m)} mode`)}
                  onClick={() => handleSelect(m)}
                  className="group/slot flex items-center justify-center rounded-full cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#145937]/50 dark:focus-visible:ring-[#60A5FA]/60"
                  style={{ width: `${SLOT}px`, height: `${SLOT}px` }}
                >
                  <span className={active ? "opacity-0" : "opacity-100 transition-opacity duration-200"}>
                    {renderGlyph(m, false)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (variant === "full") {
    return (
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-medium text-[#4B5950] dark:text-[#97AA9E] pl-1 whitespace-nowrap">
          {t("Thème", "Theme")} · <span className="text-[#16201A] dark:text-[#E7EFE9]">{modeLabel(theme)}</span>
        </span>
        {control}
      </div>
    );
  }

  return control;
}
