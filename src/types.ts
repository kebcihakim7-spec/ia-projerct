export type NavSection =
  | "library"
  | "studio"
  | "professor"
  | "lab3d"
  | "videos"
  | "solver"
  | "progress"
  | "profile";

export type StudioTool = "transform" | "quiz" | "exercises" | "visuals" | "history" | "notes";

export type SourceMode = "course_plus_general" | "course_only";

export type StudyTag =
  | "cours"
  | "devoir"
  | "examen"
  | "exercice"
  | "important"
  | "à revoir"
  | "terminé";

export interface StudyProfile {
  id: string;
  ownerId: string;
  name: string;
  studyLevel: string;
  specialty: string;
  institution?: string;
  language: string;
  pedagogicalLevel: "Débutant" | "Intermédiaire" | "Avancé";
  learningStyle: "Visuel" | "Pratique" | "Théorique" | "Mixte";
  depth: "Rapide" | "Normal" | "Approfondi";
  helpLevel: "Indices progressifs" | "Solution détaillée";
  rhythm: "Séances courtes" | "Révision régulière" | "Approfondissement";
  goals?: string;
  archived: boolean;
  isDefault: boolean;
  subjects: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseSection {
  title: string;
  summary: string;
  keyTerms: string[];
  formulas: string[];
  content: string;
}

export interface CourseDoc {
  id: string;
  ownerId: string;
  profileId: string;
  title: string;
  subject: string;
  chapter?: string;
  collectionName?: string;
  level?: string;
  language?: string;
  durationMin?: number;
  analysisStatus: "en attente" | "en cours" | "terminé" | "erreur";
  favorite: boolean;
  tags: string[];
  topics: string[];
  content: string;
  personalNotes?: string;
  sections: CourseSection[];
  coverImage?: string;
  preset3D?: "neural" | "dna" | "orbital";
  nextReviewAt?: string;
  reviewIntervalDays?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ProductionType =
  | "summary"
  | "sheet"
  | "quiz"
  | "exercises"
  | "visuals"
  | "scene3d"
  | "video_script"
  | "video_search"
  | "correction"
  | "mindmap"
  | "image_analysis";

export interface ProductionRecord {
  id: string;
  ownerId: string;
  profileId: string;
  courseId: string;
  type: ProductionType;
  title: string;
  format?: string;
  scopeLabel?: string;
  sourceMode: SourceMode;
  flagged: boolean;
  flagReason?: string;
  data: Record<string, unknown>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransformResult {
  heading: string;
  formatLabel: string;
  overview: string;
  sections: Array<{ title: string; points: string[] }>;
  highlights: Array<{ label: string; value: string; note: string }>;
  courseBasedNotes: string;
  generalComplements: string[];
}

export interface QuizQuestion {
  id: string;
  kind?: "qcm" | "true_false" | "short_answer" | "ordering" | string;
  question: string;
  options: string[];
  correctIndex: number;
  expectedAnswer?: string;
  explanation: string;
  concept: string;
  sourceRef?: string;
}

export interface ExerciseItem {
  id: string;
  title: string;
  type: string;
  difficulty: string;
  concept?: string;
  prompt: string;
  hint: string;
  guidedHint?: string;
  solutionSteps: string[];
  finalAnswer: string;
}

export interface SolveResult {
  problemSummary: string;
  helpModeUsed?: string;
  attemptFeedback: string;
  steps: Array<{ title: string; detail: string; formula: string }>;
  finalAnswer: string;
  commonMistakes: string[];
  uncertainties?: string[];
  analogousExercise?: { prompt: string; shortHint: string };
  usedGeneralKnowledge?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  fromCourse?: string;
  generalComplement?: string;
  citedSection?: string;
  isOutsideSpecialty?: boolean;
  checkQuestion?: string;
  suggestedFollowUps?: string[];
  flagged?: boolean;
  timestamp: string;
}

export interface ConversationDoc {
  id: string;
  ownerId: string;
  profileId: string;
  courseId?: string;
  title: string;
  chapterLabel?: string;
  sourceMode: SourceMode;
  messages: ChatMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConceptProgress {
  id: string;
  ownerId: string;
  profileId: string;
  courseId?: string;
  subject?: string;
  concept: string;
  attempts: number;
  correctCount: number;
  errorCount: number;
  consecutiveErrors: number;
  masteryStatus: "mastered" | "learning" | "weak";
  nextReviewAt?: string;
  updatedAt?: unknown;
}

export interface MindMapBranch {
  id: string;
  label: string;
  note: string;
  children: Array<{ id: string; label: string; note: string }>;
}

export interface MindMapData {
  rootLabel: string;
  branches: MindMapBranch[];
}

export interface ImageAnalysisData {
  title: string;
  overview: string;
  elements: Array<{ name: string; role: string }>;
  keyInsight: string;
  uncertainties: string[];
}

export interface FlashcardItem {
  id: string;
  category: string;
  front: string;
  back: string;
  example: string;
}

export interface ConceptNode {
  id: string;
  label: string;
  summary: string;
  x: number;
  y: number;
  role: string;
}

export interface ConceptEdge {
  from: string;
  to: string;
  label: string;
}

export interface VisualsData {
  flashcards: FlashcardItem[];
  conceptMap: {
    nodes: ConceptNode[];
    edges: ConceptEdge[];
  };
}

export interface Scene3DNode {
  id: string;
  label: string;
  group: string;
  description: string;
  formula: string;
  shape: string;
  color: string;
  position: [number, number, number];
  scale: number;
}

export interface Scene3DLink {
  from: string;
  to: string;
  label: string;
  color: string;
}

export interface Scene3DData {
  title: string;
  subtitle: string;
  archetype: "network" | "helix" | "orbital" | "architecture";
  nodes: Scene3DNode[];
  links: Scene3DLink[];
  legend: Array<{ label: string; color: string }>;
}

export interface VideoSearchResult {
  query: string;
  summary: string;
  citations: Array<{ url: string; title?: string }>;
}

export interface VideoScene {
  id: string;
  title: string;
  kicker: string;
  narration: string;
  visualType: string;
  highlightText: string;
  bullets: string[];
  accentColor: string;
  durationSec: number;
}

export interface VideoScriptData {
  title: string;
  subtitle: string;
  totalDurationSec: number;
  scenes: VideoScene[];
  postQuiz?: Array<{ question: string; answer: string }>;
}

export interface ExamPlanData {
  title: string;
  strategySummary: string;
  steps: Array<{
    phase: string;
    focus: string;
    actions: string[];
    recommendedTool: string;
  }>;
}
