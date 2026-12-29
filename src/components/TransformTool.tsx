import { useEffect, useState } from "react";
import { BookOpen, Compass, Download, Loader2, Printer, Save, Sparkles } from "lucide-react";
import { transformCourse } from "../api";
import type {
  CourseDoc,
  ProductionType,
  SourceMode,
  StudyProfile,
  TransformResult,
} from "../types";

interface TransformToolProps {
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

const FORMAT_GROUPS = [
  {
    group: "Résumés",
    items: [
      { id: "summary_short", label: "Très court (essentiel)", prodType: "summary" as ProductionType },
      { id: "summary_standard", label: "Standard structuré", prodType: "summary" as ProductionType },
      { id: "summary_detailed", label: "Détaillé avec liens", prodType: "summary" as ProductionType },
      { id: "summary_simplified", label: "Langage simplifié", prodType: "summary" as ProductionType },
      { id: "summary_exam", label: "Orienté examen", prodType: "summary" as ProductionType },
    ],
  },
  {
    group: "Fiches de révision",
    items: [
      { id: "sheet_definitions", label: "Définitions & vocabulaire", prodType: "sheet" as ProductionType },
      { id: "sheet_formulas", label: "Formules & unités", prodType: "sheet" as ProductionType },
      { id: "sheet_timeline", label: "Dates & chronologie", prodType: "sheet" as ProductionType },
      { id: "sheet_methods", label: "Méthodes & étapes", prodType: "sheet" as ProductionType },
      { id: "sheet_comparison", label: "Comparaison de notions", prodType: "sheet" as ProductionType },
      { id: "sheet_mistakes", label: "Erreurs fréquentes & pièges", prodType: "sheet" as ProductionType },
    ],
  },
  {
    group: "Autres transformations",
    items: [
      { id: "rewrite_clear", label: "Réécriture claire & corrigée", prodType: "sheet" as ProductionType },
      { id: "translate", label: "Traduction ciblée", prodType: "sheet" as ProductionType },
    ],
  },
];

const ALL_FORMATS = FORMAT_GROUPS.flatMap((g) => g.items);

export function TransformTool({
  course,
  profile,
  scopeContent,
  scopeLabel,
  sourceMode,
  onSaveProduction,
}: TransformToolProps) {
  const [format, setFormat] = useState("summary_standard");
  const [targetLanguage, setTargetLanguage] = useState("Anglais");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TransformResult | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    setSavedNotice(false);
  }, [course.id]);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    try {
      const data = await transformCourse({
        title: course.title,
        subject: course.subject,
        content: scopeContent || course.content,
        format,
        targetLanguage: format === "translate" ? targetLanguage : undefined,
        scopeLabel,
        sourceMode,
        profile,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la génération.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    try {
      const meta = ALL_FORMATS.find((f) => f.id === format);
      await onSaveProduction({
        type: meta?.prodType || "summary",
        title: result.heading || `${meta?.label || "Support"} — ${course.title}`,
        format,
        scopeLabel,
        sourceMode,
        data: result as unknown as Record<string, unknown>,
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de sauvegarder.");
    } finally {
      setSaving(false);
    }
  }

  function exportMarkdown() {
    if (!result) return;
    const lines: string[] = [
      `# ${result.heading}`,
      `> Cours : ${course.title} (${course.subject}) | Périmètre : ${scopeLabel}`,
      "",
      result.overview,
      "",
    ];
    for (const sec of result.sections) {
      lines.push(`## ${sec.title}`);
      for (const p of sec.points) lines.push(`- ${p}`);
      lines.push("");
    }
    if (result.highlights.length > 0) {
      lines.push("## Points clés");
      for (const h of result.highlights) {
        lines.push(`- **${h.label}** : ${h.value}${h.note ? ` (${h.note})` : ""}`);
      }
      lines.push("");
    }
    if (result.courseBasedNotes) {
      lines.push(`## Ancrage dans le cours\n${result.courseBasedNotes}\n`);
    }
    if (result.generalComplements.length > 0) {
      lines.push("## Compléments généraux");
      for (const c of result.generalComplements) lines.push(`- ${c}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${course.title.toLowerCase().replace(/[^a-z0-9]+/gi, "_")}_${format}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Générateur de résumés, fiches et transformations
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Périmètre actif : <span className="font-medium text-slate-700">{scopeLabel}</span> · Mode :{" "}
              <span className="font-medium text-slate-700">
                {sourceMode === "course_only" ? "Strictement le cours" : "Cours + compléments"}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Générer
          </button>
        </div>

        <div className="space-y-3">
          {FORMAT_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">{grp.group}</div>
              <div className="flex flex-wrap gap-2">
                {grp.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFormat(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                      format === item.id
                        ? "border-blue-600 bg-blue-50 text-blue-800 font-medium"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {format === "translate" && (
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="target-lang" className="font-medium text-slate-700">
              Langue cible :
            </label>
            <input
              id="target-lang"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs w-48"
              placeholder="Ex. Anglais, Espagnol, Arabe…"
            />
          </div>
        )}

        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {result && (
        <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="text-xs font-medium text-blue-700 mb-1">{result.formatLabel}</div>
              <h4 className="text-xl font-bold text-slate-900">{result.heading}</h4>
              <p className="text-sm text-slate-600 mt-1">{result.overview}</p>
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || savedNotice}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {savedNotice ? "Sauvegardé" : saving ? "Sauvegarde…" : "Enregistrer"}
              </button>
              <button
                type="button"
                onClick={exportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimer / PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.sections.map((sec, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-2">
                <h5 className="text-sm font-semibold text-slate-900">{sec.title}</h5>
                <ul className="list-disc pl-4 space-y-1 text-sm text-slate-700">
                  {sec.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {result.highlights.length > 0 && (
            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-slate-900">Repères & éléments clés</h5>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-medium">Élément</th>
                      <th className="px-3 py-2 font-medium">Valeur / Définition</th>
                      <th className="px-3 py-2 font-medium">Précision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.highlights.map((h, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-medium text-slate-900">{h.label}</td>
                        <td className="px-3 py-2 text-slate-700">{h.value}</td>
                        <td className="px-3 py-2 text-slate-500 text-xs">{h.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-blue-950 space-y-1">
              <div className="font-semibold inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Ancrage dans ton cours
              </div>
              <p className="leading-relaxed">{result.courseBasedNotes || "Basé sur le périmètre sélectionné."}</p>
            </div>
            {result.generalComplements.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  Compléments généraux
                </div>
                <ul className="list-disc pl-4 space-y-1">
                  {result.generalComplements.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
