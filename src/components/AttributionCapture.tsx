"use client";
import { useEffect } from "react";

export const ATTR_KEY = "pp_attr";
export const VISITOR_KEY = "pp_visitor";

export function trackEvent(event: string, extra: Record<string, string> = {}) {
  try {
    let v = localStorage.getItem(VISITOR_KEY);
    if (!v) { v = crypto.randomUUID(); localStorage.setItem(VISITOR_KEY, v); }
    void fetch("/api/analytics", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ event, visitorKey: v, path: location.pathname, ...extra }) });
  } catch { /* analytics must never break the page */ }
}

/** Remembers ?ref= and UTM params so attribution survives navigation from the landing page to /join. */
export function AttributionCapture() {
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const ref = p.get("ref");
    const next = {
      ref: ref && /^[A-Za-z0-9]{4,32}$/.test(ref) ? ref.toUpperCase() : undefined,
      utmSource: p.get("utm_source") ?? undefined,
      utmMedium: p.get("utm_medium") ?? undefined,
      utmCampaign: p.get("utm_campaign") ?? undefined,
    };
    if (next.ref || next.utmSource || next.utmMedium || next.utmCampaign) {
      try {
        const prev = JSON.parse(localStorage.getItem(ATTR_KEY) ?? "{}");
        localStorage.setItem(ATTR_KEY, JSON.stringify({ ...prev, ...Object.fromEntries(Object.entries(next).filter(([, v]) => v)) }));
      } catch { /* storage unavailable */ }
    }
    if (next.ref) trackEvent("REFERRAL_LINK_VISITED");
    if (location.pathname === "/") trackEvent("LANDING_PAGE_VIEW");
  }, []);
  return null;
}
