import { useState, type FormEvent } from "react";
import {
  Archive,
  ArrowRight,
  BookOpen,
  Copy,
  Loader2,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import heroDeskImg from "../assets/images/hero_study_workspace_1798485701285.jpg";
import type { StudyProfile } from "../types";
import { EtudeLabMark } from "./EtudeLabMark";

interface ProfileHomeViewProps {
  userDisplayName: string;
  userEmail: string;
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

const SPINE_PALETTES = [
  { band: "#1E5C3E", soft: "#E6F2EA", ink: "#174B32" }, // Forest Emerald
  { band: "#6E2C2C", soft: "#F6EAE8", ink: "#5A2121" }, // Oxblood Leather
  { band: "#8A5328", soft: "#F7EEE5", ink: "#6E3F1C" }, // Aged Cognac
  { band: "#2E4159", soft: "#E9EEF4", ink: "#223246" }, // Library Slate
  { band: "#4F6B43", soft: "#ECF2E8", ink: "#3A5230" }, // Botanical Moss
  { band: "#5A394C", soft: "#F3ECF0", ink: "#472B3B" }, // Plum Binding
];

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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "E";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function ProfileHomeView({
  userDisplayName,
  userEmail,
  profiles,
  onEnterProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onSignOut,
}: ProfileHomeViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleProfiles = profiles.filter((p) => (showArchived ? true : !p.archived));
  const archivedCount = profiles.filter((p) => p.archived).length;
  const firstName = userDisplayName.trim().split(/\s+/)[0] || userEmail.split("@")[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Donnez un nom à votre espace d'étude.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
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
        subjects: form.subjectsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setForm(EMPTY_FORM);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer le profil.");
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
    <div className="min-h-screen bg-[#F4EFE6] text-[#231C15] flex flex-col">
      {/* Minimal serene header — zero horizontal tab clutter */}
      <header className="w-full max-w-[1240px] mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2.5">
          <EtudeLabMark className="w-8 h-7" />
          <span className="font-display text-xl font-bold tracking-tight text-[#231C15]">
            Étude Lab
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="hidden sm:inline text-[#635748] truncate max-w-[240px]">
            {userEmail}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#635748] hover:text-[#9E2A2B] hover:bg-[#EAE2D3] transition cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-5 sm:px-8 pb-16 pt-2 space-y-10 animate-soft-reveal">
        {/* Warm editorial welcome banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#DDD3C2] bg-[#2B241C] min-h-[250px] flex items-end shadow-[0_14px_40px_rgba(35,28,21,0.1)]">
          <img
            src={heroDeskImg}
            alt="Bureau en bois ensoleillé donnant sur un jardin verdoyant"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#1F1811]/90 via-[#1F1811]/70 to-[#1F1811]/30"
            aria-hidden="true"
          />
          <div className="relative z-10 w-full p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-xs font-medium text-[#D8E9DC] tracking-wide">
                Bonjour{firstName ? `, ${firstName}` : ""}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#FFFDF8]">
                Quel espace d’étude ouvrez-vous aujourd’hui ?
              </h1>
              <p className="text-sm text-[#EFE7D5]/90 leading-relaxed">
                Chaque profil garde ses propres cours, notes personnelles, quiz, professeur IA et suivi de progression dans un espace totalement séparé.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-b from-[#2A9860] to-[#1E7C4D] hover:from-[#258B57] hover:to-[#186840] text-white text-sm font-semibold shadow-[0_8px_22px_rgba(30,124,77,0.36)] transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau profil</span>
            </button>
          </div>
        </section>

        {/* Profiles grid */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#231C15]">
                Vos profils d’étude
              </h2>
              <p className="text-xs text-[#635748] mt-0.5 tabular-nums">
                {profiles.filter((p) => !p.archived).length} actif{profiles.filter((p) => !p.archived).length > 1 ? "s" : ""}
                {archivedCount > 0 && ` · ${archivedCount} archivé${archivedCount > 1 ? "s" : ""}`}
              </p>
            </div>

            {archivedCount > 0 && (
              <button
                type="button"
                onClick={() => setShowArchived((s) => !s)}
                className="text-xs font-medium text-[#635748] hover:text-[#231C15] underline underline-offset-4 cursor-pointer"
              >
                {showArchived ? "Masquer les archivés" : `Voir les archivés (${archivedCount})`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProfiles.map((profile, idx) => {
              const palette = SPINE_PALETTES[idx % SPINE_PALETTES.length];
              return (
                <article
                  key={profile.id}
                  className={`group bg-[#FFFDF8] border border-[#DDD3C2] hover:border-[#BEB09A] rounded-2xl overflow-hidden flex flex-col justify-between transition-all shadow-[0_4px_16px_rgba(35,28,21,0.05)] hover:shadow-[0_12px_30px_rgba(35,28,21,0.09)] ${
                    profile.archived ? "opacity-75" : ""
                  }`}
                >
                  {/* Tactile book-binding top color band */}
                  <div
                    className="h-2 w-full"
                    style={{ backgroundColor: palette.band }}
                    aria-hidden="true"
                  />

                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-base font-bold shrink-0"
                          style={{
                            backgroundColor: palette.soft,
                            color: palette.ink,
                          }}
                        >
                          {getInitials(profile.name)}
                        </div>
                        <div className="text-[11px] text-[#8A7D6C] text-right">
                          {profile.isDefault && <span>Principal</span>}
                          {profile.isDefault && profile.archived && <span> · </span>}
                          {profile.archived && <span>Archivé</span>}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-display text-xl font-semibold text-[#231C15] leading-snug">
                          {profile.name}
                        </h3>
                        <p className="text-xs text-[#635748]">
                          {profile.specialty}
                          <span aria-hidden="true"> · </span>
                          {profile.studyLevel}
                        </p>
                      </div>

                      {profile.subjects && profile.subjects.length > 0 && (
                        <p className="text-xs text-[#8A7D6C] leading-relaxed line-clamp-2">
                          {profile.subjects.join(" · ")}
                        </p>
                      )}

                      {profile.goals && (
                        <p className="text-xs italic text-[#635748] line-clamp-2 border-t border-[#EFE8DC] pt-3">
                          « {profile.goals} »
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onEnterProfile(profile.id)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition cursor-pointer"
                        style={{ backgroundColor: palette.band }}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Ouvrir cet espace</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </button>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#8A7D6C] pt-1">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(profile)}
                            className="inline-flex items-center gap-1 hover:text-[#231C15] cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Dupliquer</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProfile(profile.id, { archived: !profile.archived })
                            }
                            className="inline-flex items-center gap-1 hover:text-[#231C15] cursor-pointer"
                          >
                            {profile.archived ? (
                              <>
                                <RotateCcw className="w-3 h-3" />
                                <span>Restaurer</span>
                              </>
                            ) : (
                              <>
                                <Archive className="w-3 h-3" />
                                <span>Archiver</span>
                              </>
                            )}
                          </button>
                        </div>

                        {profiles.length > 1 &&
                          (confirmDeleteId === profile.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="hover:text-[#231C15] cursor-pointer"
                              >
                                Non
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  onDeleteProfile(profile.id);
                                }}
                                className="font-semibold text-[#A82C2C] hover:underline cursor-pointer"
                              >
                                Supprimer
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(profile.id)}
                              className="p-1 hover:text-[#A82C2C] transition cursor-pointer"
                              aria-label={`Supprimer ${profile.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Inviting "+ Créer un profil" card */}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setModalOpen(true);
              }}
              className="min-h-[260px] rounded-2xl border-2 border-dashed border-[#D1C4AE] hover:border-[#1E7C4D] bg-[#FAF6EE]/60 hover:bg-[#FFFDF8] p-8 flex flex-col items-center justify-center text-center gap-3 transition-all group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#E8F3EC] text-[#1E7C4D] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Plus className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-lg font-semibold text-[#231C15]">
                  Créer un nouveau profil
                </p>
                <p className="text-xs text-[#635748] max-w-[240px]">
                  Séparez une autre formation, une langue, un concours ou une matière personnelle.
                </p>
              </div>
            </button>
          </div>
        </section>
      </main>

      {/* Clean Create Profile Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1811]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-profile-title"
        >
          <div className="w-full max-w-xl bg-[#FFFDF8] border border-[#DDD3C2] rounded-2xl shadow-[0_24px_60px_rgba(24,18,12,0.28)] overflow-hidden animate-portal-bloom">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECE4D6]">
              <div>
                <h2
                  id="create-profile-title"
                  className="font-display text-lg font-semibold text-[#231C15]"
                >
                  Créer un espace d’étude
                </h2>
                <p className="text-xs text-[#635748]">
                  Il aura sa propre bibliothèque et ses propres réglages IA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#635748] hover:bg-[#EFE8DC] hover:text-[#231C15] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="px-3 py-2 rounded-lg bg-[#FBF2F2] border border-[#E5B8B8] text-xs text-[#8E2424]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-medium text-[#4A3E32]">
                  Nom du profil *
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex : Licence IA, Médecine, Anglais"
                    className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] placeholder:text-[#9A8D7B] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8]"
                  />
                </label>

                <label className="block text-xs font-medium text-[#4A3E32]">
                  Spécialité / filière
                  <input
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                    placeholder="Ex : Machine Learning"
                    className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] placeholder:text-[#9A8D7B] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8]"
                  />
                </label>

                <label className="block text-xs font-medium text-[#4A3E32]">
                  Niveau d’études
                  <select
                    value={form.studyLevel}
                    onChange={(e) => setForm({ ...form, studyLevel: e.target.value })}
                    className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] focus:outline-none focus:border-[#1E7C4D]"
                  >
                    <option>Collège</option>
                    <option>Lycée</option>
                    <option>Université / Licence</option>
                    <option>Master</option>
                    <option>Formation professionnelle</option>
                    <option>Apprentissage personnel</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-[#4A3E32]">
                  Niveau pédagogique de l’IA
                  <select
                    value={form.pedagogicalLevel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        pedagogicalLevel: e.target.value as StudyProfile["pedagogicalLevel"],
                      })
                    }
                    className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] focus:outline-none focus:border-[#1E7C4D]"
                  >
                    <option>Débutant</option>
                    <option>Intermédiaire</option>
                    <option>Avancé</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-[#4A3E32]">
                  Langue des explications
                  <select
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] focus:outline-none focus:border-[#1E7C4D]"
                  >
                    <option>Français</option>
                    <option>English</option>
                    <option>Español</option>
                    <option>العربية</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-[#4A3E32]">
                  Établissement (optionnel)
                  <input
                    value={form.institution}
                    onChange={(e) => setForm({ ...form, institution: e.target.value })}
                    placeholder="Ex : Université, lycée, autodidacte"
                    className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] placeholder:text-[#9A8D7B] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8]"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium text-[#4A3E32]">
                Matières (séparées par des virgules)
                <input
                  value={form.subjectsText}
                  onChange={(e) => setForm({ ...form, subjectsText: e.target.value })}
                  placeholder="Ex : Maths, Algorithmique, Physique"
                  className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] placeholder:text-[#9A8D7B] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8]"
                />
              </label>

              <label className="block text-xs font-medium text-[#4A3E32]">
                Objectif principal (optionnel)
                <textarea
                  rows={2}
                  value={form.goals}
                  onChange={(e) => setForm({ ...form, goals: e.target.value })}
                  placeholder="Ex : Réussir mes partiels de juin, maîtriser les bases du Python…"
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] placeholder:text-[#9A8D7B] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8]"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#ECE4D6]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#635748] hover:text-[#231C15] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#2A9860] to-[#1E7C4D] hover:from-[#258B57] hover:to-[#186840] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer et ouvrir</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
