import { useEffect, useRef, useState } from "react";
import { Globe, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "../hooks/useTheme";
import { useLanguage, type AppLanguage } from "../hooks/useLanguage";

interface SettingsButtonProps {
  /** Compact circular gear button (header/mobile) or full row trigger (sidebar footer) */
  variant?: "icon" | "row";
  /** Direction where the popover opens */
  placement?: "bottom-right" | "top-left";
  /** Optional account email displayed above sign-out */
  userEmail?: string;
  /** If provided, displays the Sign out button inside the Settings menu */
  onSignOut?: () => void;
  className?: string;
}

const THEME_OPTIONS: Array<{ mode: ThemeMode; icon: typeof Sun; fr: string; en: string }> = [
  { mode: "light", icon: Sun, fr: "Clair", en: "Light" },
  { mode: "system", icon: Monitor, fr: "Système", en: "System" },
  { mode: "dark", icon: Moon, fr: "Sombre", en: "Dark" },
];

const LANG_OPTIONS: Array<{ code: AppLanguage; label: string; short: string }> = [
  { code: "fr", label: "Français", short: "FR" },
  { code: "en", label: "English", short: "EN" },
];

export function SettingsButton({
  variant = "icon",
  placement = "bottom-right",
  userEmail,
  onSignOut,
  className = "",
}: SettingsButtonProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();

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

  const popoverPos =
    placement === "top-left"
      ? "left-0 right-0 bottom-[calc(100%+10px)]"
      : "right-0 top-[calc(100%+10px)] w-[272px]";

  return (
    <div ref={rootRef} className={`relative ${variant === "row" ? "w-full" : "inline-flex"} ${className}`}>
      {variant === "row" ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="liquid-glass-btn w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium text-[#2A372F] dark:text-[#DCE4E2] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Settings
              className={`w-3.5 h-3.5 text-[#145937] dark:text-[#6EE7B7] transition-transform duration-300 ${
                open ? "rotate-45" : ""
              }`}
            />
            <span>{t("Paramètres", "Settings")}</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5B6563] dark:text-[#98A4A8]">
            {lang.toUpperCase()}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={t("Ouvrir les paramètres", "Open settings")}
          title={t("Paramètres", "Settings")}
          className="liquid-glass-btn w-9 h-9 rounded-full inline-flex items-center justify-center text-[#2D3C33] dark:text-[#DCE4E2] hover:text-[#145937] dark:hover:text-[#6EE7B7] cursor-pointer shrink-0"
        >
          <Settings
            className={`w-4 h-4 transition-transform duration-300 ${open ? "rotate-45 text-[#145937] dark:text-[#6EE7B7]" : ""}`}
          />
        </button>
      )}

      {open && (
        <div
          role="menu"
          aria-label={t("Paramètres de l’application", "Application settings")}
          className={`animate-dropdown-liquid absolute z-50 ${popoverPos} p-3.5 rounded-[24px] lg-panel space-y-3.5 shadow-[0_22px_54px_rgba(12,16,20,0.22)] dark:shadow-[0_26px_62px_rgba(0,0,0,0.58)]`}
          style={{ transformOrigin: placement === "top-left" ? "bottom left" : "top right" }}
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[#161B1A] dark:text-[#F1F4F4]">
              {t("Paramètres", "Settings")}
            </span>
            {userEmail && (
              <span className="text-[10px] text-[#5B6563] dark:text-[#98A4A8] truncate max-w-[145px]">
                {userEmail}
              </span>
            )}
          </div>

          {/* Language selector */}
          <div className="space-y-1.5">
            <p className="px-1 flex items-center gap-1.5 text-[11px] font-medium text-[#4F5B58] dark:text-[#9FAAB0]">
              <Globe className="w-3 h-3 text-[#145937] dark:text-[#6EE7B7]" />
              <span>{t("Langue du site", "Site language")}</span>
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-black/5 dark:bg-white/8">
              {LANG_OPTIONS.map((opt) => {
                const active = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => setLang(opt.code)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                      active
                        ? "bg-white dark:bg-white/16 text-[#145937] dark:text-[#6EE7B7] shadow-xs"
                        : "text-[#515C5A] dark:text-[#A8B3B8] hover:text-[#161B1A] dark:hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Appearance selector */}
          <div className="space-y-1.5">
            <p className="px-1 text-[11px] font-medium text-[#4F5B58] dark:text-[#9FAAB0]">
              {t("Apparence", "Appearance")}
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-black/5 dark:bg-white/8">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => setTheme(opt.mode)}
                    className={`inline-flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-2xl text-[10px] font-medium transition cursor-pointer ${
                      active
                        ? "bg-white dark:bg-white/16 text-[#161B1A] dark:text-white shadow-xs"
                        : "text-[#55605E] dark:text-[#A2AEB2] hover:text-[#161B1A] dark:hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        active && opt.mode === "light"
                          ? "text-[#F59E0B]"
                          : active && opt.mode === "dark"
                            ? "text-[#60A5FA]"
                            : active
                              ? "text-[#145937] dark:text-[#6EE7B7]"
                              : ""
                      }`}
                    />
                    <span>{t(opt.fr, opt.en)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sign out inside Settings */}
          {onSignOut && (
            <div className="pt-2 border-t border-black/8 dark:border-white/10">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium text-[#8E2424] dark:text-[#F3A1A1] bg-[#8E2424]/6 dark:bg-[#F3A1A1]/10 hover:bg-[#8E2424]/12 dark:hover:bg-[#F3A1A1]/18 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t("Déconnexion", "Sign out")}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
