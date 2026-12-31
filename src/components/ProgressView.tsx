import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Loader2,
  Radar,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { generateExamPlan } from "../api";
import { useLanguage } from "../hooks/useLanguage";
import { useTheme } from "../hooks/useTheme";
import { LiquidSelect } from "./LiquidSelect";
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

interface SubjectStat {
  subject: string;
  courseCount: number;
  courses: CourseDoc[];
  masteredCount: number;
  learningCount: number;
  weakCount: number;
  weakConcepts: ConceptProgress[];
  totalAttempts: number;
  totalCorrect: number;
  accuracy: number | null;
  masteryScore: number;
  hasData: boolean;
}

type RadarMetric = "accuracy" | "mastery";

function truncateLabel(label: string, max = 14) {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

function SubjectRadarChart({
  stats,
  metric,
  selectedSubject,
  onSelectSubject,
}: {
  stats: SubjectStat[];
  metric: RadarMetric;
  selectedSubject: string | null;
  onSelectSubject: (subject: string | null) => void;
}) {
  const { isDark } = useTheme();
  const { t } = useLanguage();
  const [hovered, setHovered] = useState<string | null>(null);

  const size = 380;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 118;
  const levels = [0.25, 0.5, 0.75, 1];

  // Keep at least 3 axes to render a recognizable spider-web geometry
  const axisItems = useMemo(() => {
    const real = stats.map((st) => ({
      key: st.subject,
      label: st.subject,
      value:
        metric === "accuracy"
          ? st.accuracy ?? 0
          : st.masteryScore,
      hasData: metric === "accuracy" ? st.accuracy !== null : st.masteredCount + st.learningCount + st.weakCount > 0,
      isPlaceholder: false,
    }));
    const padded = [...real];
    let idx = 1;
    while (padded.length > 0 && padded.length < 3) {
      padded.push({
        key: `__placeholder_${idx}`,
        label: "",
        value: 0,
        hasData: false,
        isPlaceholder: true,
      });
      idx += 1;
    }
    return padded;
  }, [stats, metric]);

  const count = axisItems.length;

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxRadius * ratio,
      y: cy + Math.sin(angle) * maxRadius * ratio,
      angle,
    };
  };

  if (count === 0) {
    return (
      <div className="h-[320px] flex flex-col items-center justify-center text-center px-6 gap-2.5">
        <div className="w-12 h-12 rounded-2xl bg-black/5 dark:bg-white/8 flex items-center justify-center text-[#5B6663] dark:text-[#98A4A8]">
          <Radar className="w-6 h-6" />
        </div>
        <p className="font-display text-sm font-semibold text-[#161B1A] dark:text-[#EDF0F1]">
          {t("Aucune matière à afficher", "No subjects to display")}
        </p>
        <p className="text-xs text-[#54605D] dark:text-[#98A4A8] max-w-xs">
          {t(
            "Ajoute des matières dans ton profil ou importe un premier cours pour tracer ta toile de progression.",
            "Add subjects to your profile or import a course to draw your progress radar."
          )}
        </p>
      </div>
    );
  }

  const polygonPoints = axisItems
    .map((item, i) => {
      const ratio = item.isPlaceholder ? 0 : Math.max(0.05, Math.min(1, item.value / 100));
      const p = pointAt(i, item.hasData ? ratio : 0.04);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  const activeKey = hovered || selectedSubject;
  const ringStroke = isDark ? "rgba(255,255,255,0.14)" : "rgba(30,58,95,0.22)";
  const outerRingStroke = isDark ? "rgba(255,255,255,0.22)" : "rgba(30,58,95,0.34)";
  const ringFillEven = isDark ? "rgba(56,189,248,0.03)" : "rgba(37,99,235,0.035)";
  const spokeStroke = isDark ? "rgba(255,255,255,0.11)" : "rgba(30,58,95,0.18)";
  const fillStart = isDark ? "rgba(96,165,250,0.44)" : "rgba(37,99,235,0.32)";
  const fillEnd = isDark ? "rgba(56,189,248,0.12)" : "rgba(14,165,233,0.14)";
  const lineColor = isDark ? "#60A5FA" : "#2563EB";
  const lineAccent = isDark ? "#38BDF8" : "#0284C7";
  const labelMuted = isDark ? "#9CA8AB" : "#334155";
  const labelActive = isDark ? "#F4F7F6" : "#0F172A";

  return (
    <div className="w-full flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[390px] h-auto select-none overflow-visible"
        role="img"
        aria-label={t("Graphe radar de progression par matière", "Subject progress radar chart")}
      >
        <defs>
          <linearGradient id="etudelabRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={fillStart} />
            <stop offset="100%" stopColor={fillEnd} />
          </linearGradient>
          <linearGradient id="etudelabRadarStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={lineColor} />
            <stop offset="100%" stopColor={lineAccent} />
          </linearGradient>
          <filter id="etudelabRadarGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={isDark ? "3.4" : "1.2"} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Concentric spider-web rings (draw outer-to-inner for clean tinted bands) */}
        {[...levels].reverse().map((lvl, revIdx) => {
          const ringPts = axisItems
            .map((_, i) => {
              const p = pointAt(i, lvl);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");
          const isOuter = lvl === 1;
          return (
            <polygon
              key={lvl}
              points={ringPts}
              fill={revIdx % 2 === 0 ? ringFillEven : isDark ? "rgba(15,20,24,0.22)" : "rgba(255,255,255,0.62)"}
              stroke={isOuter ? outerRingStroke : ringStroke}
              strokeWidth={isOuter ? 1.5 : 1}
              strokeDasharray={isOuter ? undefined : "3 3"}
            />
          );
        })}

        {/* Radial spokes */}
        {axisItems.map((item, i) => {
          const outer = pointAt(i, 1);
          const isFocused = !item.isPlaceholder && activeKey === item.key;
          return (
            <line
              key={`spoke-${item.key}`}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke={isFocused ? lineColor : spokeStroke}
              strokeWidth={isFocused ? 1.6 : 1}
              strokeOpacity={isFocused ? 0.75 : 1}
              className="transition-all duration-200"
            />
          );
        })}

        {/* Percentage tick labels along top spoke */}
        {[25, 50, 75, 100].map((pct) => (
          <text
            key={pct}
            x={cx + 6}
            y={cy - maxRadius * (pct / 100) + 3}
            fontSize="9.5"
            fontWeight="600"
            fill={isDark ? "rgba(226,232,240,0.58)" : "#475569"}
            className="tabular-nums pointer-events-none"
          >
            {pct}%
          </text>
        ))}

        {/* Radar area polygon */}
        <polygon
          points={polygonPoints}
          fill="url(#etudelabRadarFill)"
          stroke="url(#etudelabRadarStroke)"
          strokeWidth={2.6}
          strokeLinejoin="round"
          filter="url(#etudelabRadarGlow)"
          className="transition-all duration-500 ease-out"
        />

        {/* Data vertices */}
        {axisItems.map((item, i) => {
          if (item.isPlaceholder) return null;
          const ratio = Math.max(0.05, Math.min(1, item.value / 100));
          const p = pointAt(i, item.hasData ? ratio : 0.04);
          const isSelected = selectedSubject === item.key;
          const isHovered = hovered === item.key;
          const active = isSelected || isHovered;
          return (
            <g
              key={`node-${item.key}`}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(item.key)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectSubject(selectedSubject === item.key ? null : item.key)}
            >
              {active && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={11}
                  fill={isDark ? "rgba(96,165,250,0.24)" : "rgba(37,99,235,0.18)"}
                  className="transition-all duration-200"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={active ? 6.2 : item.hasData ? 5 : 4}
                fill={
                  item.hasData
                    ? lineColor
                    : isDark
                    ? "#1E262B"
                    : "#FFFFFF"
                }
                stroke={item.hasData ? (isDark ? "#0F1418" : "#FFFFFF") : lineColor}
                strokeWidth={2}
                className="transition-all duration-200"
              />
            </g>
          );
        })}

        {/* Axis labels */}
        {axisItems.map((item, i) => {
          if (item.isPlaceholder) return null;
          const labelPos = pointAt(i, 1.24);
          const cos = Math.cos(labelPos.angle);
          const anchor = cos > 0.28 ? "start" : cos < -0.28 ? "end" : "middle";
          const isFocused = activeKey === item.key;
          const valueLabel = item.hasData ? `${Math.round(item.value)}%` : "—";
          return (
            <g
              key={`label-${item.key}`}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(item.key)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectSubject(selectedSubject === item.key ? null : item.key)}
            >
              <text
                x={labelPos.x}
                y={labelPos.y - 3}
                textAnchor={anchor}
                fontSize={isFocused ? "12" : "11"}
                fontWeight={isFocused ? "700" : "600"}
                fill={isFocused ? labelActive : labelMuted}
                className="transition-all duration-200"
              >
                {truncateLabel(item.label)}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 11}
                textAnchor={anchor}
                fontSize="11"
                fontWeight="700"
                fill={item.hasData ? lineColor : isDark ? "rgba(226,232,240,0.45)" : "#64748B"}
                className="tabular-nums transition-all duration-200"
              >
                {valueLabel}
              </text>
            </g>
          );
        })}
      </svg>

      {stats.length < 3 && (
        <p className="text-[11px] text-[#5B6663] dark:text-[#98A4A8] text-center -mt-2 px-4">
          {t(
            "Ajoute au moins 3 matières pour compléter la forme de la toile radar.",
            "Add at least 3 subjects to complete the radar web shape."
          )}
        </p>
      )}
    </div>
  );
}

export function ProgressView({
  profile,
  courses,
  progress,
  onOpenCourse,
  onStartTargetedQuiz,
}: ProgressViewProps) {
  const { t } = useLanguage();
  const [radarMetric, setRadarMetric] = useState<RadarMetric>("accuracy");
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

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

  const allSubjects = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...(profile.subjects || []),
            ...courses.map((c) => c.subject || ""),
            ...progress.map((p) => p.subject || ""),
          ]
            .map((s) => s.trim())
            .filter(Boolean)
        )
      ),
    [profile.subjects, courses, progress]
  );

  const subjectStats: SubjectStat[] = useMemo(
    () =>
      allSubjects.map((subj) => {
        const subjCourses = courses.filter((c) => c.subject === subj);
        const subjProg = progress.filter((p) => p.subject === subj);
        const masteredCount = subjProg.filter((p) => p.masteryStatus === "mastered").length;
        const learningCount = subjProg.filter((p) => p.masteryStatus === "learning").length;
        const weakConcepts = subjProg.filter((p) => p.masteryStatus === "weak");
        const totalAttempts = subjProg.reduce((acc, p) => acc + p.attempts, 0);
        const totalCorrect = subjProg.reduce((acc, p) => acc + p.correctCount, 0);
        const conceptTotal = subjProg.length;
        const masteryScore =
          conceptTotal > 0
            ? Math.round(
                ((masteredCount * 100 + learningCount * 55 + weakConcepts.length * 15) /
                  conceptTotal)
              )
            : 0;
        return {
          subject: subj,
          courseCount: subjCourses.length,
          courses: subjCourses,
          masteredCount,
          learningCount,
          weakCount: weakConcepts.length,
          weakConcepts,
          totalAttempts,
          totalCorrect,
          accuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
          masteryScore,
          hasData: totalAttempts > 0 || conceptTotal > 0,
        };
      }),
    [allSubjects, courses, progress]
  );

  const focusedStat = selectedSubject
    ? subjectStats.find((s) => s.subject === selectedSubject) || null
    : null;

  const avgAccuracy = useMemo(() => {
    const totalAttempts = progress.reduce((acc, p) => acc + p.attempts, 0);
    const totalCorrect = progress.reduce((acc, p) => acc + p.correctCount, 0);
    return totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  }, [progress]);

  const strongest = useMemo(() => {
    const tested = subjectStats.filter((s) =>
      radarMetric === "accuracy" ? s.accuracy !== null : s.hasData
    );
    if (tested.length === 0) return null;
    return tested.reduce((best, cur) => {
      const bVal = radarMetric === "accuracy" ? best.accuracy ?? 0 : best.masteryScore;
      const cVal = radarMetric === "accuracy" ? cur.accuracy ?? 0 : cur.masteryScore;
      return cVal > bVal ? cur : best;
    });
  }, [subjectStats, radarMetric]);

  const weakestSubj = useMemo(() => {
    const tested = subjectStats.filter((s) =>
      radarMetric === "accuracy" ? s.accuracy !== null : s.hasData
    );
    if (tested.length < 2) return null;
    return tested.reduce((low, cur) => {
      const lVal = radarMetric === "accuracy" ? low.accuracy ?? 0 : low.masteryScore;
      const cVal = radarMetric === "accuracy" ? cur.accuracy ?? 0 : cur.masteryScore;
      return cVal < lVal ? cur : low;
    });
  }, [subjectStats, radarMetric]);

  const planSubjectOptions = useMemo(
    () => [
      { value: "", label: t("Toutes les matières", "All subjects") },
      ...allSubjects.map((s) => ({ value: s, label: s })),
    ],
    [allSubjects, t]
  );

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
      setPlanError(
        err instanceof Error
          ? err.message
          : t("Impossible de générer le plan.", "Unable to generate the plan.")
      );
    } finally {
      setPlanning(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 animate-soft-reveal">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#161B1A] dark:text-[#F4F7F6]">
            {t("Progression & préparation d’examen", "Progress & exam prep")} — {profile.name}
          </h2>
          <p className="text-xs text-[#54605D] dark:text-[#9CA8AB] mt-0.5">
            {t(
              "Suivi visuel isolé pour ce profil. Clique sur une matière du graphe radar pour voir ses détails.",
              "Visual tracking isolated to this profile. Click any subject on the radar chart to inspect details."
            )}
          </p>
        </div>
      </div>

      {/* Mastery overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#54605D] dark:text-[#9CA8AB] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#145937] dark:text-[#6EE7B7]" />
            <span>{t("Notions maîtrisées", "Mastered concepts")}</span>
          </div>
          <div className="text-2xl font-bold text-[#161B1A] dark:text-[#F4F7F6] mt-1 tabular-nums">
            {mastered.length}
          </div>
        </div>
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#54605D] dark:text-[#9CA8AB] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#1C6B47] dark:text-[#34D399]" />
            <span>{t("En cours d’acquisition", "In progress")}</span>
          </div>
          <div className="text-2xl font-bold text-[#161B1A] dark:text-[#F4F7F6] mt-1 tabular-nums">
            {learning.length}
          </div>
        </div>
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#54605D] dark:text-[#9CA8AB] flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
            <span>{t("Difficultés confirmées", "Confirmed gaps")}</span>
          </div>
          <div className="text-2xl font-bold text-[#161B1A] dark:text-[#F4F7F6] mt-1 tabular-nums">
            {weak.length}
          </div>
        </div>
        <div className="lg-subcard rounded-[22px] p-4">
          <div className="text-xs text-[#54605D] dark:text-[#9CA8AB] flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#1C4D40] dark:text-[#6EE7B7]" />
            <span>{t("À revoir aujourd’hui", "Due today")}</span>
          </div>
          <div className="text-2xl font-bold text-[#161B1A] dark:text-[#F4F7F6] mt-1 tabular-nums">
            {dueCourses.length}
          </div>
        </div>
      </div>

      {/* Main Radar Chart (Toile d'araignée) + Focused Details */}
      <section className="lg-panel rounded-[28px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#161B1A] dark:text-[#F4F7F6] flex items-center gap-2">
              <Radar className="w-4.5 h-4.5 text-[#2563EB] dark:text-[#60A5FA]" />
              <span>{t("Graphe radar par matière", "Subject radar chart")}</span>
            </h3>
            <p className="text-xs text-[#54605D] dark:text-[#9CA8AB] mt-0.5">
              {t(
                "Compare d’un seul regard tes points forts et les matières à renforcer.",
                "Compare your strongest subjects and focus areas at a glance."
              )}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-full bg-black/5 dark:bg-white/8 shrink-0">
            <button
              type="button"
              onClick={() => setRadarMetric("accuracy")}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                radarMetric === "accuracy"
                  ? "bg-white dark:bg-white/15 text-[#161B1A] dark:text-white shadow-xs"
                  : "text-[#54605D] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white"
              }`}
            >
              {t("Réussite (%)", "Accuracy (%)")}
            </button>
            <button
              type="button"
              onClick={() => setRadarMetric("mastery")}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                radarMetric === "mastery"
                  ? "bg-white dark:bg-white/15 text-[#161B1A] dark:text-white shadow-xs"
                  : "text-[#54605D] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white"
              }`}
            >
              {t("Maîtrise (%)", "Mastery (%)")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex items-center justify-center">
            <SubjectRadarChart
              stats={subjectStats}
              metric={radarMetric}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
          </div>

          <div className="lg:col-span-5 space-y-3">
            {focusedStat ? (
              <div className="lg-subcard rounded-[22px] p-4 space-y-3.5 animate-soft-reveal">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-[#145937] dark:text-[#6EE7B7]">
                      {t("Matière sélectionnée", "Selected subject")}
                    </p>
                    <h4 className="font-display text-lg font-semibold text-[#161B1A] dark:text-[#F4F7F6]">
                      {focusedStat.subject}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSubject(null)}
                    className="liquid-glass-btn px-2.5 py-1 rounded-full text-[11px] font-medium text-[#4B5654] dark:text-[#C5CFD2] cursor-pointer"
                  >
                    {t("Vue globale", "Overview")}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.05] p-2.5">
                    <div className="text-[10px] text-[#54605D] dark:text-[#9CA8AB]">
                      {t("Réussite", "Accuracy")}
                    </div>
                    <div className="text-base font-bold tabular-nums text-[#161B1A] dark:text-[#F4F7F6]">
                      {focusedStat.accuracy !== null ? `${focusedStat.accuracy}%` : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.05] p-2.5">
                    <div className="text-[10px] text-[#54605D] dark:text-[#9CA8AB]">
                      {t("Maîtrise", "Mastery")}
                    </div>
                    <div className="text-base font-bold tabular-nums text-[#145937] dark:text-[#6EE7B7]">
                      {focusedStat.hasData ? `${focusedStat.masteryScore}%` : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.05] p-2.5">
                    <div className="text-[10px] text-[#54605D] dark:text-[#9CA8AB]">
                      {t("Cours", "Courses")}
                    </div>
                    <div className="text-base font-bold tabular-nums text-[#161B1A] dark:text-[#F4F7F6]">
                      {focusedStat.courseCount}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] tabular-nums">
                  <span className="px-2.5 py-1 rounded-full bg-[#145937]/10 dark:bg-[#34D399]/15 text-[#145937] dark:text-[#6EE7B7] font-medium">
                    {focusedStat.masteredCount} {t("acquis", "mastered")}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-[#3E4946] dark:text-[#C5CFD2] font-medium">
                    {focusedStat.learningCount} {t("en cours", "learning")}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7]/80 dark:bg-[#F59E0B]/15 text-[#92400E] dark:text-[#FCD34D] font-medium">
                    {focusedStat.weakCount} {t("à revoir", "weak")}
                  </span>
                </div>

                {focusedStat.weakConcepts.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-black/6 dark:border-white/8">
                    <p className="text-[11px] font-medium text-[#54605D] dark:text-[#9CA8AB]">
                      {t("Notions à renforcer :", "Concepts to review:")}
                    </p>
                    {focusedStat.weakConcepts.slice(0, 3).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 text-xs rounded-xl bg-white/55 dark:bg-white/[0.04] px-3 py-2 border border-black/5 dark:border-white/8"
                      >
                        <span className="truncate font-medium text-[#161B1A] dark:text-[#EDF0F1]">
                          {p.concept}
                        </span>
                        {p.courseId && (
                          <button
                            type="button"
                            onClick={() => onStartTargetedQuiz(p.courseId!)}
                            className="text-[11px] font-semibold text-[#145937] dark:text-[#6EE7B7] hover:underline whitespace-nowrap cursor-pointer"
                          >
                            {t("Quiz ciblé", "Targeted quiz")}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {focusedStat.courses.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-black/6 dark:border-white/8">
                    <p className="text-[11px] font-medium text-[#54605D] dark:text-[#9CA8AB]">
                      {t("Cours liés :", "Related courses:")}
                    </p>
                    {focusedStat.courses.slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenCourse(c.id)}
                        className="w-full flex items-center justify-between gap-2 text-xs rounded-xl px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/8 text-left cursor-pointer transition"
                      >
                        <span className="truncate text-[#222C29] dark:text-[#DCE2E4]">
                          {c.title}
                        </span>
                        <span className="text-[11px] font-medium text-[#145937] dark:text-[#6EE7B7] shrink-0">
                          {t("Ouvrir", "Open")}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                  <div className="lg-subcard rounded-[20px] p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#54605D] dark:text-[#9CA8AB]">
                        {t("Moyenne globale", "Overall average")}
                      </p>
                      <p className="text-xl font-bold tabular-nums text-[#161B1A] dark:text-[#F4F7F6]">
                        {avgAccuracy !== null ? `${avgAccuracy}%` : "—"}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#54605D] dark:text-[#9CA8AB] tabular-nums">
                      {progress.length} {t("notion(s)", "concept(s)")}
                    </span>
                  </div>

                  {strongest && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubject(strongest.subject)}
                      className="lg-subcard rounded-[20px] p-4 flex items-center justify-between gap-3 text-left hover:-translate-y-0.5 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#145937] dark:text-[#6EE7B7] font-medium">
                          {t("Point fort", "Top subject")}
                        </p>
                        <p className="text-sm font-semibold text-[#161B1A] dark:text-[#F4F7F6] truncate">
                          {strongest.subject}
                        </p>
                      </div>
                      <span className="text-lg font-bold tabular-nums text-[#145937] dark:text-[#6EE7B7] shrink-0">
                        {radarMetric === "accuracy"
                          ? `${strongest.accuracy ?? 0}%`
                          : `${strongest.masteryScore}%`}
                      </span>
                    </button>
                  )}

                  {weakestSubj && weakestSubj.subject !== strongest?.subject && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubject(weakestSubj.subject)}
                      className="lg-subcard rounded-[20px] p-4 flex items-center justify-between gap-3 text-left hover:-translate-y-0.5 transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#92400E] dark:text-[#FCD34D] font-medium">
                          {t("À renforcer en priorité", "Priority focus")}
                        </p>
                        <p className="text-sm font-semibold text-[#161B1A] dark:text-[#F4F7F6] truncate">
                          {weakestSubj.subject}
                        </p>
                      </div>
                      <span className="text-lg font-bold tabular-nums text-[#92400E] dark:text-[#FCD34D] shrink-0">
                        {radarMetric === "accuracy"
                          ? `${weakestSubj.accuracy ?? 0}%`
                          : `${weakestSubj.masteryScore}%`}
                      </span>
                    </button>
                  )}
                </div>

                {!strongest && (
                  <p className="text-xs text-[#54605D] dark:text-[#9CA8AB] px-1">
                    {t(
                      "Fais un premier quiz dans un cours pour remplir automatiquement la toile radar et identifier tes points forts.",
                      "Complete a quiz in any course to automatically fill the radar and surface your strengths."
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Gap detection & spaced repetition */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="lg-subcard rounded-[22px] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#161B1A] dark:text-[#F4F7F6] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#145937] dark:text-[#6EE7B7]" />
            <span>
              {t(
                "Détection des lacunes (erreurs répétées vs isolées)",
                "Gap detection (repeated vs isolated errors)"
              )}
            </span>
          </h3>

          {weak.length === 0 && isolatedSlips.length === 0 ? (
            <p className="text-xs text-[#54605D] dark:text-[#9CA8AB] py-4">
              {t(
                "Fais un quiz dans un cours pour activer le suivi automatique des notions maîtrisées et à revoir.",
                "Take a quiz in a course to enable automatic tracking of mastered and weak concepts."
              )}
            </p>
          ) : (
            <div className="space-y-2.5">
              {weak.map((p) => (
                <div
                  key={p.id}
                  className="border border-black/8 dark:border-white/10 bg-white/55 dark:bg-white/[0.04] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#161B1A] dark:text-[#F4F7F6]">
                      {p.concept}
                    </div>
                    <div className="text-[#4B5654] dark:text-[#9CA8AB] mt-0.5 tabular-nums">
                      {t("Difficulté confirmée", "Confirmed gap")} · {p.errorCount}{" "}
                      {t("erreur(s) sur", "error(s) out of")} {p.attempts}{" "}
                      {t("tentative(s)", "attempt(s)")}
                      {p.subject ? ` · ${p.subject}` : ""}
                    </div>
                  </div>
                  {p.courseId && (
                    <button
                      type="button"
                      onClick={() => onStartTargetedQuiz(p.courseId!)}
                      className="px-3 py-1.5 rounded-full lg-btn-primary text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      {t("Quiz ciblé", "Targeted quiz")}
                    </button>
                  )}
                </div>
              ))}

              {isolatedSlips.length > 0 && (
                <div className="pt-2 border-t border-black/6 dark:border-white/8 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#54605D] dark:text-[#9CA8AB]">
                    {t(
                      "Erreurs isolées (1 seule fois, à simplement surveiller) :",
                      "Isolated slips (only once, keep an eye on):"
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {isolatedSlips.map((p) => (
                      <span
                        key={p.id}
                        className="px-2.5 py-1 rounded-full border border-black/8 dark:border-white/12 bg-white/55 dark:bg-white/[0.06] text-xs text-[#2D3C33] dark:text-[#D5DEE0]"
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
          <h3 className="text-sm font-semibold text-[#161B1A] dark:text-[#F4F7F6] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#145937] dark:text-[#6EE7B7]" />
            <span>
              {t("Répétition espacée & bilan par matière", "Spaced repetition & subjects")}
            </span>
          </h3>

          {dueCourses.length > 0 && (
            <div className="space-y-2 pb-2 border-b border-black/6 dark:border-white/8">
              <div className="text-[11px] font-semibold text-[#145937] dark:text-[#6EE7B7]">
                {t("À revoir aujourd’hui", "Due today")}
              </div>
              {dueCourses.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 text-xs border border-[#145937]/20 dark:border-[#34D399]/25 bg-[#145937]/6 dark:bg-[#34D399]/10 rounded-xl px-3 py-2"
                >
                  <span className="font-medium text-[#161B1A] dark:text-[#F4F7F6] truncate">
                    {c.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCourse(c.id)}
                    className="text-[#145937] dark:text-[#6EE7B7] font-medium hover:underline whitespace-nowrap cursor-pointer"
                  >
                    {t("Ouvrir", "Open")}
                  </button>
                </div>
              ))}
            </div>
          )}

          {subjectStats.length === 0 ? (
            <p className="text-xs text-[#54605D] dark:text-[#9CA8AB]">
              {t(
                "Ajoute un cours pour voir la répartition par matière.",
                "Add a course to see the breakdown by subject."
              )}
            </p>
          ) : (
            <div className="space-y-2">
              {subjectStats.map((st) => {
                const isSelected = selectedSubject === st.subject;
                return (
                  <button
                    key={st.subject}
                    type="button"
                    onClick={() =>
                      setSelectedSubject(isSelected ? null : st.subject)
                    }
                    className={`w-full flex items-center justify-between gap-2 text-xs rounded-xl px-3 py-2.5 text-left transition cursor-pointer border ${
                      isSelected
                        ? "border-[#145937]/40 dark:border-[#34D399]/40 bg-[#145937]/10 dark:bg-[#34D399]/15"
                        : "border-black/6 dark:border-white/8 bg-white/45 dark:bg-white/[0.03] hover:bg-white/70 dark:hover:bg-white/[0.07]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#161B1A] dark:text-[#F4F7F6] truncate">
                        {st.subject}
                      </div>
                      <div className="text-[#54605D] dark:text-[#9CA8AB]">
                        {st.courseCount} {t("cours", st.courseCount === 1 ? "course" : "courses")} ·{" "}
                        {st.weakCount} {t("lacune(s)", st.weakCount === 1 ? "gap" : "gaps")}
                      </div>
                    </div>
                    <div className="font-bold text-[#145937] dark:text-[#6EE7B7] tabular-nums shrink-0">
                      {st.accuracy !== null ? `${st.accuracy}%` : "—"}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 1-Click Exam Prep Wizard */}
      <section className="lg-subcard rounded-[22px] p-5 space-y-4 overflow-visible relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#161B1A] dark:text-[#F4F7F6]">
              {t(
                "Assistant de préparation d’examen en 1 clic",
                "1-click exam prep assistant"
              )}
            </h3>
            <p className="text-xs text-[#54605D] dark:text-[#9CA8AB] mt-0.5">
              {t(
                "Génère un plan structuré en 4 phases à partir des cours et des lacunes de ce profil.",
                "Generate a 4-phase study plan from this profile’s courses and weak concepts."
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <LiquidSelect
              value={subject}
              options={planSubjectOptions}
              onChange={setSubject}
              ariaLabel={t("Choisir une matière", "Select a subject")}
              shape="pill"
              className="w-[190px]"
            />
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="lg-input rounded-full px-3.5 py-2 text-xs text-[#161B1A] dark:text-[#EDF0F1]"
            />
            <button
              type="button"
              onClick={handleBuildPlan}
              disabled={planning}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full lg-btn-primary disabled:opacity-50 font-medium whitespace-nowrap cursor-pointer"
            >
              {planning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{t("Générer le plan", "Generate plan")}</span>
            </button>
          </div>
        </div>

        {planError && (
          <div className="animate-error-glow px-3.5 py-2.5 rounded-2xl bg-[#FEE4E2]/80 dark:bg-[#7A271A]/30 border border-[#F04438]/30 text-xs text-[#B42318] dark:text-[#FCA5A5]">
            {planError}
          </div>
        )}

        {examPlan && (
          <div className="space-y-4 pt-3 border-t border-black/8 dark:border-white/10">
            <div>
              <h4 className="font-display text-sm font-bold text-[#161B1A] dark:text-[#F4F7F6]">
                {examPlan.title}
              </h4>
              <p className="text-xs text-[#46554C] dark:text-[#B5C0C3] mt-0.5">
                {examPlan.strategySummary}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {examPlan.steps.map((step, i) => (
                <div
                  key={i}
                  className="border border-black/8 dark:border-white/10 rounded-2xl p-3.5 bg-white/50 dark:bg-white/[0.04] space-y-2 text-xs"
                >
                  <div className="font-semibold text-[#145937] dark:text-[#6EE7B7]">
                    {step.phase}
                  </div>
                  <div className="font-semibold text-[#161B1A] dark:text-[#F4F7F6]">
                    {step.focus}
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#2D3C33] dark:text-[#C5CFD2]">
                    {step.actions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                  <div className="pt-1 text-[11px] text-[#54605D] dark:text-[#9CA8AB]">
                    {t("Outil recommandé :", "Recommended tool:")}{" "}
                    <strong className="text-[#161B1A] dark:text-[#EDF0F1]">
                      {step.recommendedTool}
                    </strong>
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
