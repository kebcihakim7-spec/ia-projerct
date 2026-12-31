import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  Folder,
  FolderInput,
  FolderOpen,
  LayoutGrid,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import libraryHeroLight from "../assets/images/library_archive_glass_light_matched_1798658427635.jpg";
import libraryHeroDark from "../assets/images/library_archive_glass_dark_1798657816940.jpg";
import { useTheme } from "../hooks/useTheme";
import { useLanguage } from "../hooks/useLanguage";
import type { CourseDoc, StudioTool, StudyProfile, StudyTag } from "../types";

interface LibraryViewProps {
  profile: StudyProfile;
  courses: CourseDoc[];
  onOpenCourse: (courseId: string, tool?: StudioTool) => void;
  onOpenImport: () => void;
  onToggleFavorite: (course: CourseDoc) => void;
  onUpdateTags: (course: CourseDoc, tags: string[]) => void;
  onUpdateSubject?: (course: CourseDoc, subject: string) => Promise<void>;
  onDeleteCourse: (courseId: string) => void;
  onSeedSamples: () => Promise<void>;
}

const TAG_FILTERS: Array<StudyTag | "all"> = [
  "all",
  "cours",
  "devoir",
  "examen",
  "exercice",
  "important",
  "à revoir",
  "terminé",
];

const TAG_LABELS_EN: Record<StudyTag, string> = {
  cours: "lecture",
  devoir: "homework",
  examen: "exam",
  exercice: "exercise",
  important: "important",
  "à revoir": "to review",
  "terminé": "done",
};

function CourseCover({ course }: { course: CourseDoc }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (course.coverImage && !imgFailed) {
    return (
      <div className="relative h-32 w-full overflow-hidden bg-[#DCE0E0] dark:bg-[#171C21]">
        <img
          src={course.coverImage}
          alt={course.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#101417]/38 via-transparent to-transparent pointer-events-none"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      className="relative h-24 w-full flex items-end p-4 overflow-hidden bg-gradient-to-br from-[#233238] via-[#2C413C] to-[#1D3E31]"
      aria-hidden="true"
    >
      <BookOpen className="w-14 h-14 text-white/14 absolute -right-2 -top-2 rotate-12" />
      <span className="text-xs font-medium text-[#EEF5F2] tracking-wide truncate max-w-full">
        {course.subject || "Général"}
      </span>
    </div>
  );
}

function LiquidSubjectDropdown({
  subjects,
  value,
  courseCounts,
  totalCount,
  onChange,
}: {
  subjects: string[];
  value: string;
  courseCounts: Record<string, number>;
  totalCount: number;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDocDown);
    return () => document.removeEventListener("pointerdown", onDocDown);
  }, [open]);

  const { t } = useLanguage();
  const activeLabel = value === "all" ? t("Toutes les matières", "All subjects") : value;

  return (
    <div ref={ref} className="relative min-w-[200px]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="liquid-glass-btn w-full inline-flex items-center justify-between gap-2.5 px-4 py-2.5 rounded-full text-xs font-medium text-[#161B1A] dark:text-[#E9EEEE] cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Folder className="w-3.5 h-3.5 text-[#145937] dark:text-[#6EE7B7] shrink-0" />
          <span className="truncate">{activeLabel}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#586361] dark:text-[#98A4A8] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Choisir une matière"
          className="animate-dropdown-liquid absolute right-0 left-0 sm:left-auto sm:min-w-[240px] mt-2 p-1.5 rounded-[20px] lg-panel z-40 shadow-[0_18px_44px_rgba(12,16,20,0.18)] dark:shadow-[0_22px_52px_rgba(0,0,0,0.52)]"
        >
          <button
            type="button"
            role="option"
            aria-selected={value === "all"}
            onClick={() => {
              onChange("all");
              setOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
              value === "all"
                ? "bg-[#145937]/12 dark:bg-[#34D399]/18 text-[#145937] dark:text-[#6EE7B7]"
                : "text-[#2E3836] dark:text-[#D5DEE0] hover:bg-black/5 dark:hover:bg-white/8"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {value === "all" ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <span className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t("Toutes les matières", "All subjects")}</span>
            </span>
            <span className="text-[11px] tabular-nums opacity-70">{totalCount}</span>
          </button>

          {subjects.length > 0 && (
            <div className="my-1 border-t border-black/6 dark:border-white/8" />
          )}

          <div className="max-h-60 overflow-y-auto space-y-0.5">
            {subjects.map((s) => {
              const selected = value === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(s);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                    selected
                      ? "bg-[#145937]/12 dark:bg-[#34D399]/18 text-[#145937] dark:text-[#6EE7B7]"
                      : "text-[#2E3836] dark:text-[#D5DEE0] hover:bg-black/5 dark:hover:bg-white/8"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    {selected ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{s}</span>
                  </span>
                  <span className="text-[11px] tabular-nums opacity-70">
                    {courseCounts[s] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function MoveFolderPopover({
  course,
  subjects,
  onMove,
}: {
  course: CourseDoc;
  subjects: string[];
  onMove: (subject: string) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [customSubject, setCustomSubject] = useState("");
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDocDown);
    return () => document.removeEventListener("pointerdown", onDocDown);
  }, [open]);

  const apply = async (next: string) => {
    const clean = next.trim();
    if (!clean) return;
    await onMove(clean);
    setCustomSubject("");
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Classer dans un dossier"
        aria-label="Classer ce cours dans un dossier"
        className="p-1 text-[#707A78] dark:text-[#98A4A8] hover:text-[#145937] dark:hover:text-[#6EE7B7] transition-colors cursor-pointer"
      >
        <FolderInput className="w-4 h-4" />
      </button>

      {open && (
        <div className="animate-dropdown-liquid absolute right-0 bottom-8 w-56 p-2 rounded-2xl lg-panel z-40 shadow-[0_18px_40px_rgba(12,16,20,0.22)] space-y-1.5">
          <p className="px-2 text-[10px] font-medium uppercase tracking-wide text-[#5B6563] dark:text-[#98A4A8]">
            {t("Dossier / Matière", "Folder / Subject")}
          </p>
          <div className="max-h-36 overflow-y-auto space-y-0.5">
            {subjects.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => apply(s)}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                  course.subject === s
                    ? "bg-[#145937]/12 dark:bg-[#34D399]/18 text-[#145937] dark:text-[#6EE7B7] font-medium"
                    : "text-[#2E3836] dark:text-[#DCE2E4] hover:bg-black/5 dark:hover:bg-white/8"
                }`}
              >
                <span className="truncate">{s}</span>
                {course.subject === s && <Check className="w-3 h-3 shrink-0" />}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 pt-1 border-t border-black/8 dark:border-white/10">
            <input
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  apply(customSubject);
                }
              }}
              placeholder={t("Nouveau dossier…", "New folder…")}
              className="lg-input flex-1 min-w-0 px-2 py-1 text-[11px] rounded-lg"
            />
            <button
              type="button"
              onClick={() => apply(customSubject)}
              className="px-2 py-1 rounded-lg bg-[#145937] text-white text-[11px] font-medium cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        </div>
      )}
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
  onUpdateSubject,
  onDeleteCourse,
  onSeedSamples,
}: LibraryViewProps) {
  const { isDark } = useTheme();
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyDueToday, setOnlyDueToday] = useState(false);
  const [viewMode, setViewMode] = useState<"all" | "folders">("all");
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      const id = requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [searchOpen]);

  const today = new Date().toISOString().slice(0, 10);

  const subjects = useMemo(() => {
    const s = new Set<string>(profile.subjects || []);
    courses.forEach((c) => {
      if (c.subject) s.add(c.subject);
    });
    return Array.from(s);
  }, [profile.subjects, courses]);

  const courseCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of courses) {
      const key = c.subject || "Général";
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [courses]);

  const folders = useMemo(() => {
    const grouped = new Map<string, CourseDoc[]>();
    for (const s of subjects) grouped.set(s, []);
    for (const c of courses) {
      const key = c.subject || "Général";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(c);
    }
    return Array.from(grouped.entries()).map(([name, items]) => ({
      name,
      items,
      dueCount: items.filter((i) => i.nextReviewAt && i.nextReviewAt <= today).length,
    }));
  }, [subjects, courses, today]);

  const dueCount = courses.filter((c) => c.nextReviewAt && c.nextReviewAt <= today).length;
  const favCount = courses.filter((c) => c.favorite).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (subjectFilter !== "all" && (c.subject || "Général") !== subjectFilter) return false;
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

  const showFolderGrid =
    viewMode === "folders" && subjectFilter === "all" && !query.trim() && tagFilter === "all" && !onlyFavorites && !onlyDueToday;

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 animate-soft-reveal">
      {/* New glass-archive editorial hero banner */}
      <section className="relative overflow-hidden rounded-[32px] border border-[#0F1C26]/10 dark:border-white/12 bg-[#EEF2F1] dark:bg-[#0B0F12] shadow-[0_18px_46px_rgba(15,28,38,0.10)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.48)] min-h-[205px] flex items-end">
        <img
          src={libraryHeroLight}
          alt="Étagères de livres en verre et prisme sur béton architectural clair"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[76%_center] pointer-events-none"
        />
        {isDark && (
          <img
            key="library-hero-dark-glow"
            src={libraryHeroDark}
            alt="Étagères de livres en verre illuminées et prisme nocturne"
            referrerPolicy="no-referrer"
            className="animate-dark-ignite absolute inset-0 h-full w-full object-cover object-[76%_center] pointer-events-none"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#EEF2F1]/84 via-[#F3F6F5]/30 to-transparent dark:from-[#0B0F12]/86 dark:via-[#0B0F12]/36 dark:to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full px-6 py-7 sm:px-9 sm:py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs text-[#4F5B58] dark:text-[#A9B5B8] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-[#145937] dark:text-[#6EE7B7]">{profile.name}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.specialty}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.pedagogicalLevel}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-[34px] font-semibold leading-tight text-[#161B1A] dark:text-[#F4F7F6]">
              {t("Votre bibliothèque d’étude", "Your study library")}
            </h1>
            <p className="text-sm text-[#495351] dark:text-[#C5CFD2] flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums pt-0.5">
              <span>
                {courses.length} {t("cours", courses.length === 1 ? "course" : "courses")}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {folders.length}{" "}
                {t(`dossier${folders.length > 1 ? "s" : ""}`, folders.length === 1 ? "folder" : "folders")}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {dueCount} {t("à revoir", "to review")}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {favCount}{" "}
                {t(`favori${favCount > 1 ? "s" : ""}`, favCount === 1 ? "favorite" : "favorites")}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {courses.length === 0 && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="liquid-glass-btn px-4 py-2.5 text-xs font-medium text-[#161B1A] dark:text-[#EDF0F1] rounded-full transition cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {seeding
                  ? t("Chargement…", "Loading…")
                  : t("Charger 3 cours d’exemple", "Load 3 sample courses")}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenImport}
              className="lg-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{t("Importer un cours", "Import course")}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search & Liquid Glass Filter Toolbar */}
      <section className="lg-subcard relative z-20 rounded-[24px] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen || query.trim().length > 0}
            aria-label={t("Rechercher un cours", "Search courses")}
            title={t("Rechercher un cours", "Search courses")}
            className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
              searchOpen || query.trim().length > 0
                ? "bg-[#145937]/14 dark:bg-[#34D399]/20 border border-[#145937]/35 dark:border-[#34D399]/40 text-[#145937] dark:text-[#6EE7B7]"
                : "liquid-glass-btn text-[#46514F] dark:text-[#C5CFD2] hover:text-[#161B1A] dark:hover:text-white"
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <LiquidSubjectDropdown
            subjects={subjects}
            value={subjectFilter}
            courseCounts={courseCounts}
            totalCount={courses.length}
            onChange={(next) => {
              setSubjectFilter(next);
              if (next !== "all") setViewMode("all");
            }}
          />

          <div className="inline-flex items-center p-1 rounded-full bg-black/5 dark:bg-white/8 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("all")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                viewMode === "all"
                  ? "bg-white dark:bg-white/15 text-[#161B1A] dark:text-white shadow-xs"
                  : "text-[#54605D] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t("Cours", "Courses")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("folders");
                setSubjectFilter("all");
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                viewMode === "folders"
                  ? "bg-white dark:bg-white/15 text-[#161B1A] dark:text-white shadow-xs"
                  : "text-[#54605D] dark:text-[#A4B0B3] hover:text-[#161B1A] dark:hover:text-white"
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              <span>{t("Dossiers", "Folders")}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border transition cursor-pointer whitespace-nowrap ${
              onlyFavorites
                ? "bg-[#FDF6E7] dark:bg-[#F59E0B]/20 border-[#DFC080] dark:border-[#F59E0B]/40 text-[#8F6018] dark:text-[#FCD34D]"
                : "liquid-glass-btn text-[#46514F] dark:text-[#C5CFD2]"
            }`}
          >
            <Star className="w-3.5 h-3.5" fill={onlyFavorites ? "currentColor" : "none"} />
            <span>{t("Favoris", "Favorites")}</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyDueToday((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border transition cursor-pointer whitespace-nowrap tabular-nums ${
              onlyDueToday
                ? "bg-[#145937]/12 dark:bg-[#34D399]/18 border-[#145937]/30 dark:border-[#34D399]/35 text-[#145937] dark:text-[#6EE7B7]"
                : "liquid-glass-btn text-[#46514F] dark:text-[#C5CFD2]"
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>{t(`À revoir (${dueCount})`, `Due (${dueCount})`)}</span>
          </button>
        </div>

        {(searchOpen || query.trim().length > 0) && (
          <div className="animate-dropdown-liquid relative">
            <Search className="w-4 h-4 text-[#616C69] dark:text-[#98A4A8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  setSearchOpen(false);
                }
              }}
              placeholder={t(
                "Rechercher un cours, une matière, un chapitre…",
                "Search a course, subject, or chapter…"
              )}
              className="lg-input w-full pl-10 pr-10 py-2.5 text-sm rounded-full text-[#161B1A] dark:text-[#EDF0F1]"
            />
            <button
              type="button"
              onClick={() => {
                if (query) {
                  setQuery("");
                  searchInputRef.current?.focus();
                } else {
                  setSearchOpen(false);
                }
              }}
              aria-label={query ? t("Effacer la recherche", "Clear search") : t("Fermer la recherche", "Close search")}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-[#616C69] dark:text-[#98A4A8] hover:bg-black/6 dark:hover:bg-white/10 hover:text-[#161B1A] dark:hover:text-white transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/6 dark:border-white/8 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#5F6967] dark:text-[#98A4A8] mr-1">
              {t("Étiquettes :", "Tags:")}
            </span>
            {TAG_FILTERS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tag)}
                className={`px-2.5 py-1 rounded-full font-medium transition cursor-pointer whitespace-nowrap ${
                  tagFilter === tag
                    ? "bg-[#145937] text-white"
                    : "bg-black/5 dark:bg-white/8 text-[#4D5856] dark:text-[#B5C0C3] hover:bg-black/10 dark:hover:bg-white/14"
                }`}
              >
                {tag === "all" ? t("Toutes", "All") : t(tag, TAG_LABELS_EN[tag])}
              </button>
            ))}
          </div>

          {subjectFilter !== "all" && (
            <button
              type="button"
              onClick={() => {
                setSubjectFilter("all");
                setViewMode("folders");
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#145937] dark:text-[#6EE7B7] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t("Tous les dossiers", "All folders")}</span>
            </button>
          )}
        </div>
      </section>

      {/* Folders view OR Course Grid */}
      {showFolderGrid ? (
        folders.length === 0 ? (
          <div className="p-12 lg-panel rounded-[28px] text-center space-y-3">
            <FolderOpen className="w-9 h-9 text-[#8E9896] mx-auto" />
            <p className="font-display text-lg font-semibold text-[#161B1A] dark:text-[#EDF0F1]">
              {t("Aucun dossier créé pour le moment", "No folders yet")}
            </p>
            <p className="text-sm text-[#54605D] dark:text-[#A4B0B3] max-w-md mx-auto">
              {t(
                "Importez un cours ou ajoutez des matières dans votre profil pour organiser automatiquement vos cours par dossier.",
                "Import a course or add subjects in your profile to automatically organize courses into folders."
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-soft-reveal">
            {folders.map((folder) => (
              <button
                key={folder.name}
                type="button"
                onClick={() => {
                  setSubjectFilter(folder.name);
                  setViewMode("all");
                }}
                className="group lg-panel rounded-[24px] p-5 text-left flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-2xl bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/15 flex items-center justify-center text-[#145937] dark:text-[#6EE7B7] group-hover:scale-105 transition-transform">
                    <Folder className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[#4D5856] dark:text-[#C5CFD2]">
                    {folder.items.length}{" "}
                    {t("cours", folder.items.length === 1 ? "course" : "courses")}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-base font-semibold text-[#161B1A] dark:text-[#F1F4F4] truncate">
                    {folder.name}
                  </h2>
                  {folder.items.length > 0 ? (
                    <p className="text-[11px] text-[#5B6663] dark:text-[#9CA8AB] line-clamp-2 leading-relaxed">
                      {folder.items.slice(0, 2).map((i) => i.title).join(" · ")}
                    </p>
                  ) : (
                    <p className="text-[11px] italic text-[#7B8683] dark:text-[#7E8B8E]">
                      {t("Dossier vide", "Empty folder")}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] pt-2 border-t border-black/6 dark:border-white/8">
                  <span className="text-[#145937] dark:text-[#6EE7B7] font-medium">
                    {t("Ouvrir le dossier", "Open folder")}
                  </span>
                  {folder.dueCount > 0 && (
                    <span className="text-[#8F6018] dark:text-[#FCD34D] tabular-nums">
                      {folder.dueCount} {t("à revoir", "due")}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="p-12 lg-panel rounded-[28px] text-center space-y-3">
          <FolderOpen className="w-9 h-9 text-[#8E9896] mx-auto" />
          <p className="font-display text-lg font-semibold text-[#161B1A] dark:text-[#EDF0F1]">
            {t("Aucun cours à afficher pour le moment", "No courses to display yet")}
          </p>
          <p className="text-sm text-[#54605D] dark:text-[#A4B0B3] max-w-md mx-auto">
            {t(
              "Importez un cours (PDF, photo ou texte) ou chargez les 3 cours d’exemple pour commencer à remplir votre bibliothèque.",
              "Import a course (PDF, photo, or text) or load the 3 sample courses to fill your library."
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="liquid-glass-btn px-4 py-2 text-xs font-medium text-[#145937] dark:text-[#6EE7B7] rounded-full transition cursor-pointer"
            >
              {seeding
                ? t("Chargement…", "Loading…")
                : t("Charger 3 cours d’exemple", "Load 3 sample courses")}
            </button>
            <button
              type="button"
              onClick={onOpenImport}
              className="lg-btn-primary px-4 py-2 text-xs font-semibold rounded-full transition cursor-pointer"
            >
              {t("Importer un cours", "Import course")}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-soft-reveal">
          {filtered.map((course) => {
            const isDue = Boolean(course.nextReviewAt && course.nextReviewAt <= today);
            return (
              <article
                key={course.id}
                className="group lg-panel rounded-[24px] overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5"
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
                      <p className="text-xs text-[#54605D] dark:text-[#A4B0B3] leading-snug inline-flex flex-wrap items-center gap-x-1.5">
                        <span className="inline-flex items-center gap-1">
                          <Folder className="w-3 h-3 text-[#145937] dark:text-[#6EE7B7]" />
                          {course.subject || "Général"}
                        </span>
                        {course.chapter && <span>· {course.chapter}</span>}
                        {isDue && (
                          <span className="font-medium text-[#145937] dark:text-[#6EE7B7]">
                            · À revoir
                          </span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(course)}
                        className={`shrink-0 transition cursor-pointer ${
                          course.favorite
                            ? "text-[#D99A26]"
                            : "text-[#B6BFBE] dark:text-[#5F6C70] hover:text-[#D99A26]"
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

                    <h2 className="font-display text-lg font-semibold leading-snug text-[#161B1A] dark:text-[#F1F4F4]">
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id, "transform")}
                        className="text-left hover:text-[#145937] dark:hover:text-[#6EE7B7] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </button>
                    </h2>

                    <p className="text-xs text-[#54605D] dark:text-[#A4B0B3] leading-relaxed line-clamp-2">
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
                            className="text-[#145937] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                            title="Retirer l'étiquette"
                          >
                            #{t}
                          </button>
                        ))}
                        {course.collectionName && (
                          <span className="text-[#697471] dark:text-[#98A4A8]">
                            · {course.collectionName}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-black/6 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] text-xs font-medium">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, "transform")}
                      className="text-[#145937] dark:text-[#6EE7B7] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {t("Ouvrir", "Open")}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, "quiz")}
                      className="text-[#4B5654] dark:text-[#B5C0C3] hover:text-[#161B1A] dark:hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      {t("Quiz", "Quiz")}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id, "visuals")}
                      className="text-[#4B5654] dark:text-[#B5C0C3] hover:text-[#161B1A] dark:hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      {t("Cartes", "Cards")}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {onUpdateSubject && (
                      <MoveFolderPopover
                        course={course}
                        subjects={subjects}
                        onMove={(subj) => onUpdateSubject(course, subj)}
                      />
                    )}
                    {confirmDeleteId === course.id ? (
                      <div className="flex items-center gap-2 pl-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[#4B5654] dark:text-[#B5C0C3] cursor-pointer"
                        >
                          Non
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDeleteCourse(course.id);
                          }}
                          className="text-[#A82C2C] dark:text-[#F3A1A1] font-semibold hover:underline cursor-pointer"
                        >
                          Oui
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(course.id)}
                        className="p-1 text-[#8A9492] hover:text-[#A82C2C] dark:hover:text-[#F3A1A1] transition-colors cursor-pointer"
                        aria-label="Supprimer ce cours"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
