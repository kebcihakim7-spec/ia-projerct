import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";
const MODEL = "gemini-helium";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

interface ProfileContext {
  name?: string;
  studyLevel?: string;
  specialty?: string;
  language?: string;
  pedagogicalLevel?: string;
  learningStyle?: string;
  depth?: string;
  goals?: string;
}

function formatProfileInstruction(profile?: ProfileContext, sourceMode?: string): string {
  const lang = profile?.language || "Français";
  const parts = [
    `Langue de réponse obligatoire : ${lang}.`,
    profile?.studyLevel ? `Niveau d'études : ${profile.studyLevel}.` : "",
    profile?.specialty ? `Spécialité / filière : ${profile.specialty}.` : "",
    profile?.pedagogicalLevel ? `Niveau pédagogique souhaité : ${profile.pedagogicalLevel}.` : "",
    profile?.learningStyle ? `Style d'apprentissage préféré : ${profile.learningStyle}.` : "",
    profile?.depth ? `Profondeur : ${profile.depth}.` : "",
    profile?.goals ? `Objectif de l'étudiant : ${profile.goals}.` : "",
    sourceMode === "course_only"
      ? "RÈGLE STRICTE : Réponds uniquement à partir du contenu du cours fourni. Si une information n'est pas dans le cours, signale-le honnêtement sans inventer."
      : "Distingue clairement ce qui provient directement du cours fourni de ce qui constitue un complément de connaissances générales.",
  ].filter(Boolean);
  return parts.join(" ");
}

function extractApiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; code?: number; message?: string };
  const raw = e?.message || "Erreur lors de la requête vers le service IA.";
  const status = typeof e?.status === "number" ? e.status : typeof e?.code === "number" ? e.code : 500;
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || status === 403) {
    return { status: 403, message: "Clé API invalide ou manquante. Vérifiez Settings > Secrets." };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return { status: 429, message: "Quota temporairement atteint. Réessayez dans quelques instants." };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: raw };
}

function parseJsonSafe<T>(text: string | undefined, fallbackMsg: string): T {
  const cleaned = (text || "").trim();
  if (!cleaned) throw new Error(fallbackMsg);
  const fenced = cleaned.match(/```json\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : cleaned;
  return JSON.parse(candidate) as T;
}

const app = express();
app.use(express.json({ limit: "20mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// 1. Intelligent Document Analysis & Extraction (OCR + outline + formulas + definitions)
app.post("/api/courses/extract", async (req, res) => {
  try {
    const { text, fileBase64, fileMimeType, fileName, profile } = req.body ?? {};
    const blocks: Array<{ type: string; text?: string; mime_type?: string; data?: string }> = [];

    if (fileBase64 && fileMimeType) {
      if (fileMimeType === "application/pdf") {
        blocks.push({ type: "document", mime_type: fileMimeType, data: fileBase64 });
      } else if (fileMimeType.startsWith("image/")) {
        blocks.push({ type: "image", mime_type: fileMimeType, data: fileBase64 });
      }
    }

    blocks.push({
      type: "text",
      text: `Analyse ce document de cours${fileName ? ` (${fileName})` : ""}${text ? ` :\n\n${String(text).slice(0, 26000)}` : ""}.
Extrais :
- un titre clair, la matière, la langue détectée, le niveau estimé et la durée de lecture en minutes,
- 3 à 8 mots-clés/notions (topics),
- le plan découpé en sections/chapitres (maximum 10) avec pour chaque section : title, summary, keyTerms, formulas, content,
- le texte propre et structuré complet (content),
- une liste d'avertissements (uncertainties) si des passages sont flous, manuscrits ou illisibles.`,
    });

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: blocks as Parameters<typeof ai.interactions.create>[0]["input"],
      system_instruction: `Tu es un analyseur documentaire pédagogique expert. ${formatProfileInstruction(profile)} Ne fabrique jamais d'informations absentes du document.`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            subject: { type: "string" },
            language: { type: "string" },
            level: { type: "string" },
            durationMin: { type: "number" },
            topics: { type: "array", items: { type: "string" } },
            content: { type: "string" },
            sections: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  summary: { type: "string" },
                  keyTerms: { type: "array", items: { type: "string" } },
                  formulas: { type: "array", items: { type: "string" } },
                  content: { type: "string" },
                },
                required: ["title", "summary", "keyTerms", "formulas", "content"],
              },
            },
            uncertainties: { type: "array", items: { type: "string" } },
          },
          required: ["title", "subject", "language", "level", "durationMin", "topics", "content", "sections", "uncertainties"],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, "Extraction impossible."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 2. Unified Transformation Generator (All summaries, sheets, rewrite, translate, glossary)
app.post("/api/courses/transform", async (req, res) => {
  try {
    const {
      title,
      subject,
      content,
      format = "summary_standard",
      targetLanguage = "Français",
      scopeLabel = "Cours complet",
      profile,
      sourceMode = "course_plus_general",
    } = req.body ?? {};

    if (!content || typeof content !== "string") {
      res.status(400).json({ error: "Le contenu source est requis." });
      return;
    }

    const formatDescriptions: Record<string, string> = {
      summary_short: "Résumé très court (5 à 7 puces percutantes maximum avec les idées essentielles).",
      summary_standard: "Résumé standard structuré couvrant l'organisation logique et les points majeurs.",
      summary_detailed: "Résumé détaillé approfondi expliquant les mécanismes et relations entre notions.",
      summary_simplified: "Résumé vulgarisé dans un langage très simple avec une analogie mémorable du quotidien.",
      summary_exam: "Résumé orienté examen : définitions exactes, formules, pièges fréquents et points probables.",
      sheet_definitions: "Fiche de définitions, vocabulaire clé et glossaire précis.",
      sheet_formulas: "Fiche de formules avec la signification de chaque variable, les unités et un exemple d'application.",
      sheet_timeline: "Fiche de repères chronologiques, étapes séquentielles ou dates clés.",
      sheet_methods: "Fiche de méthodes et procédures de résolution étape par étape.",
      sheet_comparison: "Fiche de comparaison entre les notions proches (ressemblances, différences, quand utiliser quoi).",
      sheet_mistakes: "Fiche des erreurs fréquentes, confusions classiques et pièges à éviter.",
      rewrite_clear: "Réécriture claire et fluide du passage sans jamais modifier le sens scientifique ou pédagogique.",
      translate: `Traduction fidèle et naturelle en ${targetLanguage}, en conservant les termes techniques clés.`,
    };

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"} (${subject || "Général"})
Portée : ${scopeLabel}
Format demandé : ${formatDescriptions[format] || formatDescriptions.summary_standard}

Contenu source :
${content.slice(0, 24000)}

Produis une sortie structurée, directement révisable et imprimable.`,
      system_instruction: `Tu es un générateur pédagogique rigoureux. ${formatProfileInstruction(profile, sourceMode)} Sépare ce qui vient du cours (courseBasedNotes) de ce qui est complément extérieur (generalComplements).`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            heading: { type: "string" },
            formatLabel: { type: "string" },
            overview: { type: "string" },
            sections: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  points: { type: "array", items: { type: "string" } },
                },
                required: ["title", "points"],
              },
            },
            highlights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  value: { type: "string" },
                  note: { type: "string" },
                },
                required: ["label", "value", "note"],
              },
            },
            courseBasedNotes: { type: "string" },
            generalComplements: { type: "array", items: { type: "string" } },
          },
          required: ["heading", "formatLabel", "overview", "sections", "highlights", "courseBasedNotes", "generalComplements"],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, "Génération impossible."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 3. Multi-format Quiz Generator (QCM, True/False, Short Answer, Open, Ordering, Matching, Mixed)
app.post("/api/courses/quiz", async (req, res) => {
  try {
    const {
      title,
      content,
      difficulty = "Intermédiaire",
      count = 5,
      questionFormat = "mixed",
      weakConcepts = [],
      profile,
      sourceMode = "course_plus_general",
    } = req.body ?? {};
    const safeCount = Math.min(Math.max(Number(count) || 5, 3), 12);

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"}
Difficulté : ${difficulty}
Nombre de questions : ${safeCount}
Format : ${questionFormat} (types possibles pour chaque question : "qcm", "true_false", "short_answer", "ordering").
${Array.isArray(weakConcepts) && weakConcepts.length > 0 ? `Notions faibles à cibler en priorité : ${weakConcepts.join(", ")}.` : ""}

Contenu :
${String(content || "").slice(0, 22000)}

Pour "qcm" : 4 options, correctIndex 0..3.
Pour "true_false" : options ["Vrai", "Faux"], correctIndex 0 ou 1.
Pour "short_answer" : options [], expectedAnswer contenant la réponse courte exacte attendue.
Pour "ordering" : options contient 4 étapes DANS L'ORDRE CORRECT (le client les mélangera), expectedAnswer résume l'ordre logique.`,
      system_instruction: `Tu es un évaluateur pédagogique exigeant. ${formatProfileInstruction(profile, sourceMode)} Chaque question doit inclure une explication claire et la notion évaluée (concept).`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  kind: { type: "string" },
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correctIndex: { type: "integer" },
                  expectedAnswer: { type: "string" },
                  explanation: { type: "string" },
                  concept: { type: "string" },
                  sourceRef: { type: "string" },
                },
                required: ["id", "kind", "question", "options", "correctIndex", "expectedAnswer", "explanation", "concept", "sourceRef"],
              },
            },
          },
          required: ["questions"],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, "Quiz vide."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 4. AI Grader for Short Answer / Open Quiz Questions
app.post("/api/courses/grade-answer", async (req, res) => {
  try {
    const { question, expectedAnswer, studentAnswer, profile } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Question : ${question}\nRéponse attendue : ${expectedAnswer}\nRéponse de l'étudiant : ${studentAnswer}\n\nÉvalue avec bienveillance et rigueur si la réponse est correcte ou partiellement correcte.`,
      system_instruction: formatProfileInstruction(profile),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            isCorrect: { type: "boolean" },
            scorePercent: { type: "number" },
            feedback: { type: "string" },
          },
          required: ["isCorrect", "scorePercent", "feedback"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Évaluation impossible."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 5. Personalized Exercises Generator
app.post("/api/courses/exercises", async (req, res) => {
  try {
    const { title, content, difficulty = "Intermédiaire", focus = "", profile, sourceMode = "course_plus_general" } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"}\nDifficulté : ${difficulty}\nObjectif / notion ciblée : ${focus || "Maîtrise globale"}\n\n${String(content || "").slice(0, 22000)}\n\nCrée 4 exercices variés (application directe, raisonnement, cas pratique, question type examen) avec indice léger, indice guidé, corrigé étape par étape et réponse finale.`,
      system_instruction: formatProfileInstruction(profile, sourceMode),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            exercises: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  title: { type: "string" },
                  type: { type: "string" },
                  difficulty: { type: "string" },
                  concept: { type: "string" },
                  prompt: { type: "string" },
                  hint: { type: "string" },
                  guidedHint: { type: "string" },
                  solutionSteps: { type: "array", items: { type: "string" } },
                  finalAnswer: { type: "string" },
                },
                required: ["id", "title", "type", "difficulty", "concept", "prompt", "hint", "guidedHint", "solutionSteps", "finalAnswer"],
              },
            },
          },
          required: ["exercises"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Exercices vides."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 6. Intelligent 5-Mode Exercise Solver (photo/PDF/text + uncertainty + analogous exercise)
app.post("/api/courses/solve", async (req, res) => {
  try {
    const {
      question,
      studentAttempt,
      courseContext,
      helpMode = "complete",
      imageBase64,
      imageMimeType,
      profile,
      sourceMode = "course_plus_general",
    } = req.body ?? {};
    const blocks: Array<{ type: string; text?: string; mime_type?: string; data?: string }> = [];

    if (imageBase64 && imageMimeType) {
      if (imageMimeType === "application/pdf") {
        blocks.push({ type: "document", mime_type: imageMimeType, data: imageBase64 });
      } else {
        blocks.push({ type: "image", mime_type: imageMimeType, data: imageBase64 });
      }
    }

    const modeMap: Record<string, string> = {
      hint_light: "Mode 'Indice léger' : donne uniquement une piste de démarrage sans révéler le calcul ni la réponse finale.",
      hint_guided: "Mode 'Indice guidé' : identifie les données et propose la prochaine étape concrète, sans tout résoudre.",
      partial: "Mode 'Correction partielle' : localise précisément l'erreur dans la tentative et explique-la sans forcément dévoiler la solution complète.",
      complete: "Mode 'Correction complète' : détaille toute la résolution étape par étape, unités incluses.",
      verify: "Mode 'Vérification finale' : contrôle le résultat final, les unités, les signes et la cohérence physique/logique.",
    };

    blocks.push({
      type: "text",
      text: `${modeMap[helpMode] || modeMap.complete}
Énoncé : ${question || "(Voir image/PDF joint)"}
${studentAttempt ? `Tentative de l'étudiant : ${studentAttempt}` : ""}
${courseContext ? `Contexte du cours actif :\n${String(courseContext).slice(0, 8000)}` : ""}

Si un élément manuscrit ou un schéma est flou, ajoute-le dans uncertainties. Propose aussi un court exercice analogue pour vérifier la compréhension.`,
    });

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: blocks as Parameters<typeof ai.interactions.create>[0]["input"],
      system_instruction: `Tu es un tuteur et correcteur rigoureux. ${formatProfileInstruction(profile, sourceMode)} Vérifie toujours les unités, signes et hypothèses.`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            problemSummary: { type: "string" },
            helpModeUsed: { type: "string" },
            attemptFeedback: { type: "string" },
            steps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  detail: { type: "string" },
                  formula: { type: "string" },
                },
                required: ["title", "detail", "formula"],
              },
            },
            finalAnswer: { type: "string" },
            commonMistakes: { type: "array", items: { type: "string" } },
            uncertainties: { type: "array", items: { type: "string" } },
            analogousExercise: {
              type: "object",
              properties: {
                prompt: { type: "string" },
                shortHint: { type: "string" },
              },
              required: ["prompt", "shortHint"],
            },
            usedGeneralKnowledge: { type: "boolean" },
          },
          required: [
            "problemSummary",
            "helpModeUsed",
            "attemptFeedback",
            "steps",
            "finalAnswer",
            "commonMistakes",
            "uncertainties",
            "analogousExercise",
            "usedGeneralKnowledge",
          ],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, "Correction impossible."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 7. Contextual AI Professor Chat (separates "Selon ton cours" vs "Pour aller plus loin")
app.post("/api/professor/chat", async (req, res) => {
  try {
    const {
      message,
      history = [],
      courseTitle,
      courseContent,
      chapterLabel,
      profile,
      sourceMode = "course_plus_general",
    } = req.body ?? {};

    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "Le message est requis." });
      return;
    }

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .map((m: { role: string; text: string }) => `${m.role === "user" ? "Étudiant" : "Professeur"} : ${String(m.text || "").slice(0, 600)}`)
          .join("\n")
      : "";

    const prompt = `Contexte du cours actif : ${courseTitle || "Aucun cours sélectionné"}${chapterLabel ? ` (section : ${chapterLabel})` : ""}
${courseContent ? `Extrait du cours :\n${String(courseContent).slice(0, 14000)}` : "Aucun texte de cours fourni."}

Historique récent :
${recentHistory || "(Début de conversation)"}

Nouvelle question de l'étudiant :
${message}`;

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction: `Tu es le Professeur IA personnel de l'étudiant. ${formatProfileInstruction(profile, sourceMode)}
Structure toujours ta réponse honnêtement en deux champs distincts :
- "fromCourse" : explication fondée directement sur le cours fourni (ou chaîne vide si la question n'est pas couverte dans le cours),
- "generalComplement" : complément, analogie, exemple ou réponse hors cours si sourceMode != course_only (ou indique que le mode strict est actif),
- "citedSection" : chapitre/section du cours utilisée (ou "Connaissances générales"),
- "isOutsideSpecialty" : true si la question sort clairement de la spécialité du profil actif,
- "checkQuestion" : une petite question optionnelle pour vérifier que l'étudiant a bien compris,
- "suggestedFollowUps" : 2 à 3 suggestions courtes de questions suivantes.`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            fromCourse: { type: "string" },
            generalComplement: { type: "string" },
            citedSection: { type: "string" },
            isOutsideSpecialty: { type: "boolean" },
            checkQuestion: { type: "string" },
            suggestedFollowUps: { type: "array", items: { type: "string" } },
          },
          required: ["fromCourse", "generalComplement", "citedSection", "isOutsideSpecialty", "checkQuestion", "suggestedFollowUps"],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, "Réponse vide."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 8. Hierarchical Editable Mind Map Generator
app.post("/api/courses/mindmap", async (req, res) => {
  try {
    const { title, content, profile } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"}\n\n${String(content || "").slice(0, 20000)}\n\nCrée une carte mentale hiérarchisée (1 racine -> 3 à 5 branches principales -> 2 à 3 sous-notions par branche).`,
      system_instruction: formatProfileInstruction(profile),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            rootLabel: { type: "string" },
            branches: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  label: { type: "string" },
                  note: { type: "string" },
                  children: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        label: { type: "string" },
                        note: { type: "string" },
                      },
                      required: ["id", "label", "note"],
                    },
                  },
                },
                required: ["id", "label", "note", "children"],
              },
            },
          },
          required: ["rootLabel", "branches"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Carte mentale vide."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 9. Image / Diagram / Chart Analysis
app.post("/api/courses/image-analyze", async (req, res) => {
  try {
    const { imageBase64, imageMimeType, question, profile } = req.body ?? {};
    if (!imageBase64 || !imageMimeType) {
      res.status(400).json({ error: "Veuillez joindre une image de schéma, graphique ou tableau." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: [
        { type: "image", mime_type: imageMimeType, data: imageBase64 },
        {
          type: "text",
          text: `Analyse cette image pédagogique (schéma, graphique, tableau ou figure).${question ? ` Question précise : ${question}` : ""}\nIdentifie les éléments visibles, leurs relations, les légendes lues et explique simplement ce que cela représente.`,
        },
      ],
      system_instruction: `${formatProfileInstruction(profile)} Signale honnêtement toute légende illisible.`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            overview: { type: "string" },
            elements: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  role: { type: "string" },
                },
                required: ["name", "role"],
              },
            },
            keyInsight: { type: "string" },
            uncertainties: { type: "array", items: { type: "string" } },
          },
          required: ["title", "overview", "elements", "keyInsight", "uncertainties"],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, "Analyse d'image impossible."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 10. Flashcards & Concept Map
app.post("/api/courses/visuals", async (req, res) => {
  try {
    const { title, content, profile } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"}\n\n${String(content || "").slice(0, 20000)}\n\nGénère 8 flashcards de mémorisation active ET une carte conceptuelle visuelle de 6 à 8 nœuds reliés logiquement. Coordonnées x (12..88) et y (15..85) espacées sans chevauchement.`,
      system_instruction: formatProfileInstruction(profile),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            flashcards: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  category: { type: "string" },
                  front: { type: "string" },
                  back: { type: "string" },
                  example: { type: "string" },
                },
                required: ["id", "category", "front", "back", "example"],
              },
            },
            conceptMap: {
              type: "object",
              properties: {
                nodes: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      label: { type: "string" },
                      summary: { type: "string" },
                      x: { type: "number" },
                      y: { type: "number" },
                      role: { type: "string" },
                    },
                    required: ["id", "label", "summary", "x", "y", "role"],
                  },
                },
                edges: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      from: { type: "string" },
                      to: { type: "string" },
                      label: { type: "string" },
                    },
                    required: ["from", "to", "label"],
                  },
                },
              },
              required: ["nodes", "edges"],
            },
          },
          required: ["flashcards", "conceptMap"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Cartes visuelles vides."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 11. Interactive 3D Blueprint
app.post("/api/courses/scene3d", async (req, res) => {
  try {
    const { title, subject, content, profile } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"} (${subject || "Général"})\n\n${String(content || "").slice(0, 18000)}\n\nConçois une visualisation 3D pédagogique SIMPLIFIÉE (6 à 10 éléments, positions x/z dans [-3.5, 3.5] et y dans [0.9, 4.2]) avec leurs relations.`,
      system_instruction: `${formatProfileInstruction(profile)} Précise que la représentation est pédagogique et simplifiée. Couleurs sobres : #1D4ED8, #0284C7, #334155, #B45309, #047857, #9A7B2C.`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            subtitle: { type: "string" },
            archetype: { type: "string" },
            nodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  label: { type: "string" },
                  group: { type: "string" },
                  description: { type: "string" },
                  formula: { type: "string" },
                  shape: { type: "string" },
                  color: { type: "string" },
                  position: { type: "array", items: { type: "number" } },
                  scale: { type: "number" },
                },
                required: ["id", "label", "group", "description", "formula", "shape", "color", "position", "scale"],
              },
            },
            links: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  from: { type: "string" },
                  to: { type: "string" },
                  label: { type: "string" },
                  color: { type: "string" },
                },
                required: ["from", "to", "label", "color"],
              },
            },
            legend: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  color: { type: "string" },
                },
                required: ["label", "color"],
              },
            },
          },
          required: ["title", "subtitle", "archetype", "nodes", "links", "legend"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Scène 3D impossible."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 12. Real Video Discovery (Google Search grounding)
app.post("/api/courses/videos", async (req, res) => {
  try {
    const { title, subject, query, profile } = req.body ?? {};
    const searchTopic = query || `${title || ""} ${subject || ""}`.trim();
    if (!searchTopic) {
      res.status(400).json({ error: "Précisez un sujet de recherche vidéo." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Recherche des vidéos YouTube pédagogiques réelles pour comprendre : "${searchTopic}". Langue souhaitée : ${profile?.language || "Français"}. Présente 4 à 6 vidéos avec titre exact, chaîne, niveau et intérêt pédagogique.`,
      tools: [{ type: "google_search" }],
      store: false,
    });

    const citations: Array<{ url: string; title?: string }> = [];
    const seen = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === "model_output") {
        for (const block of step.content ?? []) {
          if (block.type === "text") {
            for (const ann of block.annotations ?? []) {
              if (ann.type === "url_citation" && ann.url && !seen.has(ann.url)) {
                seen.add(ann.url);
                citations.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }
    res.json({ query: searchTopic, summary: interaction.output_text || "", citations });
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 13. Animated Explainer Video Script + End Quiz
app.post("/api/courses/video-script", async (req, res) => {
  try {
    const { title, subject, content, style = "Pédagogique", durationTarget = "courte", profile } = req.body ?? {};
    const sceneCount = durationTarget === "tres_courte" ? 4 : durationTarget === "approfondie" ? 7 : 5;

    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Cours : ${title || "Sans titre"} (${subject || "Général"})\nStyle : ${style}\nNombre de scènes : ${sceneCount}\n\n${String(content || "").slice(0, 18000)}\n\nCrée un storyboard vidéo explicatif de ${sceneCount} scènes + 2 questions rapides de vérification après visionnage.`,
      system_instruction: formatProfileInstruction(profile),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            subtitle: { type: "string" },
            totalDurationSec: { type: "number" },
            scenes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  title: { type: "string" },
                  kicker: { type: "string" },
                  narration: { type: "string" },
                  visualType: { type: "string" },
                  highlightText: { type: "string" },
                  bullets: { type: "array", items: { type: "string" } },
                  accentColor: { type: "string" },
                  durationSec: { type: "number" },
                },
                required: ["id", "title", "kicker", "narration", "visualType", "highlightText", "bullets", "accentColor", "durationSec"],
              },
            },
            postQuiz: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  answer: { type: "string" },
                },
                required: ["question", "answer"],
              },
            },
          },
          required: ["title", "subtitle", "totalDurationSec", "scenes", "postQuiz"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Script vidéo vide."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// 14. Exam Prep Plan Wizard (§18.3)
app.post("/api/exam-prep/plan", async (req, res) => {
  try {
    const { subject, examDate, courseTitles = [], weakConcepts = [], profile } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Matière : ${subject}\nDate d'examen : ${examDate || "Dans 7 jours"}\nCours disponibles : ${courseTitles.join(", ")}\nNotions faibles détectées : ${weakConcepts.join(", ") || "Aucune encore enregistrée"}\n\nCrée un plan de révision concret et réaliste en 4 étapes/jours prioritaires avec objectifs précis et recommandations d'outils (résumé, quiz ciblé, exercices, examen blanc).`,
      system_instruction: formatProfileInstruction(profile),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            strategySummary: { type: "string" },
            steps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  phase: { type: "string" },
                  focus: { type: "string" },
                  actions: { type: "array", items: { type: "string" } },
                  recommendedTool: { type: "string" },
                },
                required: ["phase", "focus", "actions", "recommendedTool"],
              },
            },
          },
          required: ["title", "strategySummary", "steps"],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, "Plan impossible à générer."));
  } catch (err) {
    const info = extractApiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) res.sendFile(indexFile);
      else res.status(404).send("Build introuvable.");
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ÉtudeLab server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
