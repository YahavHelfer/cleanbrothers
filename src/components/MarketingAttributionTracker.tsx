"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  getStoredConsent,
  subscribeToConsentChanges,
  synchronizeConsentCookie,
} from "@/lib/consent";
import { captureFirstTouchMarketingAttribution } from "@/lib/marketing-attribution";

export function MarketingAttributionTracker() {
  const path=usePathname();
  useEffect(() => {
    const storedConsent = getStoredConsent();
    synchronizeConsentCookie(storedConsent);
    if (storedConsent === "accepted") {
      captureFirstTouchMarketingAttribution();
    }

    return subscribeToConsentChanges((choice) => {
      synchronizeConsentCookie(choice);
      if (choice === "accepted") {
        captureFirstTouchMarketingAttribution();
      }
    });
  }, [path]);

  return null;
}
