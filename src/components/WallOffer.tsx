"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { wallAcOfferUnit, wallAcOfferTotal, publicWallAcCounts } from "@/content/local-ac-prices";
import { Icon } from "./Icon";
import styles from "./WallOffer.module.css";

const price = (n: number) => (wallAcOfferTotal(n) ?? 0).toLocaleString("he-IL");
const WallContext = createContext<{count: number | null; choose: (n: number | null) => void} | null>(null);
export const useWallOffer = () => useContext(WallContext);

export function WallOfferScope({children}:{children:ReactNode}) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).getAll("ac");
    if (raw.length === 1 && /^[2-8]$/.test(raw[0])) setCount(Number(raw[0]));
  }, []);
  const choose = (n: number | null) => {
    if (n === null || wallAcOfferTotal(n) !== null) setCount(n);
  };
  return <WallContext.Provider value={{count, choose}}>{children}</WallContext.Provider>;
}

function bookingUrl(path:string, n:number) {
  const [base, hash] = path.split("#");
  const [route, query] = base.split("?");
  const params = new URLSearchParams(query);
  params.set("ac", String(n));
  return route + "?" + params.toString() + (hash ? "#"+hash : "");
}

export function WallBookingLink({href,sticky=false}:{href:string;sticky?:boolean}) {
  const n = useWallOffer()?.count ?? 2;
  return <a className={sticky ? styles.sticky : styles.primary}
    href={bookingUrl(href,n)}>
    {sticky ? "הזמנה אונליין" : <>בחירת מועד ל־{n} מזגנים</>}
  </a>;
}

export function WallOffer({children,bookingHref,whatsappHref,phoneHref,preview=false}:{
  children?:ReactNode;bookingHref?:string;whatsappHref?:string;phoneHref?:string;preview?:boolean
}) {
  const offer=useWallOffer();
  const n=offer?.count ?? 2;
  return <section data-cb-quote="" id="ac-pricing" className={styles.body} aria-labelledby="ac-pricing-title">
    <div className={styles.pricing+" cb-rate-note"}>
      <h2 id="ac-pricing-title" className={styles.price}>
        <bdi>{wallAcOfferUnit} ₪</bdi> <span>למזגן עילי</span>
      </h2>
      <p className={styles.condition}>בהזמנת שני מזגנים ומעלה באותו ביקור</p>
      <p className={styles.pair}>שני מזגנים ב־{price(2)} ₪ · כולל מע״מ</p>
      <p className={styles.volume}>חבילות מוזלות ל־4–8 מזגנים</p>
    </div>
    <div className={styles.controls+" cb-choices"}>
      <div className={styles.picker}>
        <span className="cb-howmany">כמה מזגנים עיליים ננקה?</span>
        <div className="cb-units" role="group" aria-label="כמות מזגנים">
          {publicWallAcCounts.map(q=><button type="button" key={q} aria-pressed={q===n} aria-label={q+" מזגנים"} onClick={()=>offer?.choose(q)}>{q}</button>)}
        </div>
        <select aria-label="כמה מזגנים עיליים ננקה?" id="wall-units" value={n} onChange={e=>offer?.choose(Number(e.target.value))}>
          {publicWallAcCounts.map(q=><option key={q} value={q}>{q} מזגנים</option>)}
        </select>
      </div>
      <output aria-live="polite" htmlFor="wall-units" className={styles.sum}>
        <span>{n >= 4 ? "סה״כ אחרי הנחה" : "סה״כ לביקור"}</span><strong>{price(n)} ₪</strong>
      </output>
    </div>
    {children ?? (bookingHref && !preview ? <WallBookingLink href={bookingHref}/> :
      <a href="#contact-form" onClick={()=>offer?.choose(n)} className={styles.primary}>בקשת תיאום ל־{n} מזגנים</a>)}
    <p className={styles.note}>המועד כפוף לאישור הצוות.</p>
    <div className={styles.links+" cb-further"}>
      <a data-whatsapp-location="quote" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} target="_blank" rel="noreferrer">
        <Icon name="whatsapp" className="h-5 w-5"/> WhatsApp
      </a>
      <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined}><Icon name="phone" className="h-4 w-4"/>טלפון</a>
      <a href="#contact-form" onClick={()=>offer?.choose(n)}>חזרו אליי</a>
    </div>
    <a className={styles.free} href="#contact-form" onClick={()=>offer?.choose(null)}>אפשר לפנות גם בלי לבחור כמות</a>
  </section>;
}

export function WallRequest() {
  const offer=useWallOffer();
  if (!offer) return null;
  return <div className={styles.request}>
    <label htmlFor="request-ac-count">מזגנים עיליים באותו ביקור (לא חובה)</label>
    <select id="request-ac-count" value={offer.count ?? ""} onChange={e=>offer.choose(e.target.value ? Number(e.target.value) : null)}>
      <option value="">נחליט בשיחה</option>
      {publicWallAcCounts.map(q=><option key={q} value={q}>{q} מזגנים · {price(q)} ₪ כולל מע״מ</option>)}
    </select>
  </div>;
}
