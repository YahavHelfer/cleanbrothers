"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getStoredConsent,
  hasAnalyticsConsent,
  type ConsentChoice,
  hasAdStorageConsent,
  subscribeToConsentChanges,
} from "@/lib/consent";
import { GA4_MEASUREMENT_ID } from "@/lib/google-analytics";
import {
  receiveGoogleCallConversion,
  restoreOriginalGoogleCallNumbers,
  resumeGoogleCallConversion,
} from "@/lib/google-call-tracking";

declare global {
  interface Window {
    __cleanBrothersGoogleAdsConfigured?: boolean;
    __cleanBrothersGoogleCallTrackingConfigured?: boolean;
  }
}

type GoogleAdsTagProps = {
  adsId: string;
  phoneConversionId: string;
  phoneConversionNumber: string;
  phoneConversionCssClass: string;
};

export function GoogleAdsTag({
  adsId,
  phoneConversionId,
  phoneConversionNumber,
  phoneConversionCssClass,
}: GoogleAdsTagProps) {
  const googleTagLoadedRef = useRef(false);
  const initialized = useRef(false);
  const [consent, setConsent] = useState<ConsentChoice>("unknown");
  const [loaderId, setLoaderId] = useState<string | null>(null);
  const gaConfigured = useRef(false);

  const initializeGoogleTag = useCallback(() => {
    if (initialized.current || typeof window.gtag !== "function") return;
    initialized.current = true;
    window.gtag("js", new Date());
  }, []);

  // The consent bootstrap supplies a queue before the network script loads.
  // Queue configuration before a visitor can immediately leave for WhatsApp.
  const configureAnalytics = useCallback(() => {
    if (!hasAnalyticsConsent() || gaConfigured.current || typeof window.gtag !== "function") return;
    initializeGoogleTag();
    gaConfigured.current = true;
    window.gtag("config", GA4_MEASUREMENT_ID);
  }, [initializeGoogleTag]);

  const configureGoogleCallTracking = useCallback(() => {
    if (!googleTagLoadedRef.current || !hasAdStorageConsent()) return;

    if (window.__cleanBrothersGoogleCallTrackingConfigured) {
      resumeGoogleCallConversion(phoneConversionCssClass);
      return;
    }

    if (typeof window.gtag !== "function") return;

    window.__cleanBrothersGoogleCallTrackingConfigured = true;
    window.gtag("config", phoneConversionId, {
      phone_conversion_number: phoneConversionNumber,
      phone_conversion_css_class: phoneConversionCssClass,
      phone_conversion_callback: (
        formattedNumber: unknown,
        mobileNumber: unknown,
      ) => {
        receiveGoogleCallConversion(
          String(formattedNumber),
          String(mobileNumber),
          phoneConversionNumber,
          phoneConversionCssClass,
        );
      },
    });
  }, [
    phoneConversionCssClass,
    phoneConversionId,
    phoneConversionNumber,
  ]);

  useEffect(() => {
    const hydrationTimeout = window.setTimeout(() => {
      const stored = getStoredConsent();
      setConsent(stored);
      if (stored !== "unknown" && stored !== "rejected")
        setLoaderId(id => id ?? (stored === "analytics" ? GA4_MEASUREMENT_ID : adsId));
      configureAnalytics();
      if (hasAdStorageConsent()) configureGoogleCallTracking();
    }, 0);
    const unsubscribe = subscribeToConsentChanges((choice) => {
      setConsent(choice);
      if (choice !== "unknown" && choice !== "rejected")
        setLoaderId(id => id ?? (choice === "analytics" ? GA4_MEASUREMENT_ID : adsId));
      configureAnalytics();
      if (googleTagLoadedRef.current && window.gtag) {
        if (hasAdStorageConsent() && !window.__cleanBrothersGoogleAdsConfigured) {
          window.__cleanBrothersGoogleAdsConfigured = true; window.gtag("config", adsId);
        }
      }
      if (choice === "accepted" || choice === "marketing") {
        configureGoogleCallTracking();
      } else {
        restoreOriginalGoogleCallNumbers(phoneConversionCssClass);
      }
    });

    return () => {
      window.clearTimeout(hydrationTimeout);
      unsubscribe();
    };
  }, [adsId, configureAnalytics, configureGoogleCallTracking, phoneConversionCssClass]);

  function configureGoogleAds() {
    googleTagLoadedRef.current = true;
    if (!hasAnalyticsConsent() && !hasAdStorageConsent()) return;
    initializeGoogleTag();

    if (
      hasAdStorageConsent() && !window.__cleanBrothersGoogleAdsConfigured &&
      typeof window.gtag === "function"
    ) {
      window.__cleanBrothersGoogleAdsConfigured = true;
      window.gtag("config", adsId);
    }

    configureAnalytics();
    configureGoogleCallTracking();
  }

  if (!loaderId || consent === "unknown" || consent === "rejected") return null;
  return (
    <Script
      id="google-ads-gtag-loader"
      src={`https://www.googletagmanager.com/gtag/js?id=${loaderId}`}
      strategy="afterInteractive"
      onLoad={configureGoogleAds}
      onReady={configureGoogleAds}
    />
  );
}
