import { useRef, useState } from "react";
import { AlertTriangle, Check, Loader2, Sparkles, Upload, X } from "lucide-react";
import { extractCourse, fileToBase64 } from "../api";
import type { CourseDoc, CourseSection, StudyProfile, StudyTag } from "../types";

interface CourseImportModalProps {
  open: boolean;
  onClose: () => void;
  profile: StudyProfile;
  existingTitles: string[];
  onSaveCourse: (
    data: Omit<CourseDoc, "id" | "ownerId" | "profileId" | "createdAt" | "updatedAt">
  ) => Promise<void>;
}

const ALL_TAGS: StudyTag[] = ["examen", "devoir", "important", "à revoir", "terminé"];

export function CourseImportModal({
  open,
  onClose,
  profile,
  existingTitles,
  onSaveCourse,
}: CourseImportModalProps) {
  const [step, setStep] = useState<"input" | "review">("input");
  const [rawText, setRawText] = useState("");
  const [file, setFile] = useState<{ name: string; base64: string; mimeType: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable review state (§6.3 Human correction of AI analysis!)
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(profile.subjects[0] || "");
  const [chapter, setChapter] = useState("");
  const [collectionName, setCollectionName] = useState("");
  const [language, setLanguage] = useState(profile.language || "Français");
  const [durationMin, setDurationMin] = useState(12);
  const [tags, setTags] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [content, setContent] = useState("");
  const [sections, setSections] = useState<CourseSection[]>([]);
  const [uncertainties, setUncertainties] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const isDuplicate = existingTitles.some(
    (t) => t.trim().toLowerCase() === title.trim().toLowerCase() && title.trim().length > 0
  );

  const handleFilePick = async (picked: File | null) => {
    if (!picked) return;
    setError(null);
    if (picked.type === "text/plain" || picked.name.endsWith(".md") || picked.name.endsWith(".txt")) {
      const text = await picked.text();
      setRawText(text);
      if (!title) setTitle(picked.name.replace(/\.(md|txt)$/i, ""));
      return;
    }
    try {
      if (picked.size > 12 * 1024 * 1024) {
        setError("Fichier trop volumineux (limite recommandée : 12 Mo). Essayez de le découper ou de le compresser.");
        return;
      }
      const enc = await fileToBase64(picked);
      setFile({ name: picked.name, base64: enc.base64, mimeType: enc.mimeType });
    } catch {
      setError("Impossible de lire ce fichier.");
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim() && !file) {
      setError("Collez un texte ou importez un PDF, une image ou un fichier texte.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await extractCourse({
        text: rawText.trim() || undefined,
        fileBase64: file?.base64,
        fileMimeType: file?.mimeType,
        fileName: file?.name,
        profile,
      });
      setTitle(res.title || "");
      setSubject(res.subject || profile.subjects[0] || "Général");
      setLanguage(res.language || profile.language);
      setDurationMin(res.durationMin || 10);
      setTopics(res.topics || []);
      setContent(res.content || rawText.trim());
      setSections(res.sections || []);
      setUncertainties(res.uncertainties || []);
      setStep("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'analyse du document.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!title.trim()) {
      setError("Le titre est obligatoire.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSaveCourse({
        title: title.trim(),
        subject: subject.trim() || "Général",
        chapter: chapter.trim(),
        collectionName: collectionName.trim(),
        level: profile.studyLevel,
        language,
        durationMin,
        analysisStatus: "terminé",
        favorite: false,
        tags,
        topics,
        content,
        personalNotes: "",
        sections,
        coverImage: "",
        preset3D: undefined,
        nextReviewAt: new Date().toISOString().slice(0, 10),
        reviewIntervalDays: 1,
      });
      setStep("input");
      setRawText("");
      setFile(null);
      setTitle("");
      setTags([]);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sauvegarde impossible.");
    } finally {
      setSaving(false);
    }
  };

  const toggleTag = (t: string) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-[#E4E7EC] rounded-2xl shadow-lg overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E7EC]">
          <div>
            <h2 className="text-base font-semibold text-[#101828]">
              {step === "input" ? "Importer un cours" : "Vérifier et corriger l'analyse IA"}
            </h2>
            <p className="text-xs text-[#667085]">Profil actif : {profile.name}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-[#667085] cursor-pointer" aria-label="Fermer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === "input" ? (
          <form onSubmit={handleAnalyze} className="p-6 space-y-4">
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,application/pdf,image/*"
              onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
              className="hidden"
            />
            {file ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg text-xs text-[#1E40AF]">
                <span className="truncate font-medium">{file.name}</span>
                <button type="button" onClick={() => setFile(null)} className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-4 border border-dashed border-[#CBD5E1] bg-[#F9FAFB] rounded-lg text-xs font-medium text-[#475467] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Importer PDF (y compris scanné), image JPG/PNG, TXT ou MD (max 12 Mo)</span>
              </button>
            )}

            <label className="block text-xs font-medium text-[#344054]">
              Ou coller le texte du cours
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Collez vos notes, un chapitre ou un plan…"
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg"
              />
            </label>

            {error && <p className="text-xs text-[#BE123C] bg-[#FFF1F2] p-3 rounded-lg">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-[#475467] cursor-pointer">
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{loading ? "Analyse OCR et structure…" : "Analyser le document"}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {uncertainties.length > 0 && (
              <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Points à vérifier (lecture incertaine)
                </p>
                {uncertainties.map((u, i) => (
                  <p key={i}>• {u}</p>
                ))}
              </div>
            )}

            {isDuplicate && (
              <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
                Attention : un cours portant le même titre existe déjà dans ce profil.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium text-[#344054]">
                Titre détecté (modifiable)
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg"
                />
              </label>
              <label className="text-xs font-medium text-[#344054]">
                Matière
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg"
                />
              </label>
              <label className="text-xs font-medium text-[#344054]">
                Chapitre (optionnel)
                <input
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="Ex : Chapitre 2"
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg"
                />
              </label>
              <label className="text-xs font-medium text-[#344054]">
                Collection (optionnel)
                <input
                  value={collectionName}
                  onChange={(e) => setCollectionName(e.target.value)}
                  placeholder="Ex : Examen final"
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg"
                />
              </label>
            </div>

            <div>
              <p className="text-xs font-medium text-[#344054] mb-1.5">Étiquettes</p>
              <div className="flex flex-wrap gap-2">
                {ALL_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTag(t)}
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      tags.includes(t)
                        ? "bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8] font-medium"
                        : "bg-white border-[#E4E7EC] text-[#475467]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#344054] mb-1.5">
                Plan détecté ({sections.length} section{sections.length > 1 ? "s" : ""})
              </p>
              <div className="space-y-2">
                {sections.map((sec, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#667085] w-5">{idx + 1}.</span>
                    <input
                      value={sec.title}
                      onChange={(e) => {
                        const copy = [...sections];
                        copy[idx] = { ...sec, title: e.target.value };
                        setSections(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg"
                    />
                  </div>
                ))}
              </div>
            </div>

            <label className="block text-xs font-medium text-[#344054]">
              Contenu extrait (modifiable avant sauvegarde)
              <textarea
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs bg-[#F9FAFB] border border-[#E4E7EC] rounded-lg font-sans"
              />
            </label>

            {error && <p className="text-xs text-[#BE123C] bg-[#FFF1F2] p-3 rounded-lg">{error}</p>}

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => setStep("input")}
                className="px-4 py-2 text-xs text-[#475467] cursor-pointer"
              >
                ← Revenir
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{saving ? "Enregistrement…" : "Valider et enregistrer dans le profil"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
