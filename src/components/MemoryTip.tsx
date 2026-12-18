import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { toFaNumber } from "./format";

export type TechniqueId = "sound" | "root" | "family" | "pair" | "chunk" | "scene" | "spell";
export type MemoryHook = { t: TechniqueId; cue: string; scene: string };

type Source = { label: string; url: string };
type Technique = {
  id: TechniqueId;
  title: string;
  tagline: string;
  steps: [string, string, string];
  note: string;
  sources: Source[];
};

const learningScientists = "https://www.learningscientists.org/blog/2016/8/18-1";

export const TECHNIQUES: Technique[] = [
  {
    id: "sound",
    title: "قفل صوتی",
    tagline: "یک واژه‌ی فارسی که صدایش شبیه واژه‌ی انگلیسی است پیدا کن و با یک تصویر به معنی گره بزن.",
    steps: ["واژه را بشنو", "قفل صوتی را بلند بگو", "چشم‌ها را ببند و صحنه را بساز"],
    note: "در آزمون کلاسیک «روش کلیدواژه»، گروهی که از این روش استفاده کرد در آزمون نهایی ۷۲٪ واژه‌ها را به یاد آورد، در برابر ۴۶٪ گروه دیگر.",
    sources: [{ label: "Raugh & Atkinson، ۱۹۷۵ (استنفورد)", url: "https://web.stanford.edu/group/csli-suppes/techreports/IMSSS_256.pdf" }],
  },
  {
    id: "root",
    title: "ریشه و قطعات",
    tagline: "واژه را به پیشوند + ریشه + پسوند بشکن؛ هر قطعه یک تصویر کوچک است.",
    steps: ["واژه را به قطعاتش بشکن", "هر قطعه را بلند بگو", "با قطعات یک تصویر بساز"],
    note: "صدها واژه‌ی انگلیسی از چند ده ریشه‌ی تکرارشونده ساخته شده‌اند؛ هر ریشه را یک‌بار یاد بگیری، ده‌ها واژه باز می‌شود.",
    sources: [{ label: "Online Etymology Dictionary", url: "https://www.etymonline.com/" }],
  },
  {
    id: "family",
    title: "خانواده‌ی واژه",
    tagline: "واژه‌ی تازه را به واژه‌ای که از قبل می‌دانی (یا در فارسی هم استفاده می‌شود) وصل کن.",
    steps: ["واژه‌ی آشنات را بگو", "دو واژه را در یک جمله بیاور", "رابطه‌شان را برای خودت توضیح بده"],
    note: "«توضیح بسط‌دهنده»: وقتی دانش تازه را به دانش قبلی گره می‌زنی، مغز مسیرهای بیشتری برای یادآوری می‌سازد.",
    sources: [{ label: "The Learning Scientists – Elaboration", url: learningScientists }],
  },
  {
    id: "pair",
    title: "جفت و تضاد",
    tagline: "واژه‌های شبیه یا متضاد را بعد از آشنایی اولیه کنار هم بگذار تا از هم جدا شوند.",
    steps: ["واژه و جفتش را بلند بگو", "صحنه‌ای که هر دو را دارد تصور کن", "برای هرکدام یک مثال بگو"],
    note: "مقایسه به تمایز میان مفاهیم شبیه کمک می‌کند؛ اما واژه‌های هم‌خانواده را اول جدا یاد بگیر، بعد مقایسه کن.",
    sources: [{ label: "The Learning Scientists – Interleaving", url: learningScientists }],
  },
  {
    id: "chunk",
    title: "قطعه‌ی زبانی",
    tagline: "واژه را در یک عبارت کوتاه یاد بگیر؛ زمینه، کلید یادآوری است.",
    steps: ["عبارت را سه بار بلند بگو", "عبارت را در جمله‌ی خودت به کار ببر", "واژه را جدا بنویس"],
    note: "واژه‌ها در زبان واقعی در «قطعه‌ها» ظاهر می‌شوند؛ یادگیری واژه در جمله، به‌کاربردنش را آسان‌تر می‌کند.",
    sources: [{ label: "sam212kh/vocab – examples & mini-context", url: "https://github.com/sam212kh/vocab" }],
  },
  {
    id: "scene",
    title: "صحنه‌ی ذهنی",
    tagline: "یک تصویر روشن، عجیب و عینی بساز؛ واژه + تصویر = دو مسیر برای یادآوری.",
    steps: ["صحنه را با جزئیات تصور کن", "صحنه را در یک جمله توصیف کن", "واژه را بلند بگو و صحنه را تکرار کن"],
    note: "«رمزگذاری دوگانه»: ترکیب واژه و تصویر یادآوری را تقویت می‌کند؛ تصویرِ عجیب و عینی بهتر می‌ماند.",
    sources: [{ label: "The Learning Scientists – Dual Coding", url: learningScientists }],
  },
  {
    id: "spell",
    title: "املای خلاق",
    tagline: "حروفِ ساکت و الگوهای دوتایی را با یک قاعده و یک تصویر یاد بگیر.",
    steps: ["واژه را با چشم دنبال کن", "با انگشت در هوا بنویس", "چشم‌ها را ببند و املایش را بگو"],
    note: "کتاب ۵۰۴ پیوستی با عنوان «۱۰۰ واژه‌ی پرغلط نوشتن» دارد؛ نوشتن از حفظ (نه کپی کردن) بهترین آزمون املاست.",
    sources: [{ label: "کتاب ۵۰۴ – ویرایش ششم", url: "https://lapl.overdrive.com/media/315730" }],
  },
];

const techniqueById = Object.fromEntries(TECHNIQUES.map((item) => [item.id, item])) as Record<TechniqueId, Technique>;

export const SESSION_METHODS: { title: string; body: string; app: string; sources: Source[] }[] = [
  {
    title: "مرور فاصله‌دار",
    body: "به‌جای تکرارِ پشت‌سرهم، فاصله‌ی مرورها را زیاد کن: ۱، ۲، ۴، ۷، ۱۵ و ۳۰ روز. هر بار که واژه را به‌یاد می‌آوری، فاصله‌ی بعدی بلندتر می‌شود.",
    app: "در این اپ: «مرور امروز» با همین فاصله‌ها زمان‌بندی می‌شود و هر اشتباه واژه را به روز اول برمی‌گرداند.",
    sources: [
      { label: "Anki (GitHub)", url: "https://github.com/ankitects/anki" },
      { label: "FSRS – الگوریتم مرور فاصله‌دار (GitHub)", url: "https://github.com/open-spaced-repetition/fsrs4anki" },
      { label: "The Learning Scientists – Spacing", url: learningScientists },
    ],
  },
  {
    title: "یادآوری فعال",
    body: "به‌جای دوباره‌خواندن، پاسخ را از حافظه بیرون بکش. حتی یادآوریِ ناموفق هم یادگیریِ بعدی را تقویت می‌کند.",
    app: "در این اپ: تمرین‌های معنی‌یابی، شنیداری، املای واژه و فلش‌کارت؛ در همه‌شان اول پاسخ را حدس بزن.",
    sources: [{ label: "The Learning Scientists – FAQ", url: "https://www.learningscientists.org/faq" }],
  },
  {
    title: "درهم‌آمیزی",
    body: "واژه‌های درس‌های مختلف را قاطی تمرین کن تا شبیه‌ها را از هم تشخیص دهی.",
    app: "در این اپ: تمرین با محدوده‌ی «همه‌ی ۵۰۴ واژه» به‌جای فقط درس جاری.",
    sources: [{ label: "The Learning Scientists – Interleaving", url: learningScientists }],
  },
  {
    title: "چندحسی: بشنو، بگو، بنویس",
    body: "واژه را بشنو، بلند تکرار کن و بنویس؛ هر حس یک مسیر جدا برای یادآوری می‌سازد.",
    app: "در این اپ: «تمرین ۱۰ ثانیه‌ای» در کارت نکته و تمرین شنیداری.",
    sources: [
      { label: "The Learning Scientists – Dual Coding", url: learningScientists },
      { label: "sam212kh/vocab – Listen & Repeat", url: "https://github.com/sam212kh/vocab" },
    ],
  },
  {
    title: "واژه‌های سخت",
    body: "واژه‌ای که دوبار اشتباه می‌شود را جدا کن و بیشتر تمرین بده؛ در Anki به آن leech می‌گویند.",
    app: "در این اپ: نشان‌کردن واژه‌ها و بازگشتِ واژه‌ی اشتباه به روز اولِ مرور.",
    sources: [{ label: "Anki Manual – Leeches", url: "https://docs.ankiweb.net/studying.html#leeches" }],
  },
];

function SourceLinks({ sources }: { sources: Source[] }) {
  return (
    <div className="source-links">
      <span className="source-links-label">منبع</span>
      {sources.map((source) => (
        <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
          {source.label}
          <Icon name="external" size={12} />
        </a>
      ))}
    </div>
  );
}

export function MemoryTipCard({
  word,
  memory,
  onSpeak,
  speakingKey,
  onOpenMethods,
}: {
  word: string;
  memory: MemoryHook;
  onSpeak: (text: string, key: string) => void;
  speakingKey: string | null;
  onOpenMethods: (technique: TechniqueId) => void;
}) {
  const technique = techniqueById[memory.t] ?? TECHNIQUES[0];
  const [done, setDone] = useState<boolean[]>([false, false, false]);
  const allDone = done.every(Boolean);

  useEffect(() => {
    setDone([false, false, false]);
  }, [word]);

  function toggleStep(index: number) {
    setDone((current) => current.map((value, position) => (position === index ? !value : value)));
  }

  return (
    <section className={`memory-tip technique-${technique.id}`} aria-label="نکته‌ی یادگیری">
      <div className="memory-tip-head">
        <span className="memory-chip">
          <span className="memory-chip-dot" />
          {technique.title}
        </span>
        <button className="memory-methods-link" onClick={() => onOpenMethods(technique.id)}>
          این روش چرا جواب می‌دهد؟
          <Icon name="chevron" size={13} />
        </button>
      </div>

      <p className="memory-cue">{memory.cue}</p>
      <p className="memory-scene">{memory.scene}</p>

      <div className="memory-drill">
        <div className="memory-drill-head">
          <span className="memory-drill-title"><Icon name="target" size={15} /> تمرین ۱۰ ثانیه‌ای</span>
          <button
            className={`memory-listen ${speakingKey === "memory" ? "is-speaking" : ""}`}
            onClick={() => onSpeak(word, "memory")}
            aria-label={`شنیدن تلفظ ${word}`}
          >
            <Icon name="speaker" size={15} />
            بشنو
          </button>
        </div>
        <ol className="memory-steps">
          {technique.steps.map((step, index) => (
            <li key={step}>
              <button
                className={`memory-step ${done[index] ? "done" : ""}`}
                onClick={() => toggleStep(index)}
                aria-pressed={done[index]}
              >
                <span className="memory-step-check">{done[index] ? <Icon name="check" size={13} /> : toFaNumber(index + 1)}</span>
                {step}
              </button>
            </li>
          ))}
        </ol>
        <p className={`memory-status ${allDone ? "complete" : ""}`} aria-live="polite">
          {allDone ? "در حافظه‌ات نشست. فردا در «مرور امروز» دوباره می‌بینی‌اش." : "هر قدم را که انجام دادی علامت بزن."}
        </p>
      </div>
    </section>
  );
}

export function MethodsSheet({
  open,
  initialTechnique,
  onClose,
}: {
  open: boolean;
  initialTechnique?: TechniqueId | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"words" | "sessions">("words");
  const [selected, setSelected] = useState<TechniqueId>(initialTechnique ?? "sound");

  useEffect(() => {
    if (!open) return;
    if (initialTechnique) {
      setSelected(initialTechnique);
      setTab("words");
    }
  }, [open, initialTechnique]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  if (!open) return null;

  const current = techniqueById[selected] ?? TECHNIQUES[0];

  return (
    <div className="methods-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="methods-sheet" role="dialog" aria-modal="true" aria-labelledby="methods-title">
        <header className="methods-header">
          <div>
            <p className="eyebrow">جعبه‌ابزار حافظه</p>
            <h2 id="methods-title">روش‌های یادگیری</h2>
          </div>
          <button className="methods-close" onClick={onClose} aria-label="بستن">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="methods-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "words"} className={tab === "words" ? "active" : ""} onClick={() => setTab("words")}>
            تکنیک هر واژه
          </button>
          <button role="tab" aria-selected={tab === "sessions"} className={tab === "sessions" ? "active" : ""} onClick={() => setTab("sessions")}>
            روش‌های تمرین
          </button>
        </div>

        {tab === "words" ? (
          <div className="methods-body">
            <p className="methods-lead">
              برای هر واژه یک «قلابِ حافظه» نوشته شده که با یکی از این هفت تکنیک ساخته شده است. تکنیک را انتخاب کن تا طرز کار و دلیلش را ببینی.
            </p>
            <div className="methods-grid">
              {TECHNIQUES.map((item) => (
                <button
                  key={item.id}
                  className={`method-pick technique-${item.id} ${selected === item.id ? "active" : ""}`}
                  onClick={() => setSelected(item.id)}
                  aria-pressed={selected === item.id}
                >
                  <span className="memory-chip-dot" />
                  {item.title}
                </button>
              ))}
            </div>
            <article className={`method-card technique-${current.id}`}>
              <h3>{current.title}</h3>
              <p className="method-tagline">{current.tagline}</p>
              <ol className="method-steps">
                {current.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
              <p className="method-note">{current.note}</p>
              <SourceLinks sources={current.sources} />
            </article>
          </div>
        ) : (
          <div className="methods-body">
            <p className="methods-lead">
              این پنج روش درباره‌ی «چگونه خواندن» هستند، نه «چه را خواندن». قوی‌ترین شواهد پژوهشی برای مرور فاصله‌دار و یادآوری فعال است.
            </p>
            <div className="methods-list">
              {SESSION_METHODS.map((method) => (
                <article className="method-card" key={method.title}>
                  <h3>{method.title}</h3>
                  <p className="method-tagline">{method.body}</p>
                  <p className="method-app"><Icon name="check" size={14} /> {method.app}</p>
                  <SourceLinks sources={method.sources} />
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
