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
    <div className="flex flex-col h-full bg-[#FBF7EF] border-r border-[#DDD3C2]">
      {/* Brand header */}
      <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#EAE1D1]">
        <button
          type="button"
          onClick={() => handleNavClick("library")}
          className="inline-flex items-center gap-2.5 cursor-pointer"
        >
          <EtudeLabMark className="w-7 h-6" />
          <span className="font-display text-lg font-bold tracking-tight text-[#231C15]">
            Étude Lab
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#635748] hover:bg-[#EFE8DC] cursor-pointer"
          aria-label="Fermer le menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active profile switcher card — returns to the Profile Home Page */}
      <div className="px-4 pt-4 pb-2">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onSwitchProfileHome();
          }}
          className="w-full text-left p-3 rounded-xl bg-[#FFFDF8] border border-[#DDD3C2] hover:border-[#1E7C4D] transition group cursor-pointer"
          title="Revenir à l'accueil des profils"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#E8F3EC] text-[#175938] font-display text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(activeProfile.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#231C15] truncate">
                {activeProfile.name}
              </p>
              <p className="text-[11px] text-[#8A7D6C] truncate">
                {activeProfile.specialty}
              </p>
            </div>
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#9A8D7B] group-hover:text-[#1E7C4D] shrink-0" />
          </div>
          <p className="text-[11px] font-medium text-[#1E7C4D] mt-2 pt-2 border-t border-[#F0E9DC]">
            Changer de profil
          </p>
        </button>
      </div>

      {/* Calm grouped vertical navigation */}
      <nav className="flex-1 overflow-y-auto px-4 py-3 space-y-5" aria-label="Navigation principale">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-medium text-[#9A8D7B]">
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
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition cursor-pointer ${
                    active
                      ? "bg-[#E6F2EA] text-[#165938]"
                      : "text-[#54483B] hover:bg-[#EFE8DC]/80 hover:text-[#231C15]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-[#1E7C4D]" : "text-[#8A7D6C]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === "library" && (
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? "text-[#1E7C4D] font-semibold" : "text-[#9A8D7B]"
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

      {/* Subtle footer sign-out */}
      <div className="p-4 border-t border-[#EAE1D1]">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#635748] hover:text-[#9E2A2B] hover:bg-[#FAEDED] transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Se déconnecter</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4EFE6] text-[#231C15] flex">
      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F1811]/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main serene workspace column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Lightweight mobile/desktop breadcrumb bar (no horizontal tab clutter) */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[#F4EFE6]/92 backdrop-blur-sm border-b border-[#E3DACB] lg:hidden print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-2 rounded-lg text-[#231C15] hover:bg-[#EAE2D3] cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-sm font-semibold text-[#231C15] truncate">
              {NAV_LABELS[nav]}
            </span>
          </div>
          <button
            type="button"
            onClick={onSwitchProfileHome}
            className="text-xs font-medium text-[#1E7C4D] whitespace-nowrap cursor-pointer"
          >
            Profils
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
