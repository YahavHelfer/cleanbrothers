"use client";
import {LeadHero} from "./LeadHero";
import {useEffect,useState} from "react";
import {MINI,miniQuote,verifyMini,type MiniSelection,type MiniSnapshot} from "@/lib/mini-price";
import {miniCities,miniName,miniKey,miniCode,miniMessage,miniMoney as ils} from "@/lib/mini-message";
import {miniEvent} from "@/lib/mini-events";
import {miniCentralServiceAreas} from "@/config/service-areas";
import {miniQuestions,bundle,unit,oneWithDucts} from "@/content/mini-copy";
import {businessConfig} from "@/config/business";
import {buildDirectWhatsAppLink} from "@/lib/whatsapp";
import {GoogleCallTrackingNumber} from "./GoogleCallTrackingNumber";
import {MiniContext} from "./MiniSelection";
import {ContactForm} from "./ContactForm";
import MiniPlayer from "./MiniPlayer";
import "./mini.css";
type Local={city:string;focus:string;intro:string;detail:string;body:string;question:string;answer:string};
type Props={local?:Local;review?:boolean;compact?:boolean;cityName?:string;inlineHome?:boolean};
const initial=miniQuote({systems:1,ducts:"none"});
const storage="cb-mini-visit:"+MINI.version;
const choices:[MiniSelection["ducts"],string][]=[["upTo6","עד 6 בסך הכול"],["over6","יותר מ־6"],["unknown","לא בטוחים כמה"]];
function useVisit(review:boolean){
 const [q,set]=useState<MiniSnapshot>(initial);
 useEffect(()=>{
   function restore(){
    try {const x=sessionStorage.getItem(storage); if(x)set(verifyMini(JSON.parse(x)))}catch{ /* stale choices never supply the price */ }
   }
   restore();window.addEventListener("pageshow",restore);
   return ()=>window.removeEventListener("pageshow",restore);
 },[]);
 function change(p:Partial<MiniSelection>,event:"mini_systems"|"mini_ducts"|"mini_review"){
   const next=miniQuote({...q,...p});
   set(next);
   try {sessionStorage.setItem(storage,JSON.stringify(next))}catch{}
   miniEvent(event,next,review);
   if(next.total===null&&event!=="mini_review")miniEvent("mini_review",next,review)
 }
 return {q,change};
}
export function MiniService({local,review=false,compact=false,cityName="",inlineHome=false}:Props){
 const [city,setCity]=useState(local?.city||cityName);
 const [busy,setBusy]=useState(false),[showWa,wa]=useState(false);
 const {q,change}=useVisit(review);
 const added=["upTo6","over6","unknown"].includes(q.ducts);
 const code=miniCode(q,city), msg=miniMessage(code)!;
 const isOnly=q.ducts==="only";
 const needs=q.total===null;
 useEffect(()=>{
   if(compact||local)return;
   let origin=new URLSearchParams(window.location.search).get("miniCity");
   if(review)try{origin=sessionStorage.getItem("miniFromCity");sessionStorage.removeItem("miniFromCity")}catch{}
   if(origin&&miniCities.includes(origin))setCity(origin);
 },[compact,local]);
 const unlisted=miniCities.includes(city)&&!miniCentralServiceAreas.includes(city==="תל אביב"?"תל אביב-יפו":city);
 function rememberCity(){
   if(compact)try{sessionStorage.setItem("miniFromCity",cityName)}catch{}
 }
 const destination="/"+miniKey+(cityName?"?miniCity="+encodeURIComponent(cityName):"")+"#mini-contact";
 const Header="h2";
 const summary=q.total===null?"נבדוק יחד את הפרטים":ils(q.total);
 const heading=miniName+(local?" ב"+local.city:"");
 const noCount=()=>change({systems:"unknown",ducts:isOnly?"none":q.ducts},"mini_systems");
 const links=<div className="mc-quick">
   {review?<button type="button" onClick={()=>wa(!showWa)} aria-expanded={showWa}>נוסח לוואטסאפ</button>:<a data-mini-visit={code} data-whatsapp-location="quote" data-whatsapp-service={miniKey} href={buildDirectWhatsAppLink(msg)}>WhatsApp</a>}
   <span aria-hidden="true">·</span>
   {review?<span>טלפון בהדגמה</span>:<a href={"tel:"+businessConfig.phoneDisplay}><GoogleCallTrackingNumber/></a>}
  </div>;
 return <MiniContext.Provider value={{snapshot:q,city,setCity,setBusy}}>
 <div className={"mc-root"+(compact?" mc-compact":"")} dir="rtl" data-visit={MINI.version}>
 {!compact&&<LeadHero kind="mini" title={heading} wa={buildDirectWhatsAppLink(msg)} service={miniKey} visit={code} disabled={review}
    city={local?.city} jump="#mini-pricing" label="לחישוב מחיר עם תעלות ובלעדיהן"/>}
 <section className="mc-hero" id="mini-pricing">
  <div className="mc-wrap mc-grid">
   <div className="mc-lead">
    {!compact&&<div className="mc-eyebrow"><i/> ניקוי מזגנים בבית הלקוח {review?" · תצוגה מקדימה":""}</div>}
    <Header>{compact?heading:"כמה יעלה הביקור?"}</Header>
    <div className="mc-rate"><b>{unit}</b> <span>למערכת<br/>מחיר סופי כולל מע״מ</span></div>
    <p className="mc-intro">המחיר כולל שטיפה של המאייד ואמבטיית הניקוז בלחץ מים וניקוי של הפילטרים ופתחי האוויר.</p>
    {unlisted&&<p>התאמת השירות לכתובת ב{city} דורשת בירור עם הצוות לפני תיאום.</p>}
    <div className="mc-box">
     <fieldset disabled={busy}><legend>כמה מערכות מיני מרכזיות יש לנקות?</legend>
     <div className="mc-numbers">
       {([1,2,3,4] as const).map(n=><button key={n} aria-label={n===1?"מערכת אחת":n+" מערכות"} type="button" aria-pressed={!isOnly&&q.systems===n} onClick={()=>change({systems:n,...(isOnly?{ducts:"none" as const}:{})},"mini_systems")}>{n}</button>)}
     </div>
     <div className="mc-extra"><button type="button" aria-pressed={!isOnly&&q.systems==="more"} onClick={()=>change({systems:"more",...(isOnly?{ducts:"none" as const}:{})},"mini_systems")}>יותר מ־4</button>
     <button type="button" onClick={noCount} aria-pressed={!isOnly&&q.systems==="unknown"}>פנייה בלי לבחור כמות</button></div>
     <div className="mc-add">
     <label><input type="checkbox" checked={added} onChange={e=>change({ducts:e.target.checked?"upTo6":"none",ductCount:undefined},"mini_ducts")}/>
      <span><strong>להוסיף ניקוי פנימי של עד 6 תעלות</strong><small>פעם אחת לכל הביקור, גם למספר מערכות</small></span><b>+{bundle}</b></label>
     {added&&<div className="mc-subchoice">
       <p>כמה תעלות יש בכל המערכות יחד?</p>
       <div>{choices.map(([key,label])=><button key={key} type="button" aria-pressed={q.ducts===key} onClick={()=>change({ducts:key,ductCount:undefined},"mini_ducts")}>{label}</button>)}</div>
       {q.ducts==="upTo6"&&<label>מספר מדויק, אם ידוע
        <select value={q.ductCount??""} onChange={e=>change({ductCount:Number(e.target.value)||undefined},"mini_ducts")}><option value="">עד 6</option>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select></label>}
       {q.ducts==="over6"&&<><p>מעל שש תעלות נבדוק התאמה ומחיר בנפרד.</p><label>מספר מדויק, אם ידוע<select value={q.ductCount??""} onChange={e=>change({ductCount:Number(e.target.value)||undefined},"mini_ducts")}><option value="">אחר או לא ידוע</option>{Array.from({length:24},(_,i)=><option key={i+7}>{i+7}</option>)}</select></label></>}
       {q.ducts==="unknown"&&<p>החבילה מתאימה לעד שש תעלות. נבדוק את הכמות יחד, גם בלי תמונה.</p>}
     </div>}
     </div>
     <div className="mc-exceptions">
       <button type="button" aria-pressed={isOnly} onClick={()=>change({ducts:isOnly?"none":"only",ductCount:undefined},"mini_review")}>{isOnly?"חזרה לניקוי מערכת":"תעלות בלבד?"}</button>
       <button type="button" aria-pressed={!!q.accessCheck} onClick={()=>change({accessCheck:!q.accessCheck},"mini_review")}>{q.accessCheck?"ביטול בירור גישה":"יש קושי בגישה?"}</button>
     </div>
     </fieldset>
     <div className="mc-output" role="status" aria-live="polite" aria-atomic="true">
      {!needs&&typeof q.systems==="number"?<>
       <div><span>{q.systems===1?"מערכת אחת":q.systems+" מערכות"} × {unit}</span><b>{ils(MINI.unit*q.systems)}</b></div>
       {added&&<div><span>ניקוי עד 6 תעלות בביקור</span><b>{bundle}</b></div>}
       <div className="mc-total"><span>סה״כ לביקור<small>כולל מע״מ</small></span><b>{summary}</b></div>
       {q.systems===1&&!added&&<p>עם ניקוי פנימי של עד 6 תעלות · <b>{oneWithDucts}</b> כולל מע״מ</p>}
      </>:<><strong>{summary}</strong><p>{isOnly?"חבילת התעלות זמינה רק עם ניקוי מערכת. לבקשה נפרדת יש לפנות לצוות.":q.accessCheck?"נבדוק אפשרות גישה לפני אישור כל עבודה.":q.systems==="more"?"יותר מארבע מערכות מצריכות תיאום פרטני.":q.ducts==="over6"?"נברר יחד את המחיר לפי מספר התעלות בכל הביקור.":"אפשר לפנות בלי מספר מדויק ובלי תמונה."}</p>
       <button type="button" disabled={busy} onClick={()=>change({systems:1,ducts:"none",ductCount:undefined,accessCheck:false},"mini_systems")}>חזרה לחישוב רגיל</button></>}
     </div>
     <a className="mc-action" href={compact?destination:"#mini-contact"} onClick={()=>{if(review)rememberCity();miniEvent("mini_contact_start",q,review)}}>{needs?"לבירור עם הצוות":"לתיאום הניקוי"} <span aria-hidden="true">←</span></a>
     <small className="mc-note">המועד כפוף לאישור הצוות · אין חובה לצרף תמונה</small>
     {links}{showWa&&<p className="mc-wa">{msg}</p>}
    </div>
   </div>
   {!inlineHome&&<div className="mc-photo"><img src="/mini/service.webp" alt="המחשת AI של מסנן נשלף מתחת ליחידה נסתרת בתקרה" fetchPriority="low" loading="lazy" width="768" height="1024"/><small>המחשת AI</small><div><b>דרך פתח השירות בתקרה</b><span>מנקים את החלקים הנגישים ביחידה, כולל המנוע, ללא פירוק מלא.</span></div></div>}
  </div>
 </section>
 {!inlineHome&&<>
 <section className="mc-wrap mc-section" id="mini-ducts"><div id="duct-cleaning"/>
 <div className="mc-eyebrow">מה כלול בניקוי המערכת?</div>
 <h2>הפתח בחדר והתעלה שמאחוריו</h2>
 <p>בכל מערכת שוטפים את סוללת המאייד ואת אמבטיית הניקוז בלחץ מים. מנקים גם את הפילטרים, את חלקי המנוע הנגישים ואת פתחי האוויר. ניקוי פנים התעלות הוא תוספת לבחירה.</p>
 {q.total!==null&&q.systems===1&&<p>מערכת אחת עם ניקוי פנימי של עד שש תעלות בביקור · {oneWithDucts} כולל מע״מ.</p>}
 <p><a href="#mini-pricing">חישוב המחיר לביקור שלכם</a></p>
 <div className="mc-compare">
  <article><img loading="lazy" src="/mini/grille.webp" width="560" height="320" alt="המחשה של סורג יציאת אוויר בחדר"/><div><strong>פתח האוויר · כלול במחיר</strong><p>זה הסורג שרואים בחדר. אבק עליו אינו מעיד בהכרח על לכלוך בתוך התעלה.</p></div></article>
  <article><img loading="lazy" src="/mini/duct.webp" width="560" height="320" alt="המחשת מעבר האוויר מאחורי הסורג"/><div><strong>פנים התעלה · תוספת לבחירה</strong><p>מעבר האוויר שמאחורי הפתח. במערכת מתאימה מנקים במברשת ייעודית ובשאיבה באמצעות שואב תעשייתי. עד שש תעלות במצטבר בכל הביקור בתוספת אחת של {bundle} כולל מע״מ.</p></div></article>
 </div>
 <p className="mc-fine">המחשות AI · מספר החדרים או הסורגים לא בהכרח שווה למספר התעלות.</p>
 </section>
 <MiniPlayer q={q} review={review}/>
 {!compact&&<section className="mc-wrap mc-section mc-prep"><img src="/mini/panel.webp" alt="דוגמה לפתח שירות מלבני סגור בתקרה מעל המסדרון" loading="lazy" width="768" height="1024"/><div>
 <div className="mc-eyebrow">פתח שירות בתקרה · תמונת המחשה ב־AI</div>
 <h2>איך מתכוננים לביקור?</h2>
 <p>פנו את השטח מתחת לפתח השירות ודאגו לגישה למים ולחשמל. אפשר לשלוח תמונה של הפתח הסגור לבדיקת גישה. אין צורך לפתוח או לפרק דבר.</p>
 <p>אם אין גישה מתאימה נברר זאת לפני אישור הביקור. עבודות גבס וכל פעולה מחוץ לשירות דורשות תיאום נפרד.</p>
 </div></section>}
 {local&&<section className="mc-wrap mc-local"><div className="mc-eyebrow">{local.city}</div><h2>{local.focus}</h2><p>{local.intro}</p><h3>{local.detail}</h3><p>{local.body}</p><h3>{local.question}</h3><p>{local.answer}</p></section>}
 {!compact&&<section className="mc-wrap mc-section mc-faq" id="mini-faq"><h2>שאלות לפני שמזמינים</h2>
 {miniQuestions.map(([title,body])=><details key={title}><summary>{title}</summary><p>{body}</p></details>)}
 <p>לקריאה נוספת · <a href="/ac-mini-central-and-ducts">ההבדל בין עילי, מיני מרכזי ותעלות</a> · <a href="/guides/ac-odour">ריח מהמזגן</a></p>
 </section>}
 {!compact&&<section className="mc-wrap mc-areas"><h2>ניקוי מיני מרכזי באזורכם</h2>
 <p>השירות במרכז ובשרון בתיאום מראש לפי הכתובת.</p>
 <nav aria-label="ניקוי מיני מרכזי לפי עיר">{[["tel-aviv","תל אביב"],["petah-tikva","פתח תקווה"],["rosh-haayin","ראש העין"]].map(([slug,name])=>name!==cityName&&name!==local?.city?<a key={slug} href={"/"+miniKey+"/"+slug}>{name}</a>:null)}{local&&<a href={"/"+miniKey}>עמוד השירות הראשי</a>}</nav>
 <details><summary>כל היישובים ברשימת השירות</summary><p>{miniCentralServiceAreas.join(" · ")}</p></details>
 </section>}
 {!compact&&<><div id="contact"/><section className="mc-wrap mc-section mc-contact" id="mini-contact"><div id="contact-form"/>
 <h2>תיאום ניקוי מיני מרכזי</h2>
 <ContactForm initialService={miniName} review={review}/>
 </section></>}
 </>}
 </div></MiniContext.Provider>
}
