import { useState, type FormEvent } from "react";
import {
  Archive,
  ArrowRight,
  BookOpen,
  Compass,
  Copy,
  FlaskConical,
  Globe2,
  GraduationCap,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import homeHeroLight from "../assets/images/home_profiles_glass_light_1798657815768.jpg";
import homeHeroDark from "../assets/images/home_profiles_glass_dark_matched_1798658429292.jpg";
import { useTheme } from "../hooks/useTheme";
import { useLanguage } from "../hooks/useLanguage";
import type { StudyProfile } from "../types";
import { EtudeLabMark } from "./EtudeLabMark";
import { SettingsButton } from "./SettingsButton";
import { LiquidSelect } from "./LiquidSelect";

interface ProfileHomeViewProps {
  userDisplayName: string;
  userEmail: string;
  userPhotoURL?: string;
  profiles: StudyProfile[];
  onEnterProfile: (profileId: string) => void;
  onCreateProfile: (
    data: Omit<StudyProfile, "id" | "ownerId" | "createdAt" | "updatedAt">
  ) => Promise<void>;
  onUpdateProfile: (
    profileId: string,
    patch: Partial<StudyProfile>
  ) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
  onSignOut: () => void;
}

const PROFILE_ICONS = [GraduationCap, Compass, FlaskConical, Globe2, Layers, BookOpen];

const EMPTY_FORM = {
  name: "",
  studyLevel: "Université / Licence",
  specialty: "",
  institution: "",
  language: "Français",
  pedagogicalLevel: "Intermédiaire" as StudyProfile["pedagogicalLevel"],
  learningStyle: "Mixte" as StudyProfile["learningStyle"],
  depth: "Normal" as StudyProfile["depth"],
  helpLevel: "Indices progressifs" as StudyProfile["helpLevel"],
  rhythm: "Révision régulière" as StudyProfile["rhythm"],
  goals: "",
  subjectsText: "",
};

function UserAvatar({
  photoURL,
  displayName,
  email,
}: {
  photoURL?: string;
  displayName: string;
  email: string;
}) {
  const [failed, setFailed] = useState(false);
  const fallback = (displayName.trim() || email.trim() || "E")
    .split(/[\s.@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  if (photoURL && !failed) {
    return (
      <img
        src={photoURL}
        alt={displayName || email}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-8 h-8 rounded-full object-cover border border-white/80 dark:border-white/20 shadow-xs shrink-0"
      />
    );
  }

  return (
    <div
      className="w-8 h-8 rounded-full bg-gradient-to-b from-[#17623D] to-[#0E4228] text-white text-[11px] font-semibold flex items-center justify-center shrink-0 border border-white/40 shadow-xs"
      aria-hidden="true"
    >
      {fallback || "E"}
    </div>
  );
}

export function ProfileHomeView({
  userDisplayName,
  userEmail,
  userPhotoURL,
  profiles,
  onEnterProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onSignOut,
}: ProfileHomeViewProps) {
  const { isDark } = useTheme();
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const visibleProfiles = profiles.filter((p) => (showArchived ? true : !p.archived));
  const archivedCount = profiles.filter((p) => p.archived).length;
  const firstName = userDisplayName.trim().split(/\s+/)[0] || userEmail.split("@")[0];

  const openCreateModal = () => {
    setEditingProfileId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setNameError(null);
    setModalOpen(true);
  };

  const openEditModal = (p: StudyProfile) => {
    setEditingProfileId(p.id);
    setForm({
      name: p.name,
      studyLevel: p.studyLevel,
      specialty: p.specialty,
      institution: p.institution || "",
      language: p.language,
      pedagogicalLevel: p.pedagogicalLevel,
      learningStyle: p.learningStyle,
      depth: p.depth,
      helpLevel: p.helpLevel,
      rhythm: p.rhythm,
      goals: p.goals || "",
      subjectsText: (p.subjects || []).join(", "),
    });
    setError(null);
    setNameError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setNameError(
        t(
          "Veuillez donner un nom à votre profil.",
          "Please enter a name for your profile."
        )
      );
      return;
    }
    setNameError(null);
    setSaving(true);
    setError(null);
    const parsedSubjects = form.subjectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editingProfileId) {
        await onUpdateProfile(editingProfileId, {
          name: form.name.trim(),
          studyLevel: form.studyLevel,
          specialty: form.specialty.trim() || "Général",
          institution: form.institution.trim(),
          language: form.language,
          pedagogicalLevel: form.pedagogicalLevel,
          learningStyle: form.learningStyle,
          depth: form.depth,
          helpLevel: form.helpLevel,
          rhythm: form.rhythm,
          goals: form.goals.trim(),
          subjects: parsedSubjects,
        });
      } else {
        await onCreateProfile({
          name: form.name.trim(),
          studyLevel: form.studyLevel,
          specialty: form.specialty.trim() || "Général",
          institution: form.institution.trim(),
          language: form.language,
          pedagogicalLevel: form.pedagogicalLevel,
          learningStyle: form.learningStyle,
          depth: form.depth,
          helpLevel: form.helpLevel,
          rhythm: form.rhythm,
          goals: form.goals.trim(),
          archived: false,
          isDefault: profiles.length === 0,
          subjects: parsedSubjects,
        });
      }
      setForm(EMPTY_FORM);
      setEditingProfileId(null);
      setModalOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Impossible d’enregistrer le profil.", "Could not save profile.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (p: StudyProfile) => {
    await onCreateProfile({
      name: `${p.name} (copie)`,
      studyLevel: p.studyLevel,
      specialty: p.specialty,
      institution: p.institution,
      language: p.language,
      pedagogicalLevel: p.pedagogicalLevel,
      learningStyle: p.learningStyle,
      depth: p.depth,
      helpLevel: p.helpLevel,
      rhythm: p.rhythm,
      goals: p.goals,
      archived: false,
      isDefault: false,
      subjects: p.subjects || [],
    });
  };

  return (
    <div className="etudelab-canvas relative min-h-screen text-[#161B1A] dark:text-[#EDF0F1] flex flex-col">
      <div
        aria-hidden="true"
        className="etudelab-canvas-grid pointer-events-none fixed inset-0 z-0 opacity-75"
      />

      {/* Minimal serene floating Liquid Glass header with account avatar */}
      <header className="relative z-40 w-full max-w-[1240px] mx-auto px-5 sm:px-8 pt-5 pb-3">
        <div className="lg-panel rounded-full px-5 h-16 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-center shadow-[inset_0_1px_2px_rgba(255,255,255,0.9)]">
              <EtudeLabMark className="w-6 h-5" />
            </div>
            <span className="text-[18px] font-semibold tracking-tight text-[#161B1A] dark:text-[#EDF0F1]">
              ÉtudeLab
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 text-xs">
            <div className="flex items-center gap-2">
              <UserAvatar
                photoURL={userPhotoURL}
                displayName={userDisplayName}
                email={userEmail}
              />
              <span className="hidden sm:inline text-[#4B5950] dark:text-[#9CA8A6] truncate max-w-[200px]">
                {userEmail}
              </span>
            </div>
            <SettingsButton
              variant="icon"
              placement="bottom-right"
              userEmail={userEmail}
              onSignOut={onSignOut}
            />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1240px] mx-auto px-5 sm:px-8 pb-16 pt-4 space-y-8 animate-soft-reveal">
        {/* New architectural-glass editorial hero banner */}
        <section className="relative overflow-hidden rounded-[32px] border border-white/65 dark:border-white/12 bg-[#CBD3D7] dark:bg-[#0B0F12] min-h-[225px] flex items-end shadow-[0_20px_54px_rgba(15,23,28,0.16)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.48)]">
          <img
            src={homeHeroLight}
            alt="Portails en verre dépoli et astrolabe argenté minimaliste"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-[78%_center] pointer-events-none contrast-[1.06] brightness-[0.91] saturate-[1.06]"
          />
          {isDark && (
            <img
              key="home-hero-dark-glow"
              src={homeHeroDark}
              alt="Portails en verre illuminés et astrolabe nocturne minimaliste"
              referrerPolicy="no-referrer"
              className="animate-dark-ignite absolute inset-0 w-full h-full object-cover object-[78%_center] pointer-events-none"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#EEF2F1]/82 via-[#F3F6F5]/30 to-transparent dark:from-[#0B0F12]/86 dark:via-[#0B0F12]/38 dark:to-transparent pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 w-full p-7 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-[#145937] dark:text-[#6EE7B7] tracking-wide">
                {t("Bonjour", "Hello")}{firstName ? `, ${firstName}` : ""}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-semibold leading-tight text-[#161B1A] dark:text-[#F4F7F6]">
                {t(
                  "Quel espace d’étude ouvrez-vous aujourd’hui ?",
                  "Which study space are you opening today?"
                )}
              </h1>
              <p className="text-sm text-[#495351] dark:text-[#C5CFD2] leading-relaxed">
                {t(
                  "Chaque profil garde ses propres cours, notes personnelles, quiz, professeur IA et suivi de progression dans un espace totalement séparé.",
                  "Each profile keeps its own courses, personal notes, quizzes, AI tutor, and progress tracking in a completely separate space."
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="lg-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{t("Nouveau profil", "New profile")}</span>
            </button>
          </div>
        </section>

        {/* Compact Liquid Glass Profiles Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h2 className="font-display text-lg font-semibold text-[#161B1A] dark:text-[#EDF0F1]">
                {t("Vos profils d’étude", "Your study profiles")}
              </h2>
              <span className="text-xs text-[#5B6563] dark:text-[#98A4A8] tabular-nums">
                {profiles.filter((p) => !p.archived).length}{" "}
                {t(
                  `actif${profiles.filter((p) => !p.archived).length > 1 ? "s" : ""}`,
                  "active"
                )}
                {archivedCount > 0 &&
                  ` · ${archivedCount} ${t(`archivé${archivedCount > 1 ? "s" : ""}`, "archived")}`}
              </span>
            </div>

            {archivedCount > 0 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowArchived((s) => !s)}
                  className="text-xs font-medium text-[#4F5957] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  {showArchived
                    ? t("Masquer les archivés", "Hide archived")
                    : t(`Voir les archivés (${archivedCount})`, `Show archived (${archivedCount})`)}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visibleProfiles.map((profile, idx) => {
              const Icon = PROFILE_ICONS[idx % PROFILE_ICONS.length];
              return (
                <article
                  key={profile.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Ouvrir le profil ${profile.name}`}
                  onClick={() => onEnterProfile(profile.id)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onEnterProfile(profile.id);
                    }
                  }}
                  className={`group lg-panel rounded-[22px] p-4 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#145937]/60 dark:focus-visible:ring-[#6EE7B7]/60 ${
                    profile.archived ? "opacity-70" : ""
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-full bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-center text-[#145937] dark:text-[#6EE7B7] shadow-xs">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1">
                        {profile.isDefault && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#145937]/10 dark:bg-[#34D399]/15 text-[#145937] dark:text-[#6EE7B7]">
                            {t("Principal", "Default")}
                          </span>
                        )}
                        {profile.archived && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/6 dark:bg-white/10 text-[#5B6563] dark:text-[#A8B3B6]">
                            {t("Archivé", "Archived")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <h3 className="font-display text-[16px] font-semibold text-[#161B1A] dark:text-[#F1F4F4] leading-snug truncate">
                        {profile.name}
                      </h3>
                      <p className="text-[11px] text-[#56615E] dark:text-[#9CA8AB] truncate">
                        {profile.specialty} · {profile.studyLevel}
                      </p>
                    </div>

                    {profile.subjects && profile.subjects.length > 0 && (
                      <p className="text-[11px] text-[#4A5552] dark:text-[#B3BEC1] leading-relaxed line-clamp-2">
                        {profile.subjects.join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEnterProfile(profile.id);
                        }}
                        className="flex-1 lg-btn-primary inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-white cursor-pointer"
                      >
                        <span>{t("Ouvrir", "Open")}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(profile);
                        }}
                        title={t("Modifier ce profil", "Edit profile")}
                        aria-label={t(`Modifier ${profile.name}`, `Edit ${profile.name}`)}
                        className="liquid-glass-btn w-8 h-8 rounded-full inline-flex items-center justify-center text-[#3D4745] dark:text-[#CAD4D6] hover:text-[#145937] dark:hover:text-[#6EE7B7] cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 text-[11px] text-[#606B68] dark:text-[#909DA0] px-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDuplicate(profile);
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#161B1A] dark:hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{t("Dupliquer", "Duplicate")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateProfile(profile.id, { archived: !profile.archived });
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#161B1A] dark:hover:text-white cursor-pointer"
                        >
                          {profile.archived ? (
                            <>
                              <RotateCcw className="w-3 h-3" />
                              <span>{t("Restaurer", "Restore")}</span>
                            </>
                          ) : (
                            <>
                              <Archive className="w-3 h-3" />
                              <span>{t("Archiver", "Archive")}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {profiles.length > 1 &&
                        (confirmDeleteId === profile.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(null);
                              }}
                              className="hover:text-[#161B1A] dark:hover:text-white cursor-pointer"
                            >
                              {t("Non", "No")}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(null);
                                onDeleteProfile(profile.id);
                              }}
                              className="font-semibold text-[#A82C2C] dark:text-[#F3A1A1] hover:underline cursor-pointer"
                            >
                              {t("Oui", "Yes")}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(profile.id);
                            }}
                            className="p-0.5 hover:text-[#A82C2C] dark:hover:text-[#F3A1A1] transition cursor-pointer"
                            aria-label={t(`Supprimer ${profile.name}`, `Delete ${profile.name}`)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ))}
                    </div>
                  </div>
                </article>
              );
            })}

            <button
              type="button"
              onClick={openCreateModal}
              aria-label={t("Créer un nouveau profil d’étude", "Create a new study profile")}
              className="group lg-panel h-full min-h-[196px] rounded-[22px] p-5 flex flex-col items-center justify-center gap-3 text-center transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-center text-[#145937] dark:text-[#6EE7B7] shadow-xs transition-transform group-hover:scale-105">
                <UserPlus className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <span className="block font-display text-[15px] font-semibold text-[#161B1A] dark:text-[#F1F4F4]">
                  {t("Nouveau profil", "New profile")}
                </span>
                <span className="block text-[11px] text-[#56615E] dark:text-[#9CA8AB]">
                  {t("Créer un espace d’étude", "Create a study space")}
                </span>
              </div>
            </button>
          </div>
        </section>
      </main>

      {/* Clean Create / Edit Profile Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D1114]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
        >
          <div className="w-full max-w-xl lg-panel rounded-[28px] shadow-[0_24px_60px_rgba(12,16,20,0.32)] overflow-visible animate-portal-bloom">
            <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10 rounded-t-[28px]">
              <div>
                <h2
                  id="profile-modal-title"
                  className="font-display text-lg font-semibold text-[#161B1A] dark:text-[#F1F4F4]"
                >
                  {editingProfileId
                    ? t("Modifier le profil", "Edit profile")
                    : t("Créer un espace d’étude", "Create a study space")}
                </h2>
                <p className="text-xs text-[#55605D] dark:text-[#9CA8AB]">
                  {editingProfileId
                    ? t(
                        "Mettez à jour vos matières, votre niveau ou vos objectifs.",
                        "Update your subjects, level, or goals."
                      )
                    : t(
                        "Il aura sa propre bibliothèque et ses propres réglages IA.",
                        "It will have its own library and AI settings."
                      )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingProfileId(null);
                  setNameError(null);
                }}
                className="p-1.5 rounded-full text-[#4B5950] dark:text-[#A8B3B6] hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer"
                aria-label={t("Fermer", "Close")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form noValidate onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="animate-error-glow px-3.5 py-2 rounded-full bg-[#DC2626]/10 dark:bg-[#EF4444]/16 border border-[#DC2626]/35 dark:border-[#F87171]/35 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="profile-name-input"
                    className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]"
                  >
                    {t("Nom du profil *", "Profile name *")}
                  </label>
                  <input
                    id="profile-name-input"
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      if (nameError && e.target.value.trim()) setNameError(null);
                    }}
                    aria-invalid={Boolean(nameError)}
                    placeholder={t("Ex : Licence IA, Médecine, Anglais", "e.g. AI Degree, Medicine, English")}
                    className={`lg-input w-full px-3 py-2.5 text-sm rounded-xl text-[#161B1A] dark:text-[#EDF0F1] transition ${
                      nameError ? "lg-input-error" : ""
                    }`}
                  />
                  {nameError && (
                    <p
                      role="alert"
                      className="animate-error-glow flex items-center gap-1.5 pt-0.5 pl-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.9)] shrink-0" />
                      <span>{nameError}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="profile-specialty-input"
                    className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]"
                  >
                    {t("Spécialité / filière", "Major / Field")}
                  </label>
                  <input
                    id="profile-specialty-input"
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                    placeholder={t("Ex : Machine Learning", "e.g. Machine Learning")}
                    className="lg-input w-full px-3 py-2.5 text-sm rounded-xl text-[#161B1A] dark:text-[#EDF0F1]"
                  />
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]">
                    {t("Niveau d’études", "Study level")}
                  </span>
                  <LiquidSelect
                    value={form.studyLevel}
                    onChange={(v) => setForm({ ...form, studyLevel: v })}
                    ariaLabel={t("Niveau d’études", "Study level")}
                    options={[
                      { value: "Université / Licence", label: t("Université / Licence", "Undergraduate / Bachelor's") },
                      { value: "Classe préparatoire", label: t("Classe préparatoire", "Preparatory classes") },
                      { value: "Master", label: t("Master", "Master's") },
                      { value: "Doctorat", label: t("Doctorat", "PhD / Doctorate") },
                      { value: "Formation professionnelle", label: t("Formation professionnelle", "Professional training") },
                      { value: "Apprentissage personnel", label: t("Apprentissage personnel", "Self-learning") },
                    ]}
                  />
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]">
                    {t("Niveau pédagogique de l’IA", "AI explanation level")}
                  </span>
                  <LiquidSelect
                    value={form.pedagogicalLevel}
                    onChange={(v) =>
                      setForm({
                        ...form,
                        pedagogicalLevel: v as StudyProfile["pedagogicalLevel"],
                      })
                    }
                    ariaLabel={t("Niveau pédagogique de l’IA", "AI explanation level")}
                    options={[
                      { value: "Débutant", label: t("Débutant", "Beginner") },
                      { value: "Intermédiaire", label: t("Intermédiaire", "Intermediate") },
                      { value: "Avancé", label: t("Avancé", "Advanced") },
                    ]}
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <span className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]">
                    {t("Langue des explications", "Explanation language")}
                  </span>
                  <LiquidSelect
                    value={form.language}
                    onChange={(v) => setForm({ ...form, language: v })}
                    ariaLabel={t("Langue des explications", "Explanation language")}
                    options={[
                      { value: "Français", label: "Français" },
                      { value: "English", label: "English" },
                      { value: "Español", label: "Español" },
                      { value: "العربية", label: "العربية" },
                    ]}
                  />
                </div>
              </div>

              <label className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]">
                {t("Matières (séparées par des virgules)", "Subjects (comma-separated)")}
                <input
                  value={form.subjectsText}
                  onChange={(e) => setForm({ ...form, subjectsText: e.target.value })}
                  placeholder={t("Ex : Maths, Algorithmique, Physique", "e.g. Math, Algorithms, Physics")}
                  className="lg-input mt-1 w-full px-3 py-2.5 text-sm rounded-xl text-[#161B1A] dark:text-[#EDF0F1]"
                />
              </label>

              <label className="block text-xs font-medium text-[#2E3C33] dark:text-[#CFD8DA]">
                {t("Objectif principal (optionnel)", "Main goal (optional)")}
                <textarea
                  rows={2}
                  value={form.goals}
                  onChange={(e) => setForm({ ...form, goals: e.target.value })}
                  placeholder={t(
                    "Ex : Réussir mes partiels de juin, maîtriser les bases du Python…",
                    "e.g. Ace June exams, master Python fundamentals…"
                  )}
                  className="lg-input mt-1 w-full px-3 py-2 text-sm rounded-xl text-[#161B1A] dark:text-[#EDF0F1]"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-black/8 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEditingProfileId(null);
                    setNameError(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-[#4B5950] dark:text-[#A8B3B6] hover:text-[#161B1A] dark:hover:text-white cursor-pointer"
                >
                  {t("Annuler", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="lg-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {editingProfileId
                      ? t("Enregistrer", "Save")
                      : t("Créer et ouvrir", "Create & open")}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
