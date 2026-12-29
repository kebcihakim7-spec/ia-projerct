import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  XCircle,
} from "lucide-react";
import { generateQuiz, gradeOpenAnswer } from "../api";
import type {
  ConceptProgress,
  CourseDoc,
  ProductionType,
  QuizQuestion,
  SourceMode,
  StudyProfile,
} from "../types";

type TrainingMode = "learning" | "training" | "exam" | "targeted" | "quick";

interface QuizToolProps {
  course: CourseDoc;
  profile: StudyProfile;
  scopeContent: string;
  scopeLabel: string;
  sourceMode: SourceMode;
  progress: ConceptProgress[];
  onRecordConceptOutcome: (concept: string, isCorrect: boolean) => Promise<void>;
  onSaveProduction: (payload: {
    type: ProductionType;
    title: string;
    format: string;
    scopeLabel: string;
    sourceMode: SourceMode;
    data: Record<string, unknown>;
  }) => Promise<void>;
}

const MODE_LABELS: Array<{ id: TrainingMode; label: string; desc: string }> = [
  { id: "learning", label: "Apprentissage", desc: "Correction et explication après chaque réponse" },
  { id: "training", label: "Entraînement", desc: "Série guidée avec score en fin de série" },
  { id: "exam", label: "Examen blanc", desc: "Chronométré, aucune correction avant la fin" },
  { id: "targeted", label: "Révision ciblée", desc: "Priorité aux notions faibles détectées" },
  { id: "quick", label: "Défi rapide", desc: "3 questions rapides pour vérifier l'essentiel" },
];

export function QuizTool({
  course,
  profile,
  scopeContent,
  scopeLabel,
  sourceMode,
  progress,
  onRecordConceptOutcome,
  onSaveProduction,
}: QuizToolProps) {
  const [trainingMode, setTrainingMode] = useState<TrainingMode>("learning");
  const [difficulty, setDifficulty] = useState("Intermédiaire");
  const [questionFormat, setQuestionFormat] = useState("mixed");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [openTexts, setOpenTexts] = useState<Record<string, string>>({});
  const [openGrades, setOpenGrades] = useState<
    Record<string, { isCorrect: boolean; scorePercent: number; feedback: string }>
  >({});
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [submittedExam, setSubmittedExam] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const weakConcepts = progress
    .filter((p) => p.masteryStatus === "weak" || p.errorCount > p.correctCount)
    .map((p) => p.concept);

  useEffect(() => {
    setQuestions([]);
    setAnswers({});
    setOpenTexts({});
    setOpenGrades({});
    setRevealed({});
    setSubmittedExam(false);
    setSecondsLeft(0);
    setSavedNotice(false);
    setError(null);
  }, [course.id]);

  useEffect(() => {
    if (trainingMode !== "exam" || questions.length === 0 || submittedExam || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmittedExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [trainingMode, questions.length, submittedExam, secondsLeft]);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setAnswers({});
    setOpenTexts({});
    setOpenGrades({});
    setRevealed({});
    setSubmittedExam(false);
    setSavedNotice(false);

    const finalCount = trainingMode === "quick" ? 3 : count;
    try {
      const res = await generateQuiz({
        title: course.title,
        content: scopeContent || course.content,
        difficulty,
        count: finalCount,
        questionFormat,
        weakConcepts: trainingMode === "targeted" ? weakConcepts : [],
        sourceMode,
        profile,
      });
      setQuestions(res.questions || []);
      if (trainingMode === "exam") {
        setSecondsLeft((res.questions?.length || 5) * 60);
      } else {
        setSecondsLeft(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création du quiz.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectOption(q: QuizQuestion, optIdx: number) {
    if (submittedExam) return;
    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
    if (trainingMode === "learning") {
      setRevealed((prev) => ({ ...prev, [q.id]: true }));
      await onRecordConceptOutcome(q.concept || course.subject, optIdx === q.correctIndex);
    }
  }

  async function handleGradeOpen(q: QuizQuestion) {
    const studentAnswer = (openTexts[q.id] || "").trim();
    if (!studentAnswer) return;
    setGradingId(q.id);
    try {
      const res = await gradeOpenAnswer({
        question: q.question,
        expectedAnswer: q.expectedAnswer || q.explanation,
        studentAnswer,
        profile,
      });
      setOpenGrades((prev) => ({ ...prev, [q.id]: res }));
      if (trainingMode === "learning") {
        setRevealed((prev) => ({ ...prev, [q.id]: true }));
      }
      await onRecordConceptOutcome(q.concept || course.subject, res.isCorrect);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de corriger cette réponse.");
    } finally {
      setGradingId(null);
    }
  }

  async function handleFinishAll() {
    setSubmittedExam(true);
    const nextRev: Record<string, boolean> = {};
    for (const q of questions) {
      nextRev[q.id] = true;
      if (q.kind !== "short_answer" && answers[q.id] !== undefined && !revealed[q.id]) {
        await onRecordConceptOutcome(q.concept || course.subject, answers[q.id] === q.correctIndex);
      }
    }
    setRevealed(nextRev);
  }

  function computeScore() {
    let correct = 0;
    let answered = 0;
    for (const q of questions) {
      if (q.kind === "short_answer") {
        if (openGrades[q.id]) {
          answered += 1;
          if (openGrades[q.id].isCorrect) correct += 1;
        }
      } else if (answers[q.id] !== undefined) {
        answered += 1;
        if (answers[q.id] === q.correctIndex) correct += 1;
      }
    }
    return { correct, answered, total: questions.length };
  }

  async function handleSaveResult() {
    const score = computeScore();
    await onSaveProduction({
      type: "quiz",
      title: `Quiz (${trainingMode}) — ${score.correct}/${score.total}`,
      format: `${trainingMode}_${questionFormat}`,
      scopeLabel,
      sourceMode,
      data: {
        score,
        difficulty,
        questions,
      },
    });
    setSavedNotice(true);
  }

  const score = computeScore();
  const isDeferred = trainingMode !== "learning" && !submittedExam;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Quiz & évaluation multi-format</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Périmètre : {scopeLabel}
              {weakConcepts.length > 0 ? ` · ${weakConcepts.length} notion(s) faible(s) détectée(s)` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Générer le quiz
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {MODE_LABELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTrainingMode(m.id)}
              className={`text-left p-2.5 rounded-lg border text-xs transition ${
                trainingMode === m.id
                  ? "border-blue-600 bg-blue-50 text-blue-950"
                  : "border-slate-200 hover:bg-slate-50 text-slate-700"
              }`}
            >
              <div className="font-semibold">{m.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{m.desc}</div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2">
            <span className="text-slate-600 font-medium">Format :</span>
            <select
              value={questionFormat}
              onChange={(e) => setQuestionFormat(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option value="mixed">Mixte</option>
              <option value="qcm">QCM uniquement</option>
              <option value="true_false">Vrai / Faux</option>
              <option value="short_answer">Réponses courtes (corrigées par IA)</option>
              <option value="ordering">Remise en ordre d'étapes</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-600 font-medium">Difficulté :</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option>Facile</option>
              <option>Intermédiaire</option>
              <option>Difficile</option>
              <option>Progressive</option>
            </select>
          </label>
          {trainingMode !== "quick" && (
            <label className="flex items-center gap-2">
              <span className="text-slate-600 font-medium">Questions :</span>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
              </select>
            </label>
          )}
        </div>

        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-sm tabular-nums">
              <span className="font-semibold text-slate-900">
                Score : {submittedExam || trainingMode === "learning" ? `${score.correct}/${score.total}` : "En attente"}
              </span>
              <span className="text-xs text-slate-500">
                Répondu : {score.answered}/{score.total}
              </span>
              {trainingMode === "exam" && secondsLeft > 0 && !submittedExam && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isDeferred && (
                <button
                  type="button"
                  onClick={handleFinishAll}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
                >
                  Terminer et corriger
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveResult}
                disabled={savedNotice}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {savedNotice ? "Sauvegardé" : "Enregistrer"}
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Nouveau
              </button>
            </div>
          </div>

          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const showFeedback = Boolean(revealed[q.id]) || submittedExam;
            const grade = openGrades[q.id];

            return (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-blue-700">
                    Question {idx + 1} · {q.kind === "true_false" ? "Vrai/Faux" : q.kind === "short_answer" ? "Réponse courte" : q.kind === "ordering" ? "Ordre" : "QCM"}
                  </span>
                  <span>
                    Notion : <strong className="text-slate-700">{q.concept}</strong>
                    {q.sourceRef ? ` · ${q.sourceRef}` : ""}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-900">{q.question}</p>

                {q.kind === "short_answer" ? (
                  <div className="space-y-2">
                    <textarea
                      value={openTexts[q.id] || ""}
                      onChange={(e) => setOpenTexts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      rows={3}
                      placeholder="Rédige ta réponse en quelques phrases…"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleGradeOpen(q)}
                      disabled={gradingId === q.id || !(openTexts[q.id] || "").trim()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium"
                    >
                      {gradingId === q.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Faire corriger par l'IA
                    </button>
                    {grade && showFeedback && (
                      <div
                        className={`rounded-lg border p-3 text-xs space-y-1 ${
                          grade.isCorrect
                            ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                            : "bg-amber-50 border-amber-200 text-amber-950"
                        }`}
                      >
                        <div className="font-semibold">
                          Évaluation IA : {grade.scorePercent}% ({grade.isCorrect ? "Validé" : "À retravailler"})
                        </div>
                        <p>{grade.feedback}</p>
                        {q.expectedAnswer && (
                          <p className="text-slate-700">
                            <strong>Attendu :</strong> {q.expectedAnswer}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = chosen === optIdx;
                      const isRight = q.correctIndex === optIdx;
                      let cls = "border-slate-200 bg-white hover:bg-slate-50 text-slate-800";
                      if (showFeedback) {
                        if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-950";
                        else if (isChosen && !isRight) cls = "border-red-500 bg-red-50 text-red-950";
                      } else if (isChosen) {
                        cls = "border-blue-600 bg-blue-50 text-blue-950";
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(q, optIdx)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 transition ${cls}`}
                        >
                          <span>{opt}</span>
                          {showFeedback && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          {showFeedback && isChosen && !isRight && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {showFeedback && q.kind !== "short_answer" && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Explication : </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
