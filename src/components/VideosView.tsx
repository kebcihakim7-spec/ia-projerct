import { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { generateVideoScript, searchCourseVideos } from "../api";
import type {
  CourseDoc,
  ProductionType,
  SourceMode,
  StudyProfile,
  VideoScene,
  VideoScriptData,
  VideoSearchResult,
} from "../types";

interface VideosViewProps {
  course: CourseDoc;
  profile: StudyProfile;
  savedScript?: VideoScriptData;
  savedSearch?: VideoSearchResult;
  onSaveProduction?: (payload: {
    type: ProductionType;
    title: string;
    format: string;
    scopeLabel: string;
    sourceMode: SourceMode;
    data: Record<string, unknown>;
  }) => Promise<void>;
}

function drawSceneCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: VideoScene,
  progress: number,
  sceneIdx: number,
  totalScenes: number
) {
  const accent = /^#[0-9a-fA-F]{6}$/.test(scene.accentColor) ? scene.accentColor : "#1D4ED8";

  ctx.fillStyle = "#0F172A";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(w * 0.78, h * 0.36, 20, w * 0.78, h * 0.36, 420);
  grad.addColorStop(0, `${accent}40`);
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const topProgress = (sceneIdx + progress) / Math.max(1, totalScenes);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, 0, w, 5);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w * topProgress, 5);

  const enter = Math.min(1, progress * 3.5);
  const eased = 1 - Math.pow(1 - enter, 3);

  ctx.save();
  ctx.globalAlpha = eased;
  ctx.translate(0, (1 - eased) * 16);

  ctx.fillStyle = "#93C5FD";
  ctx.font = "600 18px 'DM Sans', sans-serif";
  ctx.fillText(
    `${String(sceneIdx + 1).padStart(2, "0")} / ${String(totalScenes).padStart(2, "0")}  ·  ${scene.kicker}`,
    64,
    82
  );

  ctx.fillStyle = "#F8FAFC";
  ctx.font = "700 44px 'Bricolage Grotesque', sans-serif";
  const words = scene.title.split(" ");
  let line = "";
  let ty = 148;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w * 0.56 && line) {
      ctx.fillText(line, 64, ty);
      line = word;
      ty += 52;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, 64, ty);
    ty += 56;
  }

  if (scene.highlightText) {
    const hText = scene.highlightText.slice(0, 32);
    ctx.font = "600 28px 'IBM Plex Mono', monospace";
    const boxW = Math.min(ctx.measureText(hText).width + 40, w * 0.56);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(64, ty, boxW, 56);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(64, ty, boxW, 56);
    ctx.fillStyle = "#E2E8F0";
    ctx.fillText(hText, 84, ty + 38);
    ty += 88;
  }

  ctx.font = "400 23px 'DM Sans', sans-serif";
  scene.bullets.slice(0, 4).forEach((b, i) => {
    const bAlpha = Math.max(0, Math.min(1, (progress - i * 0.12) * 3.5));
    ctx.save();
    ctx.globalAlpha = bAlpha;
    ctx.fillStyle = accent;
    ctx.fillRect(64, ty + i * 44 - 12, 12, 3);
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(b.slice(0, 52), 88, ty + i * 44);
    ctx.restore();
  });

  const cx = w * 0.78;
  const cy = h * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  const t = progress * Math.PI * 2;
  if (scene.visualType === "cycle") {
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? accent : "rgba(226, 232, 240, 0.25)";
      ctx.lineWidth = i === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, 70 + i * 36, t + i * 0.8, t + i * 0.8 + Math.PI * 1.45);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const a = t + (i * Math.PI * 2) / 3;
      ctx.fillStyle = "#F8FAFC";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 106, Math.sin(a) * 106, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const cols = [-95, 0, 95];
    const rows = [[-55, 55], [-80, 0, 80], [-45, 45]];
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2;
    for (let c = 0; c < 2; c++) {
      for (const y1 of rows[c]) {
        for (const y2 of rows[c + 1]) {
          ctx.beginPath();
          ctx.moveTo(cols[c], y1);
          ctx.lineTo(cols[c + 1], y2);
          ctx.stroke();
        }
      }
    }
    cols.forEach((x, c) => {
      rows[c].forEach((y, r) => {
        const pulse = Math.sin(t * 2 - c * 1.2 + r) * 0.5 + 0.5;
        ctx.fillStyle = c === 1 ? accent : "#E2E8F0";
        ctx.beginPath();
        ctx.arc(x, y, 14 + pulse * 5, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }
  ctx.restore();

  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(0, h - 108, w, 108);
  ctx.fillStyle = "#F1F5F9";
  ctx.font = "400 21px 'DM Sans', sans-serif";
  const subWords = scene.narration.split(" ");
  const subLines: string[] = [];
  let sl = "";
  for (const sw of subWords) {
    const test = sl ? `${sl} ${sw}` : sw;
    if (ctx.measureText(test).width > w - 140 && sl) {
      subLines.push(sl);
      sl = sw;
    } else {
      sl = test;
    }
  }
  if (sl) subLines.push(sl);
  subLines.slice(0, 2).forEach((ln, i) => {
    ctx.fillText(ln, 64, h - 62 + i * 30);
  });

  ctx.restore();
}

export function VideosView({
  course,
  profile,
  savedScript,
  savedSearch,
  onSaveProduction,
}: VideosViewProps) {
  const [tab, setTab] = useState<"studio" | "search">("studio");
  const [searchQuery, setSearchQuery] = useState(`${course.title} ${course.subject}`);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [videoSearch, setVideoSearch] = useState<VideoSearchResult | undefined>(savedSearch);

  const [videoStyle, setVideoStyle] = useState("Pédagogique");
  const [durationTarget, setDurationTarget] = useState<"tres_courte" | "courte" | "approfondie">("courte");
  const [script, setScript] = useState<VideoScriptData | undefined>(savedScript);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [revealedQuiz, setRevealedQuiz] = useState<Record<number, boolean>>({});

  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0.25);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setSearchQuery(`${course.title} ${course.subject}`);
    setScript(savedScript);
    setVideoSearch(savedSearch);
    setSceneIdx(0);
    setSceneProgress(0.25);
    setIsPlaying(false);
    setRevealedQuiz({});
    window.speechSynthesis?.cancel();
  }, [course.id, savedScript, savedSearch]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !script || !script.scenes[sceneIdx]) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawSceneCanvas(ctx, canvas.width, canvas.height, script.scenes[sceneIdx], sceneProgress, sceneIdx, script.scenes.length);
  }, [script, sceneIdx, sceneProgress, tab]);

  useEffect(() => {
    if (!isPlaying || !script || !script.scenes[sceneIdx]) return;
    const activeScene = script.scenes[sceneIdx];

    if (voiceOn && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(activeScene.narration);
      utter.lang = profile.language?.toLowerCase().includes("ang") ? "en-US" : "fr-FR";
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    }

    const durMs = Math.max(5000, (activeScene.durationSec || 10) * 1000);
    const start = performance.now() - sceneProgress * durMs;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durMs);
      setSceneProgress(p);
      if (p >= 1) {
        if (sceneIdx + 1 < script.scenes.length) {
          setSceneIdx((i) => i + 1);
          setSceneProgress(0);
        } else {
          setIsPlaying(false);
          setSceneProgress(1);
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.speechSynthesis?.cancel();
    };
  }, [isPlaying, sceneIdx, script, voiceOn, profile.language]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setSearchError(null);
    try {
      const res = await searchCourseVideos({
        title: course.title,
        subject: course.subject,
        query: searchQuery,
        profile,
      });
      setVideoSearch(res);
      if (onSaveProduction) {
        await onSaveProduction({
          type: "video_search",
          title: `Vidéos trouvées — ${searchQuery}`,
          format: "google_search",
          scopeLabel: course.title,
          sourceMode: "course_plus_general",
          data: res as unknown as Record<string, unknown>,
        });
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Erreur de recherche vidéo.");
    } finally {
      setSearching(false);
    }
  };

  const handleGenerateScript = async () => {
    setGeneratingScript(true);
    setScriptError(null);
    setIsPlaying(false);
    setRevealedQuiz({});
    window.speechSynthesis?.cancel();
    try {
      const data = await generateVideoScript({
        title: course.title,
        subject: course.subject,
        content: course.content,
        style: videoStyle,
        durationTarget,
        profile,
      });
      setScript(data);
      setSceneIdx(0);
      setSceneProgress(0.25);
      if (onSaveProduction) {
        await onSaveProduction({
          type: "video_script",
          title: `Capsule vidéo — ${data.title}`,
          format: `${durationTarget}_${videoStyle}`,
          scopeLabel: course.title,
          sourceMode: "course_plus_general",
          data: data as unknown as Record<string, unknown>,
        });
      }
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : "Erreur lors de la création de la capsule.");
    } finally {
      setGeneratingScript(false);
    }
  };

  const handleDownloadTranscript = () => {
    if (!script) return;
    const lines = [
      script.title,
      script.subtitle,
      "",
      ...script.scenes.map(
        (sc, idx) => `Scène ${idx + 1} — ${sc.title} (${sc.durationSec}s)\n${sc.narration}\n`
      ),
    ];
    if (script.postQuiz?.length) {
      lines.push("Questions de vérification :");
      script.postQuiz.forEach((q, idx) => {
        lines.push(`${idx + 1}. ${q.question}\n   Réponse : ${q.answer}`);
      });
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcription_${course.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportWebm = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !script || typeof MediaRecorder === "undefined") return;
    setExporting(true);
    setIsPlaying(false);
    window.speechSynthesis?.cancel();
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${course.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setExporting(false);
      };
      recorder.start();
      const ctx = canvas.getContext("2d")!;
      for (let i = 0; i < script.scenes.length; i++) {
        const sc = script.scenes[i];
        const frames = 90;
        for (let f = 0; f < frames; f++) {
          drawSceneCanvas(ctx, canvas.width, canvas.height, sc, f / frames, i, script.scenes.length);
          await new Promise((r) => setTimeout(r, 33));
        }
      }
      recorder.stop();
    } catch {
      setExporting(false);
      setScriptError("Export vidéo non pris en charge par ce navigateur.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Médias & Vidéo · {course.title}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Capsules animées et recherche de vidéos
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab("studio")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === "studio" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Générateur de capsule
          </button>
          <button
            type="button"
            onClick={() => setTab("search")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === "search" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Rechercher des vidéos
          </button>
        </div>
      </div>

      {tab === "studio" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white border border-slate-200 rounded-xl">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Ton :</span>
                <select
                  value={videoStyle}
                  onChange={(e) => setVideoStyle(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="Pédagogique">Pédagogique et clair</option>
                  <option value="Vulgarisation rapide">Vulgarisation rapide</option>
                  <option value="Révision examen">Synthèse spéciale examen</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Durée cible :</span>
                <select
                  value={durationTarget}
                  onChange={(e) => setDurationTarget(e.target.value as "tres_courte" | "courte" | "approfondie")}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="tres_courte">Très courte (~30 s)</option>
                  <option value="courte">Courte (~60 s)</option>
                  <option value="approfondie">Approfondie (~90-120 s)</option>
                </select>
              </label>
            </div>
            <button
              type="button"
              onClick={handleGenerateScript}
              disabled={generatingScript}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {generatingScript ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{generatingScript ? "Génération…" : script ? "Régénérer la capsule" : "Générer ma capsule vidéo"}</span>
            </button>
          </div>

          {scriptError && (
            <div className="px-4 py-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {scriptError}
            </div>
          )}

          {!script ? (
            <div className="p-12 bg-white border border-slate-200 rounded-xl text-center">
              <h3 className="text-lg font-semibold text-slate-900">Transforme ce cours en capsule explicative</h3>
              <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
                L'IA génère un storyboard narré avec schémas animés, sous-titres, voix off, transcription téléchargeable, quiz final et export WebM.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-8 space-y-3">
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#0F172A]">
                    <canvas ref={canvasRef} width={1280} height={720} className="w-full h-auto block" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white border border-slate-200 rounded-xl">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (sceneIdx === script.scenes.length - 1 && sceneProgress >= 0.99) {
                            setSceneIdx(0);
                            setSceneProgress(0);
                          }
                          setIsPlaying((p) => !p);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {isPlaying ? "Pause" : "Lire"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setSceneIdx(0);
                          setSceneProgress(0);
                        }}
                        className="p-2 text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
                        aria-label="Recommencer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setVoiceOn((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg cursor-pointer ${
                          voiceOn ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {voiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                        {voiceOn ? "Voix off" : "Muet"}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadTranscript}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> Transcription .txt
                      </button>
                      <button
                        type="button"
                        onClick={handleExportWebm}
                        disabled={exporting}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-60 cursor-pointer"
                      >
                        {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                        {exporting ? "Export…" : "Exporter .webm"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    Storyboard ({script.scenes.length} scènes) · ~{script.totalDurationSec} s
                  </p>
                  {script.scenes.map((sc, idx) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setSceneIdx(idx);
                        setSceneProgress(0.25);
                      }}
                      className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                        idx === sceneIdx ? "bg-blue-50 border-blue-200" : "bg-white border-slate-100 hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {String(idx + 1).padStart(2, "0")} · {sc.kicker} · {sc.durationSec}s
                      </p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">{sc.title}</p>
                    </button>
                  ))}
                </div>
              </div>

              {script.postQuiz && script.postQuiz.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Questions de révision après visionnage
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {script.postQuiz.map((pq, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
                        <p className="font-medium text-slate-900">{pq.question}</p>
                        {revealedQuiz[idx] ? (
                          <p className="text-emerald-900 bg-emerald-50 border border-emerald-200 rounded p-2">
                            {pq.answer}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRevealedQuiz((p) => ({ ...p, [idx]: true }))}
                            className="text-blue-700 font-medium hover:underline cursor-pointer"
                          >
                            Voir la réponse
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ex : rétropropagation expliquée simplement YouTube"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              {searching ? "Recherche…" : "Trouver des vidéos"}
            </button>
          </form>

          {searchError && (
            <div className="px-4 py-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {searchError}
            </div>
          )}

          {videoSearch && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  Sélection commentée pour « {videoSearch.query} »
                </h3>
                <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {videoSearch.summary}
                </div>
              </div>
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">
                  Liens vérifiés ({videoSearch.citations.length})
                </h3>
                <ul className="divide-y divide-slate-100">
                  {videoSearch.citations.map((c, idx) => (
                    <li key={idx} className="py-3 first:pt-0 last:pb-0">
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start justify-between gap-3 text-sm text-blue-700 hover:underline"
                      >
                        <span className="font-medium leading-snug">{c.title || c.url}</span>
                        <ExternalLink className="w-4 h-4 shrink-0 mt-0.5" />
                      </a>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{c.url}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
