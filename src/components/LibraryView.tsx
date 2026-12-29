import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  FolderOpen,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import heroWorkspaceImg from "../assets/images/hero_study_workspace_1798485701285.jpg";
import type { CourseDoc, StudioTool, StudyProfile, StudyTag } from "../types";

interface LibraryViewProps {
  profile: StudyProfile;
  courses: CourseDoc[];
  onOpenCourse: (courseId: string, tool?: StudioTool) => void;
  onOpenImport: () => void;
  onToggleFavorite: (course: CourseDoc) => void;
  onUpdateTags: (course: CourseDoc, tags: string[]) => void;
  onDeleteCourse: (courseId: string) => void;
  onSeedSamples: () => Promise<void>;
}

const TAG_FILTERS: Array<StudyTag | "all"> = [
  "all",
  "examen",
  "devoir",
  "important",
  "à revoir",
  "terminé",
];

function CourseCover({ course }: { course: CourseDoc }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (course.coverImage && !imgFailed) {
    return (
      <div className="relative h-36 w-full overflow-hidden bg-[#EAE2D3]">
        <img
          src={course.coverImage}
          alt={course.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#231C15]/32 via-transparent to-transparent pointer-events-none"
          aria-hidden="true"
        />
      </div>
    );
  }

  // Warm botanical fallback when no cover image is attached or loading fails
  return (
    <div
      className="relative h-28 w-full flex items-end p-4 overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, #274D36 0%, #3E6B47 52%, #748B58 100%)",
      }}
      aria-hidden="true"
    >
      <BookOpen className="w-16 h-16 text-white/14 absolute -right-2 -top-2 rotate-12" />
      <span className="text-xs font-medium text-[#EEF5E8] tracking-wide truncate max-w-full">
        {course.subject || "Cours"}
      </span>
    </div>
  );
}

export function LibraryView({
  profile,
  courses,
  onOpenCourse,
  onOpenImport,
  onToggleFavorite,
  onUpdateTags,
  onDeleteCourse,
  onSeedSamples,
}: LibraryViewProps) {
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyDueToday, setOnlyDueToday] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const subjects = useMemo(() => {
    const s = new Set<string>(profile.subjects || []);
    courses.forEach((c) => {
      if (c.subject) s.add(c.subject);
    });
    return Array.from(s);
  }, [profile.subjects, courses]);

  const dueCount = courses.filter(
    (c) => c.nextReviewAt && c.nextReviewAt <= today
  ).length;
  const favCount = courses.filter((c) => c.favorite).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (subjectFilter !== "all" && c.subject !== subjectFilter) return false;
      if (tagFilter !== "all" && !(c.tags || []).includes(tagFilter)) return false;
      if (onlyFavorites && !c.favorite) return false;
      if (onlyDueToday && (!c.nextReviewAt || c.nextReviewAt > today)) return false;
      if (q) {
        const hay = `${c.title} ${c.subject} ${c.chapter || ""} ${c.collectionName || ""} ${c.content} ${(c.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [courses, query, subjectFilter, tagFilter, onlyFavorites, onlyDueToday, today]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSamples();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 animate-soft-reveal">
      {/* Warm sunlit study hero welcoming the student */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DDD3C2] bg-[#2B241C] min-h-[210px] flex items-end">
        <img
          src={heroWorkspaceImg}
          alt="Bureau en bois clair baigné de soleil près d'une fenêtre verdoyante"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center pointer-events-none"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#211A13]/88 via-[#211A13]/68 to-[#211A13]/28"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full px-6 py-7 sm:px-9 sm:py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs text-[#E7DEC9]/90 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{profile.name}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.specialty}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.pedagogicalLevel}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-[34px] font-semibold leading-tight text-[#FFFDF8]">
              Votre bibliothèque d’étude
            </h1>
            <p className="text-sm text-[#EFE8D8]/90 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums pt-0.5">
              <span>{courses.length} {courses.length > 1 ? "cours" : "cours"}</span>
              <span aria-hidden="true">·</span>
              <span>{dueCount} à revoir aujourd’hui</span>
              <span aria-hidden="true">·</span>
              <span>{favCount} {favCount > 1 ? "favoris" : "favori"}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {courses.length === 0 && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="px-4 py-2.5 text-xs font-medium text-[#231C15] bg-[#F6F1E6] hover:bg-[#FFFDF8] rounded-lg transition cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {seeding ? "Chargement…" : "Charger 3 cours d’exemple"}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-b from-[#2A9860] to-[#1E7C4D] hover:from-[#258B57] hover:to-[#186840] rounded-lg shadow-[0_6px_18px_rgba(30,124,77,0.32)] transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Importer un cours</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-[#FFFDF8] border border-[#DDD3C2] rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8A7D6C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un cours, une matière, un chapitre ou un mot-clé…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8F4EC] border border-[#E2D9C9] rounded-lg text-[#231C15] placeholder:text-[#8A7D6C] focus:outline-none focus:border-[#1E7C4D] focus:bg-[#FFFDF8] transition"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filtrer par matière"
            className="px-3 py-2 text-xs font-medium bg-[#F8F4EC] border border-[#E2D9C9] rounded-lg text-[#231C15] focus:outline-none focus:border-[#1E7C4D] cursor-pointer"
          >
            <option value="all">Toutes les matières</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition cursor-pointer whitespace-nowrap ${
              onlyFavorites
                ? "bg-[#FDF6E7] border-[#DFC080] text-[#8F6018]"
                : "bg-[#FFFDF8] border-[#E2D9C9] text-[#635748] hover:border-[#CBBDA6] hover:text-[#231C15]"
            }`}
          >
            <Star
              className="w-3.5 h-3.5"
              fill={onlyFavorites ? "currentColor" : "none"}
            />
            <span>Favoris</span>
          </button>
          <button
            type="button"
            onClick={() => setOnlyDueToday((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition cursor-pointer whitespace-nowrap tabular-nums ${
              onlyDueToday
                ? "bg-[#E8F3EC] border-[#A7CEB4] text-[#185738]"
                : "bg-[#FFFDF8] border-[#E2D9C9] text-[#635748] hover:border-[#CBBDA6] hover:text-[#231C15]"
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>À revoir ({dueCount})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#ECE4D6] text-xs">
          <span className="text-[#8A7D6C] mr-1">Étiquettes :</span>
          {TAG_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTagFilter(t)}
              className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer whitespace-nowrap ${
                tagFilter === t
                  ? "bg-[#1E7C4D] text-white"
                  : "bg-[#F4EFE6] text-[#635748] hover:bg-[#EAE2D3] hover:text-[#231C15]"
              }`}
            >
              {t === "all" ? "Toutes" : t}
            </button>
          ))}
        </div>
      </section>

      {/* Course Grid */}
      {filtered.length === 0 ? (
        <div className="p-12 bg-[#FFFDF8] border border-[#DDD3C2] rounded-2xl text-center space-y-3">
          <FolderOpen className="w-9 h-9 text-[#A79A86] mx-auto" />
          <p className="font-display text-lg font-semibold text-[#231C15]">
            Aucun cours à afficher pour le moment
          </p>
          <p className="text-sm text-[#635748] max-w-md mx-auto">
            Importez un cours (PDF, photo ou texte) ou chargez les 3 cours d’exemple pour commencer à faire grandir votre espace d’étude.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="px-4 py-2 text-xs font-medium text-[#185738] bg-[#E8F3EC] hover:bg-[#DAECDF] rounded-lg transition cursor-pointer"
            >
              {seeding ? "Chargement…" : "Charger 3 cours d’exemple"}
            </button>
            <button
              type="button"
              onClick={onOpenImport}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E7C4D] hover:bg-[#186840] rounded-lg transition cursor-pointer"
            >
              Importer un cours
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((course) => {
            const isDue = Boolean(course.nextReviewAt && course.nextReviewAt <= today);
            return (
              <article
                key={course.id}
                className="group bg-[#FFFDF8] border border-[#DDD3C2] hover:border-[#C2B39B] rounded-xl overflow-hidden flex flex-col justify-between transition-colors shadow-[0_2px_10px_rgba(35,28,21,0.04)]"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenCourse(course.id, "transform")}
                    className="block w-full text-left cursor-pointer"
                  >
                    <CourseCover course={course} />
                  </button>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs text-[#635748] leading-snug">
                        <span>{course.subject}</span>
                        {course.chapter && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{course.chapter}</span>
                          </>
                        )}
                        {isDue && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-medium text-[#1E7C4D]">À revoir</span>
                          </>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(course)}
                        className={`shrink-0 transition cursor-pointer ${
                          course.favorite
                            ? "text-[#B07B27]"
                            : "text-[#C5B9A5] hover:text-[#B07B27]"
                        }`}
                        aria-label={
                          course.favorite ? "Retirer des favoris" : "Ajouter aux favoris"
                        }
                      >
                        <Star
                          className="w-4 h-4"
                          fill={course.favorite ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    <h2 className="font-display text-lg font-semibold leading-snug text-[#231C15]">
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id, "transform")}
                        className="text-left hover:text-[#1E7C4D] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </button>
                    </h2>

                    <p className="text-xs text-[#635748] leading-relaxed line-clamp-2">
                      {course.topics?.join(" · ") || course.content.slice(0, 120)}
                    </p>

                    {((course.tags && course.tags.length > 0) || course.collectionName) && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px]">
                        {(course.tags || []).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() =>
                              onUpdateTags(
                                course,
                                (course.tags || []).filter((x) => x !== t)
                              )
                            }
                            className="text-[#1E7C4D] hover:underline cursor-pointer"
                            title="Retirer l'étiquette"
                          >
                            #{t}
                          </button>
                        ))}
                        {course.collectionName && (
                          <span className="text-[#8A7D6C]">
                            · {course.collectionName}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-[#ECE4D6] bg-[#FAF6EE]/60 text-xs font-medium">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, "transform")}
                      className="text-[#1E7C4D] hover:text-[#145334] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Ouvrir
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, "quiz")}
                      className="text-[#635748] hover:text-[#231C15] cursor-pointer whitespace-nowrap"
                    >
                      Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, "visuals")}
                      className="text-[#635748] hover:text-[#231C15] cursor-pointer whitespace-nowrap"
                    >
                      Cartes
                    </button>
                  </div>

                  {confirmDeleteId === course.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[#635748] hover:text-[#231C15] cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteCourse(course.id);
                        }}
                        className="text-[#A82C2C] font-semibold hover:underline cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(course.id)}
                      className="p-1 text-[#A79A86] hover:text-[#A82C2C] transition-colors cursor-pointer"
                      aria-label="Supprimer ce cours"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
