import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { demoStore, isDemoUid } from "./demoStore";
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

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

export function slugifyConcept(concept: string): string {
  const cleaned = concept
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
  return cleaned || `concept_${Date.now()}`;
}

function trimStr(val: string | undefined, max: number): string {
  return String(val || "").slice(0, max);
}

// -------- PROFILES --------
export async function listProfiles(uid: string): Promise<StudyProfile[]> {
  if (isDemoUid(uid)) return demoStore.listProfiles();
  const colPath = `users/${uid}/profiles`;
  try {
    const q = query(collection(db, colPath), where("ownerId", "==", uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyProfile, "id">) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function createProfile(
  uid: string,
  input: Omit<StudyProfile, "id" | "ownerId" | "createdAt" | "updatedAt">
): Promise<StudyProfile> {
  if (isDemoUid(uid)) return demoStore.createProfile(input);
  const id = makeSafeId("prof");
  const path = `users/${uid}/profiles/${id}`;
  const payload = {
    ownerId: uid,
    name: trimStr(input.name || "Mon profil", 80),
    studyLevel: trimStr(input.studyLevel || "Université", 60),
    specialty: trimStr(input.specialty || "Général", 100),
    institution: trimStr(input.institution, 120),
    language: trimStr(input.language || "Français", 40),
    pedagogicalLevel: input.pedagogicalLevel || "Intermédiaire",
    learningStyle: input.learningStyle || "Mixte",
    depth: input.depth || "Normal",
    helpLevel: input.helpLevel || "Indices progressifs",
    rhythm: input.rhythm || "Révision régulière",
    goals: trimStr(input.goals, 400),
    archived: Boolean(input.archived),
    isDefault: Boolean(input.isDefault),
    subjects: (input.subjects || []).slice(0, 30).map((s) => trimStr(s, 60)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id, ...payload };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProfileDoc(
  uid: string,
  profileId: string,
  patch: Partial<
    Pick<
      StudyProfile,
      | "name"
      | "studyLevel"
      | "specialty"
      | "institution"
      | "language"
      | "pedagogicalLevel"
      | "learningStyle"
      | "depth"
      | "helpLevel"
      | "rhythm"
      | "goals"
      | "archived"
      | "isDefault"
      | "subjects"
    >
  >
): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.updateProfile(profileId, patch);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) clean.name = trimStr(patch.name, 80);
  if (patch.studyLevel !== undefined) clean.studyLevel = trimStr(patch.studyLevel, 60);
  if (patch.specialty !== undefined) clean.specialty = trimStr(patch.specialty, 100);
  if (patch.institution !== undefined) clean.institution = trimStr(patch.institution, 120);
  if (patch.language !== undefined) clean.language = trimStr(patch.language, 40);
  if (patch.pedagogicalLevel !== undefined) clean.pedagogicalLevel = patch.pedagogicalLevel;
  if (patch.learningStyle !== undefined) clean.learningStyle = patch.learningStyle;
  if (patch.depth !== undefined) clean.depth = patch.depth;
  if (patch.helpLevel !== undefined) clean.helpLevel = patch.helpLevel;
  if (patch.rhythm !== undefined) clean.rhythm = patch.rhythm;
  if (patch.goals !== undefined) clean.goals = trimStr(patch.goals, 400);
  if (patch.archived !== undefined) clean.archived = Boolean(patch.archived);
  if (patch.isDefault !== undefined) clean.isDefault = Boolean(patch.isDefault);
  if (patch.subjects !== undefined) clean.subjects = patch.subjects.slice(0, 30).map((s) => trimStr(s, 60));

  try {
    await updateDoc(doc(db, path), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProfileDoc(uid: string, profileId: string): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.deleteProfile(profileId);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------- COURSES --------
export async function listCourses(uid: string, profileId: string): Promise<CourseDoc[]> {
  if (isDemoUid(uid)) return demoStore.listCourses(profileId);
  const colPath = `users/${uid}/profiles/${profileId}/courses`;
  try {
    const q = query(
      collection(db, colPath),
      where("ownerId", "==", uid),
      where("profileId", "==", profileId),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseDoc, "id">) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function createCourse(
  uid: string,
  profileId: string,
  input: Omit<CourseDoc, "id" | "ownerId" | "profileId" | "createdAt" | "updatedAt">
): Promise<CourseDoc> {
  if (isDemoUid(uid)) return demoStore.createCourse(profileId, input);
  const id = makeSafeId("course");
  const path = `users/${uid}/profiles/${profileId}/courses/${id}`;
  const payload = {
    ownerId: uid,
    profileId,
    title: trimStr(input.title || "Nouveau cours", 160),
    subject: trimStr(input.subject || "Général", 80),
    chapter: trimStr(input.chapter, 100),
    collectionName: trimStr(input.collectionName, 80),
    level: trimStr(input.level || "Études supérieures", 60),
    language: trimStr(input.language || "Français", 40),
    durationMin: Number(input.durationMin) || 10,
    analysisStatus: input.analysisStatus || "terminé",
    favorite: Boolean(input.favorite),
    tags: (input.tags || []).slice(0, 10).map((t) => trimStr(t, 40)),
    topics: (input.topics || []).slice(0, 15).map((t) => trimStr(t, 60)),
    content: trimStr(input.content, 50000),
    personalNotes: trimStr(input.personalNotes, 10000),
    sections: (input.sections || []).slice(0, 25),
    coverImage: trimStr(input.coverImage, 300),
    preset3D: trimStr(input.preset3D, 40),
    nextReviewAt: trimStr(input.nextReviewAt || new Date().toISOString().slice(0, 10), 40),
    reviewIntervalDays: Number(input.reviewIntervalDays) || 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id, ...payload } as CourseDoc;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCourseDoc(
  uid: string,
  profileId: string,
  courseId: string,
  patch: Partial<
    Pick<
      CourseDoc,
      | "title"
      | "subject"
      | "chapter"
      | "collectionName"
      | "favorite"
      | "tags"
      | "topics"
      | "content"
      | "personalNotes"
      | "sections"
      | "nextReviewAt"
      | "reviewIntervalDays"
      | "analysisStatus"
    >
  >
): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.updateCourse(profileId, courseId, patch);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}/courses/${courseId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) clean.title = trimStr(patch.title, 160);
  if (patch.subject !== undefined) clean.subject = trimStr(patch.subject, 80);
  if (patch.chapter !== undefined) clean.chapter = trimStr(patch.chapter, 100);
  if (patch.collectionName !== undefined) clean.collectionName = trimStr(patch.collectionName, 80);
  if (patch.favorite !== undefined) clean.favorite = Boolean(patch.favorite);
  if (patch.tags !== undefined) clean.tags = patch.tags.slice(0, 10).map((t) => trimStr(t, 40));
  if (patch.topics !== undefined) clean.topics = patch.topics.slice(0, 15).map((t) => trimStr(t, 60));
  if (patch.content !== undefined) clean.content = trimStr(patch.content, 50000);
  if (patch.personalNotes !== undefined) clean.personalNotes = trimStr(patch.personalNotes, 10000);
  if (patch.sections !== undefined) clean.sections = patch.sections.slice(0, 25);
  if (patch.nextReviewAt !== undefined) clean.nextReviewAt = trimStr(patch.nextReviewAt, 40);
  if (patch.reviewIntervalDays !== undefined) clean.reviewIntervalDays = Number(patch.reviewIntervalDays) || 1;
  if (patch.analysisStatus !== undefined) clean.analysisStatus = patch.analysisStatus;

  try {
    await updateDoc(doc(db, path), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCourseDoc(uid: string, profileId: string, courseId: string): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.deleteCourse(profileId, courseId);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}/courses/${courseId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------- PRODUCTIONS (AI History per Course) --------
export async function listProductions(
  uid: string,
  profileId: string,
  courseId: string
): Promise<ProductionRecord[]> {
  if (isDemoUid(uid)) return demoStore.listProductions(profileId, courseId);
  const colPath = `users/${uid}/profiles/${profileId}/courses/${courseId}/productions`;
  try {
    const q = query(
      collection(db, colPath),
      where("ownerId", "==", uid),
      where("profileId", "==", profileId),
      where("courseId", "==", courseId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductionRecord, "id">) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveProduction(
  uid: string,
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
): Promise<ProductionRecord> {
  if (isDemoUid(uid)) return demoStore.saveProduction(profileId, courseId, input);
  const id = makeSafeId("prod");
  const path = `users/${uid}/profiles/${profileId}/courses/${courseId}/productions/${id}`;
  const payload = {
    ownerId: uid,
    profileId,
    courseId,
    type: input.type,
    title: trimStr(input.title, 160),
    format: trimStr(input.format, 60),
    scopeLabel: trimStr(input.scopeLabel || "Cours complet", 120),
    sourceMode: input.sourceMode,
    flagged: false,
    flagReason: "",
    data: input.data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id, ...payload };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProductionDoc(
  uid: string,
  profileId: string,
  courseId: string,
  productionId: string,
  patch: Partial<Pick<ProductionRecord, "title" | "flagged" | "flagReason" | "data">>
): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.updateProduction(profileId, courseId, productionId, patch);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}/courses/${courseId}/productions/${productionId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) clean.title = trimStr(patch.title, 160);
  if (patch.flagged !== undefined) clean.flagged = Boolean(patch.flagged);
  if (patch.flagReason !== undefined) clean.flagReason = trimStr(patch.flagReason, 300);
  if (patch.data !== undefined) clean.data = patch.data;
  try {
    await updateDoc(doc(db, path), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProductionDoc(
  uid: string,
  profileId: string,
  courseId: string,
  productionId: string
): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.deleteProduction(profileId, courseId, productionId);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}/courses/${courseId}/productions/${productionId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------- CONVERSATIONS (AI Professor) --------
export async function listConversations(uid: string, profileId: string): Promise<ConversationDoc[]> {
  if (isDemoUid(uid)) return demoStore.listConversations(profileId);
  const colPath = `users/${uid}/profiles/${profileId}/conversations`;
  try {
    const q = query(
      collection(db, colPath),
      where("ownerId", "==", uid),
      where("profileId", "==", profileId),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConversationDoc, "id">) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function createConversation(
  uid: string,
  profileId: string,
  input: { title: string; courseId?: string; chapterLabel?: string; sourceMode: SourceMode; messages?: ChatMessage[] }
): Promise<ConversationDoc> {
  if (isDemoUid(uid)) return demoStore.createConversation(profileId, input);
  const id = makeSafeId("conv");
  const path = `users/${uid}/profiles/${profileId}/conversations/${id}`;
  const payload = {
    ownerId: uid,
    profileId,
    courseId: trimStr(input.courseId, 128),
    title: trimStr(input.title || "Nouvelle discussion", 140),
    chapterLabel: trimStr(input.chapterLabel, 120),
    sourceMode: input.sourceMode,
    messages: (input.messages || []).slice(-60),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id, ...payload };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateConversationDoc(
  uid: string,
  profileId: string,
  convId: string,
  patch: Partial<Pick<ConversationDoc, "title" | "sourceMode" | "courseId" | "chapterLabel" | "messages">>
): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.updateConversation(profileId, convId, patch);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}/conversations/${convId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) clean.title = trimStr(patch.title, 140);
  if (patch.sourceMode !== undefined) clean.sourceMode = patch.sourceMode;
  if (patch.courseId !== undefined) clean.courseId = trimStr(patch.courseId, 128);
  if (patch.chapterLabel !== undefined) clean.chapterLabel = trimStr(patch.chapterLabel, 120);
  if (patch.messages !== undefined) clean.messages = patch.messages.slice(-60);
  try {
    await updateDoc(doc(db, path), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteConversationDoc(uid: string, profileId: string, convId: string): Promise<void> {
  if (isDemoUid(uid)) {
    demoStore.deleteConversation(profileId, convId);
    return;
  }
  const path = `users/${uid}/profiles/${profileId}/conversations/${convId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------- PROGRESS & GAP DETECTION --------
export async function listProgress(uid: string, profileId: string): Promise<ConceptProgress[]> {
  if (isDemoUid(uid)) return demoStore.listProgress(profileId);
  const colPath = `users/${uid}/profiles/${profileId}/progress`;
  try {
    const q = query(
      collection(db, colPath),
      where("ownerId", "==", uid),
      where("profileId", "==", profileId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConceptProgress, "id">) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function recordConceptOutcome(
  uid: string,
  profileId: string,
  existingList: ConceptProgress[],
  input: { concept: string; courseId?: string; subject?: string; isCorrect: boolean }
): Promise<ConceptProgress> {
  if (isDemoUid(uid)) return demoStore.recordConceptOutcome(profileId, input);
  const id = slugifyConcept(input.concept);
  const path = `users/${uid}/profiles/${profileId}/progress/${id}`;
  const prev = existingList.find((p) => p.id === id);

  const attempts = (prev?.attempts || 0) + 1;
  const correctCount = (prev?.correctCount || 0) + (input.isCorrect ? 1 : 0);
  const errorCount = (prev?.errorCount || 0) + (input.isCorrect ? 0 : 1);
  const consecutiveErrors = input.isCorrect ? 0 : (prev?.consecutiveErrors || 0) + 1;

  // Distinguish confirmed weakness (>= 2 errors or 2 consecutive errors) from isolated slip
  let masteryStatus: "mastered" | "learning" | "weak" = "learning";
  const ratio = correctCount / attempts;
  if (consecutiveErrors >= 2 || (errorCount >= 2 && ratio < 0.5)) {
    masteryStatus = "weak";
  } else if (attempts >= 2 && ratio >= 0.75 && consecutiveErrors === 0) {
    masteryStatus = "mastered";
  }

  const daysAhead = masteryStatus === "mastered" ? 5 : masteryStatus === "weak" ? 1 : 2;
  const nextDate = new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 10);

  const data = {
    ownerId: uid,
    profileId,
    courseId: trimStr(input.courseId || prev?.courseId, 128),
    subject: trimStr(input.subject || prev?.subject, 80),
    concept: trimStr(input.concept, 120),
    attempts,
    correctCount,
    errorCount,
    consecutiveErrors,
    masteryStatus,
    nextReviewAt: nextDate,
    updatedAt: serverTimestamp(),
  };

  try {
    if (prev) {
      await updateDoc(doc(db, path), {
        courseId: data.courseId,
        subject: data.subject,
        concept: data.concept,
        attempts: data.attempts,
        correctCount: data.correctCount,
        errorCount: data.errorCount,
        consecutiveErrors: data.consecutiveErrors,
        masteryStatus: data.masteryStatus,
        nextReviewAt: data.nextReviewAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, path), data);
    }
    return { id, ...data };
  } catch (err) {
    handleFirestoreError(err, prev ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
