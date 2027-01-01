"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { wallAcOfferTotal, wallAcOfferUnit } from "@/content/local-ac-prices";
import styles from "./booking.module.css";
import { preparePhoto } from "./prepare-photo";
type ArrivalSlot = { id: string; start: string; end: string };

type Options = {
  cities: string[];
  single?: number;
  multi: number;
  acTotal?: number;
  slots: ArrivalSlot[];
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
  const image = useRef<HTMLImageElement>(null);
  useEffect(()=>{
    const src = URL.createObjectURL(file);
    if (image.current) image.current.src = src;
    return ()=>URL.revokeObjectURL(src);
  },[file]);
  return <img ref={image} alt={"תצוגה מקדימה של "+file.name} width={84} height={64} className="h-16 w-20 rounded-lg object-cover" />;
}
const weekdays = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const israelDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem", dateStyle: "short" });
const israelTime = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" });
const monthLabel = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", month: "long", year: "numeric" });
const dateLabel = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", dateStyle: "full" });

function normalizeCity(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").replace(/[\s־–-]+/g, " ").trim().toLowerCase();
}

function CityPicker({ cities, city, onChange }: { cities: string[]; city: string; onChange: (value: string) => void }) {
  const [query, setQuery] = useState("");
  const matching = cities.filter((name) => normalizeCity(name).includes(normalizeCity(query)));
  const showMatches = city !== query || !city;
  function select(name: string) {
    setQuery(name);
    onChange(name);
  }
  return (
    <div>
      <label className="block font-bold" htmlFor="booking-city">עיר</label>
      <input
        id="booking-city"
        className={field}
        type="search"
        autoComplete="off"
        placeholder="חפשו לפי שם העיר"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          if (city) onChange("");
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (showMatches && matching.length === 1) select(matching[0]);
        }}
      />
      {showMatches && matching.length > 0 && (
        <ul className={styles.cityResults} aria-label="ערים לבחירה">
          {matching.map((name) => <li key={name}>
            <button type="button" onClick={() => select(name)}>{name}</button>
          </li>)}
        </ul>
      )}
      {showMatches && cities.length > 0 && !matching.length && (
        <p role="status" className="mt-2 text-sm">לא נמצאה עיר תואמת ברשימת אזורי השירות.</p>
      )}
      {city && <p role="status" className="mt-2 text-sm">העיר שנבחרה: {city}</p>}
    </div>
  );
}

function ArrivalCalendar({ slots, slot, onChange }: { slots: ArrivalSlot[]; slot: string; onChange: (id: string) => void }) {
  const slotsByDay = new Map<string, ArrivalSlot[]>();
  for (const window of slots) {
    const day = israelDay.format(new Date(window.start));
    const windows = slotsByDay.get(day);
    if (windows) windows.push(window);
    else slotsByDay.set(day, [window]);
  }
  const dates = [...slotsByDay.keys()].sort();
  const firstMonth = dates[0].slice(0, 7);
  const lastMonth = dates[dates.length - 1].slice(0, 7);
  const [chosenMonth, setMonth] = useState(firstMonth);
  const month = chosenMonth < firstMonth ? firstMonth : chosenMonth > lastMonth ? lastMonth : chosenMonth;
  const [day, setDay] = useState("");
  const first = new Date(month + "-01T00:00:00Z");
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();

  function moveMonth(offset: number) {
    setMonth(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + offset, 1)).toISOString().slice(0, 7));
  }

  return (
    <div className={styles.calendar}>
      <div className={styles.calendarHeader}>
        <button type="button" disabled={month === firstMonth} onClick={() => moveMonth(-1)} aria-label="לחודש הקודם">›</button>
        <p role="status" className="font-bold">{monthLabel.format(first)}</p>
        <button type="button" disabled={month === lastMonth} onClick={() => moveMonth(1)} aria-label="לחודש הבא">‹</button>
      </div>
      <div className={styles.monthGrid}>
        {weekdays.map((label) => <span key={label} aria-hidden="true">{label}</span>)}
        {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`blank-${i}`} aria-hidden="true" />)}
        {Array.from({ length: lastDay }, (_, i) => {
          const number = i + 1;
          const date = `${month}-${String(number).padStart(2, "0")}`;
          return (
            <button
              type="button" key={date} disabled={!slotsByDay.has(date)}
              aria-label={dateLabel.format(new Date(date + "T00:00:00Z"))}
              aria-pressed={day === date}
              onClick={() => { if (day !== date) { setDay(date); onChange(""); } }}
            >{number}</button>
          );
        })}
      </div>
      {slotsByDay.has(day) && day.startsWith(month) ? (
        <div className="mt-4">
          <p className="font-bold">{dateLabel.format(new Date(day + "T00:00:00Z"))}</p>
          <ul className={styles.slotChoices} aria-label="חלונות הגעה זמינים">
            {(slotsByDay.get(day) ?? []).map((window) => (
              <li key={window.id}>
                <button type="button" aria-pressed={slot === window.id} onClick={() => onChange(window.id)}>
                  <bdi>{israelTime.format(new Date(window.start))}</bdi> עד <bdi>{israelTime.format(new Date(window.end))}</bdi>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : <p className="mt-3 text-sm">בחרו תאריך כדי לראות את חלונות ההגעה הזמינים.</p>}
    </div>
  );
}

// Read only the initial receipt fragment, including on hydration.
const subscribeOnce = () => () => {};
const receiptHash = /^#request=([a-f0-9-]{36})\.([a-f0-9]{64})$/;
function getInitialReceipt() { return receiptHash.test(location.hash); }
export default function BookingForm({ sofa, acOnly = false, initialAc = 2 }: {
  sofa: boolean; acOnly?: boolean; initialAc?: number;
}) {
  const [ac, setAc] = useState(acOnly ? (wallAcOfferTotal(initialAc) === null ? 2 : initialAc) : sofa ? 0 : 1),
    [seats, setSeats] = useState(sofa ? 3 : 0),
    [city, setCity] = useState(""),
    [slot, setSlot] = useState("");
  const [loadedOptions, setOptions] = useState<{ query: string; revision: number; data: Options } | null>(null),
    [error, setError] = useState(""),
    [availabilityError, setAvailabilityError] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, refresh] = useState(0);
  const [cities, setCities] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<Receipt | null>(null),
    [submitted, setSent] = useState(false);
  const restoring = useSyncExternalStore(subscribeOnce, getInitialReceipt, () => false);
  const sent = submitted || restoring;
  const [step,setStep] = useState(1);
  const [conditions,setConditions] = useState<string[]>([]);
  const [photos,setPhotos] = useState<File[]>([]);
  const [processing,setProcessing] = useState(false);
  const [photoError,setPhotoError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const activeStep = useRef(1);
  function navigate(next: number) {
    activeStep.current = next;
    if (next === 2) refresh((value) => value + 1);
    setError("");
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
  const submitting = useRef(false);
  const attempted = useRef(false);
  const skipOptions = sent || (acOnly && ac > 8);
  const optionsQuery = new URLSearchParams({ ac: String(ac), seats: String(seats), city }).toString();
  const options = loadedOptions?.query === optionsQuery && loadedOptions.revision === revision ? loadedOptions.data : null;
  const selection = optionsQuery + ":" + revision;
  const [lastSelection, setLastSelection] = useState(selection);
  if (lastSelection !== selection) {
    setLastSelection(selection);
    setSlot("");
    setOptions(null);
    setAvailabilityError("");
  }
  useEffect(() => {
    if (skipOptions) return;
    const controller = new AbortController();
    let loading = false;
    let throttled = false;
    const url = "/api/booking?" + optionsQuery;

    async function loadOptions() {
      if (loading || throttled) return;
      loading = true;
      try {
        const r = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (r.status === 409) {
          if (!controller.signal.aborted) {
            throttled = true;
            setOptions(null);
            setAvailabilityError("מחיר הביקור דורש אימות מחדש. לא ניתן להתקדם כרגע.");
          }
          return;
        }
        if (r.status === 429) throttled = true;
        if (!r.ok) throw Error();
        const nextOptions: Options = await r.json();
        if (controller.signal.aborted) return;
        setOptions({ query: optionsQuery, revision, data: nextOptions });
        setCities(nextOptions.cities);
        setAvailabilityError("");
      } catch {
        if (controller.signal.aborted) return;
        setOptions(null);
        setAvailabilityError(throttled
          ? "התקבלו כמה בקשות ברצף. המתינו מעט לפני טעינה מחדש."
          : "לא ניתן לטעון זמינות כרגע.");
      } finally {
        loading = false;
      }
    }

    function refreshCalendar() {
      if (city && activeStep.current === 2 && document.visibilityState === "visible") void loadOptions();
    }

    void loadOptions();
    const timer = window.setInterval(refreshCalendar, 30_000);
    document.addEventListener("visibilitychange", refreshCalendar);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshCalendar);
    };
  }, [optionsQuery, city, revision, skipOptions]);
  const selectedSlot = options?.slots.find((window) => window.id === slot);
  const total = options ? options.acTotal ?? (acOnly ? 0 : ac * (ac >= 2 ? options.multi : (options.single ?? 0))) : 0;
  const priced = !!options && (!acOnly || (total > 0 && total === wallAcOfferTotal(ac)));
  async function readReceipt(accept = false) {
    const f = new FormData();
    f.set("action", accept ? "accept" : "receipt");
    f.set("key", keys.current.key);
    f.set("secret", keys.current.secret);
    if (accept && receipt)
      f.set("amount", String(receipt.acTotal + (receipt.sofaTotal ?? 0)));
    const r = await fetch("/api/booking", { method: "POST", body: f });
    if (!r.ok) throw Error();
    return (await r.json()) as Receipt;
  }
  useEffect(() => {
    const match = receiptHash.exec(location.hash);
    if (!match) return;
    keys.current = { key: match[1], secret: match[2] };
    readReceipt().then(setReceipt).catch(() => setError("לא ניתן להציג את הבקשה כרגע."));
    // Restore a receipt only on initial navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!priced) return;
    if (step < 3) { if (step === 1 || (city && selectedSlot)) navigate(step + 1); return; }
    if (busy || submitting.current || processing || !options || !city || !selectedSlot) return;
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
    async function recoverOriginal(changed: boolean) {
      // A read-only receipt lookup cannot create a second booking.
      const original = await readReceipt().catch(() => null);
      if (!original?.id || !Object.hasOwn(statusLabels, original.status)) {
        throw Error(changed
          ? "ייתכן שהבקשה הקודמת נקלטה. בדקו עם הצוות לפני שליחה נוספת."
          : "טרם קיבלנו אישור. המתינו מעט ונסו שוב באותו מסך בלי לשנות פרטים.");
      }
      setReceipt(original);
      history.replaceState(null, "", "#request=" + keys.current.key + "." + keys.current.secret);
      setSent(true);
      if (changed) setError("מצאנו את הבקשה המקורית. השינויים מהניסיון האחרון לא נשמרו. לעדכון הפרטים פנו לצוות.");
    }
    const retry = attempted.current;
    attempted.current = true;
    submitting.current = true;
    try {
      const r = await fetch("/api/booking", { method: "POST", body }).catch(() => null);
      if (!r || r.status >= 500) {
        await recoverOriginal(false);
        return;
      }
      if (!r.ok) {
        if (r.status === 429) throw Error("התקבלו כמה בקשות ברצף. המתינו מעט ונסו שוב באותו מסך.");
        if (r.status === 409) {
          const conflict = await r.json().catch(() => null);
          if (conflict?.code === "retry_conflict") {
            await recoverOriginal(true);
            return;
          }
          if (conflict?.code === "price_changed") {
            navigate(1);
            setOptions(null);
            refresh(old => old + 1);
            throw Error("המחיר השתנה. בדקו את המחיר המעודכן ובחרו מועד מחדש לפני שליחה.");
          }
          if (conflict?.code === "slot_unavailable") {
            navigate(2);
            throw Error("המחיר או הזמינות דורשים בדיקה חוזרת. בחרו מועד מחדש.");
          }
        }
        throw Error(
          "לא הצלחנו לקלוט את הבקשה. בדקו את הפרטים ואת גודל התמונה ונסו שוב.",
        );
      }
      const data = await r.json().catch(() => null);
      // An idempotent retry can refer to an already scheduled or declined request.
      if (retry || typeof data?.id !== "string" || !data.id.trim()) {
        await recoverOriginal(false);
        return;
      }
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
      submitting.current = false;
      setBusy(false);
    }
  }
  async function update(accept = false) {
    setBusy(true);
    try {
      setReceipt(await readReceipt(accept));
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
      {!sent && <p className="mt-2">בוחרים מועד לניקוי בבית. הצוות יעבור על הפרטים ויאשר את הביקור.</p>}
</header>
      <div className={styles.body}>
      {error && <p role="alert">{error}</p>}
      {!sent && availabilityError && (
        <p role="alert">{availabilityError} <button className="underline" type="button" onClick={() => refresh((value) => value + 1)}>טעינה מחדש</button></p>
      )}
      {sent ? (
        <section className="space-y-4" aria-live="polite">
          {receipt && (
            <>
              <strong>{statusLabels[receipt.status]}</strong>
              <p>
                מספר בקשה <bdi>{receipt.id}</bdi>
              </p>
              {receipt.sofaTotal === null && Number.isFinite(receipt.acTotal) && (
                <p>הסכום שנקלט בבקשה <b>{receipt.acTotal} ₪</b></p>
              )}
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
          {acOnly && ac <= 8 && <div aria-live="polite" className={styles.total}>
            <p>{ac >= 4
              ? "חבילה מוזלת לניקוי 4–8 מזגנים עיליים באותו ביקור, כולל מע״מ."
              : wallAcOfferUnit + " ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור. ל־4–8 מזגנים חבילות מוזלות. כולל מע״מ."}</p>
            <p>סה״כ ל־{ac} מזגנים <b>{wallAcOfferTotal(ac)} ₪</b></p>
            <small>המועד כפוף לאישור הצוות.</small>
            {options && !priced && <p role="alert">מחיר ההזמנה דורש אימות. אי אפשר להתקדם כרגע.</p>}
          </div>}
          <section hidden={step !== 1}>
          {acOnly && <fieldset><legend>כמה מזגנים עיליים לנקות?</legend>
            <div className={styles.choices} style={{gridTemplateColumns:"repeat(3, minmax(0, 1fr))"}}>{[2,3,4].map(n=><button key={n} type="button" className={styles.tile}
              aria-pressed={n===4 ? ac>=4 : ac===n} onClick={()=>setAc(n===4 && ac>=4 ? ac : n)}>
              <strong dir="ltr">{n===4 ? "4+" : n}</strong>{n===4 ? "ומעלה" : "מזגנים"}</button>)}</div>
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
          {(!acOnly || ac>=5) && <div aria-live="polite" className={styles.total}>
            {ac > 0 && !acOnly && (
              <p>מחיר הביקור <b>{options ? total + " ₪" : "טוען מחיר…"}</b>{options && ac >= 2 && <small className="block">מחיר כולל ל־{ac} מזגנים באותו ביקור</small>}</p>
            )}
            {ac >= 5 && ac <= 8 && !seats && <p>משך הניקוי המשוער: 3–4 שעות. נשריין עבורכם 4 שעות רצופות.</p>}
            {ac > 8 && <p>לתיאום ביקור עבור 9 מזגנים ומעלה <a className="underline" href="tel:0538981211">התקשרו לצוות</a>.</p>}
            {seats > 0 && <p>ניקוי ספה: הצעת מחיר לאחר בדיקה</p>}
            {!ac && !seats && "בחרו לפחות שירות אחד"}
          </div>}
          {ac>0 && <fieldset className="mt-5"><legend>מה הסיבה לניקוי?</legend><p>אפשר לסמן כמה אפשרויות</p><div className={styles.choices}>
          {["ניקוי תקופתי","ריח לא נעים","סימני עובש","טפטוף","קירור חלש"].map(item=><button type="button" className={styles.tile} key={item} aria-pressed={conditions.includes(item)}
            onClick={()=>setConditions(old=>old.includes(item)?old.filter(v=>v!==item):[...old,item])}>{item}</button>)}</div></fieldset>}
          </section><section hidden={step !== 2} className="space-y-4">
          <CityPicker cities={cities} city={city} onChange={setCity} />
          <fieldset>
            <legend>חלון הגעה מבוקש</legend>
            {!city && <p className="mt-2 text-sm">בחרו עיר כדי לראות את לוח הזמינות.</p>}
            {city && !options && !availabilityError && <p role="status" className="mt-2 text-sm">טוענים זמינות…</p>}
            {city && options && slot && !selectedSlot && (
              <p role="status" className="mt-2 text-sm">חלון ההגעה שבחרתם כבר אינו זמין. בחרו מועד אחר.</p>
            )}
            {city && options && options.slots.length === 0 && (
              <p role="status" className="mt-2 text-sm">אין כרגע חלון מתאים לעיר ולהרכב שבחרתם.</p>
            )}
            {city && options && options.slots.length > 0 && (
              <ArrivalCalendar key={city + ":" + revision} slots={options.slots} slot={slot} onChange={setSlot} />
            )}
          </fieldset>
          </section>
          <fieldset disabled={step !== 3} hidden={step !== 3} className="space-y-4">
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
          {step<3 ? <button type="submit" className={button} disabled={!priced || (step===1 ? (!ac && !seats) || (acOnly && ac>8) : !city || !selectedSlot)}> {step===1 ? "לבחירת מועד" : "לפרטי ההזמנה"} ←</button> :
          <button className={button} disabled={!priced || !city || !selectedSlot || busy || processing}>
            {busy ? "הבקשה נשלחת…" : "שליחת בקשת הזמנה"}
          </button>}</div>
        </form>
      )}
    </div></div></main>
  );
}
