import { SAMPLE_COURSE_SEEDS } from "../data/sampleCourses";
import type {
  ChatMessage,
  ConceptProgress,
  ConversationDoc,
  CourseDoc,
  ProductionRecord,
  ProductionType,
  SourceMode,
  StudyProfile,
} from "../types";

export const DEMO_UID = "__etudelab_demo__";
const DEMO_SESSION_KEY = "etudelab_demo_session_v1";
const DEMO_DATA_KEY = "etudelab_demo_data_v1";

export interface DemoSession {
  uid: string;
  email: string;
  displayName: string;
}

interface DemoState {
  profiles: StudyProfile[];
  courses: CourseDoc[];
  productions: ProductionRecord[];
  conversations: ConversationDoc[];
  progress: ConceptProgress[];
}

export function isDemoUid(uid: string): boolean {
  return uid === DEMO_UID;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

function slugify(concept: string): string {
  const cleaned = concept
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
  return cleaned || `concept_${Date.now()}`;
}

export function getDemoSession(): DemoSession | null {
  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSession;
    return parsed?.uid === DEMO_UID ? parsed : null;
  } catch {
    return null;
  }
}

export function createDemoSession(rawEmail: string): DemoSession {
  const email = rawEmail.trim() || "demo@etudelab.com";
  const namePart = email.split("@")[0].split(".")[0].replace(/[^a-zA-ZÀ-ÿ0-9 -]/g, "");
  const displayName = namePart
    ? namePart.charAt(0).toUpperCase() + namePart.slice(1)
    : "Étudiant Démo";
  const session: DemoSession = { uid: DEMO_UID, email, displayName };
  try {
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
  return session;
}

export function clearDemoSession(): void {
  try {
    localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

function buildSeedState(): DemoState {
  const now = new Date().toISOString();
  const mainProfileId = "prof_demo_main";
  const secondProfileId = "prof_demo_concours";

  const profiles: StudyProfile[] = [
    {
      id: mainProfileId,
      ownerId: DEMO_UID,
      name: "Parcours IA & Sciences",
      studyLevel: "Université / Licence",
      specialty: "Intelligence artificielle",
      institution: "ÉtudeLab Démo",
      language: "Français",
      pedagogicalLevel: "Intermédiaire",
      learningStyle: "Mixte",
      depth: "Normal",
      helpLevel: "Indices progressifs",
      rhythm: "Révision régulière",
      goals: "Maîtriser mes cours fondamentaux et préparer mes examens",
      archived: false,
      isDefault: true,
      subjects: ["Intelligence artificielle", "Biologie moléculaire", "Physique"],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: secondProfileId,
      ownerId: DEMO_UID,
      name: "Prépa Concours",
      studyLevel: "Classe préparatoire",
      specialty: "Mathématiques & Physique",
      institution: "ÉtudeLab Démo",
      language: "Français",
      pedagogicalLevel: "Avancé",
      learningStyle: "Pratique",
      depth: "Approfondi",
      helpLevel: "Indices progressifs",
      rhythm: "Approfondissement",
      goals: "S'entraîner sur des sujets type concours",
      archived: false,
      isDefault: false,
      subjects: ["Analyse", "Mécanique", "Probabilités"],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const courses: CourseDoc[] = SAMPLE_COURSE_SEEDS.map((seed, idx) => ({
    ...seed,
    id: `course_demo_${idx + 1}`,
    ownerId: DEMO_UID,
    profileId: mainProfileId,
    createdAt: now,
    updatedAt: now,
  }));

  const progress: ConceptProgress[] = [
    {
      id: slugify("Rétropropagation"),
      ownerId: DEMO_UID,
      profileId: mainProfileId,
      courseId: "course_demo_1",
      subject: "Intelligence artificielle",
      concept: "Rétropropagation",
      attempts: 3,
      correctCount: 1,
      errorCount: 2,
      consecutiveErrors: 2,
      masteryStatus: "weak",
      nextReviewAt: new Date().toISOString().slice(0, 10),
      updatedAt: now,
    },
    {
      id: slugify("ADN polymérase"),
      ownerId: DEMO_UID,
      profileId: mainProfileId,
      courseId: "course_demo_2",
      subject: "Biologie moléculaire",
      concept: "ADN polymérase",
      attempts: 2,
      correctCount: 1,
      errorCount: 1,
      consecutiveErrors: 0,
      masteryStatus: "learning",
      nextReviewAt: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      updatedAt: now,
    },
    {
      id: slugify("Perceptron"),
      ownerId: DEMO_UID,
      profileId: mainProfileId,
      courseId: "course_demo_1",
      subject: "Intelligence artificielle",
      concept: "Perceptron",
      attempts: 4,
      correctCount: 4,
      errorCount: 0,
      consecutiveErrors: 0,
      masteryStatus: "mastered",
      nextReviewAt: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      updatedAt: now,
    },
  ];

  return { profiles, courses, productions: [], conversations: [], progress };
}

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt localStorage
  }
  const seeded = buildSeedState();
  saveState(seeded);
  return seeded;
}

function saveState(state: DemoState): void {
  try {
    localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export const demoStore = {
  listProfiles(): StudyProfile[] {
    return [...loadState().profiles];
  },
  createProfile(
    input: Omit<StudyProfile, "id" | "ownerId" | "createdAt" | "updatedAt">
  ): StudyProfile {
    const state = loadState();
    const now = new Date().toISOString();
    const created: StudyProfile = {
      ...input,
      id: makeId("prof"),
      ownerId: DEMO_UID,
      createdAt: now,
      updatedAt: now,
    };
    state.profiles.push(created);
    saveState(state);
    return created;
  },
  updateProfile(profileId: string, patch: Partial<StudyProfile>): void {
    const state = loadState();
    const now = new Date().toISOString();
    state.profiles = state.profiles.map((p) =>
      p.id === profileId ? { ...p, ...patch, updatedAt: now } : p
    );
    saveState(state);
  },
  deleteProfile(profileId: string): void {
    const state = loadState();
    state.profiles = state.profiles.filter((p) => p.id !== profileId);
    state.courses = state.courses.filter((c) => c.profileId !== profileId);
    state.productions = state.productions.filter((p) => p.profileId !== profileId);
    state.conversations = state.conversations.filter((c) => c.profileId !== profileId);
    state.progress = state.progress.filter((p) => p.profileId !== profileId);
    saveState(state);
  },

  listCourses(profileId: string): CourseDoc[] {
    return loadState().courses.filter((c) => c.profileId === profileId);
  },
  createCourse(
    profileId: string,
    input: Omit<CourseDoc, "id" | "ownerId" | "profileId" | "createdAt" | "updatedAt">
  ): CourseDoc {
    const state = loadState();
    const now = new Date().toISOString();
    const created: CourseDoc = {
      ...input,
      id: makeId("course"),
      ownerId: DEMO_UID,
      profileId,
      createdAt: now,
      updatedAt: now,
    };
    state.courses.unshift(created);
    saveState(state);
    return created;
  },
  updateCourse(profileId: string, courseId: string, patch: Partial<CourseDoc>): void {
    const state = loadState();
    const now = new Date().toISOString();
    state.courses = state.courses.map((c) =>
      c.profileId === profileId && c.id === courseId ? { ...c, ...patch, updatedAt: now } : c
    );
    saveState(state);
  },
  deleteCourse(profileId: string, courseId: string): void {
    const state = loadState();
    state.courses = state.courses.filter((c) => !(c.profileId === profileId && c.id === courseId));
    state.productions = state.productions.filter(
      (p) => !(p.profileId === profileId && p.courseId === courseId)
    );
    saveState(state);
  },

  listProductions(profileId: string, courseId: string): ProductionRecord[] {
    return loadState().productions.filter(
      (p) => p.profileId === profileId && p.courseId === courseId
    );
  },
  saveProduction(
    profileId: string,
    courseId: string,
    input: {
      type: ProductionType;
      title: string;
      format?: string;
      scopeLabel?: string;
      sourceMode: SourceMode;
      data: Record<string, unknown>;
    }
  ): ProductionRecord {
    const state = loadState();
    const now = new Date().toISOString();
    const created: ProductionRecord = {
      id: makeId("prod"),
      ownerId: DEMO_UID,
      profileId,
      courseId,
      type: input.type,
      title: input.title,
      format: input.format || "",
      scopeLabel: input.scopeLabel || "Cours complet",
      sourceMode: input.sourceMode,
      flagged: false,
      flagReason: "",
      data: input.data,
      createdAt: now,
      updatedAt: now,
    };
    state.productions.unshift(created);
    saveState(state);
    return created;
  },
  updateProduction(
    profileId: string,
    courseId: string,
    productionId: string,
    patch: Partial<Pick<ProductionRecord, "title" | "flagged" | "flagReason" | "data">>
  ): void {
    const state = loadState();
    const now = new Date().toISOString();
    state.productions = state.productions.map((p) =>
      p.profileId === profileId && p.courseId === courseId && p.id === productionId
        ? { ...p, ...patch, updatedAt: now }
        : p
    );
    saveState(state);
  },
  deleteProduction(profileId: string, courseId: string, productionId: string): void {
    const state = loadState();
    state.productions = state.productions.filter(
      (p) => !(p.profileId === profileId && p.courseId === courseId && p.id === productionId)
    );
    saveState(state);
  },

  listConversations(profileId: string): ConversationDoc[] {
    return loadState().conversations.filter((c) => c.profileId === profileId);
  },
  createConversation(
    profileId: string,
    input: {
      title: string;
      courseId?: string;
      chapterLabel?: string;
      sourceMode: SourceMode;
      messages?: ChatMessage[];
    }
  ): ConversationDoc {
    const state = loadState();
    const now = new Date().toISOString();
    const created: ConversationDoc = {
      id: makeId("conv"),
      ownerId: DEMO_UID,
      profileId,
      courseId: input.courseId || "",
      title: input.title || "Nouvelle discussion",
      chapterLabel: input.chapterLabel || "",
      sourceMode: input.sourceMode,
      messages: (input.messages || []).slice(-60),
      createdAt: now,
      updatedAt: now,
    };
    state.conversations.unshift(created);
    saveState(state);
    return created;
  },
  updateConversation(
    profileId: string,
    convId: string,
    patch: Partial<Pick<ConversationDoc, "title" | "sourceMode" | "courseId" | "chapterLabel" | "messages">>
  ): void {
    const state = loadState();
    const now = new Date().toISOString();
    state.conversations = state.conversations.map((c) =>
      c.profileId === profileId && c.id === convId ? { ...c, ...patch, updatedAt: now } : c
    );
    saveState(state);
  },
  deleteConversation(profileId: string, convId: string): void {
    const state = loadState();
    state.conversations = state.conversations.filter(
      (c) => !(c.profileId === profileId && c.id === convId)
    );
    saveState(state);
  },

  listProgress(profileId: string): ConceptProgress[] {
    return loadState().progress.filter((p) => p.profileId === profileId);
  },
  recordConceptOutcome(
    profileId: string,
    input: { concept: string; courseId?: string; subject?: string; isCorrect: boolean }
  ): ConceptProgress {
    const state = loadState();
    const id = slugify(input.concept);
    const prev = state.progress.find((p) => p.profileId === profileId && p.id === id);

    const attempts = (prev?.attempts || 0) + 1;
    const correctCount = (prev?.correctCount || 0) + (input.isCorrect ? 1 : 0);
    const errorCount = (prev?.errorCount || 0) + (input.isCorrect ? 0 : 1);
    const consecutiveErrors = input.isCorrect ? 0 : (prev?.consecutiveErrors || 0) + 1;

    let masteryStatus: "mastered" | "learning" | "weak" = "learning";
    const ratio = correctCount / attempts;
    if (consecutiveErrors >= 2 || (errorCount >= 2 && ratio < 0.5)) {
      masteryStatus = "weak";
    } else if (attempts >= 2 && ratio >= 0.75 && consecutiveErrors === 0) {
      masteryStatus = "mastered";
    }

    const daysAhead = masteryStatus === "mastered" ? 5 : masteryStatus === "weak" ? 1 : 2;
    const nextDate = new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 10);
    const now = new Date().toISOString();

    const updated: ConceptProgress = {
      id,
      ownerId: DEMO_UID,
      profileId,
      courseId: input.courseId || prev?.courseId || "",
      subject: input.subject || prev?.subject || "",
      concept: input.concept,
      attempts,
      correctCount,
      errorCount,
      consecutiveErrors,
      masteryStatus,
      nextReviewAt: nextDate,
      updatedAt: now,
    };

    if (prev) {
      state.progress = state.progress.map((p) =>
        p.profileId === profileId && p.id === id ? updated : p
      );
    } else {
      state.progress.unshift(updated);
    }
    saveState(state);
    return updated;
  },
};
