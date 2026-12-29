import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Network,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  analyzeImageDiagram,
  fileToBase64,
  generateMindMap,
  generateVisuals,
} from "../api";
import type {
  CourseDoc,
  ImageAnalysisData,
  MindMapBranch,
  MindMapData,
  ProductionType,
  SourceMode,
  StudyProfile,
  VisualsData,
} from "../types";

interface VisualsToolProps {
  course: CourseDoc;
  profile: StudyProfile;
  scopeContent: string;
  scopeLabel: string;
  sourceMode: SourceMode;
  onUpdateCourseReview?: (intervalDays: number) => Promise<void>;
  onSaveProduction: (payload: {
    type: ProductionType;
    title: string;
    format: string;
    scopeLabel: string;
    sourceMode: SourceMode;
    data: Record<string, unknown>;
  }) => Promise<void>;
}

type VisualTab = "flashcards" | "mindmap" | "image" | "conceptmap";

export function VisualsTool({
  course,
  profile,
  scopeContent,
  scopeLabel,
  sourceMode,
  onUpdateCourseReview,
  onSaveProduction,
}: VisualsToolProps) {
  const [tab, setTab] = useState<VisualTab>("flashcards");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Flashcards + Concept map
  const [visuals, setVisuals] = useState<VisualsData | null>(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  // Mind map
  const [mindMap, setMindMap] = useState<MindMapData | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Image analysis
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageQuestion, setImageQuestion] = useState("");
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysisData | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    setVisuals(null);
    setCardIdx(0);
    setFlipped(false);
    setMindMap(null);
    setCollapsed({});
    setImageAnalysis(null);
    setImageFile(null);
    setImagePreview(null);
    setError(null);
    setSavedNotice(null);
    setReviewFeedback(null);
  }, [course.id]);

  async function handleGenerateVisuals() {
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    try {
      const data = await generateVisuals({
        title: course.title,
        content: scopeContent || course.content,
        profile,
      });
      setVisuals(data);
      setCardIdx(0);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de générer les cartes.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateMindMap() {
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    try {
      const data = await generateMindMap({
        title: course.title,
        content: scopeContent || course.content,
        profile,
      });
      setMindMap(data);
      setCollapsed({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de générer la carte mentale.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyzeImage() {
    if (!imageFile) return;
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    try {
      const { base64, mimeType } = await fileToBase64(imageFile);
      const data = await analyzeImageDiagram({
        imageBase64: base64,
        imageMimeType: mimeType,
        question: imageQuestion.trim() || undefined,
        profile,
      });
      setImageAnalysis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'analyser l'image.");
    } finally {
      setLoading(false);
    }
  }

  function updateBranch(branchId: string, patch: Partial<MindMapBranch>) {
    setMindMap((prev) =>
      prev
        ? {
            ...prev,
            branches: prev.branches.map((b) => (b.id === branchId ? { ...b, ...patch } : b)),
          }
        : prev
    );
  }

  function updateChild(branchId: string, childId: string, patch: { label?: string; note?: string }) {
    setMindMap((prev) =>
      prev
        ? {
            ...prev,
            branches: prev.branches.map((b) =>
              b.id === branchId
                ? {
                    ...b,
                    children: b.children.map((c) => (c.id === childId ? { ...c, ...patch } : c)),
                  }
                : b
            ),
          }
        : prev
    );
  }

  function exportMindMapJson() {
    if (!mindMap) return;
    const blob = new Blob([JSON.stringify(mindMap, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `carte_mentale_${course.title.toLowerCase().replace(/[^a-z0-9]+/gi, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSpacedRating(days: number, label: string) {
    if (onUpdateCourseReview) {
      await onUpdateCourseReview(days);
      setReviewFeedback(`Planifié : révision "${label}" dans ${days} jour(s).`);
    }
    if (visuals && visuals.flashcards.length > 0) {
      setFlipped(false);
      setCardIdx((i) => (i + 1) % visuals.flashcards.length);
    }
  }

  const currentCard = visuals?.flashcards[cardIdx];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-2">
        {[
          { id: "flashcards" as VisualTab, label: "Flashcards (répétition espacée)", icon: Layers },
          { id: "mindmap" as VisualTab, label: "Carte mentale éditable", icon: Network },
          { id: "conceptmap" as VisualTab, label: "Schéma conceptuel", icon: Sparkles },
          { id: "image" as VisualTab, label: "Analyse de schéma / image", icon: ImageIcon },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError(null);
                setSavedNotice(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition ${
                tab === t.id
                  ? "border-blue-600 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {savedNotice}
        </div>
      )}

      {/* FLASHCARDS */}
      {tab === "flashcards" && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Flashcards interactives</h3>
              <p className="text-xs text-slate-500">
                Clique sur la carte pour la retourner puis évalue ta mémorisation.
              </p>
            </div>
            <div className="flex gap-2">
              {visuals && (
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveProduction({
                      type: "visuals",
                      title: `Flashcards — ${course.title}`,
                      format: "flashcards_conceptmap",
                      scopeLabel,
                      sourceMode,
                      data: visuals as unknown as Record<string, unknown>,
                    });
                    setSavedNotice("Flashcards enregistrées dans l'historique du cours.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
                >
                  <Save className="w-3.5 h-3.5" /> Enregistrer
                </button>
              )}
              <button
                type="button"
                onClick={handleGenerateVisuals}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {visuals ? "Régénérer" : "Générer"}
              </button>
            </div>
          </div>

          {currentCard && (
            <div className="space-y-4">
              <div className="text-xs text-slate-500 text-center tabular-nums">
                Carte {cardIdx + 1} / {visuals!.flashcards.length} · {currentCard.category}
              </div>

              <div className="flip-stage max-w-xl mx-auto">
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className={`flip-card w-full min-h-[210px] text-left cursor-pointer ${
                    flipped ? "is-flipped" : ""
                  }`}
                >
                  <div className="flip-face border border-slate-200 bg-slate-50 rounded-2xl p-6 flex flex-col justify-center items-center text-center gap-2">
                    <span className="text-xs font-medium text-blue-700">Question</span>
                    <p className="text-base font-semibold text-slate-900">{currentCard.front}</p>
                    <span className="text-[11px] text-slate-400 mt-2">Cliquer pour révéler la réponse</span>
                  </div>
                  <div className="flip-face flip-back border border-blue-200 bg-blue-50 rounded-2xl p-6 flex flex-col justify-center items-center text-center gap-2">
                    <span className="text-xs font-medium text-blue-800">Réponse</span>
                    <p className="text-sm text-slate-900 leading-relaxed">{currentCard.back}</p>
                    {currentCard.example && (
                      <p className="text-xs text-slate-600 italic mt-1">Exemple : {currentCard.example}</p>
                    )}
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSpacedRating(1, "À revoir")}
                  className="px-3.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-800 text-xs font-medium"
                >
                  À revoir (1 j)
                </button>
                <button
                  type="button"
                  onClick={() => handleSpacedRating(3, "Bien")}
                  className="px-3.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs font-medium"
                >
                  Bien (3 j)
                </button>
                <button
                  type="button"
                  onClick={() => handleSpacedRating(7, "Facile")}
                  className="px-3.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-medium"
                >
                  Facile (7 j)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i + 1) % visuals!.flashcards.length);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Suivante
                </button>
              </div>

              {reviewFeedback && (
                <p className="text-center text-xs text-emerald-700">{reviewFeedback}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* MIND MAP */}
      {tab === "mindmap" && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Carte mentale hiérarchique</h3>
              <p className="text-xs text-slate-500">
                Développe/réduis les branches, modifie les libellés et notes directement, puis sauvegarde.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {mindMap && (
                <>
                  <button
                    type="button"
                    onClick={exportMindMapJson}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
                  >
                    <Download className="w-3.5 h-3.5" /> JSON
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onSaveProduction({
                        type: "mindmap",
                        title: `Carte mentale — ${mindMap.rootLabel}`,
                        format: "mindmap_hierarchical",
                        scopeLabel,
                        sourceMode,
                        data: mindMap as unknown as Record<string, unknown>,
                      });
                      setSavedNotice("Carte mentale sauvegardée dans l'historique.");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
                  >
                    <Save className="w-3.5 h-3.5" /> Enregistrer
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleGenerateMindMap}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Network className="w-4 h-4" />}
                {mindMap ? "Régénérer" : "Générer la carte"}
              </button>
            </div>
          </div>

          {mindMap && (
            <div className="space-y-4">
              <div className="border border-blue-300 bg-blue-50 rounded-xl p-3">
                <label className="text-[11px] font-semibold text-blue-800 block mb-1">
                  Sujet central (modifiable)
                </label>
                <input
                  value={mindMap.rootLabel}
                  onChange={(e) => setMindMap({ ...mindMap, rootLabel: e.target.value })}
                  className="w-full bg-white border border-blue-200 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mindMap.branches.map((branch) => {
                  const isClosed = Boolean(collapsed[branch.id]);
                  return (
                    <div key={branch.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/40">
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsed((p) => ({ ...p, [branch.id]: !p[branch.id] }))
                          }
                          className="mt-1.5 p-0.5 text-slate-500 hover:text-slate-900"
                        >
                          {isClosed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                        <div className="flex-1 space-y-1.5">
                          <input
                            value={branch.label}
                            onChange={(e) => updateBranch(branch.id, { label: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-1 text-sm font-semibold bg-white"
                          />
                          <input
                            value={branch.note}
                            onChange={(e) => updateBranch(branch.id, { note: e.target.value })}
                            placeholder="Note sur cette branche…"
                            className="w-full border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-600 bg-white"
                          />
                        </div>
                      </div>

                      {!isClosed && (
                        <div className="pl-6 space-y-2 border-l-2 border-blue-200 ml-2">
                          {branch.children.map((ch) => (
                            <div key={ch.id} className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1">
                              <input
                                value={ch.label}
                                onChange={(e) =>
                                  updateChild(branch.id, ch.id, { label: e.target.value })
                                }
                                className="w-full text-xs font-medium text-slate-900 border-b border-transparent focus:border-blue-400 outline-none"
                              />
                              <input
                                value={ch.note}
                                onChange={(e) =>
                                  updateChild(branch.id, ch.id, { note: e.target.value })
                                }
                                placeholder="Précision…"
                                className="w-full text-[11px] text-slate-500 outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CONCEPT MAP SVG */}
      {tab === "conceptmap" && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Schéma conceptuel relationnel</h3>
              <p className="text-xs text-slate-500">Visualisation simplifiée des liens entre les notions clés.</p>
            </div>
            <button
              type="button"
              onClick={handleGenerateVisuals}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {visuals ? "Régénérer" : "Générer le schéma"}
            </button>
          </div>

          {visuals?.conceptMap?.nodes?.length ? (
            <div className="space-y-4">
              <div className="overflow-x-auto border border-slate-200 rounded-xl bg-slate-50 p-3">
                <svg viewBox="0 0 800 420" className="w-full min-w-[600px] h-[360px]">
                  {visuals.conceptMap.edges.map((edge, idx) => {
                    const from = visuals.conceptMap.nodes.find((n) => n.id === edge.from);
                    const to = visuals.conceptMap.nodes.find((n) => n.id === edge.to);
                    if (!from || !to) return null;
                    const x1 = (from.x / 100) * 700 + 50;
                    const y1 = (from.y / 100) * 340 + 40;
                    const x2 = (to.x / 100) * 700 + 50;
                    const y2 = (to.y / 100) * 340 + 40;
                    return (
                      <g key={idx}>
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth={2} />
                        <text
                          x={(x1 + x2) / 2}
                          y={(y1 + y2) / 2 - 4}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#475569"
                        >
                          {edge.label}
                        </text>
                      </g>
                    );
                  })}
                  {visuals.conceptMap.nodes.map((node) => {
                    const cx = (node.x / 100) * 700 + 50;
                    const cy = (node.y / 100) * 340 + 40;
                    return (
                      <g key={node.id}>
                        <rect
                          x={cx - 72}
                          y={cy - 22}
                          width={144}
                          height={44}
                          rx={10}
                          fill="#ffffff"
                          stroke="#1d4ed8"
                          strokeWidth={1.8}
                        />
                        <text
                          x={cx}
                          y={cy + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill="#0f172a"
                        >
                          {node.label.slice(0, 22)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {visuals.conceptMap.nodes.map((node) => (
                  <div key={node.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <div className="font-semibold text-slate-900">{node.label}</div>
                    <div className="text-blue-700 text-[11px]">{node.role}</div>
                    <p className="text-slate-600">{node.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Clique sur « Générer le schéma » pour visualiser les relations du cours.</p>
          )}
        </div>
      )}

      {/* IMAGE / DIAGRAM ANALYSIS */}
      {tab === "image" && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Analyse d'un schéma, graphique ou image</h3>
            <p className="text-xs text-slate-500">
              Importe une figure de ton cours (PNG/JPG) : l'image n'est pas stockée dans le cloud, seule l'analyse texte peut être sauvegardée.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:bg-slate-50 text-center gap-2">
                <Upload className="w-5 h-5 text-slate-500" />
                <span className="text-xs font-medium text-slate-700">
                  {imageFile ? imageFile.name : "Choisir une image ou un schéma"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setImageFile(f);
                    setImageAnalysis(null);
                    if (f) {
                      const reader = new FileReader();
                      reader.onload = () => setImagePreview(String(reader.result || ""));
                      reader.readAsDataURL(f);
                    } else {
                      setImagePreview(null);
                    }
                  }}
                />
              </label>

              <input
                value={imageQuestion}
                onChange={(e) => setImageQuestion(e.target.value)}
                placeholder="Question précise sur une zone ou une légende (facultatif)"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />

              <button
                type="button"
                onClick={handleAnalyzeImage}
                disabled={loading || !imageFile}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Analyser l'image
              </button>
            </div>

            {imagePreview && (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center max-h-[260px]">
                <img src={imagePreview} alt="Aperçu du schéma" className="max-h-[250px] object-contain" />
              </div>
            )}
          </div>

          {imageAnalysis && (
            <div className="border border-slate-200 rounded-xl p-5 space-y-3 bg-slate-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">{imageAnalysis.title}</h4>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveProduction({
                      type: "image_analysis",
                      title: `Analyse image — ${imageAnalysis.title}`,
                      format: "image_analysis",
                      scopeLabel: imageFile?.name || "Image importée",
                      sourceMode,
                      data: imageAnalysis as unknown as Record<string, unknown>,
                    });
                    setSavedNotice("Analyse enregistrée dans l'historique du cours.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                >
                  <Save className="w-3.5 h-3.5" /> Enregistrer
                </button>
              </div>
              <p className="text-sm text-slate-700">{imageAnalysis.overview}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {imageAnalysis.elements.map((el, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-lg p-3 text-xs">
                    <div className="font-semibold text-slate-900">{el.name}</div>
                    <p className="text-slate-600 mt-0.5">{el.role}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-950">
                <strong>Idée clé :</strong> {imageAnalysis.keyInsight}
              </div>
              {imageAnalysis.uncertainties?.length > 0 && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Éléments incertains ou illisibles :</strong>{" "}
                    {imageAnalysis.uncertainties.join(" · ")}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
