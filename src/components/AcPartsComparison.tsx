"use client";

import { useState } from "react";
import styles from "./TeamCleaningTour.module.css";

const parts = [
  ["blower", "מאיץ"], ["coil", "סוללת המאייד"],
  ["filter", "פילטר"], ["outlet", "פתח יציאת האוויר"],
] as const;

export function AcPartsComparison() {
  const [part, setPart] = useState<string>("blower");
  const [percent, setPercent] = useState(50);
  return <section className={styles.tour} dir="rtl" aria-label="השוואת רכיבי המזגן">
    <header><h2>לפני ואחרי הניקוי</h2><span>המחשת AI</span></header>
    <nav aria-label="בחירת רכיב להשוואה">{parts.map(([key, label]) =>
      <button type="button" key={key} aria-pressed={key === part} onClick={() => setPart(key)}>{label}</button>)}</nav>
    <div className={styles.compare}>
      <img src={`/tour/ac/${part}-before.webp`} loading="lazy" alt="לפני הניקוי" />
      <img src={`/tour/ac/${part}-after.webp`} loading="lazy" alt="לאחר הניקוי" style={{clipPath: `inset(0 ${100 - percent}% 0 0)`}} />
      <span aria-hidden="true" style={{left: `${percent}%`}} />
    </div>
    <label>השוואה בין לפני הניקוי (מימין) לאחריו (משמאל)
      <input dir="ltr" type="range" min="0" max="100" value={percent} onChange={e => setPercent(Number(e.target.value))}
        aria-valuetext={`${percent}% לאחר הניקוי`} style={{display:"block", width:"100%", minHeight:44}} />
    </label>
  </section>;
}
