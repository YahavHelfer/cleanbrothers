export type ConsentChoice = "unknown" | "accepted" | "rejected" | "analytics" | "marketing";

export type GoogleConsentState = {
  analytics_storage: "granted" | "denied";
  ad_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
};

export const CONSENT_STORAGE_KEY = "cleanbrothers-cookie-consent";
export const CONSENT_CHANGE_EVENT = "cleanbrothers:consent-change";
export const CONSENT_PREFERENCES_EVENT = "cleanbrothers:open-consent-preferences";
export const CONSENT_COOKIE_NAME = "cb_analytics_consent";
export const CONSENT_SNAPSHOT_POLICY_VERSION = "2026-08-20" as const;
export type ConsentSnapshot = {
  adStorage: "granted";
  analyticsStorage: "granted";
  adUserData: "granted";
  adPersonalization: "granted";
  capturedAt: string;
  policyVersion: typeof CONSENT_SNAPSHOT_POLICY_VERSION;
  source: "website_cookie_banner";
  purpose: "measurement/offline_conversion";
};
const ATTRIBUTION_COOKIE_NAME = "cb_first_touch_attribution";
const CONSENT_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const DENIED_CONSENT: GoogleConsentState = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

const GRANTED_CONSENT: GoogleConsentState = {
  analytics_storage: "granted",
  ad_storage: "granted",
  ad_user_data: "granted",
  ad_personalization: "granted",
};

let currentPageConsent: ConsentChoice = "unknown";

type GoogleTagFunction = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: IArguments[];
    gtag?: GoogleTagFunction;
  }
}

export function parseStoredConsentValue(value: string | null): ConsentChoice {
  if (value === "accepted" || value === "yes" || value === "approved") {
    return "accepted";
  }

  if (value === "rejected" || value === "no") {
    return "rejected";
  }

  if (value === "analytics" || value === "marketing") return value;
  return "unknown";
}

export function buildConsentSnapshotFromCookie(
  cookieValue: string | null | undefined,
): ConsentSnapshot | null {
  if (cookieValue !== "accepted") {
    return null;
  }

  return {
    adStorage: "granted",
    analyticsStorage: "granted",
    adUserData: "granted",
    adPersonalization: "granted",
    capturedAt: new Date().toISOString(),
    policyVersion: CONSENT_SNAPSHOT_POLICY_VERSION,
    source: "website_cookie_banner",
    purpose: "measurement/offline_conversion",
  };
}

export function getConsentState(choice: ConsentChoice): GoogleConsentState {
  if (choice === "accepted") return GRANTED_CONSENT;
  return { ...DENIED_CONSENT,
    analytics_storage: choice === "analytics" ? "granted" : "denied",
    ad_storage: choice === "marketing" ? "granted" : "denied",
    ad_user_data: choice === "marketing" ? "granted" : "denied",
    ad_personalization: choice === "marketing" ? "granted" : "denied",
  };
}

export function getStoredConsent(): ConsentChoice {
  if (typeof window === "undefined") {
    return "unknown";
  }

  if (currentPageConsent !== "unknown") {
    return currentPageConsent;
  }

  try {
    currentPageConsent = parseStoredConsentValue(
      window.localStorage.getItem(CONSENT_STORAGE_KEY),
    );
    return currentPageConsent;
  } catch {
    return "unknown";
  }
}

export function hasAnalyticsConsent() {
  return ["accepted", "analytics"].includes(getStoredConsent());
}

export function hasAdStorageConsent() {
  return ["accepted", "marketing"].includes(getStoredConsent());
}

export function hasAdUserDataConsent() {
  return ["accepted", "marketing"].includes(getStoredConsent());
}

export function synchronizeConsentCookie(choice: ConsentChoice) {
  if (typeof window === "undefined") return;
  try { writeConsentCookie(choice); } catch {
    // A blocked cookie must not prevent a visitor from changing consent.
  }
}

function writeConsentCookie(choice: ConsentChoice) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const sharedOptions = `Path=/; SameSite=Lax${secure}`;

  if (choice !== "unknown") {
    document.cookie = `${CONSENT_COOKIE_NAME}=${choice === "accepted" ? "accepted" : "rejected"}; Max-Age=${CONSENT_COOKIE_MAX_AGE_SECONDS}; ${sharedOptions}`;
  } else {
    document.cookie = `${CONSENT_COOKIE_NAME}=; Max-Age=0; ${sharedOptions}`;
  }

  if (choice !== "accepted") {
    document.cookie = `cb_current_click=; Max-Age=0; ${sharedOptions}`;
    document.cookie = `${ATTRIBUTION_COOKIE_NAME}=; Max-Age=0; ${sharedOptions}`;
  }
}

export function updateConsent(choice: Exclude<ConsentChoice, "unknown">) {
  if (typeof window === "undefined") {
    return;
  }

  currentPageConsent = choice;
  synchronizeConsentCookie(choice);

  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Consent still applies for the current page even if storage is unavailable.
  }

  try {
    window.gtag?.("consent", "update", getConsentState(choice));
  } catch {
    // A blocked analytics provider cannot prevent saving a privacy choice.
  } finally {
    window.dispatchEvent(
      new CustomEvent<ConsentChoice>(CONSENT_CHANGE_EVENT, { detail: choice }),
    );
  }
}

export function subscribeToConsentChanges(
  listener: (choice: ConsentChoice) => void,
) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleConsentChange = (event: Event) => {
    listener((event as CustomEvent<ConsentChoice>).detail);
  };
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === CONSENT_STORAGE_KEY) {
      currentPageConsent = parseStoredConsentValue(event.newValue);
      synchronizeConsentCookie(currentPageConsent);
      window.gtag?.("consent", "update", getConsentState(currentPageConsent));
      listener(currentPageConsent);
    }
  };

  window.addEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
  window.addEventListener("storage", handleStorageChange);

  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
    window.removeEventListener("storage", handleStorageChange);
  };
}

export function requestConsentPreferences() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CONSENT_PREFERENCES_EVENT));
  }
}

export function subscribeToConsentPreferenceRequests(listener: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener(CONSENT_PREFERENCES_EVENT, listener);
  return () => window.removeEventListener(CONSENT_PREFERENCES_EVENT, listener);
}

export function getGoogleConsentBootstrapScript() {
  const storageKey = JSON.stringify(CONSENT_STORAGE_KEY);
  const consentCookieName = JSON.stringify(CONSENT_COOKIE_NAME);
  const attributionCookieName = JSON.stringify(ATTRIBUTION_COOKIE_NAME);

  return `
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });
    try {
      var storedConsent = window.localStorage.getItem(${storageKey});
      var acceptedConsent = storedConsent === 'accepted' || storedConsent === 'yes' || storedConsent === 'approved';
      var rejectedConsent = storedConsent === 'rejected' || storedConsent === 'no';
      var analyticsOnly = storedConsent === 'analytics';
      var marketingOnly = storedConsent === 'marketing';
      var cookieSecure = window.location.protocol === 'https:' ? '; Secure' : '';
      if (acceptedConsent || rejectedConsent || analyticsOnly || marketingOnly) {
        document.cookie = ${consentCookieName} + '=' + (acceptedConsent ? 'accepted' : 'rejected') + '; Path=/; Max-Age=${CONSENT_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax' + cookieSecure;
      } else {
        document.cookie = ${consentCookieName} + '=; Path=/; Max-Age=0; SameSite=Lax' + cookieSecure;
      }
      if (!acceptedConsent) {
        document.cookie = 'cb_current_click=; Path=/; Max-Age=0; SameSite=Lax' + cookieSecure;
        document.cookie = ${attributionCookieName} + '=; Path=/; Max-Age=0; SameSite=Lax' + cookieSecure;
      }
      if (acceptedConsent || rejectedConsent || analyticsOnly || marketingOnly) {
        var consentValue = acceptedConsent ? 'granted' : 'denied';
        window.gtag('consent', 'update', {
          analytics_storage: acceptedConsent || analyticsOnly ? 'granted' : 'denied',
          ad_storage: acceptedConsent || marketingOnly ? 'granted' : 'denied',
          ad_user_data: acceptedConsent || marketingOnly ? 'granted' : 'denied',
          ad_personalization: acceptedConsent || marketingOnly ? 'granted' : 'denied'
        });
      }
    } catch (error) {
      // Keep the denied defaults when browser storage is unavailable.
    }
  `;
}
