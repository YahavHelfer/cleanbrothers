"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";
import {preload} from "react-dom";
import {Icon} from "./Icon";
import {businessConfig} from "@/config/business";
import {wallAcOfferUnit,wallAcOfferTotal} from "@/content/local-ac-prices";
import {MINI} from "@/lib/mini-price";

type Kind = "wall" | "mini" | "sofa" | "property" | "home" | "commercial" | "service";
type Props = {
 kind:Kind; title?:string; children?:ReactNode; wa?:string; phone?:string; service?:string; visit?:string;
 city?:string; price?:number; jump:string; label:string; note?:string;
 benefits?:readonly [string,string,string]; caption?:string; rateUnit?:string; rateDetail?:string;
 booking?:boolean; artwork?:ReactNode; disabled?:boolean;
};
function Check({index}:{index:number}){
 const lines=[
 "M2.5 10V4a1.5 1.5 0 0 1 1.5-1.5h6L21 13.6 13.6 21z M7.4 7.4h.1 M11 13l1.6 1.6 3-3",
 "M10 3q0 8 7 9-7 1-7 9-1-8-8-9 7-1 8-9z M18 2v6 M15 5h6 M19 16v5 M16.5 18.5h5",
 "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 10h18 M7 3v4 M17 3v4 M9 15l2 2 4-4"
 ];
 return <svg aria-hidden viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={lines[index]}/></svg>;
}
type CompactPhoto = "wall-still" | "mini-still" | "carpet" | "services";
const narrowScreen = "(max-width: 759px)";
const wideScreen = "(min-width: 760px)";

// Match preload and picture so phones download only the selected still.
// The WebP fallback keeps the original framing, including the mini AC crop.
export function HeroPhoto({ name }: { name: CompactPhoto }) {
 const original = "/motion/" + name + ".webp";
 const compact = "/motion/narrow/" + name + ".avif";
 preload(compact, { as: "image", type: "image/avif", media: narrowScreen, fetchPriority: "high" });
 preload(original, { as: "image", media: wideScreen, fetchPriority: "high" });
 return <picture>
   <source media={narrowScreen} type="image/avif" srcSet={compact} />
   <img src={original} alt="" fetchPriority="high" />
 </picture>;
}

function Motion({kind}:{kind:"wall"|"mini"}) {
 const videoRef=useRef<HTMLVideoElement>(null);
 const [mode,setMode]=useState<"photo"|"loading"|"play"|"paused"|"failed">("photo");
 const [hasFrame,showFrame]=useState(false);
 const manual=useRef<(()=>void)|null>(null);
 const service=kind==="wall"?"מזגן עילי":"מיני מרכזי";
 const label=mode==="play"?"השהיה":mode==="paused"?"המשך":mode==="loading"?"בטעינה":mode==="failed"?"נסו שוב":"צפו בניקוי";
 const action=mode==="photo"?label+" "+service:label+" · סרטון ניקוי "+service;
 const hint=mode==="loading"?" · לחצו לביטול":" · 7 שניות";
 useEffect(()=>{
   const el=videoRef.current!;
   const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
   const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean;effectiveType?:string}}).connection;
   const limited=()=>motion.matches || !!connection?.saveData || /2g|3g/.test(connection?.effectiveType||"");
   let wantsPlay=false, visible=true, hasPlayed=false, request=0, timer=0;
   function pause(){
     request++;
     window.clearTimeout(timer);
     el.pause();
     if(el.hasAttribute("src")&&!el.error)setMode(hasPlayed?"paused":"photo");
   }
   function fail(){
     request++; wantsPlay=false; hasPlayed=false;
     window.clearTimeout(timer);
     el.pause();
     el.removeAttribute("src");
     el.load();
     showFrame(false);
     setMode("failed");
   }
   function sync(){
     if(!wantsPlay || !visible || document.hidden){pause();return}
     if(!el.paused && !el.ended)return;
     if(!el.hasAttribute("src")){
       const screen=window.matchMedia(narrowScreen).matches?"-mobile":"-desktop";
       const format=el.canPlayType('video/mp4; codecs="avc1.42E01E"')?".mp4":".webm";
       el.src="/motion/"+kind+screen+format;
     }
     el.muted=true;el.loop=!limited();
     setMode("loading");
     const active=++request;
     window.clearTimeout(timer);
     timer=window.setTimeout(()=>{if(active===request) fail()},15000);
     void el.play().catch(()=>{
       if(active!==request)return;
       if(el.error){fail();return}
       wantsPlay=false;
       pause();
     });
   }
   function playing(){
     if(!wantsPlay || !visible || document.hidden){pause();return}
     window.clearTimeout(timer);
     hasPlayed=true; showFrame(true); setMode("play");
   }
   function paused(){
     if(!el.paused || !el.hasAttribute("src") || el.error)return;
     if(el.ended || (visible && !document.hidden))wantsPlay=false;
     setMode(hasPlayed?"paused":"photo");
   }
   function onError(){if(el.error && el.hasAttribute("src"))fail()}
   function prefs(){
     if(limited()){wantsPlay=false; pause()}
   }
   function visibility(){
     if(document.hidden && limited())wantsPlay=false;
     sync();
   }
   const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(([entry])=>{
     visible=entry.isIntersecting;
     if(!visible && limited())wantsPlay=false;
     sync();
   });
   observer?.observe(el);
   el.addEventListener("playing",playing);
   el.addEventListener("pause",paused);
   el.addEventListener("error",onError);
   document.addEventListener("visibilitychange",visibility);
   motion.addEventListener("change",prefs);
   connection?.addEventListener?.("change",prefs);
   manual.current=()=>{wantsPlay=!wantsPlay;
     if(!wantsPlay && !hasPlayed && el.hasAttribute("src")){
       pause();el.removeAttribute("src");el.load();setMode("photo");return;
     }
     sync();
   };
   return ()=>{
     request++; manual.current=null;
     window.clearTimeout(timer);
     observer?.disconnect();
     el.removeEventListener("playing",playing);
     el.removeEventListener("pause",paused);
     el.removeEventListener("error",onError);
     document.removeEventListener("visibilitychange",visibility);
     motion.removeEventListener("change",prefs);
     connection?.removeEventListener?.("change",prefs);
     el.pause();
   };
 },[kind]);
 return <>
   <HeroPhoto name={kind==="wall"?"wall-still":"mini-still"} />
   <video ref={videoRef} muted playsInline aria-hidden="true" preload="none" data-visible={hasFrame}/>
   <div className="cb-watch">
    <button type="button" className="cb-motion" aria-label={action+hint}
     onClick={()=>manual.current?.()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={mode==="play"?"M6 4h4v16H6zm8 0h4v16h-4z":mode==="loading"?"M6 6h12v12H6z":"M6 3v18l15-9z"}/></svg>
      <span>{label}</span>
    </button>
    {kind==="mini"&&<span className="cb-ai">המחשת AI</span>}
    <span className="sr-only" role="status">{mode==="failed"?"טעינת הסרטון נכשלה. אפשר לנסות שוב.":""}</span>
   </div>
 </>;
}

// Keyboard geometry can settle a frame after the page layout on mobile.
// Let the browser pan first, then correct only a clipped active contact field.
function keepContactVisible(content:Element,header:Element|null){
 const viewport=window.visualViewport;
 const height=()=>viewport?.height??window.innerHeight;
 let peak=height(), pending=0;
 let field:Element|null=null;
 function cancel(){
   cancelAnimationFrame(pending);
   pending=0;
   field=null;
   peak=height();
 }
 function resize(){
   const current=height();
   peak=Math.max(peak,current);
   const target=document.activeElement;
   if(innerWidth>=1024 || (viewport && Math.abs(viewport.scale-1)>0.01) ||
      !target || !content.contains(target) ||
      !target.matches("form textarea,form input:is([type=text],[type=tel],[type=email],:not([type]))")){
     cancel();return;
   }
   if(peak-current<120){cancelAnimationFrame(pending);pending=0;field=null;return}
   field=target;
   cancelAnimationFrame(pending);
   pending=requestAnimationFrame(()=>{pending=requestAnimationFrame(()=>{
     pending=0;
     if(!field || field!==document.activeElement || !field.isConnected)return;
     const box=field.getBoundingClientRect();
     const offset=viewport?.offsetTop??0;
     const top=Math.max(offset,header?.getBoundingClientRect().bottom??0)+6;
     const bottom=offset+height()-8;
     if(box.height>0 && box.height<=bottom-top && (box.top<top || box.bottom>bottom)){
       window.scrollBy({top:(box.top+box.bottom-top-bottom)/2,behavior:"instant"});
     }
     cancel();
   })});
 }
 window.addEventListener("resize",resize);
 viewport?.addEventListener("resize",resize);
 window.addEventListener("touchmove",cancel,{passive:true});
 window.addEventListener("wheel",cancel,{passive:true});
 content.addEventListener("focusout",cancel);
 return ()=>{
   cancel();
   window.removeEventListener("resize",resize);
   viewport?.removeEventListener("resize",resize);
   window.removeEventListener("touchmove",cancel);
   window.removeEventListener("wheel",cancel);
   content.removeEventListener("focusout",cancel);
 };
}

export function LeadHero({kind,title,children,caption,benefits:customBenefits,rateUnit,rateDetail,wa,phone,service,visit,city,price,jump,label,note,artwork,disabled,booking}:Props){
 const main=useRef<HTMLDivElement>(null);
 const [dock,show]=useState(false);
 useEffect(()=>{
   const group=main.current!;
   const header=document.querySelector(".premium-header");
   let raf=0;
   const content=group.closest("main")??document.querySelector("main");
   const stopFocusGuard=content?keepContactVisible(content,header):undefined;
   const calculator=content?.querySelector<HTMLElement>('[aria-labelledby="property-calculator-title"]');
   const cleaning=calculator?.querySelector("select");
   const initialService=cleaning?.value;
   // The homepage can mount a different calculator without scrolling.
   const quoteArea=kind==="home" ? content?.querySelector('[data-whatsapp-location="quote"]')?.closest("section") : null;
   const exitSelector='form button[type=submit],.mc-action,#ac-pricing a[href*=booking],.cb-request';
   function position(){
     raf=0;
     const h=header?.getBoundingClientRect().bottom??0;
     const kb=window.visualViewport && innerHeight-window.visualViewport.height>120;
     if(innerWidth>=1024 || group.getBoundingClientRect().bottom>h || kb){show(false);return}
     const visible=(element:Element|null|undefined,edge=h)=>{
       if(!element)return false;
       const rect=element.getBoundingClientRect();
       return rect.height>0 && rect.bottom>edge && rect.top<innerHeight;
     };
     // Only the calculator's own action carries the visitor's actual selection.
     const ownAction=visible(quoteArea) || visible(content?.querySelector(".mc-compact")) ||
       (visible(calculator) && (cleaning?.value!==initialService ||
        !!calculator?.querySelector('a[data-property-estimate],a[href="#contact-form"]')));
     const overlaps=Array.from(content?.querySelectorAll(exitSelector)??[]).some(el=>visible(el,innerHeight-102));
     show(!ownAction&&!overlaps);
   }
   function frame(){if(!raf)raf=requestAnimationFrame(position)}
   const sizes=typeof ResizeObserver==="undefined"?null:new ResizeObserver(frame);
   if(content)sizes?.observe(content);
   if(calculator)sizes?.observe(calculator);
   content?.addEventListener("input",frame);
   content?.addEventListener("change",frame);
   content?.addEventListener("click",frame);
   frame();window.addEventListener("scroll",frame,{passive:true});window.addEventListener("resize",frame);
   window.visualViewport?.addEventListener("resize",frame);
   return ()=>{
     stopFocusGuard?.();
     sizes?.disconnect();
     content?.removeEventListener("input",frame);
     content?.removeEventListener("change",frame);
     content?.removeEventListener("click",frame);
     window.removeEventListener("scroll",frame);
     window.removeEventListener("resize",frame);
     window.visualViewport?.removeEventListener("resize",frame);
     cancelAnimationFrame(raf);
   };
 },[kind]);
 const wall=kind==="wall",mini=kind==="mini",apt=kind==="property",sofa=kind==="sofa";
 const cost=wall?wallAcOfferUnit:mini?MINI.unit:price;
 const actions=(placement:"hero"|"sticky")=><>
   <a className="cb-wa" href={disabled?undefined:wa} aria-disabled={disabled||undefined} data-mini-visit={visit}
    data-whatsapp-service={service} data-whatsapp-location={placement} target="_blank" rel="noreferrer">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round"><path d="M4.1 17.1A9.6 9.6 0 1 1 7 20.4L2 22z"/><path d="M7.8 6.7c.7-.3 1.1-.2 1.4.4l1.1 2.3c.4.9-.7 1.3-1 2 1 1.7 2 2.6 3.7 3.3l1.4-1.6 2.9 1.3q.7.5 0 1.8c-.5.9-1.9 1.6-3.2 1.3-3.2-.6-6.6-3.9-7.5-6.8-.5-1.6 0-3 1.2-4" fill="currentColor" stroke="none"/></svg> <span>{placement==="hero"?(kind==="commercial"||kind==="service"||apt||sofa?"להצעה בוואטסאפ":"לתיאום בוואטסאפ"):"וואטסאפ"}</span></a>
   <a className="cb-call" href={disabled?undefined:(phone||"tel:"+businessConfig.phoneDisplay.replace(/[^0-9+]/g,""))} aria-disabled={disabled||undefined}><Icon name="phone" className="size-5"/> חייגו עכשיו</a>
 </>;
 const benefits=customBenefits??(wall?["מחיר לפי כמות","ניקוי בבית",booking?"הזמנה אונליין":"תיאום מראש"]:mini?["מחיר למערכת","ניקוי בלחץ מים","תיאום עם הצוות"]:apt?["אומדן לפי שטח","ציוד מקצועי","תיאום מראש"]:["הצעה אישית","ציוד מקצועי","שירות עד אליכם"]);
 return <>
  <section className="cb-hero" data-kind={kind} dir="rtl">
   <div className="cb-scene">{artwork||((kind==="wall"||kind==="mini")?<Motion kind={kind}/>:<img src={"/motion/"+(apt?"property":"sofa")+".webp"} alt="" fetchPriority="high"/>)}</div>
   <div className="cb-shell">
    <div className="cb-main">
     <div className="cb-caption"><i/>{caption??(city?"שירות עד הבית · "+city:wall?"שטיפת סוללה ופילטרים עד הבית":mini?"שטיפת מאייד ואמבטיית ניקוז בלחץ מים":sofa?"ניקוי ריפודים בבית הלקוח":apt?"ניקיון יסודי לדירה ריקה":kind==="commercial"?"שירות לעסקים ולמוסדות":"מרכז הארץ והשרון")}</div>
     {children??<h1>{title}</h1>}
     {cost?<div className="cb-price">
       <div className="cb-rate">{(apt||sofa||kind==="service")&&<small>החל מ־</small>}<bdi dir="ltr"><strong>{cost.toLocaleString("he-IL")}</strong> <span>₪</span></bdi></div>
       <div className="cb-conditions">
         <b>{rateUnit??(wall?"למזגן עילי בהזמנת 2 ומעלה":mini?"למערכת מיני מרכזית":apt?"לדירת 2 חדרים עד 46 מ״ר":"לניקוי ספת בד")}</b>
         <span>{rateDetail??(wall?"באותו ביקור · כולל מע״מ":mini?"כולל מע״מ":apt?"לכלוך קל · כולל מע״מ":"לפי גודל ומצב · כולל מע״מ")}</span>
       </div>
     </div>:null}
     <p className="cb-note">{wall?"שניים ב־"+wallAcOfferTotal(2)+" ₪ · הנחות נוספות ל־4–8 מזגנים":mini?"עד 6 תעלות פנימיות בתוספת "+MINI.bundle+" ₪ לביקור":note}</p>
     <div ref={main} className="cb-actions">{actions("hero")}</div>
     <a href={jump} className="cb-jump">{label}</a>
    </div>
   </div>
  </section>
  <ul className="cb-trust" aria-label="יתרונות השירות">{benefits.map((b,i)=><li key={b}><Check index={i}/>{b}</li>)}</ul>
  {dock&&<nav className="cb-dock" aria-label="יצירת קשר מהירה">{actions("sticky")}</nav>}
 </>;
}
