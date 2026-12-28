import type { ContactLeadOutcome } from "./contact-lead-contract";

export type LeadConsent = Readonly<{ analytics: boolean; marketing: boolean }>;

export type ContactSubmissionAttempt = {
  consent: LeadConsent;
  submissionId: string;
  formRevision: number;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export const GA_READY_EVENT = "cb:ga-ready";

type LeadDispatchState = "consent_unavailable" | "waiting" | "unavailable" | "invoked" | "queued" | "failed";

type LeadEventReporters = {
  reportGoogleAds: (transactionId: string, phone: string) => void;
  reportGoogleAnalytics: () => boolean | void;
  analyticsConsent?: () => boolean;
  analyticsReady?: () => boolean;
  marketingConsent?: () => boolean;
  adsReady?: () => boolean;
  metaReady?: () => boolean;
  observe?: (provider: "ads" | "ga4" | "meta", state: LeadDispatchState) => void;
  reportMeta: (eventId: string) => void;
  markReported: () => void;
};

const REPORTED_SUBMISSIONS_STORAGE_KEY =
  "cleanbrothers:reported-lead-submissions:v1";
const REPORTED_SUBMISSION_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_REPORTED_SUBMISSIONS = 20;

export function getOrCreateContactSubmissionAttempt(
  currentAttempt: ContactSubmissionAttempt | null,
  formRevision: number,
  createSubmissionId: () => string,
  consent: LeadConsent = { analytics: false, marketing: false },
): ContactSubmissionAttempt {
  // A retry can narrow the original delivery permissions, never expand them.
  if (currentAttempt?.formRevision === formRevision) {
    return {
      ...currentAttempt,
      consent: {
        analytics: consent.analytics && currentAttempt.consent.analytics,
        marketing: consent.marketing && currentAttempt.consent.marketing,
      },
    };
  }
  return { submissionId: createSubmissionId(), formRevision, consent };
}

function readReportedSubmissions(storage: StorageLike, now: number) {
  try {
    const value = JSON.parse(
      storage.getItem(REPORTED_SUBMISSIONS_STORAGE_KEY) || "{}",
    ) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};

    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(
          ([submissionId, reportedAt]) =>
            typeof reportedAt === "number" &&
            Number.isFinite(reportedAt) &&
            reportedAt <= now &&
            now - reportedAt <= REPORTED_SUBMISSION_TTL_MS &&
            /^[0-9a-f-]{36}$/i.test(submissionId),
        )
        .sort(([, left], [, right]) => (right as number) - (left as number))
        .slice(0, MAX_REPORTED_SUBMISSIONS),
    ) as Record<string, number>;
  } catch {
    return {};
  }
}

export function hasReportedContactSubmission(
  storage: StorageLike,
  submissionId: string,
  now = Date.now(),
) {
  return Boolean(readReportedSubmissions(storage, now)[submissionId]);
}

export function markContactSubmissionReported(
  storage: StorageLike,
  submissionId: string,
  now = Date.now(),
) {
  try {
    storage.setItem(
      REPORTED_SUBMISSIONS_STORAGE_KEY,
      JSON.stringify({
        ...readReportedSubmissions(storage, now),
        [submissionId]: now,
      }),
    );
  } catch {
    // The in-memory duplicate guard remains effective when storage is blocked.
  }
}

export function reportEligibleContactLeadEvents({
  outcome,
  phone,
  alreadyReported,
  reporters,
}: {
  outcome: ContactLeadOutcome;
  phone: string;
  alreadyReported: boolean;
  reporters: LeadEventReporters;
}) {
  if (
    !outcome.conversionEligible ||
    !outcome.conversionTransactionId ||
    alreadyReported
  ) {
    return false;
  }

  // The stored guard claims the submission, not delivery by any provider.
  // A delayed tag must never replay Ads, Meta, or the CRM submission.
  const transactionId = outcome.conversionTransactionId;
  function observe(provider: "ads" | "ga4" | "meta", state: LeadDispatchState) {
    try { reporters.observe?.(provider, state); } catch { /* diagnostics only */ }
  }
  try {
    if (reporters.marketingConsent?.() === false) observe("ads", "consent_unavailable");
    else if (reporters.adsReady?.() === false) observe("ads", "unavailable");
    else {
      reporters.reportGoogleAds(transactionId, phone);
      observe("ads", "invoked");
    }
  } catch { observe("ads", "failed"); }
  dispatchAnalytics(reporters.reportGoogleAnalytics, reporters.analyticsConsent,
    reporters.analyticsReady, state => observe("ga4", state));
  try {
    if (reporters.marketingConsent?.() === false) observe("meta", "consent_unavailable");
    else if (reporters.metaReady?.() === false) observe("meta", "unavailable");
    else {
      reporters.reportMeta(outcome.eventId);
      observe("meta", "invoked");
    }
  } catch { observe("meta", "failed"); }
  try {
    reporters.markReported();
  } catch {
    // The component also protects against duplicates in memory.
  }
  return true;
}

// No phone, outcome or campaign data in this queue. Never retry an
// attempted call with ambiguous delivery, or a lead submitted without consent.
function dispatchAnalytics(
  send: LeadEventReporters["reportGoogleAnalytics"],
  consent: LeadEventReporters["analyticsConsent"],
  ready: LeadEventReporters["analyticsReady"],
  observe: (state: LeadDispatchState) => void,
) {
  // Keep the readiness listener through the full window. Use absolute offsets
  // so slow timers cannot push the final check beyond the original deadline.
  const checkAt = [250, 1000, 3000, 8000, 10000];
  const started = Date.now();
  const deadline = started + checkAt[checkAt.length - 1];
  let finished = false;
  let listening = false;
  function complete(state: LeadDispatchState) {
    finished = true;
    if (listening) window.removeEventListener(GA_READY_EVENT, onReady);
    observe(state);
  }
  function onReady() {
    // Ignore early signals. The actual consent, tag and deadline checks still apply.
    if (!finished && ready?.()) attempt(checkAt.length);
  }
  function attempt(index: number) {
    if (finished) return;
    try {
      if (consent?.() === false) return complete("consent_unavailable");
      if (Date.now() > deadline) return complete("unavailable");
      if (ready?.() === false) {
        if (index >= checkAt.length) return complete("unavailable");
        if (index === 0) {
          if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
            window.addEventListener(GA_READY_EVENT, onReady);
            listening = true;
          }
          observe("waiting");
        }
        setTimeout(() => attempt(index + 1), Math.max(0, started + checkAt[index] - Date.now()));
        return;
      }
      // Claim before dispatch so even a synchronous callback cannot replay it.
      finished = true;
      complete(send() === false ? "failed" : "queued");
    } catch { complete("failed"); }
  }
  attempt(0);
}
