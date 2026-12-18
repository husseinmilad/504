import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { toFaNumber } from "./format";
import type { MemoryHook } from "./MemoryTip";

export type ReviewWord = {
  id: string;
  word: string;
  senses: string[];
  examples: { en: string; fa: string }[];
  memory: MemoryHook;
};

export function ReviewSession({
  words,
  onGrade,
  onFinish,
  onSpeak,
  speakingKey,
}: {
  words: ReviewWord[];
  onGrade: (wordId: string, ok: boolean) => void;
  onFinish: (correct: number, total: number) => void;
  onSpeak: (text: string, key: string) => void;
  speakingKey: string | null;
}) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(0);
  const current = words[index];
  const finished = index >= words.length;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === " " || event.key === "Enter") {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        if (!revealed) setRevealed(true);
      }
      if (revealed && (event.key === "1" || event.key === "2")) {
        grade(event.key === "2");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function grade(ok: boolean) {
    if (!current) return;
    if (ok) setCorrect((value) => value + 1);
    onGrade(current.id, ok);
    setRevealed(false);
    setIndex((value) => value + 1);
  }

  if (finished) {
    return (
      <section className="review-session">
        <article className="review-card review-summary">
          <div className="review-summary-mark"><Icon name="check" size={26} /></div>
          <p className="eyebrow">مرور امروز تمام شد</p>
          <h2>{toFaNumber(words.length)} واژه مرور شدی</h2>
          <p>
            {toFaNumber(correct)} واژه را به یاد آوردی{words.length - correct > 0 ? ` و ${toFaNumber(words.length - correct)} واژه فردا دوباره می‌آید` : ""}.
            واژه‌های به‌یادآمده با فاصله‌ی طولانی‌تر زمان‌بندی شدند.
          </p>
          <button className="review-primary" onClick={() => onFinish(correct, words.length)}>بازگشت به یادگیری</button>
        </article>
      </section>
    );
  }

  return (
    <section className="review-session" aria-label="جلسه‌ی مرور فاصله‌دار">
      <div className="review-progress">
        <span>مرور فاصله‌دار</span>
        <strong>{toFaNumber(index + 1)} از {toFaNumber(words.length)}</strong>
        <div className="progress-track"><span style={{ width: `${(index / words.length) * 100}%` }} /></div>
        <button className="review-quit" onClick={() => onFinish(correct, index)}>پایان مرور</button>
      </div>

      <article className="review-card" key={current.id}>
        <p className="prompt-instruction">{revealed ? "معنی و قلابِ حافظه را ببین؛ آیا به یاد آوردی؟" : "معنی این واژه را در ذهنت بیاور، بعد پاسخ را نشان بده."}</p>
        <div className="review-word-row">
          <h2 lang="en" dir="ltr">{current.word}</h2>
          <button
            className={`word-speaker review-speaker ${speakingKey === "review" ? "is-speaking" : ""}`}
            onClick={() => onSpeak(current.word, "review")}
            aria-label={`شنیدن تلفظ ${current.word}`}
          >
            <Icon name="speaker" size={18} />
          </button>
        </div>

        {revealed ? (
          <div className="review-answer">
            <ol className="review-senses">
              {current.senses.map((sense) => <li key={sense}>{sense}</li>)}
            </ol>
            <p className="review-example" lang="en" dir="ltr">{current.examples[0]?.en}</p>
            <p className="review-hook"><b>{current.memory.cue}</b> — {current.memory.scene}</p>
            <div className="review-grades">
              <button className="review-grade again" onClick={() => grade(false)}><kbd>1</kbd> یادم نبود</button>
              <button className="review-grade good" onClick={() => grade(true)}><kbd>2</kbd> یادم بود</button>
            </div>
          </div>
        ) : (
          <button className="review-primary" onClick={() => setRevealed(true)}>نمایش پاسخ <kbd>Space</kbd></button>
        )}
      </article>
      <p className="review-hint">کلید ۱ = یادم نبود (فردا دوباره)، کلید ۲ = یادم بود (فاصله‌ی بلندتر)</p>
    </section>
  );
}
