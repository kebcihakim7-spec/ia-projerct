/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  Calculator,
  FileText,
  History,
  Layers,
  Loader2,
  Save,
  Sparkles,
} from "lucide-react";
import { auth } from "./firebase";
import { useLanguage } from "./hooks/useLanguage";
import {
  createCourse,
  createProfile,
  deleteCourseDoc,
  deleteProductionDoc,
  deleteProfileDoc,
  listConversations,
  listCourses,
  listProductions,
  listProfiles,
  listProgress,
  recordConceptOutcome,
  saveProduction,
  updateCourseDoc,
  updateProductionDoc,
  updateProfileDoc,
} from "./services/firestoreService";
import {
  clearDemoSession,
  createDemoSession,
  getDemoSession,
  isDemoUid,
  type DemoSession,
} from "./services/demoStore";
import { SAMPLE_COURSE_SEEDS } from "./data/sampleCourses";
import type {
  ConceptProgress,
  ConversationDoc,
  CourseDoc,
  NavSection,
  ProductionRecord,
  ProductionType,
  Scene3DData,
  SourceMode,
  StudioTool,
  StudyProfile,
  VideoScriptData,
  VideoSearchResult,
} from "./types";
import { AuthScreen } from "./components/AuthScreen";
import { ProfileHomeView } from "./components/ProfileHomeView";
import { SidebarLayout } from "./components/SidebarLayout";
import { LibraryView } from "./components/LibraryView";
import { ProfileManagerView } from "./components/ProfileManagerView";
import { CourseImportModal } from "./components/CourseImportModal";
import { TransformTool } from "./components/TransformTool";
import { QuizTool } from "./components/QuizTool";
import { ExercisesTool } from "./components/ExercisesTool";
import { VisualsTool } from "./components/VisualsTool";
import { ProductionsHistoryTool } from "./components/ProductionsHistoryTool";
import { ProfessorView } from "./components/ProfessorView";
import { SolverView } from "./components/SolverView";
import { Lab3DView } from "./components/Lab3DView";
import { VideosView } from "./components/VideosView";
import { ProgressView } from "./components/ProgressView";

// ErrorBoundary to surface structured Firestore errors cleanly
class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || "Erreur inattendue." };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#D5DCD3] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#F6F9F6] border border-[#DFBEBE] rounded-2xl p-6 space-y-3 shadow-[0_8px_28px_rgba(35,28,21,0.08)]">
            <h1 className="text-lg font-bold text-[#8E2424]">Une erreur est survenue</h1>
            <p className="text-xs text-[#2E3C33] break-words font-mono bg-[#FBF2F2] p-3 rounded-lg">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-full lg-btn-primary text-white text-xs font-medium cursor-pointer"
            >
              Recharger l'application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const STUDIO_TABS: Array<{ id: StudioTool; fr: string; en: string; icon: typeof Sparkles }> = [
  { id: "transform", fr: "Transformer", en: "Transform", icon: FileText },
  { id: "quiz", fr: "Quiz", en: "Quiz", icon: Sparkles },
  { id: "exercises", fr: "Exercices", en: "Exercises", icon: Calculator },
  { id: "visuals", fr: "Visuels", en: "Visuals", icon: Layers },
  { id: "history", fr: "Historique", en: "History", icon: History },
  { id: "notes", fr: "Notes perso", en: "Notes", icon: Save },
];

function ÉtudeLabShell() {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | DemoSession | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profiles, setProfiles] = useState<StudyProfile[]>([]);
  const [profilesLoaded, setProfilesLoaded] = useState(false);
  const [enteredWorkspace, setEnteredWorkspace] = useState(false);
  const [activeProfileId, setActiveProfileId] = useState<string>("");
  const [loadingProfileData, setLoadingProfileData] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [courses, setCourses] = useState<CourseDoc[]>([]);
  const [activeCourseId, setActiveCourseId] = useState<string>("");
  const [productions, setProductions] = useState<ProductionRecord[]>([]);
  const [conversations, setConversations] = useState<ConversationDoc[]>([]);
  const [progress, setProgress] = useState<ConceptProgress[]>([]);

  const [nav, setNav] = useState<NavSection>("library");
  const [studioTool, setStudioTool] = useState<StudioTool>("transform");
  const [importOpen, setImportOpen] = useState(false);

  // Studio scope & source mode
  const [scopeKey, setScopeKey] = useState<string>("full"); // "full" | "custom" | section.title
  const [customExcerpt, setCustomExcerpt] = useState<string>("");
  const [sourceMode, setSourceMode] = useState<SourceMode>("course_plus_general");
  const [personalNotesDraft, setPersonalNotesDraft] = useState<string>("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [pendingProfessorPrompt, setPendingProfessorPrompt] = useState<string | null>(null);
  const blockAutoLoginRef = useRef(false);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;
  const activeCourse = courses.find((c) => c.id === activeCourseId) || courses[0] || null;

  const loadAccountProfiles = useCallback(async (uid: string) => {
    setGlobalError(null);
    setProfilesLoaded(false);
    setEnteredWorkspace(false);
    try {
      let list = await listProfiles(uid);
      if (list.length === 0) {
        const def = await createProfile(uid, {
          name: "Mon parcours principal",
          studyLevel: "Université / Licence",
          specialty: "Intelligence artificielle",
          institution: "",
          language: "Français",
          pedagogicalLevel: "Intermédiaire",
          learningStyle: "Mixte",
          depth: "Normal",
          helpLevel: "Indices progressifs",
          rhythm: "Révision régulière",
          goals: "Comprendre mes cours et préparer mes examens",
          archived: false,
          isDefault: true,
          subjects: ["Intelligence artificielle", "Biologie moléculaire", "Physique"],
        });
        list = [def];
      }
      setProfiles(list);
      const preferred = list.find((p) => p.isDefault && !p.archived) || list[0];
      setActiveProfileId(preferred.id);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Erreur de chargement du compte.");
    } finally {
      setProfilesLoaded(true);
    }
  }, []);

  const handleDemoLogin = useCallback(
    async (rawEmail: string) => {
      const session = createDemoSession(rawEmail);
      setUser(session);
      setAuthReady(true);
      await loadAccountProfiles(session.uid);
    },
    [loadAccountProfiles]
  );

  const handleSignOut = useCallback(async () => {
    if (user && isDemoUid(user.uid)) {
      clearDemoSession();
      setUser(null);
      setProfiles([]);
      setProfilesLoaded(false);
      setEnteredWorkspace(false);
      setActiveProfileId("");
      setCourses([]);
      setActiveCourseId("");
      setProductions([]);
      setConversations([]);
      setProgress([]);
      return;
    }
    await signOut(auth);
  }, [user]);

  // Auth listener (supports persisted local demo session without weakening Firebase auth)
  useEffect(() => {
    const existingDemo = getDemoSession();
    if (existingDemo) {
      setUser(existingDemo);
      setAuthReady(true);
      void loadAccountProfiles(existingDemo.uid);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (blockAutoLoginRef.current) {
        setAuthReady(true);
        return;
      }
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setProfiles([]);
        setProfilesLoaded(false);
        setEnteredWorkspace(false);
        setActiveProfileId("");
        setCourses([]);
        setActiveCourseId("");
        setProductions([]);
        setConversations([]);
        setProgress([]);
        return;
      }

      await loadAccountProfiles(u.uid);
    });
    return () => unsub();
  }, [loadAccountProfiles]);

  // Strict profile isolation: whenever activeProfileId changes, wipe & reload all profile-scoped collections
  useEffect(() => {
    if (!user || !activeProfileId) return;
    let cancelled = false;
    setLoadingProfileData(true);
    setGlobalError(null);

    // Clear previous profile data immediately so no cross-profile bleed can ever occur
    setCourses([]);
    setActiveCourseId("");
    setProductions([]);
    setConversations([]);
    setProgress([]);
    setScopeKey("full");
    setCustomExcerpt("");

    Promise.all([
      listCourses(user.uid, activeProfileId),
      listConversations(user.uid, activeProfileId),
      listProgress(user.uid, activeProfileId),
    ])
      .then(([loadedCourses, loadedConvs, loadedProgress]) => {
        if (cancelled) return;
        setCourses(loadedCourses);
        setActiveCourseId(loadedCourses[0]?.id || "");
        setConversations(loadedConvs);
        setProgress(loadedProgress);
      })
      .catch((err) => {
        if (!cancelled) {
          setGlobalError(err instanceof Error ? err.message : "Impossible de charger ce profil.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProfileData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, activeProfileId]);

  // Load course-scoped productions when activeCourse changes
  useEffect(() => {
    if (!user || !activeProfileId || !activeCourseId) {
      setProductions([]);
      return;
    }
    let cancelled = false;
    listProductions(user.uid, activeProfileId, activeCourseId)
      .then((list) => {
        if (!cancelled) setProductions(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setGlobalError(err instanceof Error ? err.message : "Erreur de chargement de l'historique.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, activeProfileId, activeCourseId]);

  // Sync personal notes draft & reset scope when active course changes
  useEffect(() => {
    setScopeKey("full");
    setCustomExcerpt("");
    setPersonalNotesDraft(activeCourse?.personalNotes || "");
    setNotesSaved(false);
  }, [activeCourse?.id, activeCourse?.personalNotes]);

  const computeScope = useCallback((): { content: string; label: string } => {
    if (!activeCourse) return { content: "", label: "Aucun cours" };
    if (scopeKey === "custom" && customExcerpt.trim()) {
      return { content: customExcerpt.trim(), label: "Extrait personnalisé" };
    }
    if (scopeKey !== "full" && scopeKey !== "custom") {
      const sec = activeCourse.sections?.find((s) => s.title === scopeKey);
      if (sec) {
        return {
          content: `${sec.title}\n${sec.summary}\n${sec.content}`,
          label: `Chapitre : ${sec.title}`,
        };
      }
    }
    return { content: activeCourse.content, label: "Cours complet" };
  }, [activeCourse, scopeKey, customExcerpt]);

  const handleSaveProduction = useCallback(
    async (
      courseId: string,
      payload: {
        type: ProductionType;
        title: string;
        format?: string;
        scopeLabel?: string;
        sourceMode: SourceMode;
        data: Record<string, unknown>;
      }
    ) => {
      if (!user || !activeProfile) return;
      const saved = await saveProduction(user.uid, activeProfile.id, courseId, payload);
      if (courseId === activeCourseId) {
        setProductions((prev) => [saved, ...prev]);
      }
    },
    [user, activeProfile, activeCourseId]
  );

  const handleRecordOutcome = useCallback(
    async (concept: string, isCorrect: boolean) => {
      if (!user || !activeProfile || !activeCourse) return;
      const updated = await recordConceptOutcome(user.uid, activeProfile.id, progress, {
        concept,
        courseId: activeCourse.id,
        subject: activeCourse.subject,
        isCorrect,
      });
      setProgress((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...prev];
      });
    },
    [user, activeProfile, activeCourse, progress]
  );

  const handleSaveNotes = async () => {
    if (!user || !activeProfile || !activeCourse) return;
    setNotesSaving(true);
    setNotesSaved(false);
    try {
      await updateCourseDoc(user.uid, activeProfile.id, activeCourse.id, {
        personalNotes: personalNotesDraft,
      });
      setCourses((prev) =>
        prev.map((c) =>
          c.id === activeCourse.id ? { ...c, personalNotes: personalNotesDraft } : c
        )
      );
      setNotesSaved(true);
    } finally {
      setNotesSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#D5DCD3] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#145937]" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onRegisterGuardChange={(blocked) => {
          blockAutoLoginRef.current = blocked;
        }}
        onDemoLogin={handleDemoLogin}
      />
    );
  }

  if (!profilesLoaded) {
    return (
      <div className="min-h-screen etudelab-canvas flex items-center justify-center gap-2 text-sm text-[#4B5950]">
        <Loader2 className="w-5 h-5 animate-spin text-[#145937]" />
        <span>{t("Ouverture de votre espace ÉtudeLab…", "Opening your ÉtudeLab workspace…")}</span>
      </div>
    );
  }

  // Dedicated welcome & profile home screen shown right after login
  if (!enteredWorkspace) {
    return (
      <ProfileHomeView
        userDisplayName={user.displayName || ""}
        userEmail={user.email || ""}
        userPhotoURL={"photoURL" in user && user.photoURL ? user.photoURL : ""}
        profiles={profiles}
        onEnterProfile={(id) => {
          setActiveProfileId(id);
          setNav("library");
          setEnteredWorkspace(true);
        }}
        onCreateProfile={async (data) => {
          const created = await createProfile(user.uid, data);
          setProfiles((prev) => [...prev, created]);
          setActiveProfileId(created.id);
          setNav("library");
          setEnteredWorkspace(true);
        }}
        onUpdateProfile={async (profileId, patch) => {
          await updateProfileDoc(user.uid, profileId, patch);
          setProfiles((prev) =>
            prev.map((p) => (p.id === profileId ? { ...p, ...patch } : p))
          );
        }}
        onDeleteProfile={async (profileId) => {
          await deleteProfileDoc(user.uid, profileId);
          const next = profiles.filter((p) => p.id !== profileId);
          setProfiles(next);
          if (activeProfileId === profileId && next[0]) {
            setActiveProfileId(next[0].id);
          }
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  const latestScene3d = productions.find((p) => p.type === "scene3d")?.data as
    | Scene3DData
    | undefined;
  const latestVideoScript = productions.find((p) => p.type === "video_script")?.data as
    | VideoScriptData
    | undefined;
  const latestVideoSearch = productions.find((p) => p.type === "video_search")?.data as
    | VideoSearchResult
    | undefined;

  const scope = computeScope();

  if (!activeProfile) {
    return (
      <div className="min-h-screen bg-[#D5DCD3] flex items-center justify-center gap-2 text-sm text-[#4B5950]">
        <Loader2 className="w-5 h-5 animate-spin text-[#145937]" />
        <span>Chargement du profil…</span>
      </div>
    );
  }

  return (
    <SidebarLayout
      activeProfile={activeProfile}
      nav={nav}
      courseCount={courses.length}
      userEmail={user.email || ""}
      onSelectNav={(next) => setNav(next)}
      onSwitchProfileHome={() => setEnteredWorkspace(false)}
      onSignOut={handleSignOut}
    >
      {globalError && (
        <div className="mb-5 px-4 py-2.5 rounded-xl bg-[#FBF2F2] border border-[#E5B8B8] text-xs text-[#8E2424]">
          {globalError}
        </div>
      )}

      {loadingProfileData ? (
        <div className="py-24 flex items-center justify-center gap-2 text-sm text-[#4B5950]">
          <Loader2 className="w-5 h-5 animate-spin text-[#145937]" />
          <span>Chargement de l’espace « {activeProfile.name} »…</span>
        </div>
      ) : (
        <>
            {nav === "library" && (
              <LibraryView
                profile={activeProfile}
                courses={courses}
                onOpenCourse={(id, tool) => {
                  setActiveCourseId(id);
                  setStudioTool(tool || "transform");
                  setNav("studio");
                }}
                onOpenImport={() => setImportOpen(true)}
                onToggleFavorite={async (c) => {
                  await updateCourseDoc(user.uid, activeProfile.id, c.id, {
                    favorite: !c.favorite,
                  });
                  setCourses((prev) =>
                    prev.map((x) => (x.id === c.id ? { ...x, favorite: !x.favorite } : x))
                  );
                }}
                onUpdateTags={async (c, tags) => {
                  await updateCourseDoc(user.uid, activeProfile.id, c.id, { tags });
                  setCourses((prev) => prev.map((x) => (x.id === c.id ? { ...x, tags } : x)));
                }}
                onUpdateSubject={async (c, subject) => {
                  await updateCourseDoc(user.uid, activeProfile.id, c.id, { subject });
                  setCourses((prev) => prev.map((x) => (x.id === c.id ? { ...x, subject } : x)));
                }}
                onDeleteCourse={async (id) => {
                  await deleteCourseDoc(user.uid, activeProfile.id, id);
                  const next = courses.filter((c) => c.id !== id);
                  setCourses(next);
                  if (activeCourseId === id) setActiveCourseId(next[0]?.id || "");
                }}
                onSeedSamples={async () => {
                  const created: CourseDoc[] = [];
                  for (const seed of SAMPLE_COURSE_SEEDS) {
                    const doc = await createCourse(user.uid, activeProfile.id, seed);
                    created.push(doc);
                  }
                  setCourses((prev) => [...created, ...prev]);
                  if (!activeCourseId && created[0]) setActiveCourseId(created[0].id);
                }}
              />
            )}

            {nav === "studio" && (
              <div className="space-y-5">
                {!activeCourse ? (
                  <div className="lg-panel rounded-[28px] p-10 text-center space-y-3">
                    <h2 className="font-display text-lg font-semibold text-[#16201A]">
                      Aucun cours sélectionné
                    </h2>
                    <p className="text-sm text-[#4B5950]">
                      Importez un cours ou chargez les 3 cours d’exemple depuis la bibliothèque pour ouvrir le studio.
                    </p>
                    <button
                      type="button"
                      onClick={() => setNav("library")}
                      className="px-4 py-2 rounded-full lg-btn-primary text-white text-xs font-semibold cursor-pointer"
                    >
                      Aller à la bibliothèque
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Studio workspace bar */}
                    <div className="lg-panel rounded-[28px] p-4 space-y-3 shadow-[0_2px_10px_rgba(35,28,21,0.04)]">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <select
                            value={activeCourse.id}
                            onChange={(e) => setActiveCourseId(e.target.value)}
                            className="border border-[#C5D0C7] rounded-full px-4 py-1.5 font-medium text-[#16201A] liquid-glass-field max-w-[280px] focus:outline-none focus:border-[#145937]"
                          >
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title}
                              </option>
                            ))}
                          </select>

                          <select
                            value={scopeKey}
                            onChange={(e) => setScopeKey(e.target.value)}
                            className="border border-[#C5D0C7] rounded-full px-4 py-1.5 liquid-glass-field text-[#2E3C33] focus:outline-none focus:border-[#145937]"
                          >
                            <option value="full">Périmètre : Cours complet</option>
                            {(activeCourse.sections || []).map((sec) => (
                              <option key={sec.title} value={sec.title}>
                                Chapitre : {sec.title}
                              </option>
                            ))}
                            <option value="custom">Extrait collé manuellement</option>
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1 rounded-full liquid-glass-btn p-1 text-xs">
                            <button
                              type="button"
                              onClick={() => setSourceMode("course_plus_general")}
                              className={`px-2.5 py-1 rounded-full font-medium whitespace-nowrap cursor-pointer ${
                                sourceMode === "course_plus_general"
                                  ? "lg-btn-primary text-white"
                                  : "text-[#4B5950] hover:text-[#16201A]"
                              }`}
                            >
                              Cours + compléments
                            </button>
                            <button
                              type="button"
                              onClick={() => setSourceMode("course_only")}
                              className={`px-2.5 py-1 rounded-full font-medium whitespace-nowrap cursor-pointer ${
                                sourceMode === "course_only"
                                  ? "lg-btn-primary text-white"
                                  : "text-[#4B5950] hover:text-[#16201A]"
                              }`}
                            >
                              Strictement mon cours
                            </button>
                          </div>
                        </div>
                      </div>

                      {scopeKey === "custom" && (
                        <textarea
                          rows={3}
                          value={customExcerpt}
                          onChange={(e) => setCustomExcerpt(e.target.value)}
                          placeholder="Collez ici le paragraphe ou la formule sur laquelle les outils doivent se concentrer…"
                          className="w-full border border-[#C5D0C7] bg-[#EBF0EC] rounded-lg px-3 py-2 text-xs text-[#16201A] focus:outline-none focus:border-[#145937]"
                        />
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#D9E2DB]">
                        {STUDIO_TABS.map((tab) => {
                          const Icon = tab.icon;
                          const active = studioTool === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setStudioTool(tab.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                                active
                                  ? "bg-[#DDEAE1] text-[#0E4228]"
                                  : "text-[#4B5950] hover:bg-[#E2EAE4] hover:text-[#16201A]"
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              {t(tab.fr, tab.en)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {studioTool === "transform" && (
                      <TransformTool
                        course={activeCourse}
                        profile={activeProfile}
                        scopeContent={scope.content}
                        scopeLabel={scope.label}
                        sourceMode={sourceMode}
                        onSaveProduction={(p) => handleSaveProduction(activeCourse.id, p)}
                      />
                    )}

                    {studioTool === "quiz" && (
                      <QuizTool
                        course={activeCourse}
                        profile={activeProfile}
                        scopeContent={scope.content}
                        scopeLabel={scope.label}
                        sourceMode={sourceMode}
                        progress={progress}
                        onRecordConceptOutcome={handleRecordOutcome}
                        onSaveProduction={(p) => handleSaveProduction(activeCourse.id, p)}
                      />
                    )}

                    {studioTool === "exercises" && (
                      <ExercisesTool
                        course={activeCourse}
                        profile={activeProfile}
                        scopeContent={scope.content}
                        scopeLabel={scope.label}
                        sourceMode={sourceMode}
                        onSaveProduction={(p) => handleSaveProduction(activeCourse.id, p)}
                      />
                    )}

                    {studioTool === "visuals" && (
                      <VisualsTool
                        course={activeCourse}
                        profile={activeProfile}
                        scopeContent={scope.content}
                        scopeLabel={scope.label}
                        sourceMode={sourceMode}
                        onUpdateCourseReview={async (intervalDays) => {
                          const nextReviewAt = new Date(Date.now() + intervalDays * 86400000)
                            .toISOString()
                            .slice(0, 10);
                          await updateCourseDoc(user.uid, activeProfile.id, activeCourse.id, {
                            nextReviewAt,
                            reviewIntervalDays: intervalDays,
                          });
                          setCourses((prev) =>
                            prev.map((c) =>
                              c.id === activeCourse.id
                                ? { ...c, nextReviewAt, reviewIntervalDays: intervalDays }
                                : c
                            )
                          );
                        }}
                        onSaveProduction={(p) => handleSaveProduction(activeCourse.id, p)}
                      />
                    )}

                    {studioTool === "history" && (
                      <ProductionsHistoryTool
                        productions={productions}
                        courseTitle={activeCourse.title}
                        onRename={async (id, title) => {
                          await updateProductionDoc(
                            user.uid,
                            activeProfile.id,
                            activeCourse.id,
                            id,
                            { title }
                          );
                          setProductions((prev) =>
                            prev.map((r) => (r.id === id ? { ...r, title } : r))
                          );
                        }}
                        onFlag={async (id, flagged, flagReason) => {
                          await updateProductionDoc(
                            user.uid,
                            activeProfile.id,
                            activeCourse.id,
                            id,
                            { flagged, flagReason }
                          );
                          setProductions((prev) =>
                            prev.map((r) => (r.id === id ? { ...r, flagged, flagReason } : r))
                          );
                        }}
                        onDelete={async (id) => {
                          await deleteProductionDoc(user.uid, activeProfile.id, activeCourse.id, id);
                          setProductions((prev) => prev.filter((r) => r.id !== id));
                        }}
                      />
                    )}

                    {studioTool === "notes" && (
                      <div className="lg-panel rounded-[28px] p-6 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-semibold text-[#16201A]">
                              Notes personnelles — {activeCourse.title}
                            </h3>
                            <p className="text-xs text-[#4B5950]">
                              Synchronisées dans Firestore pour ce profil uniquement.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleSaveNotes}
                            disabled={notesSaving}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full lg-btn-primary disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {notesSaving ? "Sauvegarde…" : notesSaved ? "Enregistré" : "Enregistrer"}
                          </button>
                        </div>
                        <textarea
                          rows={12}
                          value={personalNotesDraft}
                          onChange={(e) => {
                            setPersonalNotesDraft(e.target.value);
                            setNotesSaved(false);
                          }}
                          placeholder="Écrivez ici vos propres synthèses, questions ou rappels importants…"
                          className="w-full border border-[#C5D0C7] bg-[#EBF0EC] rounded-xl p-3.5 text-sm leading-relaxed text-[#16201A] focus:outline-none focus:border-[#145937] focus:bg-[#F6F9F6]"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {nav === "professor" && (
              <ProfessorView
                uid={user.uid}
                profile={activeProfile}
                courses={courses}
                conversations={conversations}
                activeCourseId={activeCourse?.id}
                initialPrompt={pendingProfessorPrompt}
                onConsumeInitialPrompt={() => setPendingProfessorPrompt(null)}
                onConversationsChange={setConversations}
              />
            )}

            {nav === "lab3d" && activeCourse && (
              <Lab3DView
                course={activeCourse}
                profile={activeProfile}
                savedScene={latestScene3d}
                onAskProfessor={(prompt) => {
                  setPendingProfessorPrompt(prompt);
                  setNav("professor");
                }}
                onSaveProduction={(p) => handleSaveProduction(activeCourse.id, p)}
              />
            )}

            {nav === "lab3d" && !activeCourse && (
              <div className="lg-panel rounded-[28px] p-10 text-center text-sm text-[#4B5950]">
                Ajoutez ou sélectionnez d’abord un cours dans la bibliothèque pour utiliser le Lab 3D.
              </div>
            )}

            {nav === "videos" && activeCourse && (
              <VideosView
                course={activeCourse}
                profile={activeProfile}
                savedScript={latestVideoScript}
                savedSearch={latestVideoSearch}
                onSaveProduction={(p) => handleSaveProduction(activeCourse.id, p)}
              />
            )}

            {nav === "videos" && !activeCourse && (
              <div className="lg-panel rounded-[28px] p-10 text-center text-sm text-[#4B5950]">
                Ajoutez ou sélectionnez d’abord un cours dans la bibliothèque pour accéder aux vidéos.
              </div>
            )}

            {nav === "solver" && (
              <SolverView
                profile={activeProfile}
                courses={courses}
                activeCourse={activeCourse}
                onSaveProduction={handleSaveProduction}
              />
            )}

            {nav === "progress" && (
              <ProgressView
                profile={activeProfile}
                courses={courses}
                progress={progress}
                onOpenCourse={(id) => {
                  setActiveCourseId(id);
                  setStudioTool("transform");
                  setNav("studio");
                }}
                onStartTargetedQuiz={(id) => {
                  setActiveCourseId(id);
                  setStudioTool("quiz");
                  setNav("studio");
                }}
              />
            )}

            {nav === "profile" && (
              <ProfileManagerView
                key={activeProfile.id}
                profiles={profiles}
                activeProfile={activeProfile}
                onSelectProfile={(id) => setActiveProfileId(id)}
                onCreateProfile={async (data) => {
                  const created = await createProfile(user.uid, data);
                  setProfiles((prev) => [...prev, created]);
                  setActiveProfileId(created.id);
                }}
                onUpdateProfile={async (profileId, patch) => {
                  await updateProfileDoc(user.uid, profileId, patch);
                  setProfiles((prev) =>
                    prev.map((p) => (p.id === profileId ? { ...p, ...patch } : p))
                  );
                }}
                onDeleteProfile={async (profileId) => {
                  await deleteProfileDoc(user.uid, profileId);
                  const next = profiles.filter((p) => p.id !== profileId);
                  setProfiles(next);
                  if (activeProfileId === profileId && next[0]) {
                    setActiveProfileId(next[0].id);
                  }
                }}
              />
            )}
        </>
      )}

      <CourseImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        profile={activeProfile}
        existingTitles={courses.map((c) => c.title)}
        onSaveCourse={async (data) => {
          const created = await createCourse(user.uid, activeProfile.id, data);
          setCourses((prev) => [created, ...prev]);
          setActiveCourseId(created.id);
          setStudioTool("transform");
          setNav("studio");
        }}
      />
    </SidebarLayout>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ÉtudeLabShell />
    </AppErrorBoundary>
  );
}
