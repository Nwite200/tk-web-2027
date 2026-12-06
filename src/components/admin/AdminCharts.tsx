import { useId } from "react";
import { cn } from "../../lib/utils";

export function AreaChart({
  values,
  labels,
  height = 170,
  format = (value: number) => `${Math.round(value).toLocaleString()}`,
  tone = "electric",
}: {
  values: number[];
  labels: string[];
  height?: number;
  format?: (value: number) => string;
  tone?: "electric" | "violet" | "mint";
}) {
  const id = useId();
  const max = Math.max(...values, 1);
  const min = 0;
  const width = 640;
  const padding = 8;
  const available = width - padding * 2;
  const points = values.map((value, index) => {
    const x = padding + (index / Math.max(1, values.length - 1)) * available;
    const y = 12 + (1 - (value - min) / (max - min || 1)) * (height - 32);
    return { x, y, value };
  });
  const line = points.map((point, i) => `${i === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const area = `${line} L${points[points.length - 1]?.x ?? padding},${height - 18} L${padding},${height - 18} Z`;
  const colors = {
    electric: ["#5b8dff", "#55c9ff"],
    violet: ["#9a7bff", "#5b8dff"],
    mint: ["#48dda4", "#55c9ff"],
  }[tone];

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={`Trend from ${format(values[0] ?? 0)} to ${format(values[values.length - 1] ?? 0)}`} preserveAspectRatio="none" style={{ height }}>
        <defs>
          <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors[0]} stopOpacity="0.28" />
            <stop offset="100%" stopColor={colors[0]} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`line-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="100%" stopColor={colors[1]} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <line key={ratio} x1={padding} y1={12 + (height - 32) * ratio} x2={width - padding} y2={12 + (height - 32) * ratio} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        ))}
        <path d={area} fill={`url(#area-${id})`} />
        <path d={line} fill="none" stroke={`url(#line-${id})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <circle key={index} cx={point.x} cy={point.y} r={index === points.length - 1 ? 3.5 : 2} fill={index === points.length - 1 ? "#c9d8ff" : "#5b8dff"} />
        ))}
      </svg>
      <div className="mt-2 flex items-center justify-between font-mono text-[8px] text-mist-600">
        {labels.map((label) => <span key={label}>{label}</span>)}
      </div>
    </div>
  );
}

export function Donut({
  segments,
  centerValue,
  centerLabel,
  size = 140,
}: {
  segments: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
  size?: number;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
        <svg viewBox="0 0 110 110" className="absolute inset-0 -rotate-90" width={size} height={size}>
          <circle cx="55" cy="55" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
          {segments.map((segment) => {
            const length = (segment.value / total) * circumference;
            const circle = (
              <circle
                key={segment.label}
                cx="55" cy="55" r={radius} fill="none"
                stroke={segment.color} strokeWidth="10"
                strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += length;
            return circle;
          })}
        </svg>
        <div className="text-center">
          <div className="text-xl font-semibold text-white">{centerValue}</div>
          <div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-500">{centerLabel}</div>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center justify-between gap-2 text-[9.5px]">
            <span className="flex items-center gap-1.5 truncate text-mist-500"><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />{segment.label}</span>
            <span className="font-mono text-mist-300">{Math.round((segment.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HBarList({ items, format }: { items: { label: string; value: number; hint?: string; color?: string }[]; format?: (value: number) => string }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label}>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="truncate text-mist-400">{item.label}</span>
            <span className="shrink-0 font-mono text-mist-300">{format ? format(item.value) : item.value}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div className={cn("h-full rounded-full", item.color ?? "bg-electric-500")} style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
          {item.hint && <div className="mt-1 text-[8.5px] text-mist-600">{item.hint}</div>}
        </div>
      ))}
    </div>
  );
}

export function TinyBars({ values, labels, format }: { values: number[]; labels?: string[]; format?: (value: number) => string }) {
  const max = Math.max(...values, 1);
  return (
    <div>
      <div className="flex h-32 items-end gap-1.5">
        {values.map((value, index) => (
          <div key={index} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t-[3px] bg-gradient-to-t from-electric-700/20 to-electric-400/80 transition group-hover:to-cyan-300" style={{ height: `${Math.max(4, (value / max) * 100)}%` }} />
            <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink-800 px-1.5 py-0.5 text-[8px] text-mist-200 group-hover:block">{format ? format(value) : value}</span>
          </div>
        ))}
      </div>
      {labels && <div className="mt-2 flex justify-between font-mono text-[7.5px] text-mist-600">{labels.map((label) => <span key={label}>{label}</span>)}</div>}
    </div>
  );
}
