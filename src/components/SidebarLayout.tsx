import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Box,
  Calculator,
  Menu,
  MessageSquare,
  Settings2,
  Sparkles,
  TrendingUp,
  Video,
  X,
} from "lucide-react";
import type { NavSection, StudyProfile } from "../types";
import { useLanguage } from "../hooks/useLanguage";
import { EtudeLabMark } from "./EtudeLabMark";
import { SettingsButton } from "./SettingsButton";

interface SidebarLayoutProps {
  activeProfile: StudyProfile;
  nav: NavSection;
  courseCount: number;
  userEmail?: string;
  onSelectNav: (nav: NavSection) => void;
  onSwitchProfileHome: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_GROUPS: Array<{
  id: string;
  fr: string;
  en: string;
  items: Array<{ id: NavSection; fr: string; en: string; icon: typeof BookOpen }>;
}> = [
  {
    id: "study",
    fr: "Étudier",
    en: "Study",
    items: [
      { id: "library", fr: "Bibliothèque", en: "Library", icon: BookOpen },
      { id: "studio", fr: "Studio de révision", en: "Study Studio", icon: Sparkles },
      { id: "professor", fr: "Professeur IA", en: "AI Tutor", icon: MessageSquare },
    ],
  },
  {
    id: "explore",
    fr: "Explorer & pratiquer",
    en: "Explore & Practice",
    items: [
      { id: "lab3d", fr: "Lab 3D", en: "3D Lab", icon: Box },
      { id: "videos", fr: "Vidéos", en: "Videos", icon: Video },
      { id: "solver", fr: "Solveur", en: "Solver", icon: Calculator },
    ],
  },
  {
    id: "space",
    fr: "Mon espace",
    en: "My Space",
    items: [
      { id: "progress", fr: "Progression", en: "Progress", icon: TrendingUp },
      { id: "profile", fr: "Réglages du profil", en: "Profile settings", icon: Settings2 },
    ],
  },
];

const NAV_LABELS: Record<NavSection, { fr: string; en: string }> = {
  library: { fr: "Bibliothèque", en: "Library" },
  studio: { fr: "Studio de révision", en: "Study Studio" },
  professor: { fr: "Professeur IA", en: "AI Tutor" },
  lab3d: { fr: "Lab 3D", en: "3D Lab" },
  videos: { fr: "Vidéos", en: "Videos" },
  solver: { fr: "Solveur", en: "Solver" },
  progress: { fr: "Progression", en: "Progress" },
  profile: { fr: "Réglages du profil", en: "Profile settings" },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "E";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function SidebarLayout({
  activeProfile,
  nav,
  courseCount,
  userEmail,
  onSelectNav,
  onSwitchProfileHome,
  onSignOut,
  children,
}: SidebarLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();

  const handleNavClick = (id: NavSection) => {
    onSelectNav(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="lg-panel flex flex-col h-full rounded-[32px] overflow-visible">
      {/* Brand header */}
      <div className="h-[72px] px-5 flex items-center justify-between border-b border-white/55">
        <button
          type="button"
          onClick={() => handleNavClick("library")}
          className="inline-flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-full bg-white/65 border border-white/85 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_4px_12px_rgba(14,34,24,0.08)] flex items-center justify-center transition group-hover:scale-105">
            <EtudeLabMark className="w-6 h-5" />
          </div>
          <span className="text-[17px] font-semibold tracking-tight text-[#16201A]">
            ÉtudeLab
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-full text-[#435147] hover:bg-white/60 cursor-pointer"
          aria-label={t("Fermer le menu", "Close menu")}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active profile switcher card — returns to the Profile Home Page */}
      <div className="px-3.5 pt-4 pb-2">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onSwitchProfileHome();
          }}
          className="lg-subcard w-full text-left p-3 rounded-[22px] hover:bg-white/65 transition group cursor-pointer"
          title={t("Revenir à l’accueil des profils", "Back to profiles home")}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#17623D] to-[#0E4228] text-white text-xs font-semibold flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(13,63,39,0.22)]">
              {getInitials(activeProfile.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#16201A] truncate">
                {activeProfile.name}
              </p>
              <p className="text-[11px] text-[#526056] truncate">
                {activeProfile.specialty}
              </p>
            </div>
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#526056] group-hover:text-[#145937] shrink-0" />
          </div>
          <p className="text-[11px] font-medium text-[#145937] mt-2 pt-2 border-t border-[#16201A]/8">
            {t("Changer de profil", "Switch profile")}
          </p>
        </button>
      </div>

      {/* Calm grouped vertical navigation */}
      <nav
        className="flex-1 overflow-y-auto px-3.5 py-3 space-y-5"
        aria-label={t("Navigation principale", "Main navigation")}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-medium text-[#5A685E]">
              {t(group.fr, group.en)}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = nav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-full text-[13px] font-medium transition cursor-pointer ${
                    active
                      ? "lg-btn-primary text-white"
                      : "text-[#2A372F] hover:bg-white/55 hover:text-[#122018]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-white" : "text-[#4D5C52]"
                      }`}
                    />
                    <span className="truncate">{t(item.fr, item.en)}</span>
                  </span>
                  {item.id === "library" && (
                    <span
                      className={`text-[11px] tabular-nums px-2 py-0.5 rounded-full ${
                        active
                          ? "bg-white/20 text-white font-semibold"
                          : "bg-white/55 text-[#3B4940]"
                      }`}
                    >
                      {courseCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Unified Settings trigger (Language, Theme & Sign out) */}
      <div className="p-3.5 border-t border-white/55">
        <SettingsButton
          variant="row"
          placement="top-left"
          userEmail={userEmail}
          onSignOut={onSignOut}
        />
      </div>
    </div>
  );

  return (
    <div className="lg-app-shell etudelab-canvas relative min-h-screen text-[#16201A] flex">
      {/* Delicate global drafting grid */}
      <div
        aria-hidden="true"
        className="etudelab-canvas-grid pointer-events-none fixed inset-0 z-0 opacity-75"
      />

      {/* Desktop persistent floating Liquid Glass sidebar */}
      <aside className="hidden lg:block w-[276px] shrink-0 sticky top-0 h-screen p-4 pr-2 z-30 print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over glass drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex p-3">
          <div
            className="fixed inset-0 bg-[#102018]/35 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[276px] max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main serene workspace column */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Mobile header bar */}
        <header className="sticky top-0 z-30 mx-3 mt-3 px-4 h-14 flex items-center justify-between gap-4 rounded-full lg-panel lg:hidden print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-1 rounded-full text-[#16201A] hover:bg-white/60 cursor-pointer"
              aria-label={t("Ouvrir le menu", "Open menu")}
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-[#16201A] truncate">
              {t(NAV_LABELS[nav].fr, NAV_LABELS[nav].en)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSwitchProfileHome}
              className="px-3.5 py-1.5 rounded-full liquid-glass-btn text-xs font-medium text-[#145937] whitespace-nowrap cursor-pointer"
            >
              {t("Profils", "Profiles")}
            </button>
            <SettingsButton
              variant="icon"
              placement="bottom-right"
              userEmail={userEmail}
              onSignOut={onSignOut}
            />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-7 py-5 sm:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
