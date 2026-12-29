"use client";

import { recordStage } from "./SiteFunnel";
import { getStoredConsent,subscribeToConsentChanges } from "@/lib/consent";
import { VisitDates, useVisitCalendar, trackBrief } from "./PropertyVisit";
import { personalQuote } from "@/content/property-cleaning-pricing";
import { useEffect, useRef, useState } from "react";
import PropertyDirect from "./PropertyDirect";
import { packages, extras, briefMessage, briefPrice, scope, questions, type Answers } from "@/content/property-brief";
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
  const [date,setDate] = useState("");
  const [remind,setRemind] = useState(false);
  const started = useRef(false);
  const completed = useRef(false);
  const prompted = useRef(false);
  const sent = useRef(false);
  const calendar = useVisitCalendar(!review);
  const price = !step ? briefPrice(service,answers) : "";
  const [plan,setPlan]=useState(0);
  const [extra,setExtra]=useState(extras.map(()=>false));
  const code = steps.map(item => answers[item.id]).join("") + (date ? "~"+date : "") + "!" + plan + extra.map(Number).join("");
  const stepId=step?.id;
  const measured=useRef(new Set<string>());
  useEffect(()=>{
    const node=title.current;
    if(!node || review || editing || !stepId)return;
    const key="seen_"+stepId;
    function see(){
      if(getStoredConsent()!=="accepted" || measured.current.has(key))return;
      measured.current.add(key);
      recordStage(service,key);
    }
    const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting))see()});
    observer.observe(node);
    const off=subscribeToConsentChanges(()=>{
      const box=node.getBoundingClientRect();
      if(box.bottom>0 && box.top<window.innerHeight)see();
    });
    return ()=>{observer.disconnect();off()};
  },[stepId,service,review,editing]);
  useEffect(()=>{
    if(review || !index || !stepId || editing) return;
    function offer(){
      if(prompted.current || sent.current || document.hidden) return;
      prompted.current=true;
      setRemind(true);
      trackBrief("reminder",service,index+1);
    }
    const timer=window.setTimeout(offer,30000);
    function exit(e:MouseEvent){ if(e.clientY<=0 && !e.relatedTarget) offer(); }
    function leave(){ if(!sent.current) trackBrief("leave",service,index+1); }
    document.addEventListener("mouseout",exit);
    window.addEventListener("pagehide",leave);
    return ()=>{clearTimeout(timer);document.removeEventListener("mouseout",exit);window.removeEventListener("pagehide",leave)};
  },[review,index,stepId,editing,service]);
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
    setRemind(false);
    if (!review && !editing) {
      if(getStoredConsent()==="accepted"){
        for(const action of ["seen_","answered_"]){
          const key=action+step.id;
          if(!measured.current.has(key)){
            measured.current.add(key);
            recordStage(service,key);
          }
        }
      }
      if (!started.current) {trackBrief("start",service,1); started.current=true;}
      trackBrief("step",service,index+1);
    }
    const updated = { ...answers, [step.id]: value };
    if (step.id==="outside" && !value) setExtra(extra.map((v,i)=>i===3?false:v));
    if (step.id === "type" && value === 0) delete updated.levels;
    setAnswers(updated);
    const list = questions(service, updated);
    const missing = list.findIndex(item => updated[item.id] === undefined);
    if (!review && missing < 0 && !completed.current) {
      trackBrief(briefPrice(service,updated)===personalQuote?"personal":"estimate",service,list.length);
      completed.current=true;
    }
    go(editing ? (missing < 0 ? list.length : missing) : index + 1, editing && missing >= 0);
  }
  return <div data-clarity-mask="true" className={styles.guide} dir="rtl">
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
        {remind && !review && <aside className={styles.offer}>
          <button type="button" aria-label="סגירה" onClick={()=>setRemind(false)}>×</button>
          <strong>מעדיפים לדלג על השאלות?</strong>
          <p>שלחו סרטון קצר של הנכס ונבדוק מה דרוש.</p>
          <a data-whatsapp-service={service} data-whatsapp-location="quote" href={buildDirectWhatsAppLink(propertyCleaningServices.find(s=>s.key===service)!.whatsapp)}
            onClick={()=>{sent.current=true;trackBrief("skip",service,index+1)}}>מעבר ישיר לוואטסאפ ←</a>
        </aside>}
        <div className={styles.nav}>{index > 0 && <button type="button" onClick={() => go(index - 1)}>→ חזרה</button>}
          <a href="#cleaning-tour">מה כולל הניקיון? ←</a></div>
      </> : <>
        <div className={styles.result}>
          <strong>{price===personalQuote?"נכין לכם הצעה אישית":"מחירון כללי לפי מספר חדרים, כולל מע״מ"}</strong>
          {price!==personalQuote && <b>{price}</b>}
          {price !== personalQuote && <p>מחיר הפתיחה מתאים לדירה קטנה עם לכלוך קל. <a href="#property-calculator-title">בדקו טווח לפי השטח ומצב הדירה במחשבון</a>.</p>}
          <p>{price===personalQuote?"כדי לתמחר את הנכס נבדוק יחד את השטח והיקף העבודה. אפשר לצרף סרטון בוואטסאפ.":scope}</p>
        </div>
        <div className={styles.summary}>
          {steps.map((item, i) => <button type="button" key={item.id} onClick={() => go(i, true)}>{item.label} · {item.choices[answers[item.id]]} ✎</button>)}
        </div>
        <p>לחצו על פרט כדי לשנות אותו.</p>
        <fieldset className={styles.plans}><legend>מה תרצו שנכלול בהצעה?</legend>
          {packages.map((name,i)=><label key={name}><input type="radio" name={"plan-"+service} checked={plan===i} onChange={()=>setPlan(i)}/>{name}</label>)}
        </fieldset>
        <fieldset className={styles.plans}><legend>שירותים נוספים באותו ביקור</legend>
          {extras.map((name,i)=>i===3 && !answers.outside?null:<label key={name}><input type="checkbox" checked={extra[i]} onChange={()=>setExtra(extra.map((v,j)=>i===j?!v:v))}/>{name}</label>)}
        </fieldset>
        <small>הטווח מתייחס לניקיון פנים בלבד. חלונות, פנים ארונות ותוספות יתומחרו בנפרד ויבוצעו רק באישורכם.</small>
        {!review && <VisitDates calendar={calendar} date={date} onChange={day=>{setDate(day);if(day) trackBrief("date",service,index)}}/>}
        {message && !review && <PropertyDirect service={propertyCleaningServices.find(x=>x.key===service)!.id} code={code} onSaved={()=>{sent.current=true}}/>}
        {message && !review ? <a className={styles.send} data-whatsapp-service={service} data-whatsapp-location="quote" data-property-brief={code}
          onClick={()=>{sent.current=true;trackBrief("whatsapp",service,index)}} href={buildDirectWhatsAppLink(message)}>פתיחת בקשת המחיר בוואטסאפ ←</a> :
          <details><summary>תצוגה מקדימה של ההודעה</summary><p style={{ whiteSpace: "pre-line" }}>{message}</p></details>}
        <small>ההודעה תישלח רק כשתלחצו על שליחה בוואטסאפ.</small>
      </>}
    </section>
  </div>;
}
