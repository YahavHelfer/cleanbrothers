"use client";

import { useRef, useState } from "react";
import { briefMessage, questions, type Answers } from "@/content/property-brief";
import { propertyCleaningServices, type PropertyCleaningKey } from "@/content/property-cleaning-services";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import styles from "./PropertyGuide.module.css";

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
    requestAnimationFrame(() => {
      const heading = title.current;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      if (heading.getBoundingClientRect().top < 96 || heading.getBoundingClientRect().top > window.innerHeight * 0.48) {
        heading.closest("section")?.scrollIntoView({ block: "start" });
      }
    });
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
      <div className={styles.top}><strong>{propertyCleaningServices.find(s => s.key === service)?.label}</strong><span>{percent}%</span></div>
      <div className={styles.track} role="progressbar" aria-label="התקדמות בשאלון" aria-valuenow={percent}><div style={{ width: percent + "%" }} /></div>
      <small>{step ? editing ? "עריכת פרטים" : "שאלה " + (index + 1) + " מתוך " + steps.length : "הפרטים מוכנים לשליחה"}</small>
      <h2 ref={title} tabIndex={-1}>{step ? step.title : "נעבור על הפרטים לפני השליחה"}</h2>
      {step ? <>
        <p>{step.id === "rooms" ? "כולל הסלון, בלי המטבח וחדרי הרחצה." : step.id === "area" ? "אפשר לבחור הערכה, בלי מרפסות וחצר." : "בחרו תשובה כדי להמשיך. אין צורך להזין שם או טלפון."}</p>
        <div className={styles.options} key={step.id}>
          {step.choices.map((choice, i) => <button type="button" key={choice} aria-pressed={answers[step.id] === i} onClick={() => choose(i)}>{choice}</button>)}
        </div>
        <div className={styles.nav}>{index > 0 && <button type="button" onClick={() => go(index - 1)}>→ חזרה</button>}
          <a href="#cleaning-tour">מה כולל הניקיון? ←</a></div>
      </> : <>
        <div className={styles.summary}>
          {steps.map((item, i) => <button type="button" key={item.id} onClick={() => go(i, true)}>{item.label} · {item.choices[answers[item.id]]} ✎</button>)}
        </div>
        <p>לחצו על פרט כדי לשנות אותו. בוואטסאפ תוכלו לצרף סרטון של 20–30 שניות מהבית ולציין את היישוב והמועד הרצוי.</p>
        {message && !review ? <a className={styles.send} data-whatsapp-service={service} data-whatsapp-location="quote" data-property-brief={code}
          href={buildDirectWhatsAppLink(message)}>פתיחת בקשת המחיר בוואטסאפ ←</a> :
          <details><summary>תצוגה מקדימה של ההודעה</summary><p style={{ whiteSpace: "pre-line" }}>{message}</p></details>}
        <small>ההודעה תישלח רק כשתלחצו על שליחה בוואטסאפ.</small>
      </>}
    </section>
  </div>;
}
