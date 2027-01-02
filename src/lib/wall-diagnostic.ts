import { CONSENT_CHANGE_EVENT, CONSENT_STORAGE_KEY, getStoredConsent } from "./consent";

// One optional page snapshot and one independent WhatsApp signal per document.
// No customer data, URL values, persistent state, GA events or CRM writes.
// The server-side report must independently enforce the same Israel calendar.
const FROM = Date.parse("2027-01-03T00:00:00+02:00");
const UNTIL = Date.parse("2027-01-17T00:00:00+02:00");
const WALL = "air-conditioner-cleaning";
const PATH = "/" + WALL;
const sentPages = new WeakMap<Document, "m" | "d" | "t">();
const completed = new WeakSet<Document>();
let onActivation: (() => void) | undefined;

function eligible() {
  const t = Date.now();
  return t >= FROM && t < UNTIL &&
    window.location.origin === "https://www.cleanbrothers.co.il" &&
    window.location.pathname === PATH && window.top === window && !navigator.webdriver &&
    !(document as Document & { prerendering?: boolean }).prerendering;
}
function ready() {
  return (window as Window & { __cleanBrothersGAConfigured?: boolean }).__cleanBrothersGAConfigured === true;
}
type Category = "a" | "u" | "z" | "i" | "s" | "b";
function flags(): Category {
  try {
    const q = new URLSearchParams(window.location.search);
    const has = (k: string) => q.getAll(k).some(v => v.trim().length > 0);
    const click = ["gclid","wbraid","gbraid"].some(has);
    const tags = ["utm_source","utm_medium","utm_campaign","utm_content","utm_term"].some(has);
    return click ? (tags ? "b" : "i") : (tags ? "s" : "z");
  } catch { return "u"; }
}
function send(code: string) {
  try {
    if (!eligible() || !/^[mtd]-(?:[nx]-[auzisb]-[req]|wa-[rq])$/.test(code)) return;
    const consent = getStoredConsent();
    if (consent !== "accepted" && (consent !== "analytics" || !/^[mtd]-(?:[nx]-a-|wa-)/.test(code))) return;
    void fetch("/cb14w/" + code + ".txt", {
      method: "GET", mode: "same-origin", credentials: "omit", referrerPolicy: "no-referrer",
      cache: "no-store", redirect: "error", keepalive: true,
    }).catch(() => {});
  } catch { /* Optional, never retry or delay contact. */ }
}
export function wallWhatsAppActivated(service: string | undefined, event: MouseEvent) {
  try {
    if (service === WALL && event.isTrusted &&
        ((event.type === "click" && event.button === 0) || (event.type === "auxclick" && event.button === 1))) {
      onActivation?.();
    }
  } catch { /* Preserve the normal contact flow. */ }
}
export function observeWall(path: string | null): (() => void) | undefined {
  if (path !== PATH || typeof window === "undefined") return;
  let off = false;
  let seen = false, pageSent = false, failed = false;
  let params: Category | undefined;
  let when: "n" | "x" = "x";
  let device: "m" | "d" | "t";
  let snapshot: number | undefined, deadline: number | undefined;
  const detach: Array<() => void> = [];
  function stop() {
    if (off) return;
    off = true;
    params = undefined;
    if (onActivation === click) onActivation = undefined;
    window.clearTimeout(snapshot);
    window.clearTimeout(deadline);
    for (const remove of detach) remove();
  }
  function observe(type: "initial" | "update" | "flush" | "click") {
    if (off) return;
    try {
      if (!eligible()) return stop();
      const consent = getStoredConsent();
      if (consent !== "accepted" && consent !== "analytics") {
        if (seen || pageSent || params !== undefined) { completed.add(document); return stop(); }
        when = "n";
        return;
      }
      const visible = document.visibilityState === "visible";
      if (!pageSent) {
        // Do not reconstruct the URL if full permission arrived in a hidden tab.
        if (consent === "analytics") params = "a";
        else if (!params || params === "a") params = visible ? flags() : "u";
      }
      if (!seen) {
        if (!visible) return;
        device = window.matchMedia("(max-width: 767px)").matches ? "m" :
          window.matchMedia("(max-width: 1023px)").matches ? "t" : "d";
        seen = true;
        snapshot = window.setTimeout(flush, 5000);
      }
      const configured = ready();
      if (!pageSent && (configured || type === "flush" || type === "click" || !visible)) {
        pageSent = true;
        sentPages.set(document, device);
        window.clearTimeout(snapshot);
        const code = device + "-" + when + "-" + params + "-" + (configured ? "r" : failed ? "e" : "q");
        params = undefined;
        send(code);
      }
      if (type === "click" && visible) {
        completed.add(document);
        stop();
        send(device + "-wa-" + (configured ? "r" : "q"));
      }
    } catch { stop(); }
  }
  function click() { observe("click"); }
  function flush() { observe("flush"); }
  function update() { observe("update"); }
  function listen(target: EventTarget, name: string, fn: EventListener) {
    target.addEventListener(name, fn, true);
    detach.push(() => target.removeEventListener(name, fn, true));
  }
  try {
    if (!eligible() || completed.has(document) || onActivation) return;
    const previous = sentPages.get(document);
    if (previous) { device = previous; seen = true; pageSent = true; }
    onActivation = click;
    listen(window, CONSENT_CHANGE_EVENT, update);
    listen(window, "storage", e => {
      const key = (e as StorageEvent).key;
      if (key === CONSENT_STORAGE_KEY || key === null) { completed.add(document); stop(); }
    });
    listen(window, "cb:ga-ready", update);
    listen(window, "error", e => {
      if ((e.target as Element | null)?.id === "google-ads-gtag-loader") failed = true;
    });
    listen(document, "visibilitychange", update);
    listen(window, "pagehide", () => { flush(); stop(); });
    deadline = window.setTimeout(stop, Math.max(0, UNTIL - Date.now()));
    observe("initial");
    return stop;
  } catch { stop(); }
}
