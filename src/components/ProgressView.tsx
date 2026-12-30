import { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Loader2,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { generateExamPlan } from "../api";
import type {
  ConceptProgress,
  CourseDoc,
  ExamPlanData,
  StudyProfile,
} from "../types";

interface ProgressViewProps {
  profile: StudyProfile;
  courses: CourseDoc[];
  progress: ConceptProgress[];
  onOpenCourse: (courseId: string) => void;
  onStartTargetedQuiz: (courseId: string) => void;
}

export function ProgressView({
  profile,
  courses,
  progress,
  onOpenCourse,
  onStartTargetedQuiz,
}: ProgressViewProps) {
  const [subject, setSubject] = useState(
    profile.subjects[0] || courses[0]?.subject || profile.specialty || ""
  );
  const [examDate, setExamDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [examPlan, setExamPlan] = useState<ExamPlanData | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const mastered = progress.filter((p) => p.masteryStatus === "mastered");
  const learning = progress.filter((p) => p.masteryStatus === "learning");
  const weak = progress.filter((p) => p.masteryStatus === "weak");
  const isolatedSlips = progress.filter(
    (p) => p.masteryStatus === "learning" && p.errorCount === 1 && p.consecutiveErrors === 1
  );
  const dueCourses = courses.filter((c) => c.nextReviewAt && c.nextReviewAt <= today);

  // Subject breakdown
  const subjectStats = Array.from(
    new Set([...courses.map((c) => c.subject), ...progress.map((p) => p.subject || "")].filter(Boolean))
  ).map((subj) => {
    const subjCourses = courses.filter((c) => c.subject === subj);
    const subjProg = progress.filter((p) => p.subject === subj);
    const totalAttempts = subjProg.reduce((acc, p) => acc + p.attempts, 0);
    const totalCorrect = subjProg.reduce((acc, p) => acc + p.correctCount, 0);
    return {
      subject: subj,
      courseCount: subjCourses.length,
      weakCount: subjProg.filter((p) => p.masteryStatus === "weak").length,
      accuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
    };
  });

  async function handleBuildPlan() {
    setPlanning(true);
    setPlanError(null);
    try {
      const relevantCourses = courses.filter((c) => !subject || c.subject === subject);
      const relevantWeak = progress
        .filter((p) => p.masteryStatus === "weak" && (!subject || p.subject === subject))
        .map((p) => p.concept);

      const data = await generateExamPlan({
        subject: subject || profile.specialty,
        examDate,
        courseTitles: relevantCourses.map((c) => c.title),
        weakConcepts: relevantWeak,
        profile,
      });
      setExamPlan(data);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : "Impossible de générer le plan.");
    } finally {
      setPlanning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#16201A]">
            Progression & préparation d'examen — {profile.name}
          </h2>
          <p className="text-xs text-[#58675D] mt-0.5">
            Indicateurs pédagogiques isolés pour ce profil. Ils ne prétendent pas mesurer ton niveau réel, mais guident tes révisions.
          </p>
        </div>
      </div>

      {/* Mastery overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#58675D] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Notions maîtrisées
          </div>
          <div className="text-2xl font-bold text-[#16201A] mt-1 tabular-nums">{mastered.length}</div>
        </div>
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#58675D] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#145937]" />
            En cours d'acquisition
          </div>
          <div className="text-2xl font-bold text-[#16201A] mt-1 tabular-nums">{learning.length}</div>
        </div>
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#58675D] flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[#3D5D4C]" />
            Difficultés confirmées
          </div>
          <div className="text-2xl font-bold text-[#16201A] mt-1 tabular-nums">{weak.length}</div>
        </div>
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#58675D] flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#1C4D40]" />
            Cours à revoir aujourd'hui
          </div>
          <div className="text-2xl font-bold text-[#16201A] mt-1 tabular-nums">{dueCourses.length}</div>
        </div>
      </div>

      {/* Gap detection & spaced repetition */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="lg-subcard rounded-[22px] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#16201A] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#3D5D4C]" />
            Détection des lacunes (erreurs répétées vs isolées)
          </h3>

          {weak.length === 0 && isolatedSlips.length === 0 ? (
            <p className="text-xs text-[#58675D] py-4">
              Fais un quiz dans un cours pour activer le suivi automatique des notions maîtrisées et à revoir.
            </p>
          ) : (
            <div className="space-y-2.5">
              {weak.map((p) => (
                <div
                  key={p.id}
                  className="border border-[#B9C8BF] bg-[#E7ECE9]/60 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#223B2F]">{p.concept}</div>
                    <div className="text-[#2D4639] mt-0.5">
                      Difficulté confirmée · {p.errorCount} erreur(s) sur {p.attempts} tentative(s)
                      {p.subject ? ` · ${p.subject}` : ""}
                    </div>
                  </div>
                  {p.courseId && (
                    <button
                      type="button"
                      onClick={() => onStartTargetedQuiz(p.courseId!)}
                      className="px-2.5 py-1 rounded bg-[#145937] hover:bg-[#0F472B] rounded-full text-white font-medium whitespace-nowrap"
                    >
                      Quiz ciblé
                    </button>
                  )}
                </div>
              ))}

              {isolatedSlips.length > 0 && (
                <div className="pt-2 border-t border-white/55 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#58675D]">
                    Erreurs isolées (1 seule fois, à simplement surveiller) :
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {isolatedSlips.map((p) => (
                      <span
                        key={p.id}
                        className="px-2.5 py-1 rounded-md border border-white/68 bg-white/48 text-xs text-[#2D3C33]"
                      >
                        {p.concept}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="lg-subcard rounded-[22px] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#16201A] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#145937]" />
            Répétition espacée & bilan par matière
          </h3>

          {dueCourses.length > 0 && (
            <div className="space-y-2 pb-2 border-b border-white/55">
              <div className="text-[11px] font-semibold text-[#145937]">À revoir aujourd'hui</div>
              {dueCourses.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 text-xs border border-[#B6CEC0] bg-[#E2ECE5]/50 rounded-lg px-3 py-2"
                >
                  <span className="font-medium text-[#16201A] truncate">{c.title}</span>
                  <button
                    type="button"
                    onClick={() => onOpenCourse(c.id)}
                    className="text-[#145937] font-medium hover:underline whitespace-nowrap"
                  >
                    Ouvrir
                  </button>
                </div>
              ))}
            </div>
          )}

          {subjectStats.length === 0 ? (
            <p className="text-xs text-[#58675D]">Ajoute un cours pour voir la répartition par matière.</p>
          ) : (
            <div className="space-y-2">
              {subjectStats.map((st) => (
                <div
                  key={st.subject}
                  className="flex items-center justify-between gap-2 text-xs border border-white/68 rounded-lg px-3 py-2"
                >
                  <div>
                    <div className="font-medium text-[#16201A]">{st.subject}</div>
                    <div className="text-[#58675D]">
                      {st.courseCount} cours · {st.weakCount} lacune(s) confirmée(s)
                    </div>
                  </div>
                  <div className="font-semibold text-[#1E2B23] tabular-nums">
                    {st.accuracy !== null ? `${st.accuracy}%` : "—"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 1-Click Exam Prep Wizard */}
      <section className="lg-subcard rounded-[22px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#16201A]">
              Assistant de préparation d'examen en 1 clic
            </h3>
            <p className="text-xs text-[#58675D] mt-0.5">
              Génère un plan structuré en 4 phases à partir des cours et des lacunes de ce profil.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="border border-white/75 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="">Toutes les matières</option>
              {Array.from(new Set([...profile.subjects, ...courses.map((c) => c.subject)])).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="border border-white/75 rounded-lg px-2.5 py-2 bg-white"
            />
            <button
              type="button"
              onClick={handleBuildPlan}
              disabled={planning}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full lg-btn-primary disabled:opacity-50 text-white font-medium whitespace-nowrap"
            >
              {planning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Générer le plan
            </button>
          </div>
        </div>

        {planError && (
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {planError}
          </div>
        )}

        {examPlan && (
          <div className="space-y-4 pt-2 border-t border-white/68">
            <div>
              <h4 className="text-sm font-bold text-[#16201A]">{examPlan.title}</h4>
              <p className="text-xs text-[#46554C] mt-0.5">{examPlan.strategySummary}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {examPlan.steps.map((step, i) => (
                <div key={i} className="border border-white/68 rounded-xl p-3.5 bg-white/45 space-y-2 text-xs">
                  <div className="font-semibold text-[#145937]">{step.phase}</div>
                  <div className="font-semibold text-[#16201A]">{step.focus}</div>
                  <ul className="list-disc pl-4 space-y-1 text-[#2D3C33]">
                    {step.actions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                  <div className="pt-1 text-[11px] text-[#58675D]">
                    Outil recommandé : <strong className="text-[#2D3C33]">{step.recommendedTool}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
