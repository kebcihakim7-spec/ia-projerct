import { useState } from "react";
import { Download, Flag, Pencil, Printer, Trash2 } from "lucide-react";
import type { ProductionRecord } from "../types";

interface ProductionsHistoryToolProps {
  productions: ProductionRecord[];
  courseTitle: string;
  onRename: (id: string, title: string) => Promise<void>;
  onFlag: (id: string, flagged: boolean, reason: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const TYPE_LABELS: Record<string, string> = {
  summary: "Résumé",
  sheet: "Fiche",
  quiz: "Quiz",
  exercises: "Exercices",
  visuals: "Flashcards / Schéma",
  scene3d: "Scène 3D",
  video_script: "Script vidéo",
  video_search: "Recherche vidéo",
  correction: "Correction",
  mindmap: "Carte mentale",
  image_analysis: "Analyse d'image",
};

export function ProductionsHistoryTool({
  productions,
  courseTitle,
  onRename,
  onFlag,
  onDelete,
}: ProductionsHistoryToolProps) {
  const [selectedId, setSelectedId] = useState<string>(productions[0]?.id || "");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [flagReason, setFlagReason] = useState("");

  const active = productions.find((p) => p.id === selectedId) || productions[0] || null;

  function exportJson(rec: ProductionRecord) {
    const blob = new Blob([JSON.stringify(rec, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${rec.title.toLowerCase().replace(/[^a-z0-9]+/gi, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportAllCsv() {
    const rows = [
      ["Titre", "Type", "Périmètre", "Source", "Signalé", "Raison"],
      ...productions.map((p) => [
        `"${p.title.replace(/"/g, '""')}"`,
        TYPE_LABELS[p.type] || p.type,
        `"${(p.scopeLabel || "").replace(/"/g, '""')}"`,
        p.sourceMode === "course_only" ? "Cours strict" : "Cours + compléments",
        p.flagged ? "Oui" : "Non",
        `"${(p.flagReason || "").replace(/"/g, '""')}"`,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `historique_${courseTitle.toLowerCase().replace(/[^a-z0-9]+/gi, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (productions.length === 0) {
    return (
      <div className="lg-subcard rounded-[22px] p-10 text-center text-sm text-[#58675D]">
        Aucune production enregistrée pour ce cours. Génère un résumé, un quiz, des exercices ou
        une carte mentale puis clique sur « Enregistrer ».
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#46554C]">
          {productions.length} production(s) sauvegardée(s) dans ce cours
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportAllCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-btn text-xs font-medium hover:bg-white/48"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-btn text-xs font-medium hover:bg-white/48"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimer / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {productions.map((rec) => (
            <div
              key={rec.id}
              className={`border rounded-xl p-3 text-xs transition ${
                active?.id === rec.id
                  ? "border-[#145937] bg-[#E2ECE5]/70"
                  : "border-white/68 bg-white hover:bg-white/48"
              }`}
            >
              {renamingId === rec.id ? (
                <div className="flex gap-1.5">
                  <input
                    value={renameVal}
                    onChange={(e) => setRenameVal(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && renameVal.trim()) {
                        await onRename(rec.id, renameVal.trim());
                        setRenamingId(null);
                      }
                    }}
                    className="flex-1 border border-white/75 rounded px-2 py-1 bg-white"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (renameVal.trim()) await onRename(rec.id, renameVal.trim());
                      setRenamingId(null);
                    }}
                    className="px-2 py-1 rounded bg-[#0F472B] text-white"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(rec.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <div className="font-semibold text-[#16201A] truncate">{rec.title}</div>
                    <div className="text-[11px] text-[#58675D] mt-0.5">
                      {TYPE_LABELS[rec.type] || rec.type} · {rec.scopeLabel || "Cours complet"}
                      {rec.flagged ? " · Signalé" : ""}
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      title="Renommer"
                      onClick={() => {
                        setRenamingId(rec.id);
                        setRenameVal(rec.title);
                      }}
                      className="p-1 text-[#6D7C72] hover:text-[#2D3C33] rounded"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Supprimer"
                      onClick={() => onDelete(rec.id)}
                      className="p-1 text-[#6D7C72] hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 lg-subcard rounded-[22px] p-5 space-y-4">
          {active && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/68 pb-3">
                <div>
                  <div className="text-xs font-medium text-[#145937]">
                    {TYPE_LABELS[active.type] || active.type} ·{" "}
                    {active.sourceMode === "course_only" ? "Cours strict" : "Cours + compléments"}
                  </div>
                  <h4 className="text-base font-bold text-[#16201A]">{active.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => exportJson(active)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/75 text-xs font-medium hover:bg-white/48"
                >
                  <Download className="w-3.5 h-3.5" /> JSON
                </button>
              </div>

              <pre className="text-xs bg-white/48 border border-white/68 rounded-lg p-3.5 max-h-[300px] overflow-auto whitespace-pre-wrap text-[#2D3C33] font-mono">
                {JSON.stringify(active.data, null, 2)}
              </pre>

              <div className="border-t border-white/68 pt-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Raison du signalement (ex. formule inexacte…)"
                  className="flex-1 min-w-[200px] border border-white/75 rounded-lg px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onFlag(active.id, !active.flagged, flagReason.trim() || active.flagReason || "À vérifier");
                    setFlagReason("");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium ${
                    active.flagged
                      ? "border-red-300 bg-red-50 text-red-700"
                      : "border-white/75 text-[#2D3C33] hover:bg-white/48"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {active.flagged ? "Retirer le signalement" : "Signaler une erreur de l'IA"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
