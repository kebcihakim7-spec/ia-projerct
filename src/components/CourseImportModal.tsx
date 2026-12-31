import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Loader2,
  Sparkles,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { extractCourse, fileToBase64 } from "../api";
import { useLanguage } from "../hooks/useLanguage";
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

const ALL_TAGS: Array<{ value: StudyTag; fr: string; en: string }> = [
  { value: "cours", fr: "Cours", en: "Lecture" },
  { value: "devoir", fr: "Devoir", en: "Homework" },
  { value: "examen", fr: "Examen", en: "Exam" },
  { value: "exercice", fr: "Exercice", en: "Exercise" },
  { value: "important", fr: "Important", en: "Important" },
  { value: "à revoir", fr: "À revoir", en: "To review" },
  { value: "terminé", fr: "Terminé", en: "Done" },
];

function ClassifyPopover({
  selectedTags,
  onToggleTag,
  placement = "top",
}: {
  selectedTags: string[];
  onToggleTag: (tag: StudyTag) => void;
  placement?: "top" | "bottom";
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full transition cursor-pointer whitespace-nowrap ${
          selectedTags.length > 0
            ? "bg-[#145937]/12 dark:bg-[#34D399]/18 border border-[#145937]/30 dark:border-[#34D399]/40 text-[#145937] dark:text-[#6EE7B7]"
            : "liquid-glass-btn text-[#2E3836] dark:text-[#E1E7E9]"
        }`}
      >
        <Tag className="w-3.5 h-3.5 shrink-0" />
        <span>
          {selectedTags.length > 0
            ? t(`Classer (${selectedTags.length})`, `Tag (${selectedTags.length})`)
            : t("Classer", "Tag")}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={t("Classer ce document", "Tag this document")}
          className={`animate-dropdown-liquid absolute right-0 sm:left-0 sm:right-auto w-56 p-1.5 rounded-[20px] lg-panel z-50 shadow-[0_18px_44px_rgba(12,16,20,0.22)] dark:shadow-[0_22px_52px_rgba(0,0,0,0.58)] ${
            placement === "top" ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top"
          }`}
        >
          <p className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide text-[#5B6563] dark:text-[#98A4A8]">
            {t("Étiquettes du document", "Document tags")}
          </p>
          <div className="space-y-0.5">
            {ALL_TAGS.map((tag) => {
              const selected = selectedTags.includes(tag.value);
              return (
                <button
                  key={tag.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => onToggleTag(tag.value)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                    selected
                      ? "bg-[#145937]/12 dark:bg-[#34D399]/18 text-[#145937] dark:text-[#6EE7B7]"
                      : "text-[#2E3836] dark:text-[#D5DEE0] hover:bg-black/5 dark:hover:bg-white/8"
                  }`}
                >
                  <span>{t(tag.fr, tag.en)}</span>
                  <span
                    className={`w-4 h-4 rounded-full inline-flex items-center justify-center border transition ${
                      selected
                        ? "bg-[#145937] border-[#145937] dark:bg-[#34D399] dark:border-[#34D399] text-white dark:text-[#0B1410]"
                        : "border-black/15 dark:border-white/20"
                    }`}
                  >
                    {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function CourseImportModal({
  open,
  onClose,
  profile,
  existingTitles,
  onSaveCourse,
}: CourseImportModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<"input" | "review">("input");
  const [rawText, setRawText] = useState("");
  const [file, setFile] = useState<{ name: string; base64: string; mimeType: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable review state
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
    (item) => item.trim().toLowerCase() === title.trim().toLowerCase() && title.trim().length > 0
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
        setError(
          t(
            "Fichier trop volumineux (limite recommandée : 12 Mo). Essayez de le découper ou de le compresser.",
            "File is too large (recommended limit: 12 MB). Try splitting or compressing it."
          )
        );
        return;
      }
      const enc = await fileToBase64(picked);
      setFile({ name: picked.name, base64: enc.base64, mimeType: enc.mimeType });
    } catch {
      setError(t("Impossible de lire ce fichier.", "Unable to read this file."));
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim() && !file) {
      setError(
        t(
          "Collez un texte ou importez un PDF, une image ou un fichier texte.",
          "Paste some text or upload a PDF, image, or text file."
        )
      );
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
      setError(
        err instanceof Error
          ? err.message
          : t("Erreur lors de l'analyse du document.", "Error analyzing the document.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!title.trim()) {
      setError(t("Le titre est obligatoire.", "Title is required."));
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
      setChapter("");
      setCollectionName("");
      setTags([]);
      setError(null);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Sauvegarde impossible.", "Could not save.")
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  const getTagLabel = (val: string) => {
    const found = ALL_TAGS.find((item) => item.value === val);
    return found ? t(found.fr, found.en) : val;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D10]/45 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl lg-panel rounded-[28px] shadow-[0_24px_70px_rgba(9,13,16,0.34)] my-6 overflow-visible animate-soft-reveal">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#161B1A] dark:text-[#F4F7F6]">
              {step === "input"
                ? t("Importer un cours", "Import a course")
                : t("Vérifier et corriger l’analyse IA", "Review and edit AI analysis")}
            </h2>
            <p className="text-xs text-[#5B6563] dark:text-[#98A4A8]">
              {t("Profil actif :", "Active profile:")} {profile.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#5B6563] dark:text-[#98A4A8] hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer transition"
            aria-label={t("Fermer", "Close")}
          >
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
              <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#145937]/10 dark:bg-[#34D399]/14 border border-[#145937]/25 dark:border-[#34D399]/30 text-xs text-[#145937] dark:text-[#6EE7B7]">
                <span className="truncate font-medium">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="p-0.5 rounded-full hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                  aria-label={t("Retirer le fichier", "Remove file")}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-5 border border-dashed border-black/18 dark:border-white/20 bg-white/45 dark:bg-white/[0.04] hover:bg-white/65 dark:hover:bg-white/[0.08] rounded-2xl text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2] flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Upload className="w-4 h-4 text-[#145937] dark:text-[#6EE7B7]" />
                <span>
                  {t(
                    "Importer PDF (y compris scanné), image JPG/PNG, TXT ou MD (max 12 Mo)",
                    "Upload PDF (including scanned), JPG/PNG image, TXT or MD (max 12 MB)"
                  )}
                </span>
              </button>
            )}

            <label className="block text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2]">
              {t("Ou coller le texte du cours", "Or paste course text")}
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={t(
                  "Collez vos notes, un chapitre ou un plan…",
                  "Paste your notes, a chapter, or an outline…"
                )}
                className="mt-1.5 lg-input w-full px-3.5 py-2.5 text-sm rounded-2xl text-[#161B1A] dark:text-[#EDF0F1]"
              />
            </label>

            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#5B6563] dark:text-[#98A4A8] mr-1">
                  {t("Classé dans :", "Tagged as:")}
                </span>
                {tags.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => toggleTag(val)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#145937]/12 dark:bg-[#34D399]/18 text-[#145937] dark:text-[#6EE7B7] hover:opacity-80 cursor-pointer transition"
                    title={t("Retirer cette étiquette", "Remove tag")}
                  >
                    <span>#{getTagLabel(val)}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            {error && (
              <p className="animate-error-glow text-xs font-medium text-[#B42318] dark:text-[#FCA5A5] bg-[#FEE4E2]/80 dark:bg-[#7A271A]/30 border border-[#F04438]/30 px-3.5 py-2.5 rounded-2xl">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-black/6 dark:border-white/8">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#54605D] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white cursor-pointer transition"
              >
                {t("Annuler", "Cancel")}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <ClassifyPopover selectedTags={tags} onToggleTag={toggleTag} placement="top" />

                <button
                  type="submit"
                  disabled={loading}
                  className="lg-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {loading
                      ? t("Analyse OCR et structure…", "Analyzing document…")
                      : t("Analyser le document", "Analyze document")}
                  </span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {uncertainties.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#FFFBEB] dark:bg-[#F59E0B]/15 border border-[#FDE68A] dark:border-[#F59E0B]/30 text-xs text-[#92400E] dark:text-[#FCD34D] space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  {t("Points à vérifier (lecture incertaine)", "Items to verify (uncertain OCR)")}
                </p>
                {uncertainties.map((u, i) => (
                  <p key={i}>• {u}</p>
                ))}
              </div>
            )}

            {isDuplicate && (
              <div className="p-3 rounded-2xl bg-[#FFFBEB] dark:bg-[#F59E0B]/15 border border-[#FDE68A] dark:border-[#F59E0B]/30 text-xs text-[#92400E] dark:text-[#FCD34D]">
                {t(
                  "Attention : un cours portant le même titre existe déjà dans ce profil.",
                  "Warning: a course with the same title already exists in this profile."
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2]">
                {t("Titre détecté (modifiable)", "Detected title (editable)")}
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 lg-input w-full px-3.5 py-2 text-sm rounded-2xl text-[#161B1A] dark:text-[#EDF0F1]"
                />
              </label>
              <label className="text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2]">
                {t("Matière", "Subject")}
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 lg-input w-full px-3.5 py-2 text-sm rounded-2xl text-[#161B1A] dark:text-[#EDF0F1]"
                />
              </label>
              <label className="text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2]">
                {t("Chapitre (optionnel)", "Chapter (optional)")}
                <input
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder={t("Ex : Chapitre 2", "e.g. Chapter 2")}
                  className="mt-1 lg-input w-full px-3.5 py-2 text-sm rounded-2xl text-[#161B1A] dark:text-[#EDF0F1]"
                />
              </label>
              <label className="text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2]">
                {t("Collection (optionnel)", "Collection (optional)")}
                <input
                  value={collectionName}
                  onChange={(e) => setCollectionName(e.target.value)}
                  placeholder={t("Ex : Examen final", "e.g. Final exam")}
                  className="mt-1 lg-input w-full px-3.5 py-2 text-sm rounded-2xl text-[#161B1A] dark:text-[#EDF0F1]"
                />
              </label>
            </div>

            <div>
              <p className="text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2] mb-2">
                {t("Étiquettes", "Tags")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_TAGS.map((tag) => {
                  const selected = tags.includes(tag.value);
                  return (
                    <button
                      key={tag.value}
                      type="button"
                      onClick={() => toggleTag(tag.value)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-full border transition cursor-pointer ${
                        selected
                          ? "bg-[#145937]/12 dark:bg-[#34D399]/18 border-[#145937]/35 dark:border-[#34D399]/40 text-[#145937] dark:text-[#6EE7B7]"
                          : "liquid-glass-btn text-[#4B5654] dark:text-[#C5CFD2]"
                      }`}
                    >
                      {t(tag.fr, tag.en)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2] mb-1.5">
                {t(
                  `Plan détecté (${sections.length} section${sections.length > 1 ? "s" : ""})`,
                  `Detected outline (${sections.length} section${sections.length === 1 ? "" : "s"})`
                )}
              </p>
              <div className="space-y-2">
                {sections.map((sec, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#667085] dark:text-[#98A4A8] w-5">
                      {idx + 1}.
                    </span>
                    <input
                      value={sec.title}
                      onChange={(e) => {
                        const copy = [...sections];
                        copy[idx] = { ...sec, title: e.target.value };
                        setSections(copy);
                      }}
                      className="lg-input flex-1 px-3 py-1.5 text-xs rounded-xl text-[#161B1A] dark:text-[#EDF0F1]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <label className="block text-xs font-medium text-[#3B4644] dark:text-[#C5CFD2]">
              {t(
                "Contenu extrait (modifiable avant sauvegarde)",
                "Extracted content (editable before saving)"
              )}
              <textarea
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="mt-1 lg-input w-full px-3.5 py-2.5 text-xs rounded-2xl font-sans text-[#161B1A] dark:text-[#EDF0F1]"
              />
            </label>

            {error && (
              <p className="animate-error-glow text-xs font-medium text-[#B42318] dark:text-[#FCA5A5] bg-[#FEE4E2]/80 dark:bg-[#7A271A]/30 border border-[#F04438]/30 px-3.5 py-2.5 rounded-2xl">
                {error}
              </p>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-black/6 dark:border-white/8">
              <button
                type="button"
                onClick={() => setStep("input")}
                className="px-4 py-2 text-xs font-medium text-[#54605D] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white cursor-pointer"
              >
                {t("← Revenir", "← Back")}
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={saving}
                className="lg-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded-full disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>
                  {saving
                    ? t("Enregistrement…", "Saving…")
                    : t("Valider et enregistrer dans le profil", "Confirm and save to profile")}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
