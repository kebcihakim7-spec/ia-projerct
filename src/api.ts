import type {
  CourseSection,
  ExamPlanData,
  ExerciseItem,
  ImageAnalysisData,
  MindMapData,
  QuizQuestion,
  Scene3DData,
  SolveResult,
  SourceMode,
  StudyProfile,
  TransformResult,
  VideoScriptData,
  VideoSearchResult,
  VisualsData,
} from "./types";

function compactProfile(profile?: StudyProfile) {
  if (!profile) return undefined;
  return {
    name: profile.name,
    studyLevel: profile.studyLevel,
    specialty: profile.specialty,
    language: profile.language,
    pedagogicalLevel: profile.pedagogicalLevel,
    learningStyle: profile.learningStyle,
    depth: profile.depth,
    goals: profile.goals,
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Erreur serveur (${res.status})`);
  }
  return data as T;
}

export async function extractCourse(payload: {
  text?: string;
  fileBase64?: string;
  fileMimeType?: string;
  fileName?: string;
  profile?: StudyProfile;
}): Promise<{
  title: string;
  subject: string;
  language: string;
  level: string;
  durationMin: number;
  topics: string[];
  content: string;
  sections: CourseSection[];
  uncertainties: string[];
}> {
  return postJson("/api/courses/extract", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function transformCourse(payload: {
  title: string;
  subject: string;
  content: string;
  format: string;
  targetLanguage?: string;
  scopeLabel?: string;
  sourceMode: SourceMode;
  profile?: StudyProfile;
}): Promise<TransformResult> {
  return postJson("/api/courses/transform", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateQuiz(payload: {
  title: string;
  content: string;
  difficulty: string;
  count: number;
  questionFormat?: string;
  weakConcepts?: string[];
  sourceMode: SourceMode;
  profile?: StudyProfile;
}): Promise<{ questions: QuizQuestion[] }> {
  return postJson("/api/courses/quiz", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function gradeOpenAnswer(payload: {
  question: string;
  expectedAnswer: string;
  studentAnswer: string;
  profile?: StudyProfile;
}): Promise<{ isCorrect: boolean; scorePercent: number; feedback: string }> {
  return postJson("/api/courses/grade-answer", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateExercises(payload: {
  title: string;
  content: string;
  difficulty: string;
  focus: string;
  sourceMode: SourceMode;
  profile?: StudyProfile;
}): Promise<{ exercises: ExerciseItem[] }> {
  return postJson("/api/courses/exercises", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function solveExercise(payload: {
  question?: string;
  studentAttempt?: string;
  courseContext?: string;
  helpMode: string;
  imageBase64?: string;
  imageMimeType?: string;
  sourceMode: SourceMode;
  profile?: StudyProfile;
}): Promise<SolveResult> {
  return postJson("/api/courses/solve", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function askProfessor(payload: {
  message: string;
  history: Array<{ role: string; text: string }>;
  courseTitle?: string;
  courseContent?: string;
  chapterLabel?: string;
  sourceMode: SourceMode;
  profile?: StudyProfile;
}): Promise<{
  fromCourse: string;
  generalComplement: string;
  citedSection: string;
  isOutsideSpecialty: boolean;
  checkQuestion: string;
  suggestedFollowUps: string[];
}> {
  return postJson("/api/professor/chat", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateMindMap(payload: {
  title: string;
  content: string;
  profile?: StudyProfile;
}): Promise<MindMapData> {
  return postJson("/api/courses/mindmap", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function analyzeImageDiagram(payload: {
  imageBase64: string;
  imageMimeType: string;
  question?: string;
  profile?: StudyProfile;
}): Promise<ImageAnalysisData> {
  return postJson("/api/courses/image-analyze", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateVisuals(payload: {
  title: string;
  content: string;
  profile?: StudyProfile;
}): Promise<VisualsData> {
  return postJson("/api/courses/visuals", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateScene3D(payload: {
  title: string;
  subject: string;
  content: string;
  profile?: StudyProfile;
}): Promise<Scene3DData> {
  return postJson("/api/courses/scene3d", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function searchCourseVideos(payload: {
  title: string;
  subject: string;
  query?: string;
  profile?: StudyProfile;
}): Promise<VideoSearchResult> {
  return postJson("/api/courses/videos", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateVideoScript(payload: {
  title: string;
  subject: string;
  content: string;
  style: string;
  durationTarget?: string;
  profile?: StudyProfile;
}): Promise<VideoScriptData> {
  return postJson("/api/courses/video-script", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export async function generateExamPlan(payload: {
  subject: string;
  examDate: string;
  courseTitles: string[];
  weakConcepts: string[];
  profile?: StudyProfile;
}): Promise<ExamPlanData> {
  return postJson("/api/exam-prep/plan", {
    ...payload,
    profile: compactProfile(payload.profile),
  });
}

export function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      const base64 = idx >= 0 ? result.slice(idx + 1) : result;
      resolve({ base64, mimeType: file.type || "application/octet-stream" });
    };
    reader.onerror = () => reject(new Error("Impossible de lire le fichier."));
    reader.readAsDataURL(file);
  });
}
