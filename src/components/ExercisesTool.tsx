import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Lightbulb, Loader2, Save, Sparkles } from "lucide-react";
import { generateExercises } from "../api";
import type { CourseDoc, ExerciseItem, ProductionType, SourceMode, StudyProfile } from "../types";

interface ExercisesToolProps {
  course: CourseDoc;
  profile: StudyProfile;
  scopeContent: string;
  scopeLabel: string;
  sourceMode: SourceMode;
  onSaveProduction: (payload: {
    type: ProductionType;
    title: string;
    format: string;
    scopeLabel: string;
    sourceMode: SourceMode;
    data: Record<string, unknown>;
  }) => Promise<void>;
}

const FOCUS_OPTIONS = [
  "Application directe",
  "Raisonnement et compréhension",
  "Problèmes contextualisés",
  "Progressifs (facile à difficile)",
  "Type contrôle / examen",
];

export function ExercisesTool({
  course,
  profile,
  scopeContent,
  scopeLabel,
  sourceMode,
  onSaveProduction,
}: ExercisesToolProps) {
  const [difficulty, setDifficulty] = useState("Intermédiaire");
  const [focus, setFocus] = useState(FOCUS_OPTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [openHint, setOpenHint] = useState<Record<string, boolean>>({});
  const [openGuided, setOpenGuided] = useState<Record<string, boolean>>({});
  const [openSolution, setOpenSolution] = useState<Record<string, boolean>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setExercises([]);
    setOpenHint({});
    setOpenGuided({});
    setOpenSolution({});
    setSavedNotice(false);
    setError(null);
  }, [course.id]);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    try {
      const res = await generateExercises({
        title: course.title,
        content: scopeContent || course.content,
        difficulty,
        focus,
        sourceMode,
        profile,
      });
      setExercises(res.exercises || []);
      setOpenHint({});
      setOpenGuided({});
      setOpenSolution({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la génération des exercices.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (exercises.length === 0) return;
    await onSaveProduction({
      type: "exercises",
      title: `Exercices (${focus}) — ${course.title}`,
      format: `${difficulty}_${focus}`,
      scopeLabel,
      sourceMode,
      data: { exercises },
    });
    setSavedNotice(true);
  }

  return (
    <div className="space-y-5">
      <div className="lg-subcard rounded-[22px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#16201A]">Exercices personnalisés</h3>
            <p className="text-xs text-[#58675D] mt-0.5">
              Aide progressive : indice léger, indice guidé, puis correction détaillée · Périmètre : {scopeLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {exercises.length > 0 && (
              <button
                type="button"
                onClick={handleSave}
                disabled={savedNotice}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/75 text-xs font-medium hover:bg-white/48 disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {savedNotice ? "Sauvegardé" : "Enregistrer"}
              </button>
            )}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full lg-btn-primary disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Générer
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2">
            <span className="font-medium text-[#46554C]">Type :</span>
            <select
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="border border-white/75 rounded-lg px-2.5 py-1.5 bg-white"
            >
              {FOCUS_OPTIONS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-medium text-[#46554C]">Difficulté :</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="border border-white/75 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option>Facile</option>
              <option>Intermédiaire</option>
              <option>Difficile</option>
              <option>Progressive</option>
            </select>
          </label>
        </div>

        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {exercises.map((ex, i) => (
          <div key={ex.id || i} className="lg-subcard rounded-[22px] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#16201A]">
                {i + 1}. {ex.title}
              </h4>
              <span className="text-xs text-[#58675D]">
                {ex.type} · {ex.difficulty}
                {ex.concept ? ` · ${ex.concept}` : ""}
              </span>
            </div>

            <p className="text-sm text-[#1E2B23] whitespace-pre-wrap leading-relaxed">{ex.prompt}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setOpenHint((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#9AB0A3] bg-[#E7ECE9] text-[#263C31] text-xs font-medium"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {openHint[ex.id] ? "Masquer l'indice léger" : "Indice léger"}
              </button>

              {ex.guidedHint && (
                <button
                  type="button"
                  onClick={() => setOpenGuided((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#78A98E] bg-[#E4EEE7] text-[#0D3F27] text-xs font-medium"
                >
                  {openGuided[ex.id] ? "Masquer l'indice guidé" : "Indice guidé"}
                </button>
              )}

              <button
                type="button"
                onClick={() => setOpenSolution((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-btn hover:bg-white/48 text-[#1E2B23] text-xs font-medium"
              >
                {openSolution[ex.id] ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" /> Masquer la correction
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" /> Voir la correction
                  </>
                )}
              </button>
            </div>

            {openHint[ex.id] && (
              <div className="rounded-lg bg-[#E7ECE9]/70 border border-[#B9C8BF] px-3.5 py-2.5 text-xs text-[#223B2F]">
                <strong>Indice léger :</strong> {ex.hint}
              </div>
            )}

            {openGuided[ex.id] && ex.guidedHint && (
              <div className="rounded-lg bg-[#E2ECE5]/70 border border-[#B6CEC0] px-3.5 py-2.5 text-xs text-[#0D3F27]">
                <strong>Indice guidé :</strong> {ex.guidedHint}
              </div>
            )}

            {openSolution[ex.id] && (
              <div className="rounded-lg bg-white/48 border border-white/68 p-4 space-y-2 text-xs text-[#1E2B23]">
                <div className="font-semibold text-[#16201A]">Étapes de résolution</div>
                <ol className="list-decimal pl-5 space-y-1">
                  {ex.solutionSteps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
                <div className="pt-2 border-t border-white/68 text-emerald-900 font-medium">
                  Réponse finale : {ex.finalAnswer}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
