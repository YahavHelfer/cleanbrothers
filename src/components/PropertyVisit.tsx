"use client";
import {recordStage} from "./SiteFunnel";
import { useEffect, useState } from "react";
import { hasAnalyticsConsent } from "@/lib/consent";
import { GA4_MEASUREMENT_ID } from "@/lib/google-analytics";
import styles from "./PropertyGuide.module.css";

type Calendar = {
  dates: string[];
  recent: { month: string; kind: "after"|"before"|"contractor"; total: number }[];
};
export function useVisitCalendar(active:boolean) {
  const [data,set] = useState<Calendar|null>();
  useEffect(()=>{
    if(!active) return;
    const controller = new AbortController();
    fetch("/api/booking?view=property",{cache:"no-store",signal: controller.signal})
      .then(r=>r.ok ? r.json() : null)
      .then(value=>{ if(!controller.signal.aborted) set(value?.dates && value?.recent ? value : null); })
      .catch(()=>{ if(!controller.signal.aborted) set(null); });
    return ()=>controller.abort();
  },[active]);
  return data;
}
const monthLabel = new Intl.DateTimeFormat("he-IL",{month:"long",year:"numeric",timeZone:"Asia/Jerusalem"});
const dateLabel = new Intl.DateTimeFormat("he-IL",{weekday:"short",day:"numeric",month:"numeric",timeZone:"Asia/Jerusalem"});
const services = {after:"אחרי שיפוץ", before:"לפני אכלוס",contractor:"דירות מקבלן"};
export function RecentVisits({calendar}:{calendar?:Calendar|null}){
  if(!calendar?.recent.length) return null;
  return <aside className={styles.recent} aria-label="עבודות ניקיון בתים שהושלמו">
    <h3>עבודות ניקיון בתים שהשלמנו</h3>
    {calendar.recent.map(r=><div key={r.month+r.kind}>
      <strong>{services[r.kind]}{r.total>1 && " · "+r.total+" עבודות"}</strong>
      <span>{monthLabel.format(new Date(r.month))}</span>
    </div>)}
  </aside>;
}
export function VisitDates({calendar,date,onChange}:{calendar?:Calendar|null;date:string;onChange:(day:string)=>void}){
  if(!calendar?.dates.length) return <p>{calendar===undefined?"בודקים מועדים ביומן…":"לתיאום ידני אפשר לציין בהודעה מתי נוח לכם."}</p>;
  return <fieldset className={styles.visit}>
    <legend>מתי נוח לכם? <small>לא חובה</small></legend>
    <p>ימים שבהם היומן פנוי כרגע בין 08:00 ל־16:00. הבחירה היא בקשה בלבד והצוות יאשר לפי היישוב והיקף העבודה.</p>
    <div className={styles.summary}>
      {calendar.dates.map(day=><button key={day} type="button" aria-pressed={date===day} onClick={()=>onChange(day===date?"":day)}>{dateLabel.format(new Date(day))}</button>)}
    </div>
  </fieldset>;
}
export function trackBrief(action:"start"|"step"|"estimate"|"personal"|"date"|"whatsapp"|"skip"|"leave"|"reminder",service:string,step:number){
  try{
    if(action==="start")recordStage(service,"brief_start");
    if(action==="personal"||action==="estimate")recordStage(service,"brief_finish");
    if(hasAnalyticsConsent() && typeof window.gtag==="function"){
      window.gtag("event","brief_"+action,{send_to:GA4_MEASUREMENT_ID,service,step_number:step,page_path:"/"+service});
    }
  }catch{ /* Optional measurement must never interrupt a quote. */ }
}
