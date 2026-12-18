import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import rawVocabulary from "./data/vocabulary.json";
import { Icon, type IconName } from "./components/Icon";
import { MemoryTipCard, MethodsSheet, type MemoryHook, type TechniqueId } from "./components/MemoryTip";
import { ReviewSession } from "./components/ReviewSession";

type Example = { en: string; fa: string };
type WordEntry = {
  id: string;
  lesson: number;
  order: number;
  word: string;
  meaning: string;
  pos: string;
  senses: string[];
  memory: MemoryHook;
  examples: Example[];
};
type View = "learn" | "lessons" | "practice" | "saved";
type PracticeMode = "meaning" | "listening" | "typing" | "flashcard";
type PracticeScope = "lesson" | "all";
type Progress = {
  learned: string[];
  bookmarks: string[];
  lastLesson: number;
  lastWordId: string;
  review: Record<string, { b: number; d: number }>;
};
const vocabulary = rawVocabulary as WordEntry[];
const lessonNumbers = Array.from({ length: 42 }, (_, index) => index + 1);
const progressStorageKey = "vazhe-rah-504-progress";
const reviewIntervals = [0, 1, 2, 4, 7, 15, 30];

function startOfDay(timestamp: number) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function addDays(timestamp: number, days: number) {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
}
const speechRateStorageKey = "vazhe-rah-504-speech-rate";
const speechRateOptions = [
  { value: 0.6, label: "خیلی آهسته" },
  { value: 0.8, label: "آهسته" },
  { value: 1, label: "عادی" },
  { value: 1.2, label: "سریع" },
];
const defaultSpeechRate = 0.8;

function readSpeechRate() {
  try {
    const stored = Number(window.localStorage.getItem(speechRateStorageKey));
    return speechRateOptions.some((option) => option.value === stored) ? stored : defaultSpeechRate;
  } catch {
    return defaultSpeechRate;
  }
}

const navItems: { id: View; label: string; icon: IconName }[] = [
  { id: "learn", label: "یادگیری", icon: "book" },
  { id: "lessons", label: "درس‌ها", icon: "grid" },
  { id: "practice", label: "تمرین", icon: "brain" },
  { id: "saved", label: "نشان‌شده‌ها", icon: "bookmark" },
];

function toFaNumber(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function makeOptions(target: WordEntry, pool: WordEntry[]) {
  const usedIds = new Set([target.id]);
  let candidates = pool.filter(
    (word) => word.id !== target.id && word.meaning !== target.meaning,
  );

  if (candidates.length < 3) {
    candidates = [...candidates, ...vocabulary].filter((word) => {
      if (usedIds.has(word.id) || word.id === target.id || word.meaning === target.meaning) {
        return false;
      }
      usedIds.add(word.id);
      return true;
    });
  }

  return shuffle([target, ...shuffle(candidates).slice(0, 3)]).map((word) => word.id);
}

function emptyProgress(): Progress {
  return { learned: [], bookmarks: [], review: {}, lastLesson: 1, lastWordId: vocabulary[0].id };
}

function readProgress(): Progress {
  const wordIds = new Set(vocabulary.map((word) => word.id));
  try {
    const raw = window.localStorage.getItem(progressStorageKey);
    if (!raw) return emptyProgress();

    const parsed = JSON.parse(raw) as Partial<Progress>;
    const lastWordId = parsed.lastWordId && wordIds.has(parsed.lastWordId) ? parsed.lastWordId : vocabulary[0].id;
    const lastWord = vocabulary.find((word) => word.id === lastWordId) ?? vocabulary[0];
    const review: Progress["review"] = {};
    if (parsed.review && typeof parsed.review === "object") {
      for (const [id, entry] of Object.entries(parsed.review)) {
        if (wordIds.has(id) && entry && Number.isFinite(entry.b) && Number.isFinite(entry.d)) {
          review[id] = { b: Math.min(Math.max(0, Math.floor(entry.b)), reviewIntervals.length - 1), d: entry.d };
        }
      }
    }
    return {
      learned: Array.isArray(parsed.learned) ? parsed.learned.filter((id) => wordIds.has(id)) : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.filter((id) => wordIds.has(id)) : [],
      lastLesson: lastWord.lesson,
      lastWordId: lastWord.id,
      review,
    };
  } catch {
    return emptyProgress();
  }
}

function translatePartOfSpeech(pos: string) {
  const labels: Record<string, string> = {
    adjective: "صفت",
    adverb: "قید",
    noun: "اسم",
    preposition: "حرف اضافه",
    verb: "فعل",
  };
  return pos
    .split(" / ")
    .map((part) => labels[part] ?? part)
    .join(" · ");
}

function highlightWord(sentence: string, word: string) {
  const safeWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = sentence.split(new RegExp(`(${safeWord})`, "ig"));
  return parts.map((part, index) =>
    part.toLowerCase() === word.toLowerCase() ? (
      <strong className="sentence-highlight" key={`${part}-${index}`}>
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

function Header({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  searchOpen,
  onSearchOpen,
  searchResults,
  onSelectWord,
  onOpenMethods,
}: {
  activeView: View;
  onNavigate: (view: View) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchOpen: boolean;
  onSearchOpen: (open: boolean) => void;
  searchResults: WordEntry[];
  onSelectWord: (word: WordEntry) => void;
  onOpenMethods: () => void;
}) {
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) onSearchOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [onSearchOpen, searchOpen]);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
      ) return;
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <header className="topbar">
      <div className="header-inner">
        <a
          className="brand"
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            onNavigate("learn");
          }}
          aria-label="واژه‌راه، صفحه یادگیری"
        >
          <span className="brand-mark" dir="ltr">504</span>
          <span className="brand-copy">
            <strong>واژه‌راه</strong>
            <small>VOCABULARY STUDIO</small>
          </span>
        </a>

        <nav className="desktop-nav" aria-label="ناوبری اصلی">
          {navItems.map((item) => (
            <button
              className={`nav-button ${activeView === item.id ? "active" : ""}`}
              key={item.id}
              onClick={() => onNavigate(item.id)}
              aria-current={activeView === item.id ? "page" : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <div className="search-wrap" ref={searchRef}>
            <Icon name="search" size={17} />
            <input
              ref={searchInputRef}
              type="search"
              role="combobox"
              aria-label="جست‌وجوی واژه یا ترجمه"
              aria-expanded={searchOpen && searchQuery.trim().length > 0}
              aria-controls="search-results"
              placeholder="جست‌وجوی واژه..."
              value={searchQuery}
              onFocus={() => onSearchOpen(true)}
              onChange={(event) => {
                onSearchChange(event.target.value);
                onSearchOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") onSearchOpen(false);
                if (event.key === "Enter" && searchResults[0]) onSelectWord(searchResults[0]);
              }}
            />
            <kbd>/</kbd>
            {searchOpen && searchQuery.trim() && (
              <div className="search-results" id="search-results" role="listbox">
                {searchResults.length ? (
                  searchResults.map((word) => (
                    <button
                      className="search-result"
                      key={word.id}
                      onClick={() => onSelectWord(word)}
                      role="option"
                      aria-selected="false"
                    >
                      <span className="search-result-word" dir="ltr">{word.word}</span>
                      <span className="search-result-meaning">{word.meaning}</span>
                      <span className="search-result-lesson">درس {toFaNumber(word.lesson)}</span>
                    </button>
                  ))
                ) : (
                  <p className="search-empty">واژه‌ای با این عبارت پیدا نشد.</p>
                )}
              </div>
            )}
          </div>
          <button className="methods-button" onClick={onOpenMethods}>
            <Icon name="brain" size={16} />
            روش‌های یادگیری
          </button>
        </div>
      </div>
    </header>
  );
}

function PageIntro({ view, learnedCount }: { view: View; learnedCount: number }) {
  const content: Record<View, { eyebrow: string; title: ReactNode; description: string }> = {
    learn: {
      eyebrow: "مسیر واژگان انگلیسی",
      title: <><span className="title-number" dir="ltr">504</span> واژه‌ی ضروری</>,
      description: "از معنی فارسی تا کاربرد در جمله؛ هر روز چند واژه، ماندگارتر.",
    },
    lessons: {
      eyebrow: "نقشه‌ی راه",
      title: <>۴۲ درس، یک مسیر روشن</>,
      description: "هر درس دوازده واژه دارد؛ با ریتم خودت پیش برو و هرجا خواستی برگرد.",
    },
    practice: {
      eyebrow: "یادگیری فعال",
      title: <>یادآوری، نه فقط حفظ‌کردن</>,
      description: "معنی را به واژه وصل کن، به تلفظ گوش بده یا پاسخ را خودت بنویس.",
    },
    saved: {
      eyebrow: "مرور شخصی",
      title: <>واژه‌هایی برای برگشتن</>,
      description: "واژه‌های نشان‌دار را یک‌جا ببین و در زمان مناسب دوباره مرور کن.",
    },
  };
  const selected = content[view];
  const percent = Math.round((learnedCount / vocabulary.length) * 100);

  return (
    <section className="page-intro">
      <div className="intro-copy">
        <p className="eyebrow"><span className="eyebrow-dot" />{selected.eyebrow}</p>
        <h1>{selected.title}</h1>
        <p className="intro-description">{selected.description}</p>
      </div>
      <div className="overall-progress" aria-label={`پیشرفت مسیر: ${learnedCount} از ${vocabulary.length} واژه`}>
        <div className="overall-progress-label">
          <span>پیشرفت مسیر</span>
          <strong><span dir="ltr">{toFaNumber(learnedCount)}</span><i> / </i>{toFaNumber(vocabulary.length)}</strong>
        </div>
        <div className="progress-track"><span style={{ width: `${percent}%` }} /></div>
        <span className="progress-caption">{toFaNumber(percent)}٪ از مسیر تکمیل شده</span>
      </div>
    </section>
  );
}

function LessonRow({
  lesson,
  known,
  active,
  onClick,
}: {
  lesson: number;
  known: number;
  active: boolean;
  onClick: () => void;
}) {
  const percent = Math.round((known / 12) * 100);
  return (
    <button
      className={`lesson-row ${active ? "active" : ""} ${known === 12 ? "complete" : ""}`}
      onClick={onClick}
      aria-current={active ? "step" : undefined}
      aria-label={`باز کردن درس ${toFaNumber(lesson)}، ${toFaNumber(known)} واژه از ۱۲ واژه یادگرفته شده`}
    >
      <span className="lesson-row-number" dir="ltr">{String(lesson).padStart(2, "0")}</span>
      <span className="lesson-row-copy">
        <strong>درس {toFaNumber(lesson)}</strong>
        <span>{known === 12 ? "کامل شده" : `${toFaNumber(known)} از ۱۲ واژه`}</span>
      </span>
      <span className="lesson-row-progress" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </span>
      {known === 12 && <Icon name="check" size={15} />}
    </button>
  );
}

function LearningPage({
  activeWord,
  selectedLesson,
  lessonWords,
  learned,
  bookmarks,
  lessonSummaries,
  onOpenWord,
  onOpenLesson,
  onNavigate,
  onNavigateWord,
  onToggleLearned,
  onToggleBookmark,
  onSpeak,
  onPractice,
  onOpenMethods,
  speakingKey,
}: {
  activeWord: WordEntry;
  selectedLesson: number;
  lessonWords: WordEntry[];
  learned: Set<string>;
  bookmarks: Set<string>;
  lessonSummaries: { lesson: number; known: number }[];
  onOpenWord: (word: WordEntry) => void;
  onOpenLesson: (lesson: number) => void;
  onNavigate: (view: View) => void;
  onNavigateWord: (direction: -1 | 1) => void;
  onToggleLearned: (wordId: string) => void;
  onToggleBookmark: (wordId: string) => void;
  onSpeak: (text: string, key: string) => void;
  onPractice: () => void;
  onOpenMethods: (technique: TechniqueId) => void;
  speakingKey: string | null;
}) {
  const [exampleIndex, setExampleIndex] = useState(0);
  const isLearned = learned.has(activeWord.id);
  const isBookmarked = bookmarks.has(activeWord.id);
  const currentExample = activeWord.examples[exampleIndex] ?? activeWord.examples[0];
  const lessonDone = lessonWords.filter((word) => learned.has(word.id)).length;

  useEffect(() => setExampleIndex(0), [activeWord.id]);

  return (
    <div className="learning-layout">
      <aside className="lesson-sidebar">
        <div className="sidebar-heading">
          <div>
            <p className="eyebrow">فهرست مسیر</p>
            <h2>درس‌ها <span dir="ltr">42</span></h2>
          </div>
          <button className="text-link" onClick={() => onNavigate("lessons")}>همه درس‌ها</button>
        </div>
        <div className="lesson-list" aria-label="فهرست درس‌ها">
          {lessonSummaries.map((item) => (
            <LessonRow
              key={item.lesson}
              lesson={item.lesson}
              known={item.known}
              active={item.lesson === selectedLesson}
              onClick={() => onOpenLesson(item.lesson)}
            />
          ))}
        </div>
        <div className="sidebar-note">
          <span className="sidebar-note-icon"><Icon name="target" size={17} /></span>
          <p>هر واژه‌ای که بلدی علامت بزن؛ پیشرفتت اینجا می‌ماند.</p>
        </div>
      </aside>

      <section className="learning-main" aria-label="یادگیری واژه‌ها">
        <div className="lesson-heading">
          <div>
            <p className="eyebrow">درس {toFaNumber(selectedLesson)} از ۴۲</p>
            <h2>یک درس کوتاه. دوازده واژه.</h2>
            <p>{toFaNumber(lessonDone)} واژه از این درس را یاد گرفته‌ای.</p>
          </div>
          <button className="outline-button" onClick={onPractice}>
            <Icon name="play" size={16} />
            تمرین این درس
          </button>
        </div>

        <article className="word-card" key={activeWord.id}>
          <div className="word-card-top">
            <div className="word-card-meta">
              <span>واژه‌ی {toFaNumber(activeWord.order)} از ۱۲</span>
              <span className="meta-divider" />
              <span>درس {toFaNumber(activeWord.lesson)}</span>
            </div>
            <button
              className={`word-action-icon ${isBookmarked ? "selected" : ""}`}
              onClick={() => onToggleBookmark(activeWord.id)}
              aria-label={isBookmarked ? "برداشتن نشان از واژه" : "نشان‌کردن واژه برای مرور"}
              aria-pressed={isBookmarked}
            >
              <Icon name="bookmark" size={19} />
            </button>
          </div>

          <div className="word-display">
            <span className="part-of-speech">{translatePartOfSpeech(activeWord.pos)}</span>
            <div className="word-title-row">
              <h3 lang="en" dir="ltr">{activeWord.word}</h3>
              <button
                className={`word-speaker ${speakingKey === "word" ? "is-speaking" : ""}`}
                onClick={() => onSpeak(activeWord.word, "word")}
                aria-label={`پخش تلفظ ${activeWord.word}`}
              >
                <Icon name="speaker" size={20} />
              </button>
            </div>
            <p className="pronunciation-note"><span /> تلفظ انگلیسی <b dir="ltr">en-US</b></p>
            <div className="word-meaning">
              <span>همه‌ی معانی</span>
              <ol className="meaning-list">
                {activeWord.senses.map((sense, index) => (
                  <li key={sense}>
                    <b>{toFaNumber(index + 1)}</b>
                    <span>{sense}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="example-area">
            <div className="example-heading">
              <div>
                <span className="example-kicker">IN CONTEXT</span>
                <h4>در جمله</h4>
              </div>
              <div className="example-switcher" aria-label="انتخاب مثال">
                {activeWord.examples.map((_, index) => (
                  <button
                    key={index}
                    className={exampleIndex === index ? "active" : ""}
                    onClick={() => setExampleIndex(index)}
                    aria-label={`نمایش مثال ${toFaNumber(index + 1)}`}
                    aria-pressed={exampleIndex === index}
                  >
                    {toFaNumber(index + 1)}
                  </button>
                ))}
              </div>
            </div>
            {currentExample && (
              <div className="example-copy" key={`${activeWord.id}-${exampleIndex}`}>
                <p className="example-english" lang="en" dir="ltr">{highlightWord(currentExample.en, activeWord.word)}</p>
                <p className="example-persian">{currentExample.fa}</p>
                <button
                  className={`example-audio ${speakingKey === "sentence" ? "is-speaking" : ""}`}
                  onClick={() => onSpeak(currentExample.en, "sentence")}
                >
                  <Icon name="volume" size={15} />
                  شنیدن جمله
                </button>
              </div>
            )}
          </div>

          <MemoryTipCard
            word={activeWord.word}
            memory={activeWord.memory}
            onSpeak={onSpeak}
            speakingKey={speakingKey}
            onOpenMethods={onOpenMethods}
          />

          <div className="word-card-footer">
            <button
              className={`known-button ${isLearned ? "known" : ""}`}
              onClick={() => onToggleLearned(activeWord.id)}
              aria-pressed={isLearned}
            >
              <Icon name={isLearned ? "check" : "target"} size={17} />
              {isLearned ? "یاد گرفتم" : "بلدم"}
            </button>
            <div className="word-step-controls">
              <button className="step-button" onClick={() => onNavigateWord(-1)} aria-label="واژه قبلی">
                <Icon name="arrowRight" size={17} />
                قبلی
              </button>
              <button className="step-button next" onClick={() => onNavigateWord(1)} aria-label="واژه بعدی">
                واژه بعدی
                <Icon name="arrowLeft" size={17} />
              </button>
            </div>
          </div>
        </article>

        <div className="word-selector">
          <div className="word-selector-heading">
            <div>
              <h3>واژه‌های این درس</h3>
              <span>{toFaNumber(lessonWords.length)} واژه · برای جابه‌جایی انتخاب کن</span>
            </div>
            <span className="lesson-completion"><Icon name="check" size={14} /> {toFaNumber(lessonDone)} / ۱۲</span>
          </div>
          <div className="word-selector-grid">
            {lessonWords.map((word) => (
              <button
                key={word.id}
                className={`word-selector-item ${word.id === activeWord.id ? "active" : ""} ${learned.has(word.id) ? "learned" : ""}`}
                onClick={() => onOpenWord(word)}
                aria-current={word.id === activeWord.id ? "true" : undefined}
              >
                <span className="selector-number">{toFaNumber(word.order)}</span>
                <span className="selector-word" dir="ltr">{word.word}</span>
                {learned.has(word.id) && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function LessonsPage({
  lessonSummaries,
  selectedLesson,
  onOpenLesson,
}: {
  lessonSummaries: { lesson: number; known: number; words: WordEntry[] }[];
  selectedLesson: number;
  onOpenLesson: (lesson: number) => void;
}) {
  return (
    <section className="directory-page">
      <div className="directory-overview">
        <div>
          <p className="eyebrow">از درس اول تا آخر</p>
          <h2>مسیرت را انتخاب کن</h2>
        </div>
        <p>هر درس ۱۲ واژه دارد. وضعیت هر درس با علامت‌زدن واژه‌هایی که بلدی به‌روز می‌شود.</p>
      </div>
      <div className="directory-grid">
        {lessonSummaries.map((item) => {
          const percent = Math.round((item.known / 12) * 100);
          return (
            <button
              className={`directory-row ${item.lesson === selectedLesson ? "active" : ""}`}
              key={item.lesson}
              onClick={() => onOpenLesson(item.lesson)}
            >
              <span className="directory-number" dir="ltr">{String(item.lesson).padStart(2, "0")}</span>
              <span className="directory-copy">
                <strong>درس {toFaNumber(item.lesson)}</strong>
                <span className="directory-words" dir="ltr">
                  {item.words.slice(0, 3).map((word) => word.word).join(" · ")}
                </span>
                <span className="directory-progress"><i style={{ width: `${percent}%` }} /></span>
              </span>
              <span className="directory-count">{toFaNumber(item.known)}<small> / ۱۲</small></span>
              <Icon name="chevron" size={16} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PracticePage({
  mode,
  scope,
  question,
  options,
  selectedOptionId,
  answerResult,
  typedAnswer,
  showFlashAnswer,
  stats,
  onModeChange,
  onScopeChange,
  onSelectOption,
  onTypedAnswerChange,
  onSubmitTypedAnswer,
  onRevealFlash,
  onFlashRecall,
  onNext,
  onSpeak,
  speakingKey,
}: {
  mode: PracticeMode;
  scope: PracticeScope;
  question: WordEntry;
  options: WordEntry[];
  selectedOptionId: string | null;
  answerResult: boolean | null;
  typedAnswer: string;
  showFlashAnswer: boolean;
  stats: { correct: number; answered: number };
  onModeChange: (mode: PracticeMode) => void;
  onScopeChange: (scope: PracticeScope) => void;
  onSelectOption: (wordId: string) => void;
  onTypedAnswerChange: (value: string) => void;
  onSubmitTypedAnswer: (event: React.FormEvent<HTMLFormElement>) => void;
  onRevealFlash: () => void;
  onFlashRecall: (known: boolean) => void;
  onNext: () => void;
  onSpeak: (text: string, key: string) => void;
  speakingKey: string | null;
}) {
  const modes: { id: PracticeMode; label: string; icon: IconName }[] = [
    { id: "meaning", label: "معنی‌یابی", icon: "brain" },
    { id: "listening", label: "شنیداری", icon: "headphones" },
    { id: "typing", label: "املای واژه", icon: "keyboard" },
    { id: "flashcard", label: "فلش‌کارت", icon: "repeat" },
  ];
  const isChoiceMode = mode === "meaning" || mode === "listening";

  return (
    <section className="practice-page">
      <div className="practice-toolbar">
        <div className="mode-switch" role="tablist" aria-label="نوع تمرین">
          {modes.map((item) => (
            <button
              key={item.id}
              className={`mode-button ${mode === item.id ? "active" : ""}`}
              onClick={() => onModeChange(item.id)}
              role="tab"
              aria-selected={mode === item.id}
            >
              <Icon name={item.icon} size={16} />
              {item.label}
            </button>
          ))}
        </div>
        <div className="practice-scope" aria-label="محدوده تمرین">
          <button className={scope === "lesson" ? "active" : ""} onClick={() => onScopeChange("lesson")}>درس جاری</button>
          <button className={scope === "all" ? "active" : ""} onClick={() => onScopeChange("all")}>همه ۵۰۴ واژه</button>
        </div>
      </div>

      <article className="practice-card" key={`${mode}-${question.id}`}>
        <div className="practice-card-meta">
          <span>درس {toFaNumber(question.lesson)}</span>
          <span className="meta-divider" />
          <span>پاسخ درست: {toFaNumber(stats.correct)} از {toFaNumber(stats.answered)}</span>
        </div>

        <div className="practice-prompt">
          {mode === "meaning" && (
            <>
              <p className="prompt-instruction">واژه‌ی انگلیسی این معنی کدام است؟</p>
              <h2>{question.senses.join("، ")}</h2>
            </>
          )}
          {mode === "listening" && (
            <>
              <p className="prompt-instruction">گوش کن و واژه‌ی شنیده‌شده را پیدا کن.</p>
              <button
                className={`listening-trigger ${speakingKey === "practice" ? "is-speaking" : ""}`}
                onClick={() => onSpeak(question.word, "practice")}
                aria-label="پخش دوباره واژه"
              >
                <Icon name="speaker" size={24} />
                <span>پخش واژه</span>
              </button>
            </>
          )}
          {mode === "typing" && (
            <>
              <p className="prompt-instruction">این واژه را با حروف انگلیسی بنویس.</p>
              <h2>{question.meaning}</h2>
            </>
          )}
          {mode === "flashcard" && (
            <>
              <p className="prompt-instruction">اول معنی را در ذهنت به یاد بیاور.</p>
              <h2 className="flashcard-word" lang="en" dir="ltr">{question.word}</h2>
              {!showFlashAnswer ? (
                <button className="reveal-button" onClick={onRevealFlash}>نمایش معنی <Icon name="arrowLeft" size={16} /></button>
              ) : (
                <div className="flashcard-answer">
                  <p>{question.senses.join("، ")}</p>
                  <p className="flashcard-tip">{question.memory.cue}</p>
                  <span lang="en" dir="ltr">{question.examples[0]?.en}</span>
                </div>
              )}
            </>
          )}
        </div>

        {isChoiceMode && (
          <div className="answer-options">
            {options.map((option) => {
              const isCorrect = answerResult !== null && option.id === question.id;
              const isWrong = answerResult === false && selectedOptionId === option.id;
              return (
                <button
                  key={option.id}
                  className={`answer-option ${isCorrect ? "correct" : ""} ${isWrong ? "wrong" : ""}`}
                  onClick={() => onSelectOption(option.id)}
                  disabled={answerResult !== null}
                  dir="ltr"
                >
                  <span className="option-letter">{String.fromCharCode(65 + options.indexOf(option))}</span>
                  {option.word}
                  {isCorrect && <Icon name="check" size={16} />}
                </button>
              );
            })}
          </div>
        )}

        {mode === "typing" && (
          <form className="typing-form" onSubmit={onSubmitTypedAnswer}>
            <input
              value={typedAnswer}
              onChange={(event) => onTypedAnswerChange(event.target.value)}
              placeholder="واژه را اینجا بنویس..."
              aria-label="پاسخ انگلیسی"
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              disabled={answerResult !== null}
            />
            <button type="submit" disabled={!typedAnswer.trim() || answerResult !== null}>بررسی پاسخ</button>
          </form>
        )}

        {mode === "flashcard" && showFlashAnswer && answerResult === null && (
          <div className="flashcard-actions">
            <button className="review-again" onClick={() => onFlashRecall(false)}>نیاز به مرور دارم</button>
            <button className="remembered" onClick={() => onFlashRecall(true)}><Icon name="check" size={16} /> یادم بود</button>
          </div>
        )}

        {answerResult !== null && (
          <div className={`answer-feedback ${answerResult ? "right" : "wrong"}`} role="status">
            <span className="feedback-icon"><Icon name={answerResult ? "check" : "close"} size={17} /></span>
            <p>
              {answerResult ? "درست بود؛ همین‌طور ادامه بده." : "این یکی نیاز به مرور دارد."}
              {!answerResult && <strong dir="ltr">{question.word}</strong>}
            </p>
            <button className="next-question" onClick={onNext}>سؤال بعدی <Icon name="arrowLeft" size={16} /></button>
          </div>
        )}
      </article>

      <div className="practice-hint">
        <Icon name="target" size={16} />
        <span>برای تثبیت بهتر، پاسخ را قبل از دیدن گزینه‌ها حدس بزن.</span>
      </div>
    </section>
  );
}

function SavedPage({
  words,
  onOpenWord,
  onToggleBookmark,
  onSpeak,
  onNavigate,
}: {
  words: WordEntry[];
  onOpenWord: (word: WordEntry) => void;
  onToggleBookmark: (wordId: string) => void;
  onSpeak: (text: string, key: string) => void;
  onNavigate: (view: View) => void;
}) {
  if (!words.length) {
    return (
      <section className="empty-state">
        <div className="empty-mark"><Icon name="bookmark" size={25} /></div>
        <p className="eyebrow">مرور شخصی</p>
        <h2>هنوز واژه‌ای نشان نکرده‌ای.</h2>
        <p>در صفحه‌ی یادگیری، کنار هر واژه نشانک را بزن تا بعداً سریع پیدایش کنی.</p>
        <button className="outline-button" onClick={() => onNavigate("learn")}>رفتن به یادگیری <Icon name="arrowLeft" size={16} /></button>
      </section>
    );
  }

  return (
    <section className="saved-page">
      <div className="directory-overview">
        <div>
          <p className="eyebrow">فهرست شخصی</p>
          <h2>{toFaNumber(words.length)} واژه برای مرور</h2>
        </div>
        <p>نشانک‌ها روی همین دستگاه ذخیره می‌شوند و هر زمان می‌توانی آن‌ها را مرور کنی.</p>
      </div>
      <div className="saved-list">
        {words.map((word) => (
          <article className="saved-row" key={word.id}>
            <button className="saved-word-copy" onClick={() => onOpenWord(word)}>
              <span className="saved-word-top">
                <strong dir="ltr">{word.word}</strong>
                <span>درس {toFaNumber(word.lesson)}</span>
              </span>
              <span className="saved-meaning">{word.meaning}</span>
            </button>
            <div className="saved-actions">
              <button className="saved-icon-button" onClick={() => onSpeak(word.word, `saved-${word.id}`)} aria-label={`شنیدن ${word.word}`}>
                <Icon name="speaker" size={18} />
              </button>
              <button className="saved-icon-button remove" onClick={() => onToggleBookmark(word.id)} aria-label={`برداشتن نشان از ${word.word}`}>
                <Icon name="close" size={17} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function SpeechRateBar({
  value,
  onChange,
  onPreview,
}: {
  value: number;
  onChange: (rate: number) => void;
  onPreview: () => void;
}) {
  return (
    <div className="speech-rate-bar">
      <div className="speech-rate-label">
        <span className="speech-rate-icon"><Icon name="volume" size={16} /></span>
        <span>
          <strong>سرعت تلفظ</strong>
          <small>برای گوش دادن، سرعت دلخواهت را انتخاب کن</small>
        </span>
      </div>
      <div className="speech-rate-options" role="radiogroup" aria-label="سرعت تلفظ">
        {speechRateOptions.map((option) => (
          <button
            key={option.value}
            role="radio"
            aria-checked={value === option.value}
            className={value === option.value ? "active" : ""}
            onClick={() => onChange(option.value)}
          >
            <span className="speech-rate-value" dir="ltr">{toFaNumber(option.value)}×</span>
            {option.label}
          </button>
        ))}
      </div>
      <button className="speech-rate-preview" onClick={onPreview}>
        <Icon name="play" size={14} />
        نمونه‌ی صدا
      </button>
    </div>
  );
}

function MobileNav({ activeView, onNavigate }: { activeView: View; onNavigate: (view: View) => void }) {
  return (
    <nav className="mobile-nav" aria-label="ناوبری موبایل">
      {navItems.map((item) => (
        <button
          key={item.id}
          className={activeView === item.id ? "active" : ""}
          onClick={() => onNavigate(item.id)}
          aria-current={activeView === item.id ? "page" : undefined}
        >
          <Icon name={item.icon} size={20} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

export default function App() {
  const [progress, setProgress] = useState<Progress>(() => readProgress());
  const [selectedLesson, setSelectedLesson] = useState(() => progress.lastLesson);
  const [activeWordId, setActiveWordId] = useState(() => progress.lastWordId);
  const [activeView, setActiveView] = useState<View>("learn");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(() => readSpeechRate());
  const [methodsOpen, setMethodsOpen] = useState(false);
  const [methodsTechnique, setMethodsTechnique] = useState<TechniqueId | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [reviewQueue, setReviewQueue] = useState<WordEntry[]>([]);

  const [practiceMode, setPracticeMode] = useState<PracticeMode>("meaning");
  const [practiceScope, setPracticeScope] = useState<PracticeScope>("lesson");
  const [practiceWordId, setPracticeWordId] = useState(vocabulary[0].id);
  const [practiceOptionIds, setPracticeOptionIds] = useState(() => makeOptions(vocabulary[0], vocabulary.slice(0, 12)));
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answerResult, setAnswerResult] = useState<boolean | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [showFlashAnswer, setShowFlashAnswer] = useState(false);
  const [practiceStats, setPracticeStats] = useState({ correct: 0, answered: 0 });

  const activeWord = vocabulary.find((word) => word.id === activeWordId) ?? vocabulary[0];
  const practiceWord = vocabulary.find((word) => word.id === practiceWordId) ?? vocabulary[0];
  const learned = useMemo(() => new Set(progress.learned), [progress.learned]);
  const bookmarks = useMemo(() => new Set(progress.bookmarks), [progress.bookmarks]);
  const lessonWords = useMemo(
    () => vocabulary.filter((word) => word.lesson === selectedLesson),
    [selectedLesson],
  );
  const practiceOptions = useMemo(
    () => practiceOptionIds.map((id) => vocabulary.find((word) => word.id === id)).filter((word): word is WordEntry => Boolean(word)),
    [practiceOptionIds],
  );
  const lessonSummaries = useMemo(
    () => lessonNumbers.map((lesson) => {
      const words = vocabulary.filter((word) => word.lesson === lesson);
      return { lesson, known: words.filter((word) => learned.has(word.id)).length, words };
    }),
    [learned],
  );
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return [];
    return vocabulary
      .filter((word) => word.word.toLocaleLowerCase().includes(query) || word.meaning.toLocaleLowerCase().includes(query))
      .slice(0, 7);
  }, [searchQuery]);
  const savedWords = useMemo(
    () => vocabulary.filter((word) => bookmarks.has(word.id)),
    [bookmarks],
  );
  const dueWords = useMemo(() => {
    const today = startOfDay(Date.now());
    return vocabulary.filter((word) => progress.review[word.id] && progress.review[word.id].d <= today);
  }, [progress.review]);
  const scheduledCount = Object.keys(progress.review).length;

  useEffect(() => {
    try {
      window.localStorage.setItem(progressStorageKey, JSON.stringify(progress));
    } catch {
      // Learning still works if browser storage is unavailable.
    }
  }, [progress]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    try {
      window.localStorage.setItem(speechRateStorageKey, String(speechRate));
    } catch {
      // Speech rate still works for the current session.
    }
  }, [speechRate]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function showMessage(message: string) {
    setToast(message);
  }

  function openWord(word: WordEntry) {
    setActiveWordId(word.id);
    setSelectedLesson(word.lesson);
    setProgress((current) => ({ ...current, lastLesson: word.lesson, lastWordId: word.id }));
  }

  function openLesson(lesson: number) {
    const firstWord = vocabulary.find((word) => word.lesson === lesson);
    if (!firstWord) return;
    setSelectedLesson(lesson);
    openWord(firstWord);
    setActiveView("learn");
  }

  function navigateWord(direction: -1 | 1) {
    const currentIndex = vocabulary.findIndex((word) => word.id === activeWordId);
    const nextIndex = (currentIndex + direction + vocabulary.length) % vocabulary.length;
    openWord(vocabulary[nextIndex]);
  }

  function toggleLearned(wordId: string) {
    const wasLearned = learned.has(wordId);
    setProgress((current) => ({
      ...current,
      learned: wasLearned ? current.learned.filter((id) => id !== wordId) : [...current.learned, wordId],
    }));
    if (wasLearned) {
      setProgress((current) => {
        const review = { ...current.review };
        delete review[wordId];
        return { ...current, review };
      });
    } else {
      scheduleReview(wordId, true);
    }
    showMessage(wasLearned ? "واژه از آموخته‌ها برداشته شد." : "به واژه‌های یادگرفته‌شده اضافه شد؛ فردا در مرور می‌آید.");
  }

  function scheduleReview(wordId: string, remembered: boolean) {
    setProgress((current) => {
      const today = startOfDay(Date.now());
      const previous = current.review[wordId] ?? { b: 0, d: today };
      const box = remembered ? Math.min(previous.b + 1, reviewIntervals.length - 1) : 1;
      return {
        ...current,
        review: { ...current.review, [wordId]: { b: box, d: addDays(today, reviewIntervals[box]) } },
      };
    });
  }

  function openMethods(technique?: TechniqueId) {
    setMethodsTechnique(technique ?? null);
    setMethodsOpen(true);
  }

  function startReview() {
    setReviewQueue(dueWords);
    setReviewing(true);
  }

  function finishReview() {
    setReviewing(false);
    showMessage("مرور امروز تمام شد؛ واژه‌های به‌یادآمده با فاصله‌ی بلندتر زمان‌بندی شدند.");
  }

  function addLearned(wordId: string) {
    if (learned.has(wordId)) return;
    setProgress((current) => ({ ...current, learned: [...current.learned, wordId] }));
  }

  function toggleBookmark(wordId: string) {
    const wasSaved = bookmarks.has(wordId);
    setProgress((current) => ({
      ...current,
      bookmarks: wasSaved ? current.bookmarks.filter((id) => id !== wordId) : [...current.bookmarks, wordId],
    }));
    showMessage(wasSaved ? "نشانک برداشته شد." : "برای مرور بعدی نشان شد.");
  }

  function speakText(text: string, key: string) {
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      showMessage("پخش صوت در این مرورگر پشتیبانی نمی‌شود.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = speechRate;
    const voice = window.speechSynthesis.getVoices().find((item) => /^en(-|_)/i.test(item.lang) && /US|GB/i.test(item.lang));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => setSpeakingKey(key);
    utterance.onend = () => setSpeakingKey(null);
    utterance.onerror = () => setSpeakingKey(null);
    window.speechSynthesis.speak(utterance);
  }

  function nextPracticeQuestion(scope: PracticeScope = practiceScope) {
    const pool = scope === "all" ? vocabulary : vocabulary.filter((word) => word.lesson === selectedLesson);
    const freshPool = pool.length > 1 ? pool.filter((word) => word.id !== practiceWordId) : pool;
    const target = freshPool[Math.floor(Math.random() * freshPool.length)] ?? pool[0] ?? vocabulary[0];
    setPracticeWordId(target.id);
    setPracticeOptionIds(makeOptions(target, pool));
    setSelectedOptionId(null);
    setAnswerResult(null);
    setTypedAnswer("");
    setShowFlashAnswer(false);
  }

  function openPractice(scope: PracticeScope = "lesson") {
    setPracticeScope(scope);
    setPracticeMode("meaning");
    setPracticeStats({ correct: 0, answered: 0 });
    setActiveView("practice");
    nextPracticeQuestion(scope);
  }

  function navigate(view: View) {
    if (view === "practice") {
      openPractice("lesson");
      return;
    }
    setActiveView(view);
  }

  function selectPracticeMode(mode: PracticeMode) {
    setPracticeMode(mode);
    setSelectedOptionId(null);
    setAnswerResult(null);
    setTypedAnswer("");
    setShowFlashAnswer(false);
  }

  function recordAnswer(correct: boolean, wordId: string) {
    scheduleReview(wordId, correct);
    setAnswerResult(correct);
    setPracticeStats((current) => ({
      answered: current.answered + 1,
      correct: current.correct + (correct ? 1 : 0),
    }));
  }

  function selectOption(wordId: string) {
    if (answerResult !== null) return;
    setSelectedOptionId(wordId);
    recordAnswer(wordId === practiceWord.id, practiceWord.id);
  }

  function submitTypedAnswer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!typedAnswer.trim() || answerResult !== null) return;
    recordAnswer(typedAnswer.trim().toLocaleLowerCase() === practiceWord.word.toLocaleLowerCase(), practiceWord.id);
  }

  function flashRecall(known: boolean) {
    if (known) addLearned(practiceWord.id);
    recordAnswer(known, practiceWord.id);
  }

  function handleSearchSelect(word: WordEntry) {
    openWord(word);
    setActiveView("learn");
    setSearchQuery("");
    setSearchOpen(false);
  }

  return (
    <div className="app-shell" id="top">
      <Header
        activeView={activeView}
        onNavigate={navigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchOpen={searchOpen}
        onSearchOpen={setSearchOpen}
        searchResults={searchResults}
        onSelectWord={handleSearchSelect}
        onOpenMethods={() => openMethods()}
      />

      <main className="main-shell">
        {reviewing ? (
          <ReviewSession
            words={reviewQueue}
            onGrade={scheduleReview}
            onFinish={finishReview}
            onSpeak={speakText}
            speakingKey={speakingKey}
          />
        ) : (
          <>
        <PageIntro view={activeView} learnedCount={learned.size} />

        {activeView === "learn" && (
          <section className={`review-bar ${dueWords.length ? "has-due" : ""}`} aria-label="مرور فاصله‌دار">
            <span className="review-bar-icon"><Icon name="repeat" size={17} /></span>
            <div className="review-bar-copy">
              <strong>مرور امروز</strong>
              <span>
                {dueWords.length
                  ? `${toFaNumber(dueWords.length)} واژه برای مرور آماده است`
                  : scheduledCount
                    ? "همه‌ی مرورهای امروز انجام شده؛ واژه‌های بعدی سر وقتشان می‌آیند"
                    : "واژه‌ای را که «بلدم» می‌زنی، فردا این‌جا برای مرور می‌آید"}
              </span>
            </div>
            <button className="review-bar-action" onClick={startReview} disabled={!dueWords.length}>
              شروع مرور
              <Icon name="arrowLeft" size={15} />
            </button>
          </section>
        )}

        {(activeView === "learn" || activeView === "practice") && (
          <SpeechRateBar
            value={speechRate}
            onChange={setSpeechRate}
            onPreview={() => speakText("Abandon. Keen. Jealous. Listen to the pace.", "rate-preview")}
          />
        )}

        {activeView === "learn" && (
          <LearningPage
            activeWord={activeWord}
            selectedLesson={selectedLesson}
            lessonWords={lessonWords}
            learned={learned}
            bookmarks={bookmarks}
            lessonSummaries={lessonSummaries}
            onOpenWord={openWord}
            onOpenLesson={openLesson}
            onNavigate={navigate}
            onNavigateWord={navigateWord}
            onToggleLearned={toggleLearned}
            onToggleBookmark={toggleBookmark}
            onSpeak={speakText}
            onPractice={() => openPractice("lesson")}
            onOpenMethods={openMethods}
            speakingKey={speakingKey}
          />
        )}

        {activeView === "lessons" && (
          <LessonsPage
            lessonSummaries={lessonSummaries}
            selectedLesson={selectedLesson}
            onOpenLesson={openLesson}
          />
        )}

        {activeView === "practice" && (
          <PracticePage
            mode={practiceMode}
            scope={practiceScope}
            question={practiceWord}
            options={practiceOptions}
            selectedOptionId={selectedOptionId}
            answerResult={answerResult}
            typedAnswer={typedAnswer}
            showFlashAnswer={showFlashAnswer}
            stats={practiceStats}
            onModeChange={selectPracticeMode}
            onScopeChange={(scope) => {
              setPracticeScope(scope);
              nextPracticeQuestion(scope);
            }}
            onSelectOption={selectOption}
            onTypedAnswerChange={setTypedAnswer}
            onSubmitTypedAnswer={submitTypedAnswer}
            onRevealFlash={() => setShowFlashAnswer(true)}
            onFlashRecall={flashRecall}
            onNext={() => nextPracticeQuestion()}
            onSpeak={speakText}
            speakingKey={speakingKey}
          />
        )}

        {activeView === "saved" && (
          <SavedPage
            words={savedWords}
            onOpenWord={(word) => {
              openWord(word);
              setActiveView("learn");
            }}
            onToggleBookmark={toggleBookmark}
            onSpeak={speakText}
            onNavigate={navigate}
          />
        )}

          </>
        )}

        <footer className="source-note">
          <span>واژه‌راه ۵۰۴</span>
          <span className="source-separator">·</span>
          <span>فهرست، معنا و جمله‌ها بر اساس داده‌های <a href="https://github.com/sam212kh/vocab" target="_blank" rel="noreferrer">مخزن GitHub</a></span>
          <span className="source-separator">·</span>
          <span>تلفظ با <a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API" target="_blank" rel="noreferrer">Web Speech API</a></span>
        </footer>
      </main>

      <MethodsSheet open={methodsOpen} initialTechnique={methodsTechnique} onClose={() => setMethodsOpen(false)} />
      <MobileNav activeView={activeView} onNavigate={navigate} />
      {toast && <div className="toast-message" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}