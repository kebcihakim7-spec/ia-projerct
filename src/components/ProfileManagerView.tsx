import { useState, type FormEvent } from "react";
import { Archive, Check, Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { StudyProfile } from "../types";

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
  "mt-1 w-full px-3 py-2 text-sm bg-[#F8F4EC] border border-[#DFD5C5] rounded-lg text-[#231C15] placeholder:text-[#9A8D7B] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8] transition";

export function ProfileManagerView({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
}: ProfileManagerViewProps) {
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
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
    if (!form.name.trim()) return;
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
      setNotice("Nouveau profil créé et activé.");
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
      setNotice("Paramètres du profil enregistrés.");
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
    setNotice("Profil dupliqué.");
  };

  return (
    <div className="space-y-7 animate-soft-reveal">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#8A7D6C]">Profils d’études indépendants</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#231C15] mt-0.5">
            Réglages du profil & pédagogie IA
          </h1>
          <p className="text-sm text-[#635748] mt-1 max-w-2xl">
            Chaque profil garde ses propres cours, matières, historiques IA, conversations et statistiques sans aucun mélange.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((c) => !c)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-b from-[#2A9860] to-[#1E7C4D] hover:from-[#258B57] hover:to-[#186840] rounded-xl transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Créer un profil</span>
        </button>
      </div>

      {notice && (
        <div className="px-4 py-2.5 text-xs font-medium text-[#175938] bg-[#E8F3EC] border border-[#BBD8C4] rounded-xl">
          {notice}
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleCreate}
          className="bg-[#FFFDF8] border border-[#DDD3C2] rounded-2xl p-6 space-y-4 shadow-[0_4px_16px_rgba(35,28,21,0.04)]"
        >
          <h2 className="font-display text-base font-semibold text-[#231C15]">
            Nouveau profil d’étude
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="text-xs font-medium text-[#4A3E32]">
              Nom du profil *
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex : Mécanique auto, Formation IA"
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Niveau d’études
              <select
                value={form.studyLevel}
                onChange={(e) => setForm({ ...form, studyLevel: e.target.value })}
                className={FIELD_CLASS}
              >
                <option>Collège</option>
                <option>Lycée</option>
                <option>Université / Licence</option>
                <option>Master</option>
                <option>Formation professionnelle</option>
                <option>Apprentissage personnel</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Spécialité / filière
              <input
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder="Ex : Intelligence artificielle"
                className={FIELD_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="text-xs font-medium text-[#4A3E32]">
              Établissement (optionnel)
              <input
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Langue préférée
              <select
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className={FIELD_CLASS}
              >
                <option>Français</option>
                <option>English</option>
                <option>Español</option>
                <option>العربية</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Niveau pédagogique
              <select
                value={form.pedagogicalLevel}
                onChange={(e) =>
                  setForm({
                    ...form,
                    pedagogicalLevel: e.target.value as StudyProfile["pedagogicalLevel"],
                  })
                }
                className={FIELD_CLASS}
              >
                <option>Débutant</option>
                <option>Intermédiaire</option>
                <option>Avancé</option>
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium text-[#4A3E32]">
            Matières initiales (séparées par des virgules)
            <input
              value={form.subjectsText}
              onChange={(e) => setForm({ ...form, subjectsText: e.target.value })}
              placeholder="Ex : Machine Learning, Maths, Python"
              className={FIELD_CLASS}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 text-xs text-[#635748] hover:text-[#231C15] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E7C4D] hover:bg-[#186840] rounded-lg disabled:opacity-60 cursor-pointer"
            >
              Créer le profil
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile List */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#231C15] tabular-nums">
            Vos profils ({profiles.length})
          </h2>
          {profiles.map((p) => {
            const isActive = p.id === activeProfile.id;
            return (
              <div
                key={p.id}
                className={`p-4 bg-[#FFFDF8] border rounded-xl space-y-3 transition ${
                  isActive ? "border-[#1E7C4D] shadow-[0_4px_14px_rgba(30,124,77,0.08)]" : "border-[#DDD3C2]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => loadIntoEdit(p)}
                    className="text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[#231C15]">
                      {p.name}
                      {isActive && <span className="text-[#1E7C4D] font-medium"> · Actif</span>}
                      {p.archived && <span className="text-[#8A7D6C] font-normal"> · Archivé</span>}
                    </p>
                    <p className="text-xs text-[#635748] mt-0.5">
                      {p.specialty} · {p.studyLevel} · {p.language}
                    </p>
                  </button>
                  {p.isDefault && (
                    <span className="text-[11px] font-medium text-[#1E7C4D]">Défaut</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs pt-2 border-t border-[#EFE8DC]">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => loadIntoEdit(p)}
                      className="text-[#1E7C4D] font-medium cursor-pointer"
                    >
                      Basculer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdateProfile(p.id, { isDefault: true })}
                    className="inline-flex items-center gap-1 text-[#635748] hover:text-[#231C15] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Défaut
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(p)}
                    className="inline-flex items-center gap-1 text-[#635748] hover:text-[#231C15] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Dupliquer
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProfile(p.id, { archived: !p.archived })}
                    className="inline-flex items-center gap-1 text-[#635748] hover:text-[#231C15] cursor-pointer"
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
                          className="text-[#635748] cursor-pointer"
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
          className="lg:col-span-7 bg-[#FFFDF8] border border-[#DDD3C2] rounded-2xl p-6 space-y-5 shadow-[0_4px_16px_rgba(35,28,21,0.04)]"
        >
          <h2 className="font-display text-base font-semibold text-[#231C15]">
            Réglages pédagogiques : {activeProfile.name}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-medium text-[#4A3E32]">
              Nom
              <input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Spécialité / filière
              <input
                value={editForm.specialty}
                onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value })}
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Niveau d’études
              <input
                value={editForm.studyLevel}
                onChange={(e) => setEditForm({ ...editForm, studyLevel: e.target.value })}
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Établissement
              <input
                value={editForm.institution}
                onChange={(e) => setEditForm({ ...editForm, institution: e.target.value })}
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Langue des réponses IA
              <select
                value={editForm.language}
                onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                className={FIELD_CLASS}
              >
                <option>Français</option>
                <option>English</option>
                <option>Español</option>
                <option>العربية</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Niveau pédagogique
              <select
                value={editForm.pedagogicalLevel}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    pedagogicalLevel: e.target.value as StudyProfile["pedagogicalLevel"],
                  })
                }
                className={FIELD_CLASS}
              >
                <option>Débutant</option>
                <option>Intermédiaire</option>
                <option>Avancé</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Style d’apprentissage
              <select
                value={editForm.learningStyle}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    learningStyle: e.target.value as StudyProfile["learningStyle"],
                  })
                }
                className={FIELD_CLASS}
              >
                <option>Visuel</option>
                <option>Pratique</option>
                <option>Théorique</option>
                <option>Mixte</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Profondeur des explications
              <select
                value={editForm.depth}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    depth: e.target.value as StudyProfile["depth"],
                  })
                }
                className={FIELD_CLASS}
              >
                <option>Rapide</option>
                <option>Normal</option>
                <option>Approfondi</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Niveau d’aide par défaut
              <select
                value={editForm.helpLevel}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    helpLevel: e.target.value as StudyProfile["helpLevel"],
                  })
                }
                className={FIELD_CLASS}
              >
                <option>Indices progressifs</option>
                <option>Solution détaillée</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#4A3E32]">
              Rythme de révision
              <select
                value={editForm.rhythm}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    rhythm: e.target.value as StudyProfile["rhythm"],
                  })
                }
                className={FIELD_CLASS}
              >
                <option>Séances courtes</option>
                <option>Révision régulière</option>
                <option>Approfondissement</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-medium text-[#4A3E32]">
            Matières du profil (séparées par des virgules)
            <input
              value={editForm.subjectsText}
              onChange={(e) => setEditForm({ ...editForm, subjectsText: e.target.value })}
              className={FIELD_CLASS}
            />
          </label>

          <label className="block text-xs font-medium text-[#4A3E32]">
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
              className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-b from-[#2A9860] to-[#1E7C4D] hover:from-[#258B57] hover:to-[#186840] rounded-xl disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Enregistrement…" : "Enregistrer les réglages"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
