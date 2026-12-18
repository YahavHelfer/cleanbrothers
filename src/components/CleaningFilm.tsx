"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CleaningFilm.module.css";

const films = {
  ac: {
    title: "איך מנקים מזגן עילי?",
    steps: [
      [0, "פירוק הפלסטיקה", "אחרי ניתוק החשמל מסירים את המעטפת כדי להגיע לסוללה."],
      [3, "התקנת כיסוי", "פורסים כיסוי איסוף סביב המזגן כדי להוביל את מי השטיפה לכלי ניקוז."],
      [5.5, "ריסוס חומר ניקוי", "מרססים את הסוללה בחומר שמתאים למזגן כדי לשחרר לכלוך שהצטבר בין הצלעות."],
      [9.5, "שטיפה", "שוטפים את הסוללה בצורה מבוקרת. המים ושאריות הלכלוך מתנקזים לכיסוי."],
      [14, "הרכבה מחדש", "מסירים את הכיסוי, מחזירים את חלקי הפלסטיקה למקום ובודקים את פעולת המזגן."],
    ],
  },
  sofa: {
    title: "איך מנקים ספה מבד?",
    steps: [
      [0, "הגעה ובדיקת הבד", "מכינים את מכונת הניקוי ובודקים את סוג הריפוד ואת התאמת החומר באזור נסתר."],
      [2.2, "ריסוס חומר ניקוי", "מפזרים את חומר הניקוי על הריפוד ומתמקדים באזורי הישיבה ובכתמים."],
      [5.25, "הברשה בפולישר", "בבדים מתאימים עוברים עם מברשת מסתובבת כדי לשחרר לכלוך מבין הסיבים."],
      [9.6, "הזרקה ושאיבה", "ראש המכונה מזרים מים לריפוד ושואב בחזרה את המים עם הלכלוך ושאריות החומר."],
      [14.65, "בישום וייבוש", "מסיימים בבישום עדין לפי העדפה ומשאירים את הספה להתייבש באוויר."],
    ],
  },
} as const;

export function CleaningFilm({ service }: { service: keyof typeof films }) {
  const { title, steps } = films[service];
  const player = useRef<HTMLVideoElement>(null);
  const manualPause = useRef(false);
  const pending = useRef<number | null>(null);
  const [chapter, setChapter] = useState(0);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = player.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function update() {
      if (!visible || document.hidden || motion.matches || manualPause.current) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .4;
      if (visible && video.preload === "none") video.preload = "auto";
      update();
    }, { threshold: [0, .4] });
    observer.observe(video);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  function toggle() {
    const video = player.current!;
    if (failed) {
      setFailed(false);
      video.load();
    }
    manualPause.current = !video.paused;
    if (video.paused) video.play().catch(() => setRunning(false));
    else video.pause();
  }

  return <section id="cleaning-tour" dir="rtl" className={styles.film} aria-label={title}>
    <div className={styles.screen}>
      <video src={`/tour/${service}.mp4`} ref={player} muted playsInline preload="none" aria-label={title}
        onPlaying={() => setRunning(true)} onPause={() => setRunning(false)}
        onError={() => { setRunning(false); setFailed(true); }}
        onEnded={() => { manualPause.current = true; setRunning(false); }}
        onLoadedMetadata={({ currentTarget }) => {
          if (pending.current !== null) {
            currentTarget.currentTime = pending.current;
            pending.current = null;
          }
        }}
        onTimeUpdate={({ currentTarget }) => {
          if (currentTarget.seeking || pending.current !== null) return;
          const time = currentTarget.currentTime;
          setChapter(steps.filter(([at]) => at <= time).length - 1);
        }} />
      <span>Clean Brothers · הדמיית תלת־ממד</span>
      <button type="button" onClick={toggle}>{failed ? "טעינה מחדש" : running ? "Ⅱ השהיה" : "▶ הפעלה"}</button>
    </div>
    <div className={styles.details}>
      <h2>{title}</h2>
      <div role="group" aria-label="בחירת שלב בסרטון" className={styles.steps}>
        {steps.map(([at, label], i) => <button type="button" key={at} aria-pressed={chapter === i} aria-label={label}
          onClick={() => {
            const video = player.current!;
            setChapter(i);
            if (video.readyState === 0) {
              pending.current = at;
              video.preload = "auto";
            } else video.currentTime = at;
          }}>{i + 1}</button>)}
      </div>
      <h3>{steps[chapter][1]}</h3>
      <p>{steps[chapter][2]}</p>
      <a href="#contact-form">לבקשת הצעת מחיר ←</a>
    </div>
  </section>;
}
