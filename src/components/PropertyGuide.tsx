"use client";

import { useRef, useState } from "react";
import { briefMessage, questions, type Answers } from "@/content/property-brief";
import { propertyCleaningServices, type PropertyCleaningKey } from "@/content/property-cleaning-services";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import styles from "./PropertyGuide.module.css";

const tour = [
  ["היכרות עם הבית", "עוברים יחד על החדרים, מזהים משטחים רגישים ומסכמים מה חשוב לכם לנקות."],
  ["דלתות ומשקופים", "מנגבים את הדלתות משני הצדדים ומנקים ידיות, משקופים ואת הקצה העליון של הדלת."],
  ["חלונות ומסילות", "שואבים אבק מהמסילות, מנקים מסגרות ומבריקים את הזכוכית במקומות שיש אליהם גישה בטוחה."],
  ["המטבח", "מנקים את משטח העבודה, הכיור וחזיתות הארונות. בארונות ריקים עוברים גם על המדפים והמגירות מבפנים."],
  ["חדר הרחצה", "מנקים את הזכוכית, החיפויים והברזים ומתאימים את הטיפול באבנית לסוג המשטח."],
  ["השירותים", "מנקים את האסלה, לחצן ההדחה, הכיור והאזורים שמסביב לבסיס האסלה."],
  ["הרצפה והפנלים", "מסיימים בשאיבה ובניקוי שמתאים לסוג הריצוף, ועוברים יחד על התוצאה לפני המסירה."],
];

function Tour() {
  const [slide, setSlide] = useState(0);
  const start = useRef<[number, number] | null>(null);
  const next = tour[slide + 1];
  return <section className={styles.tour} aria-label="סיור בשלבי הניקיון" id="property-tour"
    onTouchStart={e => { start.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
    onTouchEnd={e => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current[0];
      const dy = e.changedTouches[0].clientY - start.current[1];
      start.current = null;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5))
        setSlide(Math.min(tour.length - 1, Math.max(0, slide + Math.sign(dx))));
    }}>
    <div className={styles.photo}>
      <div key={slide} style={slide === 6 ? { backgroundImage: "url(/images/guide-floor.webp)", backgroundSize: "cover", backgroundPosition: "center 65%" }
        : { backgroundPosition: (slide % 2) * 100 + "% " + Math.floor(slide / 2) * 50 + "%" }} />
      <span>סיור בבית · {slide + 1} מתוך {tour.length}</span>
      {slide < 6 && <small>הדמיה</small>}
    </div>
    <div className={styles.copy} aria-live="polite">
      <h2>{tour[slide][0]}</h2><p>{tour[slide][1]}</p>
    </div>
    <nav aria-label="מעבר בין שלבי הניקיון">
      <button disabled={!slide} onClick={() => setSlide(slide - 1)} aria-label="לשלב הקודם">→</button>
      {next ? <button className={styles.action} onClick={() => setSlide(slide + 1)}>הבא · {next[0]} ←</button>
        : <a className={styles.action} href="#property-brief">לשאלון הצעת מחיר</a>}
      <a href="#property-pricing">{next ? "דלגו" : "למחירון"}</a>
    </nav>
  </section>;
}

export function PropertyGuide({ service, review }: { service: PropertyCleaningKey; review: boolean }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const steps = questions(service, answers);
  const step = steps[index];
  const code = steps.map(item => answers[item.id]).join("");
  const message = !step && briefMessage(service, code);
  const percent = Math.round(100 * index / steps.length);
  function go(to: number, edit = false) {
    setIndex(to);
    setEditing(edit);
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }
  function choose(value: number) {
    const updated = { ...answers, [step.id]: value };
    if (step.id === "type" && value === 0) delete updated.levels;
    setAnswers(updated);
    const list = questions(service, updated);
    const missing = list.findIndex(item => updated[item.id] === undefined);
    go(editing ? (missing < 0 ? list.length : missing) : index + 1, editing && missing >= 0);
  }
  return <div className={styles.guide} dir="rtl">
    <section id="property-brief" className={styles.card} aria-label="שאלון להצעת מחיר">
      <header><strong>{propertyCleaningServices.find(s => s.key === service)?.label}</strong><span>{percent}%</span></header>
      <div className={styles.track}><div style={{ width: percent + "%" }} /></div>
      <small>{step ? editing ? "עריכת פרטים" : "שאלה " + (index + 1) + " מתוך " + steps.length : "כל הפרטים מוכנים"}</small>
      <h2 ref={title} tabIndex={-1}>{step ? step.title : "נעבור על הפרטים לפני השליחה"}</h2>
      {step ? <>
        <p>{step.id === "rooms" ? "כולל הסלון, בלי המטבח וחדרי הרחצה." : step.id === "area" ? "אפשר לבחור הערכה, בלי מרפסות וחצר." : "בחרו תשובה כדי להמשיך. אין צורך בשם או בטלפון."}</p>
        <div className={styles.options} key={step.id}>
          {step.choices.map((choice, i) => <button type="button" key={choice} aria-pressed={answers[step.id] === i} onClick={() => choose(i)}>{choice}</button>)}
        </div>
        <footer>{index > 0 && <button onClick={() => go(index - 1)}>→ חזרה</button>}
          <a href="#property-tour">מה כולל הניקיון? ←</a></footer>
      </> : <>
        <div className={styles.summary}>
          {steps.map((item, i) => <button key={item.id} onClick={() => go(i, true)}>{item.label} · {item.choices[answers[item.id]]} ✎</button>)}
        </div>
        <p>לחצו על פרט כדי לשנות אותו. בוואטסאפ תוכלו לצרף סרטון של 20–30 שניות מהבית ולציין את היישוב והמועד הרצוי.</p>
        {message && !review ? <a className={styles.send} data-whatsapp-service={service} data-whatsapp-location="quote" data-property-brief={code}
          href={buildDirectWhatsAppLink(message)}>לפתיחת ההודעה בוואטסאפ ←</a> :
          <details><summary>תצוגה מקדימה של ההודעה</summary><p style={{ whiteSpace: "pre-line" }}>{message}</p></details>}
        <small>ההודעה תישלח רק כשתלחצו על שליחה בוואטסאפ.</small>
      </>}
    </section>
    <Tour />
  </div>;
}
