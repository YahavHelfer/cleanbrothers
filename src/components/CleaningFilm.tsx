"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CleaningFilm.module.css";

const films = {
  ac: {
    title: "איך מנקים מזגן עילי?",
    steps: [
      [0, "הוצאת המסננים", "פותחים את חזית המזגן ומוציאים את המסננים לניקוי בנפרד."],
      [3.034, "פירוק המעטפת", "מסירים את חלקי הפלסטיק כדי להגיע לחלקים הפנימיים של המזגן."],
      [6, "התקנת כיסוי איסוף", "פורסים כיסוי סביב המזגן כדי לאסוף את מי השטיפה ולהגן על הקיר."],
      [7.867, "ריסוס חומר ניקוי", "מרססים חומר ניקוי מתאים כדי לשחרר את הלכלוך שהצטבר בפנים."],
      [11.867, "שטיפה יסודית", "שוטפים את הלכלוך ואת שאריות חומר הניקוי אל כיסוי האיסוף."],
      [16.134, "ניגוב והרכבה מחדש", "מנגבים את פתח האוויר, מחזירים את המעטפת למקום וסוגרים את החזית."],
      [19.5, "אחרי הניקוי", "כך נראה פתח האוויר בסיום העבודה. בהמשך העמוד תוכלו להשוות אותו לצילום מלפני הניקוי."],
    ],
  },
  "ac-results": {
    title: "ניקוי מזגן לפני ואחרי",
    steps: [
      [0, "פתח האוויר מקרוב", "למעלה רואים את הלכלוך על התריסים לפני הניקוי. למטה רואים את פתח האוויר לאחר הניקוי."],
      [2.534, "ריסוס ושטיפה", "בחלק העליון רואים את חומר הניקוי על המזגן. בחלק התחתון רואים את השטיפה."],
      [5.134, "הלכלוך במי השטיפה", "בזמן השטיפה הלכלוך מתנקז עם המים דרך כיסוי האיסוף. למעלה רואים את המים שאספנו בעבודה הזו."],
      [7.7, "התוצאה", "השוו את התריסים בחלק העליון לתריסים הנקיים בחלק התחתון."],
    ],
  },
  walkthrough: {
    title: "איך נראה ניקיון יסודי בבית?",
    steps: [
      [0, "היכרות עם הבית", "עוברים יחד על החדרים, מזהים משטחים רגישים ומסכמים מה חשוב לכם לנקות."],
      [3, "דלתות ומשקופים", "מנגבים את הדלתות ומנקים את הידיות, המשקופים והקצה העליון של הדלת."],
      [165 / 24, "חלונות ומסילות", "שואבים אבק מהמסילות, מנקים מסגרות ומבריקים את הזכוכית במקומות שיש אליהם גישה בטוחה."],
      [258 / 24, "המטבח", "מנקים את משטח העבודה, הכיור וחזיתות הארונות. כשהארונות ריקים אפשר לנקות גם את המדפים והמגירות מבפנים."],
      [15, "חדר הרחצה", "מנקים את הזכוכית, החיפויים והברזים ומתאימים את הטיפול באבנית לסוג המשטח."],
      [481 / 24, "הכיור והשירותים", "מנקים את הכיור והברז, את האסלה ואת האזור שמסביב לבסיס שלה."],
      [590 / 24, "קרצוף במכונת פוליש", "בהתאם לסוג הריצוף ולמצבו, מקרצפים את הרצפה במכונה עם מברשת או פד מתאימים."],
      [686 / 24, "שאיבת מי השטיפה", "שואבים את המים עם הלכלוך שהשתחרר בקרצוף."],
      [782 / 24, "ניגוב סופי של הרצפה", "מסיימים בניגוב הרצפה ועוברים יחד על התוצאה לפני המסירה."],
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

export function CleaningFilm({ service = "ac", contactHref = "#contact-form" }: {
  service?: keyof typeof films;
  contactHref?: string;
}) {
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

  return <section id={service === "ac-results" ? "ac-results" : "cleaning-tour"} dir="rtl" className={styles.film} data-film={service} aria-label={title}>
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
      <button type="button" onClick={toggle}>{failed ? "טעינה מחדש" : running ? "Ⅱ השהיה" : "▶ הפעלה"}</button>
    </div>
    <div className={styles.details}>
      {service === "walkthrough" && <strong className={styles.caption}>הדמיית ניקיון · סיור של 38 שניות</strong>}
      <h2>{title}</h2>
      <div role="group" aria-label={`בחירת שלב בסרטון – ${title}`} className={styles.steps}>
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
      <a href={contactHref}>לבקשת הצעת מחיר ←</a>
    </div>
  </section>;
}
