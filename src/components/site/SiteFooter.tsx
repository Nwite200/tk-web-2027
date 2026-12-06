import { Link } from "react-router-dom";
import { ArrowUpRight, EnvelopeSimple, MapPin, ShieldCheck } from "@phosphor-icons/react";
import { Logo } from "../brand/Logo";
import { DETAILED_SERVICES } from "../../data/services";
import { INDUSTRIES } from "../../data/industries";

const COMPANY = [
  { to: "/about", label: "About TK" },
  { to: "/work", label: "Our Work" },
  { to: "/pricing", label: "Pricing" },
  { to: "/insights", label: "Insights" },
  { to: "/contact", label: "Contact" },
  { to: "/start-project", label: "Start a Project" },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-10 overflow-hidden border-t border-white/[0.07] bg-ink-950">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-px glow-line opacity-60" />
        <div className="absolute -bottom-40 left-1/2 h-80 w-[800px] -translate-x-1/2 rounded-full bg-electric-700/10 blur-[100px]" />
      </div>
      <div className="shell relative py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2.6fr]">
          <div>
            <Logo />
            <p className="mt-6 max-w-xs text-sm leading-7 text-mist-400">
              A technology consultancy and software engineering company. We build intelligent systems that help organisations operate with less friction and more confidence.
            </p>
            <div className="mt-6 flex items-center gap-2 text-[11px] text-mist-500">
              <ShieldCheck size={14} className="text-mint-400" />
              Privacy-conscious by design
            </div>
            <div className="mt-6 space-y-2.5 text-sm">
              <a href="mailto:hello@tksoftwaresolutions.com" className="flex items-center gap-2.5 text-mist-300 transition hover:text-white">
                <EnvelopeSimple size={15} className="text-mist-500" />
                hello@tksoftwaresolutions.com
              </a>
              <div className="flex items-center gap-2.5 text-mist-400">
                <MapPin size={15} className="text-mist-500" />
                Lagos, Nigeria · Remote-first delivery
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">Services</h3>
              <ul className="mt-5 space-y-3">
                {DETAILED_SERVICES.slice(0, 7).map((service) => (
                  <li key={service.slug}>
                    <Link to={`/services/${service.slug}`} className="text-[13px] leading-5 text-mist-400 transition hover:text-white">
                      {service.name.replace(" Engineering", "").replace(" Application Development", "")}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">Industries</h3>
              <ul className="mt-5 space-y-3">
                {INDUSTRIES.map((industry) => (
                  <li key={industry.slug}>
                    <Link to={`/industries/${industry.slug}`} className="text-[13px] leading-5 text-mist-400 transition hover:text-white">
                      {industry.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">Company</h3>
              <ul className="mt-5 space-y-3">
                {COMPANY.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="text-[13px] leading-5 text-mist-400 transition hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">Legal</h3>
              <ul className="mt-5 space-y-3">
                <li><Link to="/privacy" className="text-[13px] leading-5 text-mist-400 transition hover:text-white">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-[13px] leading-5 text-mist-400 transition hover:text-white">Terms of Service</Link></li>
                <li>
                  <button
                    type="button"
                    className="text-left text-[13px] leading-5 text-mist-400 transition hover:text-white"
                    onClick={() => window.dispatchEvent(new Event("tk:open-consent"))}
                  >
                    Cookie preferences
                  </button>
                </li>
                <li><Link to="/admin/login" className="inline-flex items-center gap-1 text-[13px] leading-5 text-mist-500 transition hover:text-mist-200">Team sign in <ArrowUpRight size={11} /></Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/[0.07] pt-6 text-[11px] text-mist-500 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} TK Software Solutions. All rights reserved.</p>
          <p className="max-w-xl leading-5">
            Case studies and dashboard figures are illustrative demonstration content. Prices are starting points, not fixed quotations.
          </p>
        </div>
      </div>
    </footer>
  );
}
