import { useEffect, useId, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, CaretDown, MagnifyingGlass, X } from "@phosphor-icons/react";
import { cn, initials } from "../../lib/utils";
import { scoreClass } from "../../lib/scoring";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        {eyebrow && <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-electric-300">{eyebrow}</div>}
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white md:text-[28px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[12.5px] leading-6 text-mist-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const tones: Record<string, { icon: string; accent: string }> = {
  blue: { icon: "border-electric-400/20 bg-electric-500/10 text-electric-300", accent: "from-electric-500/10" },
  violet: { icon: "border-royal-400/20 bg-royal-500/10 text-royal-400", accent: "from-royal-500/10" },
  cyan: { icon: "border-cyan-400/20 bg-cyan-400/10 text-cyan-400", accent: "from-cyan-400/10" },
  mint: { icon: "border-mint-400/20 bg-mint-400/10 text-mint-400", accent: "from-mint-400/10" },
  amber: { icon: "border-amber-400/20 bg-amber-400/10 text-amber-400", accent: "from-amber-400/10" },
  rose: { icon: "border-rose-400/20 bg-rose-400/10 text-rose-400", accent: "from-rose-400/10" },
};

export function AdminStat({
  label,
  value,
  hint,
  delta,
  positive,
  icon,
  tone = "blue",
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  delta?: string;
  positive?: boolean;
  icon?: ReactNode;
  tone?: keyof typeof tones;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-xl border border-white/[0.075] bg-gradient-to-br to-transparent p-4 text-left transition",
        tones[tone].accent,
        onClick ? "hover:border-white/[0.16]" : "cursor-default",
      )}
      tabIndex={onClick ? 0 : -1}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10.5px] text-mist-500">{label}</span>
        {icon && <span className={cn("grid h-7 w-7 place-items-center rounded-md border", tones[tone].icon)}>{icon}</span>}
      </div>
      <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-[22px] font-semibold tracking-tight text-white">{value}</span>
        {delta && (
          <span className={cn("flex items-center gap-0.5 text-[9.5px]", positive ? "text-mint-400" : "text-rose-400")}>
            {positive ? <ArrowUpRight size={9} weight="bold" /> : <ArrowDownRight size={9} weight="bold" />}
            {delta}
          </span>
        )}
      </div>
      {hint && <div className="mt-1 text-[9.5px] leading-4 text-mist-600">{hint}</div>}
    </button>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  noPadding,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <section className={cn("min-w-0 rounded-xl border border-white/[0.075] bg-[#080726]/80", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-4 py-3.5">
          <div>
            {title && <h2 className="text-[12.5px] font-medium text-mist-100">{title}</h2>}
            {description && <p className="mt-0.5 text-[10.5px] text-mist-500">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={noPadding ? "" : "p-4"}>{children}</div>
    </section>
  );
}

export function ScoreRing({ score, size = 88, label = "Score" }: { score: number; size?: number; label?: string }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 88 88" className="absolute inset-0 -rotate-90" width={size} height={size}>
        <circle cx="44" cy="44" r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
        <circle
          cx="44" cy="44" r={radius} fill="none"
          stroke="url(#score-ring-grad)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="score-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6b93ff" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
      </svg>
      <div className="text-center">
        <div className="text-xl font-semibold tracking-tight text-white">{score}</div>
        <div className="font-mono text-[7px] uppercase tracking-[0.12em] text-mist-500">{label}</div>
      </div>
    </div>
  );
}

export function ProgressBar({ value, tone = "electric", className }: { value: number; tone?: "electric" | "mint" | "amber" | "rose" | "royal"; className?: string }) {
  const colorMap = { electric: "bg-electric-500", mint: "bg-mint-400", amber: "bg-amber-400", rose: "bg-rose-400", royal: "bg-royal-500" };
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-white/[0.07]", className)}>
      <div className={cn("h-full rounded-full", colorMap[tone])} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-gradient-to-br from-royal-500/40 to-electric-500/30 text-[8px] font-semibold text-white", className)}>
      {initials(name)}
    </span>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search...", className }: { value: string; onChange: (value: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("flex h-9 items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.025] px-3", className)}>
      <MagnifyingGlass size={13} className="shrink-0 text-mist-500" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-[11.5px] text-mist-200 placeholder:text-mist-600 focus:outline-none"
        aria-label={placeholder}
      />
      {value && <button type="button" onClick={() => onChange("")} aria-label="Clear search"><X size={12} className="text-mist-500" /></button>}
    </div>
  );
}

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  onRowClick,
  empty,
  minWidth = 760,
}: {
  columns: Column<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  minWidth?: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-white/[0.07]">
            {columns.map((column) => (
              <th key={column.key} className={cn("whitespace-nowrap px-4 py-2.5 font-mono text-[8.5px] font-medium uppercase tracking-[0.14em] text-mist-600", column.className)}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onRowClick?.(row)}
              onKeyDown={(event) => {
                if (onRowClick && (event.key === "Enter" || event.key === " ")) {
                  event.preventDefault();
                  onRowClick(row);
                }
              }}
              tabIndex={onRowClick ? 0 : undefined}
              role={onRowClick ? "button" : undefined}
              className={cn(
                "border-b border-white/[0.045] last:border-0",
                onRowClick && "cursor-pointer transition hover:bg-white/[0.025] focus-visible:bg-white/[0.04]",
              )}
            >
              {columns.map((column) => (
                <td key={column.key} className={cn("px-4 py-3 align-middle text-[11.5px] text-mist-300", column.className)}>{column.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <div className="px-4 py-12 text-center text-[11.5px] text-mist-500">{empty ?? "No records match the current filters."}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-[22px] w-[38px] shrink-0 rounded-full border transition", checked ? "border-electric-400/40 bg-electric-500" : "border-white/15 bg-white/[0.06]", disabled && "opacity-50")}
    >
      <span className={cn("absolute top-[2px] h-4 w-4 rounded-full bg-white transition-all", checked ? "left-[18px]" : "left-[2px]")} />
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  width = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  width?: string;
}) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby={id}>
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className={cn("relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-white/[0.1] bg-[#080726] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] sm:rounded-2xl", width)}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-[#080726]/95 px-5 py-4 backdrop-blur">
          <h2 id={id} className="text-[13px] font-medium text-mist-100">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="grid h-7 w-7 place-items-center rounded-full border border-white/10 text-mist-400 transition hover:bg-white/5 hover:text-white"><X size={13} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px]", scoreClass(score))}>
      <span className="h-1 w-1 rounded-full bg-current" />
      {score}
    </span>
  );
}

export function InlineMetrics({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div>
          <div className="mt-1 text-[14px] font-medium text-mist-100">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

export function Select({ value, onChange, options, label, className }: { value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full appearance-none rounded-lg border border-white/[0.1] bg-[#0b0a2c] pl-2.5 pr-7 text-[10.5px] text-mist-200 focus:border-electric-400 focus:outline-none"
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <CaretDown size={10} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-mist-500" />
    </div>
  );
}

export function AdminTabs({ tabs, active, onChange }: { tabs: { key: string; label: string; count?: number }[]; active: string; onChange: (key: string) => void }) {
  return (
    <div className="flex w-full min-w-0 max-w-full gap-1 overflow-x-auto border-b border-white/[0.07] no-scrollbar" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          onClick={() => onChange(tab.key)}
          className={cn(
            "relative shrink-0 px-3 py-2.5 text-[11.5px] transition",
            active === tab.key ? "text-white" : "text-mist-500 hover:text-mist-200",
          )}
        >
          {tab.label}
          {typeof tab.count === "number" && <span className="ml-1.5 rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[8.5px] text-mist-400">{tab.count}</span>}
          {active === tab.key && <span className="absolute inset-x-2 -bottom-px h-px bg-electric-400" />}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-mist-500", className)}>{children}</h2>;
}

export function MetricDelta({ value }: { value: number }) {
  const positive = value >= 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[9.5px]", positive ? "text-mint-400" : "text-rose-400")}>
      {positive ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
      {Math.abs(value)}%
    </span>
  );
}

export function useLocalFilter<T>(rows: T[], search: string, fields: (row: T) => string[]) {
  const [filtered, setFiltered] = useState(rows);
  useEffect(() => {
    const query = search.trim().toLowerCase();
    setFiltered(query ? rows.filter((row) => fields(row).some((field) => field.toLowerCase().includes(query))) : rows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search]);
  return filtered;
}
