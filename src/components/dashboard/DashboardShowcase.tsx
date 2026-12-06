import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChartLineUp,
  ChatCircleDots,
  CheckCircle,
  DotsThree,
  FolderOpen,
  GearSix,
  House,
  MagnifyingGlass,
  Robot,
  Sparkle,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react";
import { cn } from "../../lib/utils";

const stats = [
  { label: "Revenue overview", value: "₦18.4m", delta: "+14.2%", positive: true, icon: Wallet, tone: "blue" },
  { label: "New enquiries", value: "42", delta: "+8.1%", positive: true, icon: ChatCircleDots, tone: "violet" },
  { label: "Active projects", value: "9", delta: "+2", positive: true, icon: FolderOpen, tone: "cyan" },
  { label: "Total clients", value: "24", delta: "+3", positive: true, icon: UsersThree, tone: "mint" },
];

const revenue = [38, 52, 44, 63, 58, 74, 68, 86, 79, 92, 88, 100];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pipeline = [
  { label: "New enquiries", value: 18, width: "100%", color: "bg-electric-500" },
  { label: "Qualified", value: 12, width: "74%", color: "bg-royal-500" },
  { label: "Proposal sent", value: 7, width: "48%", color: "bg-cyan-400" },
  { label: "Won", value: 5, width: "32%", color: "bg-mint-400" },
];

const activity = [
  { who: "Meridian Property", event: "Approved the AI pilot proposal", time: "12m", initials: "MP", tone: "bg-electric-500/15 text-electric-300" },
  { who: "Northline Retail", event: "Signed off inventory phase 2", time: "1h", initials: "NR", tone: "bg-royal-500/15 text-royal-400" },
  { who: "Cedar Grove", event: "Guardian portal moved to QA", time: "3h", initials: "CG", tone: "bg-mint-400/15 text-mint-400" },
  { who: "FreshFold", event: "New support request received", time: "5h", initials: "FF", tone: "bg-cyan-400/15 text-cyan-400" },
];

const navItems = [
  { label: "Dashboard", icon: House, active: true },
  { label: "Enquiries", icon: ChatCircleDots, badge: "12" },
  { label: "Clients", icon: UsersThree },
  { label: "Projects", icon: FolderOpen },
  { label: "Proposals", icon: ChartLineUp },
  { label: "AI insights", icon: Robot, badge: "3" },
];

function MiniBars() {
  return (
    <div className="relative mt-4 h-[132px]">
      <div className="absolute inset-0 flex flex-col justify-between">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-px w-full bg-white/[0.055]" />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-full items-end gap-[5px] sm:gap-2">
        {revenue.map((value, index) => (
          <div key={months[index]} className="group flex h-full flex-1 flex-col justify-end">
            <div
              className={cn(
                "relative w-full rounded-t-[4px] transition-all duration-500 group-hover:brightness-125",
                index === revenue.length - 1
                  ? "bg-gradient-to-t from-electric-500/40 via-electric-400 to-cyan-300 shadow-[0_0_18px_rgba(85,201,255,0.25)]"
                  : "bg-gradient-to-t from-electric-700/10 via-electric-600/40 to-electric-400/70",
              )}
              style={{ height: `${Math.max(10, value)}%` }}
            >
              {index === revenue.length - 1 && (
                <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_10px_2px_rgba(85,201,255,0.6)]" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Gauge({ value }: { value: number }) {
  const radius = 44;
  const circumference = Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <div className="relative mt-2 flex h-[128px] items-center justify-center">
      <svg viewBox="0 0 120 72" className="w-[180px] overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5b8dff" />
            <stop offset="100%" stopColor="#55c9ff" />
          </linearGradient>
        </defs>
        <path d="M16 60a44 44 0 0 1 88 0" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" strokeLinecap="round" />
        <path
          d="M16 60a44 44 0 0 1 88 0"
          fill="none"
          stroke="url(#gauge-grad)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <circle cx="60" cy="60" r="3" fill="#e8edff" />
      </svg>
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
        <div className="text-2xl font-semibold tracking-tight text-white">{value}%</div>
        <div className="text-[9px] uppercase tracking-[0.14em] text-mist-500">Satisfaction</div>
      </div>
    </div>
  );
}

export function DashboardShowcase() {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-x-8 -top-10 bottom-0 rounded-[40px] bg-electric-600/12 blur-[60px]" />
      <div className="relative overflow-hidden rounded-[22px] border border-white/[0.14] bg-[#07061f] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_60px_140px_-40px_rgba(0,0,0,0.95),0_0_0_1px_rgba(73,73,160,0.25)] md:rounded-[28px]">
        {/* Top edge highlight */}
        <div className="absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-electric-300/70 to-transparent" />
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-[0.22]" />

        <div className="relative flex min-h-[520px] md:min-h-[640px]">
          {/* Sidebar */}
          <aside className="hidden w-[188px] shrink-0 border-r border-white/[0.07] bg-[#06051b]/70 p-4 lg:block xl:w-[210px]">
            <div className="flex items-center gap-2.5 px-1 pt-1">
              <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-gradient-to-br from-royal-400 via-electric-500 to-cyan-400 text-[11px] font-bold text-white">TK</span>
              <div>
                <div className="text-[11px] font-medium leading-tight text-mist-100">Client Intelligence</div>
                <div className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.17em] text-mist-500">Demo workspace</div>
              </div>
            </div>

            <div className="mt-7 px-2 font-mono text-[8.5px] uppercase tracking-[0.17em] text-mist-600">Workspace</div>
            <nav className="mt-2 space-y-0.5">
              {navItems.map((item) => (
                <div
                  key={item.label}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px]",
                    item.active ? "border border-white/[0.08] bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-mist-500",
                  )}
                >
                  <item.icon size={14} weight={item.active ? "fill" : "regular"} className={item.active ? "text-electric-300" : "text-mist-600"} />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && <span className="rounded-full bg-electric-500/15 px-1.5 py-0.5 font-mono text-[8px] text-electric-300">{item.badge}</span>}
                </div>
              ))}
            </nav>

            <div className="mt-7 px-2 font-mono text-[8.5px] uppercase tracking-[0.17em] text-mist-600">Operations</div>
            <nav className="mt-2 space-y-0.5">
              {[{ label: "Reports", icon: ChartLineUp }, { label: "Settings", icon: GearSix }].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] text-mist-500">
                  <item.icon size={14} className="text-mist-600" />
                  {item.label}
                </div>
              ))}
            </nav>

            <div className="mt-8 rounded-xl border border-white/[0.08] bg-gradient-to-b from-white/[0.055] to-transparent p-3">
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-mint-400/15 text-mint-400"><CheckCircle size={11} weight="fill" /></span>
                <span className="text-[10px] font-medium text-mist-200">Systems healthy</span>
              </div>
              <p className="mt-2 text-[9px] leading-4 text-mist-500">All services operational. Last check 2m ago.</p>
            </div>

            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-royal-500 to-electric-500 text-[9px] font-semibold text-white">TK</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[10px] font-medium text-mist-200">Tolu Kareem</div>
                <div className="font-mono text-[8px] text-mist-500">Owner</div>
              </div>
              <DotsThree size={14} className="text-mist-500" />
            </div>
          </aside>

          {/* Main */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 md:px-5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-mist-600">
                  <span>Home</span><span>/</span><span className="text-mist-400">Dashboard</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <h3 className="text-sm font-medium text-mist-100">Executive overview</h3>
                  <span className="hidden rounded-full border border-electric-400/20 bg-electric-500/[0.08] px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-electric-300 sm:inline">Demo data</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden h-8 w-[150px] items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 text-[9px] text-mist-600 md:flex">
                  <MagnifyingGlass size={12} />
                  Search anything...
                </div>
                <div className="relative grid h-8 w-8 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-mist-400">
                  <Bell size={13} />
                  <span className="absolute right-2 top-2 h-1 w-1 rounded-full bg-electric-400" />
                </div>
                <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-royal-500 to-electric-500 text-[9px] font-semibold text-white">TK</div>
              </div>
            </div>

            <div className="p-4 md:p-5">
              <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-white/[0.08] bg-white/[0.032] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[9.5px] text-mist-500">{stat.label}</span>
                      <span className={cn(
                        "grid h-6 w-6 place-items-center rounded-md border",
                        stat.tone === "blue" && "border-electric-400/20 bg-electric-500/10 text-electric-300",
                        stat.tone === "violet" && "border-royal-400/20 bg-royal-500/10 text-royal-400",
                        stat.tone === "cyan" && "border-cyan-400/20 bg-cyan-400/10 text-cyan-400",
                        stat.tone === "mint" && "border-mint-400/20 bg-mint-400/10 text-mint-400",
                      )}>
                        <stat.icon size={12} weight="duotone" />
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-[19px] font-semibold tracking-tight text-white">{stat.value}</span>
                      <span className={cn("flex items-center gap-0.5 text-[9px]", stat.positive ? "text-mint-400" : "text-rose-400")}>
                        {stat.positive ? <ArrowUpRight size={9} weight="bold" /> : <ArrowDownRight size={9} weight="bold" />}
                        {stat.delta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid gap-3 xl:grid-cols-[1.5fr_1fr]">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-[11px] font-medium text-mist-100">Revenue overview</h4>
                      <p className="mt-0.5 text-[9px] text-mist-500">Demo performance, Jan–Dec 2026</p>
                    </div>
                    <div className="flex items-center gap-3 text-[8px] text-mist-500">
                      <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />This year</span>
                      <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-white/20" />Prior</span>
                    </div>
                  </div>
                  <MiniBars />
                  <div className="mt-2 flex justify-between font-mono text-[7.5px] text-mist-600">
                    {months.filter((_, i) => i % 2 === 0).map((month) => <span key={month}>{month}</span>)}
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-xl border border-royal-400/20 bg-gradient-to-br from-royal-600/[0.14] via-electric-600/[0.07] to-transparent p-4">
                  <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-royal-500/20 blur-3xl" />
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sparkle size={12} weight="fill" className="text-royal-400" />
                      <span className="font-mono text-[8px] uppercase tracking-[0.15em] text-royal-400">AI intelligence</span>
                    </div>
                    <span className="rounded-full border border-royal-400/20 bg-royal-500/10 px-1.5 py-0.5 font-mono text-[7.5px] text-royal-400">3 alerts</span>
                  </div>
                  <p className="relative mt-3 text-[10.5px] leading-[1.55] text-mist-300">
                    Two high-value enquiries have been waiting over 18 hours. A follow-up is recommended today.
                  </p>
                  <div className="relative mt-3 space-y-1.5">
                    {[
                      { name: "Lumen Retail", note: "Priority · budget aligned", tone: "bg-mint-400" },
                      { name: "Vantage Homes", note: "Qualified · follow up today", tone: "bg-amber-400" },
                      { name: "Nova Legal", note: "Discovery required", tone: "bg-electric-300" },
                    ].map((row) => (
                      <div key={row.name} className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-ink-950/40 px-2 py-1.5">
                        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", row.tone)} />
                        <span className="text-[9px] font-medium text-mist-200">{row.name}</span>
                        <span className="ml-auto truncate text-[8px] text-mist-500">{row.note}</span>
                      </div>
                    ))}
                  </div>
                  <div className="relative mt-3 flex items-center gap-1.5 text-[8px] text-mist-500">
                    <CheckCircle size={10} className="text-mint-400" />
                    Human review required before action
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-medium text-mist-100">Pipeline</h4>
                    <span className="font-mono text-[8px] text-mist-500">42 leads</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {pipeline.map((stage) => (
                      <div key={stage.label}>
                        <div className="flex items-center justify-between text-[8.5px]">
                          <span className="text-mist-500">{stage.label}</span>
                          <span className="font-mono text-mist-300">{stage.value}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div className={cn("h-full rounded-full", stage.color)} style={{ width: stage.width }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                    <span className="text-[8.5px] text-mist-500">Lead conversion</span>
                    <span className="text-[10px] font-medium text-mint-400">37.5%</span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-medium text-mist-100">Recent activity</h4>
                    <DotsThree size={14} className="text-mist-500" />
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {activity.map((item) => (
                      <div key={item.who} className="flex items-start gap-2">
                        <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full text-[7px] font-semibold", item.tone)}>{item.initials}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[8.5px] text-mist-300"><span className="text-mist-100">{item.who}</span> {item.event}</p>
                        </div>
                        <span className="font-mono text-[7.5px] text-mist-600">{item.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-medium text-mist-100">Client satisfaction</h4>
                    <span className="flex items-center gap-0.5 text-[8px] text-mint-400"><ArrowUpRight size={9} weight="bold" />2.1%</span>
                  </div>
                  <Gauge value={94} />
                  <div className="mt-1 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[8.5px]">
                    <span className="text-mist-500">Response target</span>
                    <span className="text-mist-200">Within 4 hours</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-[11px] text-mist-600">
        Product preview · TK Client Intelligence · Illustrative demo data, not live business records.
      </p>
    </div>
  );
}
