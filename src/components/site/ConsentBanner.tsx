import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cookie, X } from "@phosphor-icons/react";
import { getConsent, setConsent, trackEvent } from "../../lib/analytics";

export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  const [choiceMade, setChoiceMade] = useState(getConsent() !== null);

  useEffect(() => {
    if (getConsent() === null) {
      const timer = window.setTimeout(() => setOpen(true), 1200);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("tk:open-consent", onOpen);
    return () => window.removeEventListener("tk:open-consent", onOpen);
  }, []);

  if (!open) return null;

  const decide = (value: "granted" | "denied") => {
    setConsent(value);
    setChoiceMade(true);
    setOpen(false);
    if (value === "granted") trackEvent("event", "Analytics consent granted");
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] p-3 sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-[430px] sm:p-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.13] bg-ink-900/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-electric-400/25 bg-electric-500/10 text-electric-300">
                <Cookie size={16} />
              </span>
              <p className="text-sm font-medium text-mist-100">Your privacy, your choice</p>
            </div>
            <button
              type="button"
              onClick={() => decide("denied")}
              className="grid h-7 w-7 place-items-center rounded-full text-mist-500 transition hover:bg-white/5 hover:text-mist-200"
              aria-label={choiceMade ? "Keep essential cookies only and close" : "Close and use essential only"}
            >
              <X size={14} />
            </button>
          </div>
          <p className="mt-3 text-[12.5px] leading-6 text-mist-400">
            We use privacy-conscious, first-party analytics to understand which pages help visitors. We do not fingerprint devices or identify individuals. You can change this at any time.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button type="button" onClick={() => decide("granted")} className="btn btn-primary btn-sm flex-1">
              Allow analytics
            </button>
            <button type="button" onClick={() => decide("denied")} className="btn btn-secondary btn-sm flex-1">
              Essential only
            </button>
          </div>
          <Link to="/privacy" className="mt-3 inline-block text-[11px] text-mist-500 underline decoration-white/20 underline-offset-4 hover:text-mist-300">
            Read the privacy policy
          </Link>
        </div>
      </div>
    </div>
  );
}
