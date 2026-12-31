import { useState, type FormEvent } from "react";
import { Archive, Check, Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import type { StudyProfile } from "../types";
import { LiquidSelect } from "./LiquidSelect";

interface ProfileManagerViewProps {
  profiles: StudyProfile[];
  activeProfile: StudyProfile;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (
    data: Omit<StudyProfile, "id" | "ownerId" | "createdAt" | "updatedAt">
  ) => Promise<void>;
  onUpdateProfile: (
    profileId: string,
    patch: Partial<StudyProfile>
  ) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
}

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

const FIELD_CLASS =
  "mt-1 w-full px-3 py-2 text-sm bg-[#EBF0EC] border border-[#C5D0C7] rounded-lg text-[#16201A] placeholder:text-[#647369] focus:outline-none focus:border-[#145937] focus:bg-[#F6F9F6] transition";

export function ProfileManagerView({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
}: ProfileManagerViewProps) {
  const { t } = useLanguage();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: activeProfile.name,
    studyLevel: activeProfile.studyLevel,
    specialty: activeProfile.specialty,
    institution: activeProfile.institution || "",
    language: activeProfile.language,
    pedagogicalLevel: activeProfile.pedagogicalLevel,
    learningStyle: activeProfile.learningStyle || "Mixte",
    depth: activeProfile.depth || "Normal",
    helpLevel: activeProfile.helpLevel || "Indices progressifs",
    rhythm: activeProfile.rhythm || "Révision régulière",
    goals: activeProfile.goals || "",
    subjectsText: (activeProfile.subjects || []).join(", "),
  });
  const [notice, setNotice] = useState<string | null>(null);

  const loadIntoEdit = (p: StudyProfile) => {
    onSelectProfile(p.id);
    setEditForm({
      name: p.name,
      studyLevel: p.studyLevel,
      specialty: p.specialty,
      institution: p.institution || "",
      language: p.language,
      pedagogicalLevel: p.pedagogicalLevel,
      learningStyle: p.learningStyle || "Mixte",
      depth: p.depth || "Normal",
      helpLevel: p.helpLevel || "Indices progressifs",
      rhythm: p.rhythm || "Révision régulière",
      goals: p.goals || "",
      subjectsText: (p.subjects || []).join(", "),
    });
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setNameError(
        t("Veuillez donner un nom à votre profil.", "Please enter a name for your profile.")
      );
      return;
    }
    setNameError(null);
    setSaving(true);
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
      setCreating(false);
      setNotice(t("Nouveau profil créé et activé.", "New profile created and activated."));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveActive = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await onUpdateProfile(activeProfile.id, {
        name: editForm.name.trim() || activeProfile.name,
        studyLevel: editForm.studyLevel,
        specialty: editForm.specialty.trim(),
        institution: editForm.institution.trim(),
        language: editForm.language,
        pedagogicalLevel: editForm.pedagogicalLevel,
        learningStyle: editForm.learningStyle,
        depth: editForm.depth,
        helpLevel: editForm.helpLevel,
        rhythm: editForm.rhythm,
        goals: editForm.goals.trim(),
        subjects: editForm.subjectsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setNotice(t("Paramètres du profil enregistrés.", "Profile settings saved."));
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
    setNotice(t("Profil dupliqué.", "Profile duplicated."));
  };

  return (
    <div className="space-y-7 animate-soft-reveal">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#5F6E64]">
            {t("Profils d’études indépendants", "Independent study profiles")}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#16201A] mt-0.5">
            {t("Réglages du profil & pédagogie IA", "Profile settings & AI tutoring")}
          </h1>
          <p className="text-sm text-[#4B5950] mt-1 max-w-2xl">
            {t(
              "Chaque profil garde ses propres cours, matières, historiques IA, conversations et statistiques sans aucun mélange.",
              "Each profile keeps its own courses, subjects, AI history, chats, and stats completely separate."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((c) => !c)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-b from-[#2A9860] to-[#145937] hover:from-[#258B57] hover:to-[#0F472B] rounded-xl transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t("Créer un profil", "Create profile")}</span>
        </button>
      </div>

      {notice && (
        <div className="px-4 py-2.5 text-xs font-medium text-[#0E4228] bg-[#DDEAE1] border border-[#BBD8C4] rounded-xl">
          {notice}
        </div>
      )}

      {creating && (
        <form
          noValidate
          onSubmit={handleCreate}
          className="lg-panel rounded-[28px] p-6 space-y-4 overflow-visible shadow-[0_4px_16px_rgba(35,28,21,0.04)]"
        >
          <h2 className="font-display text-base font-semibold text-[#16201A]">
            {t("Nouveau profil d’étude", "New study profile")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="pm-name" className="block text-xs font-medium text-[#2E3C33]">
                {t("Nom du profil *", "Profile name *")}
              </label>
              <input
                id="pm-name"
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  if (nameError && e.target.value.trim()) setNameError(null);
                }}
                placeholder={t("Ex : Mécanique auto, Formation IA", "e.g. AI Track, Medicine")}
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
              <span className="block text-xs font-medium text-[#2E3C33]">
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
              <label htmlFor="pm-specialty" className="block text-xs font-medium text-[#2E3C33]">
                {t("Spécialité / filière", "Major / Field")}
              </label>
              <input
                id="pm-specialty"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder={t("Ex : Intelligence artificielle", "e.g. Artificial Intelligence")}
                className="lg-input w-full px-3 py-2.5 text-sm rounded-xl text-[#161B1A] dark:text-[#EDF0F1]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Langue préférée", "Preferred language")}
              </span>
              <LiquidSelect
                value={form.language}
                onChange={(v) => setForm({ ...form, language: v })}
                ariaLabel={t("Langue préférée", "Preferred language")}
                options={[
                  { value: "Français", label: "Français" },
                  { value: "English", label: "English" },
                  { value: "Español", label: "Español" },
                  { value: "العربية", label: "العربية" },
                ]}
              />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Niveau pédagogique", "AI explanation level")}
              </span>
              <LiquidSelect
                value={form.pedagogicalLevel}
                onChange={(v) =>
                  setForm({
                    ...form,
                    pedagogicalLevel: v as StudyProfile["pedagogicalLevel"],
                  })
                }
                ariaLabel={t("Niveau pédagogique", "AI explanation level")}
                options={[
                  { value: "Débutant", label: t("Débutant", "Beginner") },
                  { value: "Intermédiaire", label: t("Intermédiaire", "Intermediate") },
                  { value: "Avancé", label: t("Avancé", "Advanced") },
                ]}
              />
            </div>
          </div>
          <label className="block text-xs font-medium text-[#2E3C33]">
            {t("Matières initiales (séparées par des virgules)", "Initial subjects (comma-separated)")}
            <input
              value={form.subjectsText}
              onChange={(e) => setForm({ ...form, subjectsText: e.target.value })}
              placeholder="Ex : Machine Learning, Maths, Python"
              className="lg-input mt-1 w-full px-3 py-2.5 text-sm rounded-xl text-[#161B1A] dark:text-[#EDF0F1]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setNameError(null);
              }}
              className="px-4 py-2 text-xs text-[#4B5950] hover:text-[#16201A] cursor-pointer"
            >
              {t("Annuler", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#145937] hover:bg-[#0F472B] rounded-lg disabled:opacity-60 cursor-pointer"
            >
              Créer le profil
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile List */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#16201A] tabular-nums">
            Vos profils ({profiles.length})
          </h2>
          {profiles.map((p) => {
            const isActive = p.id === activeProfile.id;
            return (
              <div
                key={p.id}
                className={`p-4 bg-[#F6F9F6] border rounded-xl space-y-3 transition ${
                  isActive ? "border-[#145937] shadow-[0_4px_14px_rgba(30,124,77,0.08)]" : "border-[#C6D1C8]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => loadIntoEdit(p)}
                    className="text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[#16201A]">
                      {p.name}
                      {isActive && <span className="text-[#145937] font-medium"> · Actif</span>}
                      {p.archived && <span className="text-[#5F6E64] font-normal"> · Archivé</span>}
                    </p>
                    <p className="text-xs text-[#4B5950] mt-0.5">
                      {p.specialty} · {p.studyLevel} · {p.language}
                    </p>
                  </button>
                  {p.isDefault && (
                    <span className="text-[11px] font-medium text-[#145937]">Défaut</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs pt-2 border-t border-[#E2EAE4]">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => loadIntoEdit(p)}
                      className="text-[#145937] font-medium cursor-pointer"
                    >
                      Basculer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdateProfile(p.id, { isDefault: true })}
                    className="inline-flex items-center gap-1 text-[#4B5950] hover:text-[#16201A] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Défaut
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(p)}
                    className="inline-flex items-center gap-1 text-[#4B5950] hover:text-[#16201A] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Dupliquer
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProfile(p.id, { archived: !p.archived })}
                    className="inline-flex items-center gap-1 text-[#4B5950] hover:text-[#16201A] cursor-pointer"
                  >
                    {p.archived ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" /> Restaurer
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" /> Archiver
                      </>
                    )}
                  </button>
                  {profiles.length > 1 &&
                    (confirmDeleteId === p.id ? (
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[#4B5950] cursor-pointer"
                        >
                          Non
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDeleteProfile(p.id);
                          }}
                          className="font-semibold text-[#A82C2C] hover:underline cursor-pointer"
                        >
                          Supprimer
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="inline-flex items-center gap-1 text-[#A82C2C] cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Supprimer
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Profile Settings */}
        <form
          onSubmit={handleSaveActive}
          className="lg:col-span-7 lg-panel rounded-[28px] p-6 space-y-5 shadow-[0_4px_16px_rgba(35,28,21,0.04)]"
        >
          <h2 className="font-display text-base font-semibold text-[#16201A]">
            {t("Réglages pédagogiques", "Tutoring settings")} : {activeProfile.name}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#2E3C33]">
                {t("Nom", "Name")}
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className={FIELD_CLASS}
                />
              </label>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#2E3C33]">
                {t("Spécialité / filière", "Major / Field")}
                <input
                  value={editForm.specialty}
                  onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value })}
                  className={FIELD_CLASS}
                />
              </label>
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Niveau d’études", "Study level")}
              </span>
              <LiquidSelect
                value={editForm.studyLevel}
                onChange={(v) => setEditForm({ ...editForm, studyLevel: v })}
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
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Langue des réponses IA", "AI response language")}
              </span>
              <LiquidSelect
                value={editForm.language}
                onChange={(v) => setEditForm({ ...editForm, language: v })}
                ariaLabel={t("Langue des réponses IA", "AI response language")}
                options={[
                  { value: "Français", label: "Français" },
                  { value: "English", label: "English" },
                  { value: "Español", label: "Español" },
                  { value: "العربية", label: "العربية" },
                ]}
              />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Niveau pédagogique", "AI explanation level")}
              </span>
              <LiquidSelect
                value={editForm.pedagogicalLevel}
                onChange={(v) =>
                  setEditForm({
                    ...editForm,
                    pedagogicalLevel: v as StudyProfile["pedagogicalLevel"],
                  })
                }
                ariaLabel={t("Niveau pédagogique", "AI explanation level")}
                options={[
                  { value: "Débutant", label: t("Débutant", "Beginner") },
                  { value: "Intermédiaire", label: t("Intermédiaire", "Intermediate") },
                  { value: "Avancé", label: t("Avancé", "Advanced") },
                ]}
              />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Style d’apprentissage", "Learning style")}
              </span>
              <LiquidSelect
                value={editForm.learningStyle}
                onChange={(v) =>
                  setEditForm({
                    ...editForm,
                    learningStyle: v as StudyProfile["learningStyle"],
                  })
                }
                ariaLabel={t("Style d’apprentissage", "Learning style")}
                options={[
                  { value: "Visuel", label: t("Visuel", "Visual") },
                  { value: "Pratique", label: t("Pratique", "Hands-on") },
                  { value: "Théorique", label: t("Théorique", "Theoretical") },
                  { value: "Mixte", label: t("Mixte", "Mixed") },
                ]}
              />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Profondeur des explications", "Explanation depth")}
              </span>
              <LiquidSelect
                value={editForm.depth}
                onChange={(v) =>
                  setEditForm({
                    ...editForm,
                    depth: v as StudyProfile["depth"],
                  })
                }
                ariaLabel={t("Profondeur des explications", "Explanation depth")}
                options={[
                  { value: "Rapide", label: t("Rapide", "Concise") },
                  { value: "Normal", label: t("Normal", "Standard") },
                  { value: "Approfondi", label: t("Approfondi", "In-depth") },
                ]}
              />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Niveau d’aide par défaut", "Default help level")}
              </span>
              <LiquidSelect
                value={editForm.helpLevel}
                onChange={(v) =>
                  setEditForm({
                    ...editForm,
                    helpLevel: v as StudyProfile["helpLevel"],
                  })
                }
                ariaLabel={t("Niveau d’aide par défaut", "Default help level")}
                options={[
                  { value: "Indices progressifs", label: t("Indices progressifs", "Progressive hints") },
                  { value: "Solution détaillée", label: t("Solution détaillée", "Detailed solution") },
                ]}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <span className="block text-xs font-medium text-[#2E3C33]">
                {t("Rythme de révision", "Study pace")}
              </span>
              <LiquidSelect
                value={editForm.rhythm}
                onChange={(v) =>
                  setEditForm({
                    ...editForm,
                    rhythm: v as StudyProfile["rhythm"],
                  })
                }
                ariaLabel={t("Rythme de révision", "Study pace")}
                options={[
                  { value: "Séances courtes", label: t("Séances courtes", "Short sessions") },
                  { value: "Révision régulière", label: t("Révision régulière", "Steady review") },
                  { value: "Approfondissement", label: t("Approfondissement", "Deep study") },
                ]}
              />
            </div>
          </div>

          <label className="block text-xs font-medium text-[#2E3C33]">
            Matières du profil (séparées par des virgules)
            <input
              value={editForm.subjectsText}
              onChange={(e) => setEditForm({ ...editForm, subjectsText: e.target.value })}
              className={FIELD_CLASS}
            />
          </label>

          <label className="block text-xs font-medium text-[#2E3C33]">
            Objectifs (examen, concours, maîtrise d’un module…)
            <textarea
              rows={2}
              value={editForm.goals}
              onChange={(e) => setEditForm({ ...editForm, goals: e.target.value })}
              className={FIELD_CLASS}
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-b from-[#2A9860] to-[#145937] hover:from-[#258B57] hover:to-[#0F472B] rounded-xl disabled:opacity-60 cursor-pointer"
            >
              {saving ? t("Enregistrement…", "Saving…") : t("Enregistrer les réglages", "Save settings")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
