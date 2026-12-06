import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowRight, List, X } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Logo } from "../brand/Logo";
import { cn } from "../../lib/utils";
import { trackEvent } from "../../lib/analytics";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/industries", label: "Industries" },
  { to: "/work", label: "Our Work" },
  { to: "/pricing", label: "Pricing" },
  { to: "/insights", label: "Insights" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [elevated, setElevated] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const reduce = useReducedMotion();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const sentinel = document.getElementById("nav-sentinel");
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => setElevated(!entry.isIntersecting),
      { rootMargin: "-12px 0px 0px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 pt-3 md:pt-5">
        <div className="shell">
          <div
            className={cn(
              "flex h-[64px] items-center justify-between gap-4 rounded-full border px-3.5 pl-4 transition-all duration-300 md:px-4 md:pl-5",
              elevated
                ? "border-white/[0.1] bg-ink-900/80 shadow-[0_18px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
                : "border-white/[0.06] bg-ink-950/30 backdrop-blur-[6px]",
            )}
          >
            <Logo />
            <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "relative rounded-full px-2.5 py-2 text-[12.5px] font-medium transition-colors xl:px-3",
                      isActive ? "text-white" : "text-mist-400 hover:text-mist-100",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {item.label}
                      {isActive && <span className="absolute inset-x-2.5 -bottom-[7px] h-px bg-gradient-to-r from-transparent via-electric-400 to-transparent" />}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <Link
                to="/start-project"
                onClick={() => trackEvent("cta_click", "Start a Project - navigation")}
                className="btn btn-primary btn-sm hidden sm:inline-flex"
              >
                Start a Project
                <ArrowRight size={14} weight="bold" />
              </Link>
              <button
                type="button"
                className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-mist-200 transition hover:bg-white/[0.08] lg:hidden"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
              >
                <List size={19} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[60] lg:hidden"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
          >
            <div className="absolute inset-0 bg-ink-950/95 backdrop-blur-2xl" onClick={() => setOpen(false)} />
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -right-24 top-0 h-80 w-80 rounded-full bg-royal-600/20 blur-[100px]" />
              <div className="absolute -left-20 bottom-0 h-80 w-80 rounded-full bg-electric-600/20 blur-[100px]" />
            </div>
            <div className="relative flex h-full flex-col">
              <div className="shell flex h-[88px] shrink-0 items-center justify-between">
                <Logo />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-mist-200"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="shell flex-1 overflow-y-auto py-6" aria-label="Mobile navigation">
                {NAV.map((item, index) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center justify-between border-b border-white/[0.06] py-4 text-[22px] font-medium tracking-tight transition",
                        isActive ? "text-white" : "text-mist-400 hover:text-white",
                      )
                    }
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-[10px] text-mist-600">0{index + 1}</span>
                  </NavLink>
                ))}
                <div className="mt-8 flex flex-col gap-3">
                  <Link to="/start-project" className="btn btn-primary w-full">
                    Start a Project
                    <ArrowRight size={16} weight="bold" />
                  </Link>
                  <a href="mailto:hello@tksoftwaresolutions.com" className="btn btn-secondary w-full">
                    hello@tksoftwaresolutions.com
                  </a>
                </div>
                <p className="mt-8 pb-10 text-xs leading-5 text-mist-500">Lagos, Nigeria · Serving clients across Africa, the UK and North America.</p>
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
