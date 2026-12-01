"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./booking.module.css";
import { preparePhoto } from "./prepare-photo";
type Options = {
  cities: string[];
  single: number;
  multi: number;
  slots: { id: string; start: string; end: string }[];
};
type Receipt = {
  id: string;
  status: string;
  acTotal: number;
  sofaTotal: number | null;
  holdUntil: string;
};
const statusLabels: Record<string, string> = {
  requested: "הבקשה ממתינה לבדיקת הצוות",
  offered: "הצעת המחיר מוכנה לאישורך",
  accepted: "המחיר אושר. הבקשה ממתינה לשיבוץ הצוות",
  scheduled: "העבודה אושרה ושובצה ביומן",
  declined: "הבקשה נסגרה",
};
const field =
  "block w-full rounded-xl border border-slate-300 bg-white p-3 text-slate-900";
const button =
  "rounded-xl bg-sky-800 px-5 py-3 font-bold text-white disabled:opacity-50";
// getRandomValues also works when testing from a phone over a local HTTP network.
function bookingRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}
function PhotoPreview({file}:{file:File}) {
  const [url,setUrl] = useState("");
  useEffect(()=>{
    const src = URL.createObjectURL(file);
    setUrl(src);
    return ()=>URL.revokeObjectURL(src);
  },[file]);
  return url ? <img src={url} alt={"תצוגה מקדימה של "+file.name} width={84} height={64} className="h-16 w-20 rounded-lg object-cover" /> : null;
}
export default function BookingForm({ sofa, acOnly = false }: { sofa: boolean; acOnly?: boolean }) {
  const [ac, setAc] = useState(sofa ? 0 : 1),
    [seats, setSeats] = useState(sofa ? 3 : 0),
    [city, setCity] = useState(""),
    [slot, setSlot] = useState("");
  const [options, setOptions] = useState<Options | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, refresh] = useState(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null),
    [sent, setSent] = useState(false);
  const [step,setStep] = useState(1);
  const [conditions,setConditions] = useState<string[]>([]);
  const [photos,setPhotos] = useState<File[]>([]);
  const [processing,setProcessing] = useState(false);
  const [photoError,setPhotoError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  function navigate(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function addPhotos(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    setPhotoError("");
    if (files.length + photos.length > 3) return setPhotoError("אפשר לצרף עד שלוש תמונות.");
    setProcessing(true);
    try {
      const prepared: File[] = [];
      for (const file of files) prepared.push(await preparePhoto(file));
      setPhotos(old => [...old,...prepared]);
    } catch { setPhotoError("לא הצלחנו לקרוא את התמונה. נסו קובץ JPG, PNG או WebP עד 20MB."); }
    finally { setProcessing(false); }
  }
  const keys = useRef({ key: "", secret: "" });
  useEffect(() => {
    const controller = new AbortController();
    setSlot("");
    setOptions(null);
    setError("");
    fetch(
      "/api/booking?" +
        new URLSearchParams({ ac: String(ac), seats: String(seats), city }),
      { signal: controller.signal, cache: "no-store" },
    )
      .then(async (r) => {
        if (!r.ok) throw Error();
        setOptions(await r.json());
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("לא ניתן לטעון זמינות כרגע.");
      });
    return () => controller.abort();
  }, [ac, seats, city, revision]);
  const total = options ? ac * (ac >= 2 ? options.multi : options.single) : 0;
  async function readReceipt(accept = false) {
    const f = new FormData();
    f.set("action", accept ? "accept" : "receipt");
    f.set("key", keys.current.key);
    f.set("secret", keys.current.secret);
    if (accept && receipt)
      f.set("amount", String(receipt.acTotal + (receipt.sofaTotal ?? 0)));
    const r = await fetch("/api/booking", { method: "POST", body: f });
    if (!r.ok) throw Error();
    setReceipt(await r.json());
  }
  useEffect(() => {
    const match = /^#request=([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(
      location.hash,
    );
    if (!match) return;
    keys.current = { key: match[1], secret: match[2] };
    setSent(true);
    readReceipt().catch(() => setError("לא ניתן להציג את הבקשה כרגע."));
    // Restore a receipt only on initial navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < 3) { if (step === 1 || slot) navigate(step + 1); return; }
    if (busy || processing || !options || !slot) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    if (!keys.current.key)
      keys.current = {
        key: bookingRequestId(),
        secret: Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
          v.toString(16).padStart(2, "0"),
        ).join(""),
      };
    const body = new FormData();
    body.set("key", keys.current.key);
    body.set("secret", keys.current.secret);
    body.set(
      "payload",
      JSON.stringify({
        ac,
        seats,
        city,
        slot,
        acTotal: total,
        name: f.get("name"),
        address: f.get("address"),
        phone: f.get("phone"),
        conditions, access: f.get("access"),
        retentionWhatsApp: f.get("retentionWhatsApp") === "on",
      }),
    );
    const photo = f.get("photo");
    if (photo instanceof File && photo.size) body.set("photo", photo);
    for (const image of photos) body.append("acPhoto", image);
    try {
      const r = await fetch("/api/booking", { method: "POST", body });
      if (!r.ok) {
        if (r.status === 429) throw Error("התקבלו כמה בקשות ברצף. נסו שוב בעוד עשר דקות.");
        if (r.status === 409) {
          navigate(2);
          refresh((x) => x + 1);
          throw Error("המחיר או הזמינות דורשים בדיקה חוזרת. בחרו מועד מחדש.");
        }
        throw Error(
          "לא הצלחנו לקלוט את הבקשה. בדקו את הפרטים ואת גודל התמונה ונסו שוב.",
        );
      }
      const data = await r.json();
      setReceipt({
        id: data.id,
        status: "requested",
        acTotal: total,
        sofaTotal: null,
        holdUntil: "",
      });
      history.replaceState(
        null,
        "",
        "#request=" + keys.current.key + "." + keys.current.secret,
      );
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "השליחה נכשלה");
    } finally {
      setBusy(false);
    }
  }
  async function update(accept = false) {
    setBusy(true);
    try {
      await readReceipt(accept);
      setError("");
    } catch {
      setError("הבקשה השתנתה או שהחלון פג. רעננו את הסטטוס.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main
      dir="rtl"
      className={styles.shell}
    >
      <div className={styles.panel}><header className={styles.hero}><small lang="en" dir="ltr">CLEAN BROTHERS</small>
      <h1 className="text-3xl font-black">
        {sent ? "מעקב אחר הבקשה" : "הזמנת ניקוי אונליין"}
      </h1>
      {!sent && <p className="mt-2">בוחרים מועד לניקוי בבית. הצוות יעבור על הפרטים ויאשר את הביקור.</p>}</header>
      <div className={styles.body}>
      {error && <p role="alert">{error} {!options && !sent && <button className="underline" type="button" onClick={()=>refresh(x=>x+1)}>טעינה מחדש</button>}</p>}
      {sent ? (
        <section className="space-y-4" aria-live="polite">
          {receipt && (
            <>
              <strong>{statusLabels[receipt.status]}</strong>
              <p>
                מספר בקשה <bdi>{receipt.id}</bdi>
              </p>
              {receipt.sofaTotal !== null && (
                <p>סכום ההצעה הכולל: {receipt.acTotal + receipt.sofaTotal} ₪</p>
              )}
            </>
          )}
          <p>אפשר לחזור לבקשה מהקישור הנוכחי. שמרו אותו לשימושכם.</p>
          <button disabled={busy} className={button} onClick={() => update()}>
            רענון סטטוס
          </button>{" "}
          {receipt?.status === "offered" && (
            <button
              className={button}
              disabled={busy}
              onClick={() => update(true)}
            >
              אישור המחיר המוצע
            </button>
          )}
        </section>
      ) : (
        <form className="space-y-5" onSubmit={submit}>
          <header><p className="text-sm font-bold text-teal-800">שלב {step} מתוך 3</p>
            <div className={styles.progress} aria-hidden="true">{[1,2,3].map(n=><span key={n} data-active={step >= n}/>)}</div>
            <h2 ref={heading} tabIndex={-1}>{["מה תרצו לנקות?", "איפה ומתי נוח לכם?", "למי מתאמים את הביקור?"][step-1]}</h2>
          </header>
          <section hidden={step !== 1}>
          {acOnly && <fieldset><legend>כמה מזגנים עיליים יש בבית?</legend>
            <div className={styles.choices}>{[1,2,3,4].map(n=><button key={n} type="button" className={styles.tile}
              aria-pressed={n===4 ? ac>=4 : ac===n} onClick={()=>setAc(n)}>
              <strong>{n===4 ? "4+" : n}</strong>{n===1 ? "מזגן אחד" : n===4 ? "ארבעה מזגנים ומעלה" : "מזגנים"}</button>)}</div>
            {ac>=4 && <label>כמות מדויקת<select className={field} value={ac} onChange={e=>setAc(Number(e.target.value))}>{[4,5,6,7,8,9].map(n=><option key={n} value={n}>{n===9 ? "9 ומעלה" : n}</option>)}</select></label>}
          </fieldset>}
          {!acOnly && (
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="pb-2 font-bold">מה מנקים באותו ביקור?</legend>
            <label>
              מזגנים עיליים
              <input
                className={field}
                type="number"
                min="0"
                max="40"
                value={ac}
                onChange={(e) => setAc(Number(e.target.value))}
              />
            </label>
            {!acOnly && <label>
              מושבי ספה
              <input
                className={field}
                type="number"
                min="0"
                max="30"
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
              />
            </label>}
          </fieldset>)}
          <div aria-live="polite" className={styles.total}>
            {ac > 0 && (!acOnly || ac<=8) && (
              <p>מחיר הביקור <b>{options ? total + " ₪" : "טוען מחיר…"}</b>{options && ac >= 2 && <small className="block">{options.multi} ₪ לכל מזגן באותו ביקור</small>}</p>
            )}
            {ac >= 5 && ac <= 8 && !seats && <p>משך הניקוי המשוער: 3–4 שעות. נשריין עבורכם 4 שעות רצופות.</p>}
            {ac > 8 && <p>לתיאום ביקור עבור 9 מזגנים ומעלה <a className="underline" href="tel:0538981211">התקשרו לצוות</a>.</p>}
            {seats > 0 && <p>ניקוי ספה: הצעת מחיר לאחר בדיקה</p>}
            {!ac && !seats && "בחרו לפחות שירות אחד"}
          </div>
          {ac>0 && <fieldset className="mt-5"><legend>מה הסיבה לניקוי?</legend><p>אפשר לסמן כמה אפשרויות</p><div className={styles.choices}>
          {["ניקוי תקופתי","ריח לא נעים","סימני עובש","טפטוף","קירור חלש"].map(item=><button type="button" className={styles.tile} key={item} aria-pressed={conditions.includes(item)}
            onClick={()=>setConditions(old=>old.includes(item)?old.filter(v=>v!==item):[...old,item])}>{item}</button>)}</div></fieldset>}
          </section><section hidden={step !== 2} className="space-y-4">
          <label className="block">
            עיר
            <select
              className={field}
              required={step===2}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="">בחרו עיר</option>
              {(options?.cities ?? (city ? [city] : [])).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="block">
            חלון הגעה מבוקש
            <select
              className={field}
              required={step===2}
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
            >
              <option value="">בחרו מועד</option>
              {options?.slots.map((w) => (
                <option key={w.id} value={w.id}>
                  {new Date(w.start).toLocaleString("he-IL", {
                    timeZone: "Asia/Jerusalem",
                    day: "numeric",
                    month: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  עד{" "}
                  {new Date(w.end).toLocaleTimeString("he-IL", {
                    timeZone: "Asia/Jerusalem",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </option>
              ))}
            </select>
          </label>
          {city && options && !options.slots.length && (
            <p role="status">אין כרגע חלון מתאים לעיר ולהרכב שבחרתם.</p>
          )}
          </section><fieldset disabled={step !== 3} hidden={step !== 3} className="space-y-4">
          <label className="block">
            שם מלא
            <input
              name="name"
              className={field}
              required={step===3}
              minLength={2}
              maxLength={80}
              autoComplete="name"
            />
          </label>
          <label className="block">
            טלפון נייד
            <input
              name="phone"
              className={field}
              required={step===3}
              type="tel"
              pattern="05[0-9]{8}"
              placeholder="05XXXXXXXX"
              autoComplete="tel-national"
            />
          </label>
          <label className="block">
            רחוב ומספר בית
            <input
              name="address"
              className={field}
              required={step===3}
              minLength={3}
              maxLength={160}
              autoComplete="street-address"
            />
          </label>
          <label className="block">מה כדאי לדעת על הגישה? (רשות)
            <textarea name="access" className={field} maxLength={320} rows={2} placeholder="למשל קומה, מעלית, חניה או מזגן מעל ארון" /></label>
          {ac>0 && !seats && <div>
            <label className={styles.upload}><strong>תמונות של המזגנים והגישה אליהם (רשות)</strong>
              <span className="block text-sm">עד 3 תמונות. הצוות יוכל לראות אותן לפני שיאשר את הביקור.</span>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={processing || photos.length===3} onChange={e=>void addPhotos(e.currentTarget)} /></label>
            {processing && <p role="status">מכינים את התמונות…</p>}
            {photoError && <p role="alert">{photoError}</p>}
            {photos.map((f,i)=><p key={i} className="flex items-center justify-between gap-3 py-1"><PhotoPreview file={f}/><span className="truncate">{f.name}</span><button type="button" disabled={processing} aria-label={"הסרת "+f.name} onClick={()=>setPhotos(old=>old.filter((_,j)=>j!==i))}>הסרה</button></p>)}
          </div>}
          {seats > 0 && (
            <label className="block">
              תמונה מלאה של הספה (אפשר להשלים בהמשך)
              <input
                className={field}
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
              />
              עד 3.5MB
            </label>
          )}
          {options && slot && <div className={styles.total}>
            {ac>0 && <p>{ac===1 ? "מזגן עילי אחד" : ac+" מזגנים עיליים"} · <b>{total} ₪</b></p>}
            {seats>0 && <p>לספה תישלח הצעת מחיר לאחר בדיקה</p>}
            {city} · {options.slots.filter(w=>w.id===slot).map(w=>new Date(w.start).toLocaleString("he-IL",{timeZone:"Asia/Jerusalem",dateStyle:"short",timeStyle:"short"}))}
          </div>}
          <label className="flex items-start gap-2 py-3 text-sm">
            <input className="mt-1" type="checkbox" name="retentionWhatsApp" />
            <span>אני מסכים/ה לקבל מקלין ברדרס תזכורת ב־WhatsApp כחצי שנה אחרי ניקוי המזגן או הספה. אפשר לבטל בכל עת בהודעת ״הסר״.</span>
          </label>
          </fieldset>
          <div className={styles.actions}>{step>1 && <button type="button" disabled={busy} onClick={()=>navigate(step-1)}>חזרה</button>}
          {step<3 ? <button type="submit" className={button} disabled={step===1 ? !options || (!ac && !seats) || (acOnly && ac>8) : !slot}> {step===1 ? "לבחירת מועד" : "לפרטי ההזמנה"} ←</button> :
          <button className={button} disabled={!options || !slot || busy || processing}>
            {busy ? "הבקשה נשלחת…" : "שליחת בקשת הזמנה"}
          </button>}</div>
        </form>
      )}
    </div></div></main>
  );
}
