import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { generateScene3D } from "../api";
import type { CourseDoc, ProductionType, Scene3DData, SourceMode, StudyProfile } from "../types";
import {
  buildDnaPreset,
  buildDynamicScene,
  buildNeuralPreset,
  buildOrbitalPreset,
  type BuiltScene,
  type InspectablePart,
} from "./three/sceneBuilders";

interface Lab3DViewProps {
  course: CourseDoc;
  profile: StudyProfile;
  savedScene?: Scene3DData;
  onAskProfessor?: (prompt: string) => void;
  onSaveProduction?: (payload: {
    type: ProductionType;
    title: string;
    format: string;
    scopeLabel: string;
    sourceMode: SourceMode;
    data: Record<string, unknown>;
  }) => Promise<void>;
}

type PresetMode = "neural" | "dna" | "orbital" | "course-ai";

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Lab3DView({
  course,
  profile,
  savedScene,
  onAskProfessor,
  onSaveProduction,
}: Lab3DViewProps) {
  const [aiScene, setAiScene] = useState<Scene3DData | undefined>(savedScene);
  const initialMode: PresetMode = savedScene ? "course-ai" : course.preset3D || "neural";

  const [mode, setMode] = useState<PresetMode>(initialMode);
  const [playing, setPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [dockOpen, setDockOpen] = useState(true);
  const [selectedPart, setSelectedPart] = useState<InspectablePart | null>(null);
  const [groupNames, setGroupNames] = useState<string[]>([]);
  const [hiddenGroups, setHiddenGroups] = useState<string[]>([]);
  const [sceneMeta, setSceneMeta] = useState<{
    title: string;
    subtitle: string;
    legend: Array<{ label: string; color: string }>;
  }>({
    title: "",
    subtitle: "",
    legend: [],
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const playingRef = useRef(playing);
  const autoRotateRef = useRef(autoRotate);
  const explodedRef = useRef(exploded);
  const speedRef = useRef(speed);
  const smoothExplodedRef = useRef(0);
  const sceneDataRef = useRef<Scene3DData | undefined>(aiScene);
  const modeRef = useRef<PresetMode>(mode);
  const resetCamRef = useRef<(() => void) | null>(null);
  const rebuildRef = useRef<((m: PresetMode, aiData?: Scene3DData) => void) | null>(null);
  const applyVisibilityRef = useRef<((hidden: string[]) => void) | null>(null);

  playingRef.current = playing;
  autoRotateRef.current = autoRotate;
  explodedRef.current = exploded;
  speedRef.current = speed;
  sceneDataRef.current = aiScene;
  modeRef.current = mode;

  useEffect(() => {
    setAiScene(savedScene);
    const next: PresetMode = savedScene ? "course-ai" : course.preset3D || "neural";
    setMode(next);
    setSelectedPart(null);
    setExploded(0);
    setHiddenGroups([]);
    setError(null);
    rebuildRef.current?.(next, savedScene);
  }, [course.id, savedScene]);

  useEffect(() => {
    applyVisibilityRef.current?.(hiddenGroups);
  }, [hiddenGroups]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const isDarkNow = () => document.documentElement.classList.contains("dark");
    const applySceneTheme = () => {
      const bgHex = isDarkNow() ? 0x0f1a14 : 0xf2f4f7;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 16, 36);
    };
    applySceneTheme();
    const themeObserver = new MutationObserver(applySceneTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const defaultCamPos = new THREE.Vector3(6.6, 5.1, 8.2);
    camera.position.copy(defaultCamPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xeef4ff, 0xd8dee6, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(7, 10, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.75);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2.2, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 0.65;
    controls.update();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let activeModel: BuiltScene | null = null;

    const applyVisibility = (hidden: string[]) => {
      if (!activeModel) return;
      const hiddenSet = new Set(hidden);
      for (const obj of activeModel.clickables) {
        const part = obj.userData?.part as InspectablePart | undefined;
        if (part?.group) {
          obj.visible = !hiddenSet.has(part.group);
        }
      }
    };
    applyVisibilityRef.current = applyVisibility;

    const loadMode = (m: PresetMode, aiData?: Scene3DData) => {
      if (activeModel) {
        scene.remove(activeModel.root);
        activeModel.dispose();
        activeModel = null;
      }
      if (m === "course-ai" && aiData) {
        activeModel = buildDynamicScene(aiData, maxAniso);
      } else if (m === "dna") {
        activeModel = buildDnaPreset(maxAniso);
      } else if (m === "orbital") {
        activeModel = buildOrbitalPreset(maxAniso);
      } else {
        activeModel = buildNeuralPreset(maxAniso);
      }
      scene.add(activeModel.root);
      const groups = Array.from(
        new Set(
          activeModel.clickables
            .map((obj) => (obj.userData?.part as InspectablePart | undefined)?.group)
            .filter((g): g is string => Boolean(g))
        )
      );
      setGroupNames(groups);
      setHiddenGroups([]);
      setSceneMeta({
        title: activeModel.title,
        subtitle: activeModel.subtitle,
        legend: activeModel.legend,
      });
    };

    rebuildRef.current = loadMode;
    loadMode(modeRef.current, sceneDataRef.current);

    resetCamRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.set(0, 2.2, 0);
      controls.update();
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) return;
      if (!activeModel) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const visibleClickables = activeModel.clickables.filter((o) => o.visible);
      const hits = raycaster.intersectObjects(visibleClickables, false);
      if (hits.length > 0) {
        const part = hits[0].object.userData?.part as InspectablePart | undefined;
        if (part) setSelectedPart(part);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (playingRef.current) {
        elapsed += dt;
      }

      smoothExplodedRef.current = THREE.MathUtils.damp(
        smoothExplodedRef.current,
        explodedRef.current,
        6,
        dt
      );

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && playingRef.current;
      controls.update();

      activeModel?.update(
        elapsed,
        playingRef.current ? dt : 0,
        speedRef.current,
        smoothExplodedRef.current
      );

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      themeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      if (activeModel) activeModel.dispose();
      envTexture.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const switchMode = (next: PresetMode) => {
    setMode(next);
    setSelectedPart(null);
    rebuildRef.current?.(next, aiScene);
  };

  const toggleGroup = (grp: string) => {
    setHiddenGroups((prev) =>
      prev.includes(grp) ? prev.filter((g) => g !== grp) : [...prev, grp]
    );
  };

  const handleGenerateCourse3D = async () => {
    setGenerating(true);
    setError(null);
    try {
      const data = await generateScene3D({
        title: course.title,
        subject: course.subject,
        content: course.content,
        profile,
      });
      setAiScene(data);
      setMode("course-ai");
      setSelectedPart(null);
      rebuildRef.current?.("course-ai", data);
      if (onSaveProduction) {
        await onSaveProduction({
          type: "scene3d",
          title: `Scène 3D — ${data.title}`,
          format: data.archetype,
          scopeLabel: course.title,
          sourceMode: "course_plus_general",
          data: data as unknown as Record<string, unknown>,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de générer le modèle 3D.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#58675D] mb-1">
            Laboratoire 3D interactif · {course.title}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[#16201A]">
            {sceneMeta.title || "Explorer le cours en 3D"}
          </h2>
          <p className="text-xs text-[#58675D] mt-1">
            Visualisation pédagogique simplifiée — ne remplace pas un plan technique certifié.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateCourse3D}
          disabled={generating}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-full lg-btn-primary hover:bg-[#0B3520] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{aiScene ? "Régénérer le modèle 3D du cours" : "Générer le modèle 3D du cours"}</span>
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {/* Visibility toggles per component group */}
      {groupNames.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#46554C] font-medium">Composants affichés :</span>
          {groupNames.map((grp) => {
            const isHidden = hiddenGroups.includes(grp);
            return (
              <button
                key={grp}
                type="button"
                onClick={() => toggleGroup(grp)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                  isHidden
                    ? "border-white/68 bg-[#E3EBE5] text-[#6D7C72] line-through"
                    : "border-white/75 bg-white text-[#1E2B23] hover:bg-white/48"
                }`}
              >
                {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {grp}
              </button>
            );
          })}
        </div>
      )}

      <div className="relative w-full h-[600px] rounded-xl overflow-hidden border border-white/68 bg-[#F2F4F7]">
        <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-lg bg-white/95 border border-white/68 text-xs text-[#2D3C33]">
          {sceneMeta.legend.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
              <span>{item.label}</span>
            </span>
          ))}
        </div>

        {selectedPart && (
          <div className="absolute top-4 right-4 max-w-xs p-4 rounded-xl bg-white/95 border border-white/68 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#58675D]">{selectedPart.group}</p>
                <h3 className="text-sm font-semibold text-[#16201A] mt-0.5">{selectedPart.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                className="text-xs text-[#58675D] hover:text-[#16201A] cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#46554C]">{selectedPart.description}</p>
            {selectedPart.formula && (
              <div className="px-2.5 py-1.5 rounded-md bg-white/48 border border-white/68 font-mono text-xs text-[#16201A]">
                {selectedPart.formula}
              </div>
            )}
            {onAskProfessor && (
              <button
                type="button"
                onClick={() =>
                  onAskProfessor(
                    `Dans le cours "${course.title}", peux-tu m'expliquer simplement le rôle du composant "${selectedPart.label}" (${selectedPart.group}) ?`
                  )
                }
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full lg-btn-primary text-white text-xs font-medium cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Poser une question au Professeur IA
              </button>
            )}
          </div>
        )}

        <div
          className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center"
          style={{ width: "min(960px, 94%)" }}
        >
          <button
            type="button"
            onClick={() => setDockOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#2D3C33] bg-white/95 border border-b-0 border-white/68 rounded-t-lg hover:text-[#16201A] cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? "Masquer les contrôles" : "Afficher les contrôles"}</span>
          </button>

          {dockOpen && (
            <div className="w-full px-4 py-3 rounded-xl bg-white/95 border border-white/68 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 bg-[#E3EBE5] rounded-lg">
                {(["neural", "dna", "orbital"] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => switchMode(preset)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                      mode === preset ? "bg-white text-[#16201A] shadow-xs" : "text-[#46554C] hover:text-[#16201A]"
                    }`}
                  >
                    {preset === "neural" ? "Neurones" : preset === "dna" ? "ADN" : "Orbite"}
                  </button>
                ))}
                {aiScene && (
                  <button
                    type="button"
                    onClick={() => switchMode("course-ai")}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                      mode === "course-ai" ? "bg-[#0F472B] text-white" : "text-[#145937] hover:bg-white"
                    }`}
                  >
                    Mon cours (IA)
                  </button>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-[#2D3C33] whitespace-nowrap">
                <span>Vue éclatée :</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={exploded}
                  onChange={(e) => setExploded(Number(e.target.value))}
                  className="w-24 accent-[#145937]"
                />
                <span className="font-mono tabular-nums w-8 text-right">{Math.round(exploded * 100)}%</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-[#2D3C33] whitespace-nowrap">
                <span>Vitesse :</span>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-20 accent-[#145937]"
                />
                <span className="font-mono tabular-nums w-8 text-right">{speed.toFixed(1)}×</span>
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16201A] bg-[#E3EBE5] hover:bg-[#D5DFD7] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playing ? "Pause" : "Lecture"}
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    autoRotate ? "bg-[#E4EEE7] text-[#145937]" : "bg-[#E3EBE5] text-[#46554C]"
                  }`}
                >
                  Rotation
                </button>
                <button
                  type="button"
                  onClick={() => resetCamRef.current?.()}
                  className="inline-flex items-center px-2.5 py-1.5 text-xs text-[#46554C] hover:text-[#16201A] bg-[#E3EBE5] rounded-lg cursor-pointer"
                  aria-label="Réinitialiser la caméra"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
