"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CleaningFilm.module.css";

const films = {
  ac: {
    title: "איך מנקים מזגן עילי?",
    steps: [
      [0, "פירוק הפלסטיקה", "אחרי ניתוק החשמל מסירים את המעטפת כדי להגיע לסוללה."],
      [2.584, "התקנת כיסוי", "פורסים כיסוי איסוף סביב המזגן כדי להוביל את מי השטיפה לכלי ניקוז."],
      [5.042, "ריסוס חומר ניקוי", "מרססים את הסוללה בחומר שמתאים למזגן כדי לשחרר לכלוך שהצטבר בין הצלעות."],
      [7.084, "שטיפה", "שוטפים את הסוללה בצורה מבוקרת. המים ושאריות הלכלוך מתנקזים לכיסוי."],
      [10.042, "הרכבה מחדש", "מסירים את הכיסוי, מחזירים את חלקי הפלסטיקה למקום ובודקים את פעולת המזגן."],
    ],
  },
  sofa: {
    title: "איך מנקים ספה מבד?",
    steps: [
      [0, "לפני הניקוי", "בודקים את סוג הבד ומזהים את הכתמים ואת אזורי הישיבה שדורשים טיפול מיוחד."],
      [2.6, "ריסוס חומר ניקוי", "מרססים על הריפוד חומר ניקוי שמתאים לסוג הבד."],
      [5.034, "הברשה בפולישר", "בבדים מתאימים משתמשים במברשת מסתובבת כדי לשחרר לכלוך מבין הסיבים."],
      [8.634, "הזרקה ושאיבה", "המכונה מזריקה מים לריפוד ושואבת אותם בחזרה עם הלכלוך ושאריות חומר הניקוי."],
      [13.034, "בישום עדין", "לפי בחירתכם, מסיימים בבישום עדין של הריפוד."],
      [15.034, "אחרי הניקוי", "זו התוצאה בסלון שצילמנו. לפני שחוזרים לשבת על הספה נותנים לריפוד להתייבש."],
    ],
  },
} as const;

export function CleaningFilm({ service = "ac" }: { service?: keyof typeof films }) {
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

  return <section id="cleaning-tour" dir="rtl" className={styles.film} data-film={service} aria-label={title}>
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
      {service === "ac" && <span>Clean Brothers · הדמיית AI</span>}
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
            manualPause.current = false;
            video.play().catch(() => setRunning(false));
          }}>{i + 1}</button>)}
      </div>
      <h3>{steps[chapter][1]}</h3>
      <p>{steps[chapter][2]}</p>
      <a href="#contact-form">לבקשת הצעת מחיר ←</a>
    </div>
  </section>;
}
