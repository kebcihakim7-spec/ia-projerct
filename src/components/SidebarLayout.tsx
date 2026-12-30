import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Box,
  Calculator,
  LogOut,
  Menu,
  MessageSquare,
  Settings2,
  Sparkles,
  TrendingUp,
  Video,
  X,
} from "lucide-react";
import type { NavSection, StudyProfile } from "../types";
import { EtudeLabMark } from "./EtudeLabMark";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarLayoutProps {
  activeProfile: StudyProfile;
  nav: NavSection;
  courseCount: number;
  onSelectNav: (nav: NavSection) => void;
  onSwitchProfileHome: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: NavSection; label: string; icon: typeof BookOpen }>;
}> = [
  {
    title: "Étudier",
    items: [
      { id: "library", label: "Bibliothèque", icon: BookOpen },
      { id: "studio", label: "Studio de révision", icon: Sparkles },
      { id: "professor", label: "Professeur IA", icon: MessageSquare },
    ],
  },
  {
    title: "Explorer & pratiquer",
    items: [
      { id: "lab3d", label: "Lab 3D", icon: Box },
      { id: "videos", label: "Vidéos", icon: Video },
      { id: "solver", label: "Solveur", icon: Calculator },
    ],
  },
  {
    title: "Mon espace",
    items: [
      { id: "progress", label: "Progression", icon: TrendingUp },
      { id: "profile", label: "Réglages du profil", icon: Settings2 },
    ],
  },
];

const NAV_LABELS: Record<NavSection, string> = {
  library: "Bibliothèque",
  studio: "Studio de révision",
  professor: "Professeur IA",
  lab3d: "Lab 3D",
  videos: "Vidéos",
  solver: "Solveur",
  progress: "Progression",
  profile: "Réglages du profil",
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
  onSelectNav,
  onSwitchProfileHome,
  onSignOut,
  children,
}: SidebarLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (id: NavSection) => {
    onSelectNav(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="lg-panel flex flex-col h-full rounded-[32px] overflow-hidden">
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
          aria-label="Fermer le menu"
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
          title="Revenir à l'accueil des profils"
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
            Changer de profil
          </p>
        </button>
      </div>

      {/* Calm grouped vertical navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-3 space-y-5" aria-label="Navigation principale">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-medium text-[#5A685E]">
              {group.title}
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
                    <span className="truncate">{item.label}</span>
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

      {/* Subtle footer theme switch & sign-out */}
      <div className="p-3.5 border-t border-white/55 space-y-2">
        <ThemeToggle variant="full" />
        <button
          type="button"
          onClick={onSignOut}
          className="liquid-glass-btn w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium text-[#36443B] dark:text-[#CAD8CE] hover:text-[#8E2424] transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Se déconnecter</span>
        </button>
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
      <aside className="hidden lg:block w-[276px] shrink-0 sticky top-0 h-screen p-4 pr-2 z-20 print:hidden">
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
        <header className="sticky top-0 z-20 mx-3 mt-3 px-4 h-14 flex items-center justify-between gap-4 rounded-full lg-panel lg:hidden print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-1 rounded-full text-[#16201A] hover:bg-white/60 cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-[#16201A] truncate">
              {NAV_LABELS[nav]}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle variant="icon" />
            <button
              type="button"
              onClick={onSwitchProfileHome}
              className="px-3.5 py-1.5 rounded-full liquid-glass-btn text-xs font-medium text-[#145937] whitespace-nowrap cursor-pointer"
            >
              Profils
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-7 py-5 sm:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
