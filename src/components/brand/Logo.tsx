import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link to="/" className={cn("group inline-flex items-center gap-3", className)}>
      <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-[13px] bg-gradient-to-br from-royal-400 via-electric-500 to-cyan-400 shadow-[0_8px_24px_-8px_rgba(101,86,255,0.8)] transition-transform duration-300 group-hover:scale-[1.04]">
        <span className="absolute inset-px rounded-[12px] bg-gradient-to-br from-white/15 to-transparent" />
        <svg viewBox="0 0 32 32" className="relative h-6 w-6" aria-hidden="true">
          <path d="M6 9.5h20M16 9.5v15" stroke="white" strokeWidth="3.1" strokeLinecap="round" />
          <path d="m8.5 21 7.5 4 7.5-4" stroke="white" strokeOpacity=".92" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-semibold tracking-[-0.03em] text-mist-50">
            TK <span className="font-medium text-mist-300">Software</span>
          </span>
          <span className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.28em] text-mist-500">Solutions</span>
        </span>
      )}
    </Link>
  );
}
