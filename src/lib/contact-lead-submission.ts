import type { ContactLeadOutcome } from "./contact-lead-contract";

export type ContactSubmissionAttempt = {
  submissionId: string;
  formRevision: number;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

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
) {
  if (currentAttempt?.formRevision === formRevision) return currentAttempt;
  return {
    submissionId: createSubmissionId(),
    formRevision,
  };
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
  const delays = [250, 750, 2000, 5000];
  const deadline = Date.now() + 10000;
  function attempt(index: number) {
    try {
      if (consent?.() === false) return observe("consent_unavailable");
      if (Date.now() > deadline) return observe("unavailable");
      if (ready?.() === false) {
        if (index >= delays.length) return observe("unavailable");
        if (index === 0) observe("waiting");
        setTimeout(() => attempt(index + 1), delays[index]);
        return;
      }
      observe(send() === false ? "failed" : "queued");
    } catch { observe("failed"); }
  }
  attempt(0);
}
