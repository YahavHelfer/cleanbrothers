"use client";

import { useEffect, useRef, useState } from "react";
import { hasAnalyticsConsent } from "@/lib/consent";
import { GA4_MEASUREMENT_ID } from "@/lib/google-analytics";
import data from "./team-tour.json";
import css from "./TeamCleaningTour.module.css";

type Service = keyof typeof data.services;
type Clip = keyof typeof data.clips;
const folder = (clip: string) => clip.startsWith("ac0") ? "/tour/ac" : "/tour/team";
const media = (clip: string, mobile: boolean) => `${folder(clip)}/${clip}${mobile ? "-mobile" : ""}.mp4`;

function saveDataRequested() {
  return (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData === true;
}

export function TeamCleaningTour({ service, whatsappHref, whatsappService }: {
  service: Service; whatsappHref?: string; whatsappService?: string;
}) {
  const isAc = service === "air-conditioner-cleaning";
  const film = data.services[service];
  const screen = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [paused, setPaused] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [fraction, setFraction] = useState(0);
  const [finished, setFinished] = useState(false);
  const [failed, setFailed] = useState(false);
  const viewStart = useRef(false);
  const seenSteps = useRef(new Set<string>());
  const watched = useRef(new Set<string>());
  const milestones = useRef(new Set<number>());
  const touch = useRef<[number, number] | null>(null);
  const nextAc = useRef<{ key: string; blob: Blob } | null>(null);
  const [buffered, setBuffered] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => () => { if (buffered) URL.revokeObjectURL(buffered.url); }, [buffered]);
  const clip = film.order[index] as Clip;
  const scene = data.clips[clip];
  const description = (film.overrides as Record<string,string>)[clip] ?? scene.description;
  const canPlay = visible && foreground && !paused && !finished && !failed;
  const source = media(clip, mobile);
  const url = mounted ? (buffered?.key === source ? buffered.url : source) : undefined;
  const count = film.order.length;
  function event(name: string, extra: Record<string,string | number> = {}) {
    if (!hasAnalyticsConsent() || typeof window.gtag !== "function") return;
    window.gtag("event", name, { send_to: GA4_MEASUREMENT_ID, service, step: clip, step_index: index + 1, ...extra });
  }
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setPaused(mq.matches || saveDataRequested());
    const visibility = () => setForeground(!document.hidden);
    motion(); visibility();
    const observer = new IntersectionObserver(([entry]) => {
      const active = entry.intersectionRatio >= .35;
      if (active) { setMobile(window.matchMedia("(max-width: 700px)").matches); setMounted(true); }
      setVisible(active);
    }, {threshold: [0, .35]});
    observer.observe(screen.current!);
    mq.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); mq.removeEventListener("change", motion); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  useEffect(() => {
    const el = player.current;
    if (!el || !url) return;
    let active = true;
    if (canPlay) el.play().catch(() => { if (active) setPaused(true); });
    else el.pause();
    return () => { active = false; };
  }, [canPlay, url]);
  const warm = canPlay && playing && fraction >= (isAc ? .15 : .75) && index + 1 < count;
  useEffect(() => {
    if (!warm || saveDataRequested()) return;
    if (isAc) {
      const key = media(film.order[index+1], mobile);
      if (nextAc.current?.key === key) return;
      const controller = new AbortController();
      fetch(key, {signal: controller.signal, cache: "force-cache"})
        .then(response => { if (!response.ok) throw new Error("Media unavailable"); return response.blob(); })
        .then(blob => { if (!controller.signal.aborted) nextAc.current = {key, blob}; })
        .catch(() => {});
      return () => controller.abort();
    }
    const next = document.createElement("video");
    next.preload = "metadata"; next.src = media(film.order[index+1], mobile);
    return () => { next.removeAttribute("src"); next.load(); };
  }, [warm, index, mobile, film, isAc]);
  useEffect(() => {
    if (isAc && warm && !saveDataRequested()) {
      const poster = new Image();
      poster.src = `/tour/ac/${film.order[index + 1]}.webp`;
    }
  }, [isAc, warm, film, index]);
  function progress(el: HTMLVideoElement) {
    if (!el.duration) return;
    const f = Math.min(1, el.currentTime / el.duration);
    setFraction(f);
    if (visible && foreground && !el.seeking) {
      const ranges = el.played;
      for (let n = 0; n < 24; n++) {
        const midpoint = (n + .5) * el.duration / 24;
        for (let r = 0; r < ranges.length; r++) {
          if (ranges.start(r) <= midpoint && midpoint <= ranges.end(r)) {
            watched.current.add(clip + "/" + n);
            break;
          }
        }
      }
      for (const pct of [25,50,75,100]) {
        if (!milestones.current.has(pct) && watched.current.size*100 >= pct*count*24) {
          milestones.current.add(pct); event("cleaning_tour_progress", {percent: pct});
        }
      }
    }
  }
  function select(next: number, method?: string) {
    if (next < 0 || next >= count) return;
    if (isAc && next !== index) {
      const key = media(film.order[next], mobile);
      const cached = nextAc.current;
      setBuffered(cached?.key === key ? {key, url: URL.createObjectURL(cached.blob)} : null);
      nextAc.current = null;
    }
    if (method) event("cleaning_tour_navigate", {method, target_step: next+1});
    if (index === next && player.current) player.current.currentTime = 0;
    setFraction(0); setFailed(false); setFinished(false); setIndex(next);
  }
  function toggle() {
    if (finished) {select(0,"restart");setPaused(false);return;}
    if (failed) {setFailed(false);player.current?.load();}
    setPaused(playing);
    if (!playing) player.current?.play().catch(()=>setPaused(true));
  }
  const label = failed ? "נסו שוב" : finished ? "ניגון מחדש" : playing ? "השהיה" : "הפעלה";
  const time = fraction * 6;
  return <section dir="rtl" id="cleaning-tour" className={css.tour} data-ac={isAc || undefined} aria-label="שלבי הניקיון">
    <header><h2>{isAc ? "איך מנקים מזגן עילי?" : "איך מנקים את הדירה?"}</h2><span>המחשת תהליך הניקיון באמצעות AI</span></header>
    <div className={css.screen} ref={screen} onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY];}}
      onTouchEnd={e=>{if (!touch.current) return; const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1]; touch.current=null; if(Math.abs(dx)>50 && Math.abs(dx)>2*Math.abs(dy)) select(index+(dx>0?1:-1),"swipe");}}>
      <video data-clip={isAc ? clip : undefined} key={clip} ref={player} muted playsInline preload="none" src={url}
        poster={mounted ? `${folder(clip)}/${clip}.webp` : undefined} aria-label={scene.title}
        onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{if(url){setFailed(true);setPlaying(false);}}}
        onPlaying={()=>{setPlaying(true);if (!viewStart.current){viewStart.current=true;event("cleaning_tour_start");} if(!seenSteps.current.has(clip)){seenSteps.current.add(clip);event("cleaning_tour_step");}}}
        onTimeUpdate={e=>progress(e.currentTarget)}
        onEnded={e=>{progress(e.currentTarget);if(index+1<count) select(index+1);else {setFinished(true);setPlaying(false);}}} />
      {mounted && !finished && scene.tags.filter(tag => tag.start <= time && time < tag.end).map(tag => (
        <span key={tag.text} className={css.tag} style={{left: `${tag.x}%`, top: `${tag.y}%`}}>{tag.text}</span>
      ))}
    </div>
    {isAc && index === count - 1 && <img className={css.endLogo} src="/tour/ac/brand.webp" alt="Clean Brothers" width="100" height="60" loading="lazy" />}
    <progress aria-label="התקדמות בסיור" max={count} value={index+fraction}/>
    <div className={css.copy}><span>שלב {index+1} מתוך {count}</span><h3>{scene.title}</h3><p>{description}</p></div>
    <nav aria-label="בחירת שלב">{film.order.map((key,i)=><button type="button" key={key} aria-label={data.clips[key as Clip].title} aria-current={i===index?"step":undefined} onClick={()=>select(i,"chapter")}>{i+1}</button>)}</nav>
    <div className={css.controls}><button type="button" disabled={index===0} onClick={()=>select(index-1,"previous")}>הקודם</button>
      <button type="button" onClick={toggle}>{label}</button><button type="button" disabled={index+1===count} onClick={()=>select(index+1,"next")}>הבא</button>
      <button type="button" onClick={()=>{select(0,"restart");setPaused(false);}}>מההתחלה</button></div>
    {failed && <p role="status">טעינת המקטע נכשלה. אפשר לנסות שוב או לבחור שלב אחר.</p>}
    {index+1===count && <div className={css.cta}><a href="#contact-form" onClick={()=>{if(viewStart.current) event("cleaning_tour_quote");}}>לקבלת הצעת מחיר</a>
      {whatsappHref && <a href={whatsappHref} data-whatsapp-location="contact" data-whatsapp-service={whatsappService} onClick={()=>{if(viewStart.current)event("cleaning_tour_whatsapp");}}>הצעה ב־WhatsApp</a>}</div>}
  </section>;
}
