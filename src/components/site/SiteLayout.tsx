import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";
import { SiteFooter } from "./SiteFooter";
import { ConsentBanner } from "./ConsentBanner";
import { ConciergeWidget } from "../concierge/ConciergeWidget";
import { ensureSampleAnalytics, getConsent, trackPageView } from "../../lib/analytics";

export function SiteLayout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    ensureSampleAnalytics();
  }, []);

  useEffect(() => {
    if (getConsent() === "granted") trackPageView(location.pathname);
    const onConsent = () => trackPageView(location.pathname);
    window.addEventListener("tk:consent-changed", onConsent);
    return () => window.removeEventListener("tk:consent-changed", onConsent);
  }, [location.pathname]);

  return (
    <div className="relative min-h-screen">
      <div id="nav-sentinel" className="pointer-events-none absolute left-0 top-0 h-20 w-px" aria-hidden="true" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink-950"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content">
        <Outlet />
      </main>
      <SiteFooter />
      <ConsentBanner />
      <ConciergeWidget />
    </div>
  );
}
