"use client";
import {useState,useRef,useEffect} from "react";
import {unit,bundle,oneWithDucts,miniSteps} from "@/content/mini-copy";
import type {MiniSnapshot} from "@/lib/mini-price";
import {miniEvent} from "@/lib/mini-events";
import {miniMoney} from "@/lib/mini-message";
export default function MiniPlayer({q,review}:{q:MiniSnapshot;review:boolean}){
 const video=useRef<HTMLVideoElement>(null);
 const [step,show]=useState(0), [playing,play]=useState(false),[fail,error]=useState(false);
 const seen=useRef(new Set<number>());
 const [poster,setPoster]=useState<string>();
 const pending=useRef<number|null>(null);
 useEffect(()=>{
   const el=video.current;
   if(!el)return;
   const query=matchMedia("(max-width:640px)");
   const select=()=>setPoster(query.matches?"/mini/poster-mobile.webp":"/mini/poster.webp");
   const load=()=>{ select();query.addEventListener("change",select); };
   if(typeof IntersectionObserver==="undefined"){
      load();return ()=>query.removeEventListener("change",select);
   }
   const observer=new IntersectionObserver(entries=>{
     if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}
   },{rootMargin:"240px 0px"});
   observer.observe(el);
   return ()=>{observer.disconnect();query.removeEventListener("change",select)};
 },[]);
 function seek(){
   const v=video.current;
   if(!v||pending.current===null||v.readyState<1)return;
   v.currentTime=pending.current*6;
   pending.current=null;
 }
 function sync(){
   const v=video.current;if(!v)return;
   if(pending.current!==null||v.seeking||v.readyState<2)return;
   const n=Math.min(7,Math.floor(v.currentTime/6));
   show(n);
   if(!v.paused&&!seen.current.has(n)){seen.current.add(n);miniEvent("mini_video_step",q,review,n+1)}
 }
 function jump(n?:number){
   const v=video.current;if(!v)return;
   if(n===undefined&&!v.paused){v.pause();return}
   if(n!==undefined){show(n);pending.current=n;seek()}
   v.play().catch(e=>{if(e.name!=="AbortError")error(true)});
 }
 return <section className="mc-film" id="mini-video" aria-label="סרטון שלבי הניקוי">
   <div className="mc-wrap">
    <div className="mc-eyebrow">המחשת AI · סרטון שקט באורך 48 שניות</div>
    <h2>כך מנקים מיני מרכזי</h2>
    <div className="mc-cinema">
     <div>
      <div className="mc-screen">
       <video ref={video} muted playsInline preload="none" aria-label="שמונה שלבים לניקוי מיני מרכזי" onTimeUpdate={sync} onSeeked={sync} onPlay={()=>{play(true);error(false)}} onPlaying={sync} onPause={()=>play(false)} onEnded={()=>play(false)}
          onLoadedMetadata={seek} poster={poster} onError={()=>error(true)}>
         <source src="/mini/mini-mobile.webm" type="video/webm" media="(max-width:640px)" />
         <source src="/mini/mini-mobile.mp4" type="video/mp4" media="(max-width:640px)" />
         <source src="/mini/mini.webm" type="video/webm" />
         <source src="/mini/mini.mp4" type="video/mp4" />
         <track kind="captions" src="/mini/he.vtt" label="עברית" srcLang="he" />
       </video>
       <span className="mc-badge">המחשת AI</span>
       <button type="button" className="mc-overlay" aria-label={playing?"עצירת הסרטון":"הפעלת הסרטון"} onClick={()=>jump()}>{!playing&&<span>▶</span>}</button>
      </div>
      <div className="mc-sub"><button type="button" onClick={()=>jump()}>{playing?"עצירה":"ניגון"}</button>
      <div aria-live="off"><small>שלב {step+1} מתוך 8{(step===5||step===6)?" · תוספת לבחירה":""}</small><strong>{miniSteps[step]}</strong></div></div>
      {fail&&<p role="status">הניגון אינו זמין בדפדפן הזה. אפשר לקרוא את שלבי הניקוי כאן.</p>}
     </div>
     <div className="mc-chapters" role="group" aria-label="פרקים">{miniSteps.map((name,i)=><button type="button" key={name} onClick={()=>jump(i)} aria-pressed={step===i}><bdi>00:{String(i*6).padStart(2,"0")}</bdi><span>{name}{(i===5||i===6)?" · תוספת לבחירה":""}</span></button>)}</div>
    </div>
    <p className="mc-live">{unit} למערכת · תוספת אחת של {bundle} לניקוי פנימי של עד 6 תעלות בכל הביקור{q.systems===1&&q.total!==null&&q.ducts==="none"?" · מערכת אחת עם החבילה ב־"+oneWithDucts+" כולל מע״מ":""}</p>
    <p className="mc-live">לפי הבחירה שלכם · {q.total===null?"תיאום פרטני":miniMoney(q.total)+" כולל מע״מ"} · <a href="#mini-pricing">חזרה לחישוב המחיר</a></p>
   </div>
 </section>
}
