import { useState } from "react";
import { AlertTriangle, Flag, Loader2, Save, Sparkles, Upload } from "lucide-react";
import { fileToBase64, solveExercise } from "../api";
import type { CourseDoc, ProductionType, SolveResult, SourceMode, StudyProfile } from "../types";

interface SolverViewProps {
  profile: StudyProfile;
  courses: CourseDoc[];
  activeCourse?: CourseDoc | null;
  onSaveProduction?: (
    courseId: string,
    payload: {
      type: ProductionType;
      title: string;
      format: string;
      scopeLabel: string;
      sourceMode: SourceMode;
      data: Record<string, unknown>;
    }
  ) => Promise<void>;
}

const HELP_MODES = [
  { id: "hint_light", label: "Indice léger", desc: "Donne une piste sans révéler la solution" },
  { id: "hint_guided", label: "Indice guidé", desc: "Propose uniquement l'étape suivante" },
  { id: "partial", label: "Correction partielle", desc: "Explique seulement l'erreur repérée" },
  { id: "complete", label: "Correction complète", desc: "Résolution détaillée de A à Z" },
  { id: "verify", label: "Vérification finale", desc: "Contrôle le résultat, les unités et la cohérence" },
];

export function SolverView({ profile, courses, activeCourse, onSaveProduction }: SolverViewProps) {
  const [courseId, setCourseId] = useState<string>(activeCourse?.id || "");
  const [helpMode, setHelpMode] = useState("hint_guided");
  const [sourceMode, setSourceMode] = useState<SourceMode>("course_plus_general");
  const [question, setQuestion] = useState("");
  const [studentAttempt, setStudentAttempt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [flagged, setFlagged] = useState(false);

  const selectedCourse = courses.find((c) => c.id === courseId) || null;

  async function handleSolve() {
    if (!question.trim() && !file) {
      setError("Saisis un énoncé ou importe une photo de l'exercice.");
      return;
    }
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    setFlagged(false);

    try {
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;
      if (file) {
        const encoded = await fileToBase64(file);
        imageBase64 = encoded.base64;
        imageMimeType = encoded.mimeType;
      }

      const data = await solveExercise({
        question: question.trim() || undefined,
        studentAttempt: studentAttempt.trim() || undefined,
        courseContext: selectedCourse?.content,
        helpMode,
        imageBase64,
        imageMimeType,
        sourceMode,
        profile,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'analyser l'exercice.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!result || !onSaveProduction || !selectedCourse) return;
    await onSaveProduction(selectedCourse.id, {
      type: "correction",
      title: `Correction (${HELP_MODES.find((m) => m.id === helpMode)?.label || helpMode})`,
      format: helpMode,
      scopeLabel: file ? file.name : "Énoncé saisi",
      sourceMode,
      data: result as unknown as Record<string, unknown>,
    });
    setSavedNotice(true);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Correcteur intelligent d'exercices</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              5 niveaux d'aide progressive — import par photo/PDF ou texte, vérification de ta tentative et exercice analogue.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option value="">Sans cours lié</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  Cours : {c.title}
                </option>
              ))}
            </select>
            <select
              value={sourceMode}
              onChange={(e) => setSourceMode(e.target.value as SourceMode)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option value="course_plus_general">Cours + compléments</option>
              <option value="course_only">Strictement mon cours</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {HELP_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setHelpMode(m.id)}
              className={`text-left p-2.5 rounded-lg border text-xs transition ${
                helpMode === m.id
                  ? "border-blue-600 bg-blue-50 text-blue-950"
                  : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
              }`}
            >
              <div className="font-semibold">{m.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{m.desc}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Énoncé de l'exercice
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={5}
              placeholder="Colle ici l'énoncé (maths, physique, informatique, économie, langues…) ou importe une photo."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Ta tentative de résolution (recommandé)
            </label>
            <textarea
              value={studentAttempt}
              onChange={(e) => setStudentAttempt(e.target.value)}
              rows={5}
              placeholder="Écris tes étapes ou ta réponse pour que l'IA repère exactement l'erreur."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 hover:bg-slate-50 text-xs text-slate-700 cursor-pointer">
            <Upload className="w-4 h-4 text-slate-500" />
            <span>{file ? file.name : "Importer une photo ou un PDF de l'exercice (manuscrit ou imprimé)"}</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="button"
            onClick={handleSolve}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Analyser et corriger
          </button>
        </div>

        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <div className="text-xs font-medium text-blue-700">
                Mode : {HELP_MODES.find((m) => m.id === helpMode)?.label || helpMode}
                {result.usedGeneralKnowledge ? " · Inclut des connaissances générales" : ""}
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">{result.problemSummary}</h3>
            </div>
            <div className="flex items-center gap-2">
              {selectedCourse && onSaveProduction && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={savedNotice}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savedNotice ? "Sauvegardé" : "Enregistrer dans le cours"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setFlagged((f) => !f)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border ${
                  flagged
                    ? "border-red-300 bg-red-50 text-red-700 font-medium"
                    : "border-slate-300 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {flagged ? "Erreur signalée" : "Signaler une erreur"}
              </button>
            </div>
          </div>

          {result.uncertainties && result.uncertainties.length > 0 && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Passages incertains ou peu lisibles :</strong>{" "}
                {result.uncertainties.join(" · ")}
              </div>
            </div>
          )}

          {result.attemptFeedback && (
            <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-3.5 text-sm text-slate-800">
              <strong className="text-blue-900">Analyse de ta démarche : </strong>
              {result.attemptFeedback}
            </div>
          )}

          {result.steps.length > 0 && (
            <div className="space-y-2.5">
              {result.steps.map((st, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50 space-y-1">
                  <div className="text-xs font-semibold text-slate-900">
                    Étape {idx + 1} : {st.title}
                  </div>
                  <p className="text-sm text-slate-700">{st.detail}</p>
                  {st.formula && (
                    <pre className="text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-slate-800 overflow-x-auto">
                      {st.formula}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}

          {result.finalAnswer && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-950 font-medium">
              <strong>Résultat : </strong>
              {result.finalAnswer}
            </div>
          )}

          {result.commonMistakes?.length > 0 && (
            <div className="rounded-lg border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1">
              <div className="font-semibold text-slate-900">Erreurs fréquentes à éviter</div>
              <ul className="list-disc pl-4 space-y-1">
                {result.commonMistakes.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {result.analogousExercise?.prompt && (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-indigo-950 space-y-1">
              <div className="font-semibold">Exercice analogue pour vérifier ta compréhension</div>
              <p className="text-sm text-slate-800">{result.analogousExercise.prompt}</p>
              {result.analogousExercise.shortHint && (
                <p className="text-indigo-800">
                  <strong>Piste :</strong> {result.analogousExercise.shortHint}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
