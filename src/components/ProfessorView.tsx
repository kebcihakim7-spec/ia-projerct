import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Flag,
  Loader2,
  MessageSquarePlus,
  Mic,
  MicOff,
  Pencil,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { askProfessor } from "../api";
import {
  createConversation,
  deleteConversationDoc,
  makeSafeId,
  updateConversationDoc,
} from "../services/firestoreService";
import type {
  ChatMessage,
  ConversationDoc,
  CourseDoc,
  SourceMode,
  StudyProfile,
} from "../types";

interface ProfessorViewProps {
  uid: string;
  profile: StudyProfile;
  courses: CourseDoc[];
  conversations: ConversationDoc[];
  activeCourseId?: string;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
  onConversationsChange: (next: ConversationDoc[]) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function ProfessorView({
  uid,
  profile,
  courses,
  conversations,
  activeCourseId,
  initialPrompt,
  onConsumeInitialPrompt,
  onConversationsChange,
}: ProfessorViewProps) {
  const [selectedConvId, setSelectedConvId] = useState<string>("");
  const [courseId, setCourseId] = useState<string>(activeCourseId || "");
  const [chapterLabel, setChapterLabel] = useState<string>("");
  const [sourceMode, setSourceMode] = useState<SourceMode>("course_plus_general");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeConv = conversations.find((c) => c.id === selectedConvId) || null;
  const activeCourse = courses.find((c) => c.id === courseId) || null;

  useEffect(() => {
    if (activeCourseId && courses.some((c) => c.id === activeCourseId)) {
      setCourseId(activeCourseId);
    }
  }, [activeCourseId, courses]);

  useEffect(() => {
    if (selectedConvId && !conversations.some((c) => c.id === selectedConvId)) {
      setSelectedConvId(conversations[0]?.id || "");
    } else if (!selectedConvId && conversations.length > 0 && !initialPrompt) {
      setSelectedConvId(conversations[0].id);
    }
  }, [conversations, selectedConvId, initialPrompt]);

  useEffect(() => {
    if (activeConv) {
      setCourseId(activeConv.courseId || "");
      setChapterLabel(activeConv.chapterLabel || "");
      setSourceMode(activeConv.sourceMode || "course_plus_general");
    }
  }, [activeConv?.id]);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      setSelectedConvId("");
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages.length, sending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function startNewConversation() {
    setSelectedConvId("");
    setError(null);
    setChapterLabel("");
  }

  function getSelectedCourseContent(): string {
    if (!activeCourse) return "";
    if (chapterLabel && activeCourse.sections?.length) {
      const sec = activeCourse.sections.find((s) => s.title === chapterLabel);
      if (sec) return `${sec.title}\n${sec.summary}\n${sec.content}`;
    }
    return activeCourse.content;
  }

  async function handleSend(textOverride?: string) {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || sending) return;
    setError(null);
    setSending(true);
    setInput("");

    const userMsg: ChatMessage = {
      id: makeSafeId("msg"),
      role: "user",
      text: prompt,
      timestamp: new Date().toISOString(),
    };

    try {
      let conv = activeConv;
      const baseHistory = conv ? conv.messages : [];
      const withUser = [...baseHistory, userMsg];

      if (!conv) {
        const title = prompt.length > 52 ? `${prompt.slice(0, 52)}…` : prompt;
        conv = await createConversation(uid, profile.id, {
          title,
          courseId: courseId || "",
          chapterLabel: chapterLabel || "",
          sourceMode,
          messages: withUser,
        });
        onConversationsChange([conv, ...conversations]);
        setSelectedConvId(conv.id);
      } else {
        await updateConversationDoc(uid, profile.id, conv.id, {
          courseId: courseId || "",
          chapterLabel: chapterLabel || "",
          sourceMode,
          messages: withUser,
        });
        onConversationsChange(
          conversations.map((c) =>
            c.id === conv!.id ? { ...c, courseId, chapterLabel, sourceMode, messages: withUser } : c
          )
        );
      }

      const reply = await askProfessor({
        message: prompt,
        history: baseHistory.slice(-10).map((m) => ({
          role: m.role,
          text: m.role === "assistant" ? `${m.fromCourse || ""}\n${m.generalComplement || m.text}` : m.text,
        })),
        courseTitle: activeCourse?.title,
        courseContent: getSelectedCourseContent(),
        chapterLabel: chapterLabel || undefined,
        sourceMode,
        profile,
      });

      const assistantMsg: ChatMessage = {
        id: makeSafeId("msg"),
        role: "assistant",
        text: [reply.fromCourse, reply.generalComplement].filter(Boolean).join("\n\n") || "Réponse générée.",
        fromCourse: reply.fromCourse,
        generalComplement: reply.generalComplement,
        citedSection: reply.citedSection,
        isOutsideSpecialty: reply.isOutsideSpecialty,
        checkQuestion: reply.checkQuestion,
        suggestedFollowUps: reply.suggestedFollowUps || [],
        flagged: false,
        timestamp: new Date().toISOString(),
      };

      const finalMessages = [...withUser, assistantMsg];
      await updateConversationDoc(uid, profile.id, conv.id, {
        messages: finalMessages,
      });
      onConversationsChange([
        { ...conv, courseId, chapterLabel, sourceMode, messages: finalMessages },
        ...conversations.filter((c) => c.id !== conv!.id),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de contacter le professeur IA.");
    } finally {
      setSending(false);
    }
  }

  async function handleToggleFlag(msgId: string) {
    if (!activeConv) return;
    const nextMessages = activeConv.messages.map((m) =>
      m.id === msgId ? { ...m, flagged: !m.flagged } : m
    );
    await updateConversationDoc(uid, profile.id, activeConv.id, { messages: nextMessages });
    onConversationsChange(
      conversations.map((c) => (c.id === activeConv.id ? { ...c, messages: nextMessages } : c))
    );
  }

  async function handleRename(convId: string) {
    const title = renameText.trim();
    if (!title) {
      setRenamingId(null);
      return;
    }
    await updateConversationDoc(uid, profile.id, convId, { title });
    onConversationsChange(conversations.map((c) => (c.id === convId ? { ...c, title } : c)));
    setRenamingId(null);
  }

  async function handleDelete(convId: string) {
    await deleteConversationDoc(uid, profile.id, convId);
    const next = conversations.filter((c) => c.id !== convId);
    onConversationsChange(next);
    if (selectedConvId === convId) {
      setSelectedConvId(next[0]?.id || "");
    }
  }

  function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setError("La dictée vocale n'est pas prise en charge par ce navigateur.");
      return;
    }
    const rec = new SR();
    rec.lang = profile.language?.toLowerCase().includes("ang") ? "en-US" : "fr-FR";
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  function toggleSpeak(msg: ChatMessage) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("La lecture vocale n'est pas disponible sur ce navigateur.");
      return;
    }
    if (speakingMsgId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const spoken = [msg.fromCourse, msg.generalComplement, msg.checkQuestion]
      .filter(Boolean)
      .join(". ") || msg.text;
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = profile.language?.toLowerCase().includes("ang") ? "en-US" : "fr-FR";
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utter);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[620px]">
      {/* Sidebar conversations */}
      <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Discussions du profil</h2>
          <button
            type="button"
            onClick={startNewConversation}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Nouvelle
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Profil actif : <span className="font-medium text-slate-700">{profile.name}</span> ({profile.specialty})
        </p>

        <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[480px] pr-1">
          {conversations.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aucune conversation enregistrée pour ce profil.
            </p>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv.id === selectedConvId;
              return (
                <div
                  key={conv.id}
                  className={`rounded-lg border px-3 py-2 text-xs transition ${
                    isSelected
                      ? "border-blue-600 bg-blue-50 text-blue-950"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  {renamingId === conv.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleRename(conv.id)}
                        className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleRename(conv.id)}
                        className="px-2 py-1 bg-blue-700 text-white rounded text-xs"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedConvId(conv.id)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="font-medium truncate">{conv.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {conv.messages.length} msg ·{" "}
                          {conv.sourceMode === "course_only" ? "Cours strict" : "Cours + compléments"}
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          title="Renommer"
                          onClick={() => {
                            setRenamingId(conv.id);
                            setRenameText(conv.title);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Supprimer"
                          onClick={() => handleDelete(conv.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main chat pane */}
      <section className="lg:col-span-9 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
        {/* Context bar */}
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <BookOpen className="w-4 h-4 text-blue-700" />
            <span>Cours de référence :</span>
            <select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setChapterLabel("");
              }}
              className="border border-slate-300 bg-white rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">Discussion libre (sans cours précis)</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.subject})
                </option>
              ))}
            </select>
          </div>

          {activeCourse?.sections && activeCourse.sections.length > 0 && (
            <select
              value={chapterLabel}
              onChange={(e) => setChapterLabel(e.target.value)}
              className="border border-slate-300 bg-white rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">Tout le cours</option>
              {activeCourse.sections.map((s) => (
                <option key={s.title} value={s.title}>
                  Chapitre : {s.title}
                </option>
              ))}
            </select>
          )}

          <div className="ml-auto flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSourceMode("course_plus_general")}
              className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap ${
                sourceMode === "course_plus_general"
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Cours + compléments
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("course_only")}
              className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap ${
                sourceMode === "course_only"
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Strictement mon cours
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[460px]">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="py-10 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-blue-700 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Professeur IA contextualisé
                </h3>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  Les réponses séparent clairement ce qui provient de ton cours et les compléments
                  extérieurs, en s'adaptant à ton niveau ({profile.pedagogicalLevel}) et ta
                  spécialité ({profile.specialty}).
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "Explique-moi la notion principale avec une analogie simple",
                  "Compare les deux concepts les plus importants de ce cours",
                  "Donne-moi un mini-exercice pour vérifier si j'ai compris",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setInput(suggestion)}
                    className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] bg-blue-700 text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm whitespace-pre-wrap">
                      {msg.text}
                    </div>
                  </div>
                );
              }
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[90%] space-y-2.5 w-full">
                    {msg.isOutsideSpecialty && (
                      <div className="flex items-center gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 rounded-lg">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Sujet détecté comme extérieur à ta spécialité déclarée ({profile.specialty}).
                          Réponse apportée à partir de connaissances générales.
                        </span>
                      </div>
                    )}

                    {/* Selon ton cours */}
                    {(msg.fromCourse || (!msg.generalComplement && msg.text)) && (
                      <div className="bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-900">
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            Selon ton cours
                          </span>
                          {msg.citedSection && (
                            <span className="font-normal text-blue-700">
                              Section : {msg.citedSection}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                          {msg.fromCourse || msg.text}
                        </p>
                      </div>
                    )}

                    {/* Pour aller plus loin */}
                    {msg.generalComplement && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                          <Compass className="w-3.5 h-3.5" />
                          Pour aller plus loin (connaissances générales)
                        </div>
                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {msg.generalComplement}
                        </p>
                      </div>
                    )}

                    {/* Check question */}
                    {msg.checkQuestion && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-2.5 text-xs text-emerald-950">
                        <span className="font-semibold">Vérification rapide : </span>
                        {msg.checkQuestion}
                      </div>
                    )}

                    {/* Action row */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg)}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 px-2 py-1 rounded hover:bg-slate-100"
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" /> Arrêter
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" /> Écouter
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFlag(msg.id)}
                        className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded ${
                          msg.flagged
                            ? "bg-red-50 text-red-700 font-medium"
                            : "text-slate-500 hover:text-red-700 hover:bg-red-50"
                        }`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                        {msg.flagged ? "Signalé" : "Signaler une erreur"}
                      </button>
                      {msg.suggestedFollowUps?.slice(0, 3).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleSend(q)}
                          className="text-xs px-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              Le professeur IA rédige sa réponse…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Composer */}
        <div className="border-t border-slate-200 p-3 bg-white flex items-end gap-2">
          <button
            type="button"
            onClick={toggleVoiceInput}
            title={listening ? "Arrêter la dictée" : "Dicter ma question"}
            className={`p-2.5 rounded-lg border shrink-0 ${
              listening
                ? "border-red-500 bg-red-50 text-red-700"
                : "border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={2}
            placeholder="Pose une question sur ton cours, demande un exemple ou un mini-exercice…"
            className="flex-1 resize-none border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Envoyer
          </button>
        </div>

        <div className="px-4 py-1.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
          Rappel : l'IA ne remplace pas ton enseignant ni les sources officielles. Vérifie toujours les formules et définitions critiques.
        </div>
      </section>
    </div>
  );
}
