import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowSquareOut,
  Bell,
  Briefcase,
  Buildings,
  ChartBar,
  ChartLineUp,
  ChatCircleDots,
  CheckSquare,
  CurrencyCircleDollar,
  FileText,
  GearSix,
  IdentificationBadge,
  Kanban,
  Lifebuoy,
  List,
  MagnifyingGlass,
  Megaphone,
  Robot,
  SignOut,
  Sparkle,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { Logo } from "../brand/Logo";
import { cn } from "../../lib/utils";
import { signOut, useCurrentUser, useDb, useSession } from "../../lib/store";
import { useAnalytics, summariseAnalytics } from "../../lib/analytics";
import { Avatar } from "./AdminUI";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ to: "/admin", label: "Executive overview", icon: ChartBar, end: true }],
  },
  {
    label: "Growth",
    items: [
      { to: "/admin/leads", label: "Leads", icon: ChatCircleDots },
      { to: "/admin/crm", label: "CRM pipeline", icon: Kanban },
      { to: "/admin/ai-intelligence", label: "AI lead intelligence", icon: Robot },
      { to: "/admin/concierge", label: "AI Concierge", icon: Sparkle },
      { to: "/admin/proposals", label: "Proposals", icon: FileText },
      { to: "/admin/marketing", label: "Marketing", icon: Megaphone },
    ],
  },
  {
    label: "Delivery",
    items: [
      { to: "/admin/clients", label: "Clients", icon: UsersThree },
      { to: "/admin/projects", label: "Projects", icon: Briefcase },
      { to: "/admin/tasks", label: "Tasks", icon: CheckSquare },
      { to: "/admin/support", label: "Support requests", icon: Lifebuoy },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { to: "/admin/analytics", label: "Website analytics", icon: ChartLineUp },
      { to: "/admin/reports", label: "Reports", icon: IdentificationBadge },
      { to: "/admin/finance", label: "Finance overview", icon: CurrencyCircleDollar },
    ],
  },
  {
    label: "Manage",
    items: [
      { to: "/admin/team", label: "Team management", icon: Buildings },
      { to: "/admin/settings", label: "Settings", icon: GearSix },
    ],
  },
];

const TITLES: Record<string, string> = {
  "/admin": "Executive overview",
  "/admin/leads": "Leads",
  "/admin/crm": "CRM pipeline",
  "/admin/ai-intelligence": "AI lead intelligence",
  "/admin/concierge": "TK AI Concierge",
  "/admin/proposals": "Proposals & quotations",
  "/admin/clients": "Clients",
  "/admin/projects": "Projects",
  "/admin/tasks": "Tasks",
  "/admin/support": "Support requests",
  "/admin/analytics": "Website analytics",
  "/admin/marketing": "Marketing & campaigns",
  "/admin/reports": "Reports",
  "/admin/finance": "Finance overview",
  "/admin/team": "Team management",
  "/admin/settings": "Settings",
};

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser();
  const db = useDb();
  const pending = db.approvals.filter((approval) => approval.status === "pending").length;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] shrink-0 items-center gap-3 border-b border-white/[0.06] px-4">
        <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-gradient-to-br from-royal-400 via-electric-500 to-cyan-400 text-[12px] font-bold text-white shadow-[0_6px_20px_-6px_rgba(101,86,255,0.8)]">TK</span>
        <div className="min-w-0">
          <div className="truncate text-[12.5px] font-medium text-mist-100">Client Intelligence</div>
          <div className="font-mono text-[8px] uppercase tracking-[0.17em] text-mist-500">Internal platform</div>
        </div>
      </div>

      <div className="mx-3 mt-3 flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-2">
        <div className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-br from-electric-500/30 to-royal-500/20 font-mono text-[8px] text-electric-300">{db.settings.orgName.split(" ").map((p) => p[0]).slice(0, 2).join("")}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[10.5px] text-mist-200">{db.settings.orgName}</div>
          <div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Demo workspace</div>
        </div>
        <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
      </div>

      <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            <div className="mb-1.5 px-2 font-mono text-[8px] uppercase tracking-[0.17em] text-mist-600">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={"end" in item ? Boolean(item.end) : false}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] transition",
                      isActive ? "border border-white/[0.08] bg-white/[0.055] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]" : "border border-transparent text-mist-500 hover:bg-white/[0.025] hover:text-mist-200",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={15} weight={isActive ? "fill" : "regular"} className={isActive ? "text-electric-300" : "text-mist-600 group-hover:text-mist-400"} />
                      <span className="flex-1">{item.label}</span>
                      {item.to === "/admin/ai-intelligence" && pending > 0 && <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 font-mono text-[8px] text-amber-400">{pending}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/[0.06] p-3">
        {user && (
          <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
            <Avatar name={user.name} className="h-8 w-8 text-[9px]" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[10.5px] font-medium text-mist-200">{user.name}</div>
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-500">{user.role}</div>
            </div>
            <button type="button" onClick={() => signOut()} aria-label="Sign out" title="Sign out" className="grid h-6 w-6 place-items-center rounded-md text-mist-500 transition hover:bg-white/5 hover:text-white">
              <SignOut size={13} />
            </button>
          </div>
        )}
        <Link to="/" className="mt-2 flex items-center justify-between rounded-lg px-2 py-1.5 text-[9.5px] text-mist-500 transition hover:text-mist-200">
          Public website <ArrowSquareOut size={11} />
        </Link>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const session = useSession();
  const user = useCurrentUser();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const db = useDb();
  const analytics = useAnalytics();
  const summary = summariseAnalytics(analytics, 30);

  useEffect(() => { setMobileOpen(false); setNotificationsOpen(false); }, [location.pathname]);

  if (!session || !user || user.status !== "active") {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const pendingApprovals = db.approvals.filter((approval) => approval.status === "pending");
  const overdueFollowUps = db.leads.filter((lead) => lead.followUpAt && new Date(lead.followUpAt).getTime() < Date.now() && !["won", "lost"].includes(lead.status));
  const pendingHandovers = db.handovers.filter((handover) => handover.status === "pending");
  const recentConciergeLeads = db.conversations.filter((conversation) => conversation.leadId).slice(0, 3);
  const title = TITLES[location.pathname] ?? (location.pathname.startsWith("/admin/leads/") ? "Lead detail" : "Client Intelligence");

  useEffect(() => {
    document.title = `${title} | TK Client Intelligence`;
  }, [title]);

  return (
    <div className="min-h-screen bg-[#050419] text-mist-200">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[228px] border-r border-white/[0.06] bg-[#06051c] lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[260px] border-r border-white/[0.08] bg-[#06051c]">
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute right-2 top-3 z-10 grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-mist-300"><X size={14} /></button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-[228px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#050419]/85 backdrop-blur-xl">
          <div className="flex h-[60px] items-center gap-3 px-4 md:px-6">
            <button type="button" onClick={() => setMobileOpen(true)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-mist-300 lg:hidden" aria-label="Open admin menu"><List size={16} /></button>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-mist-600">
                <span className="hidden shrink-0 sm:inline">Client Intelligence</span><span className="hidden sm:inline">/</span><span className="truncate text-mist-400">{title}</span>
              </div>
            </div>
            <form
              className="hidden h-8 w-[220px] items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 md:flex"
              onSubmit={(event) => {
                event.preventDefault();
                if (search.trim()) navigate(`/admin/leads?q=${encodeURIComponent(search.trim())}`);
              }}
            >
              <MagnifyingGlass size={12} className="text-mist-500" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search leads..." aria-label="Search leads" className="w-full bg-transparent text-[10.5px] text-mist-200 placeholder:text-mist-600 focus:outline-none" />
            </form>
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-amber-400 sm:flex"><span className="h-1 w-1 rounded-full bg-amber-400" /> Demo environment</span>
            <div className="relative">
              <button type="button" onClick={() => setNotificationsOpen(!notificationsOpen)} className="relative grid h-8 w-8 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-mist-400 transition hover:text-white" aria-label="Notifications">
                <Bell size={14} />
                {(pendingApprovals.length + overdueFollowUps.length + pendingHandovers.length) > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 ring-2 ring-[#050419]" />}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-10 w-[320px] overflow-hidden rounded-xl border border-white/[0.1] bg-[#080726] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
                  <div className="border-b border-white/[0.07] px-4 py-3 text-[11px] font-medium text-mist-100">Needs attention</div>
                  <div className="max-h-[320px] overflow-y-auto">
                    {pendingApprovals.map((approval) => (
                      <Link key={approval.id} to="/admin/ai-intelligence" className="block border-b border-white/[0.045] px-4 py-3 transition hover:bg-white/[0.03]">
                        <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" /><span className="text-[10.5px] text-mist-200">Approval required</span></div>
                        <p className="mt-1 line-clamp-2 text-[9.5px] leading-4 text-mist-500">{approval.title}</p>
                      </Link>
                    ))}
                    {overdueFollowUps.slice(0, 3).map((lead) => (
                      <Link key={lead.id} to={`/admin/leads/${lead.id}`} className="block border-b border-white/[0.045] px-4 py-3 transition hover:bg-white/[0.03]">
                        <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" /><span className="text-[10.5px] text-mist-200">Follow-up overdue</span></div>
                        <p className="mt-1 text-[9.5px] text-mist-500">{lead.contact.company || lead.contact.name}</p>
                      </Link>
                    ))}
                    {pendingHandovers.slice(0, 3).map((handover) => (
                      <Link key={handover.id} to="/admin/concierge?tab=handovers" className="block border-b border-white/[0.045] px-4 py-3 transition hover:bg-white/[0.03]">
                        <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" /><span className="text-[10.5px] text-mist-200">Concierge handover</span></div>
                        <p className="mt-1 text-[9.5px] text-mist-500">{handover.name} · {handover.department}</p>
                      </Link>
                    ))}
                    {recentConciergeLeads.slice(0, 2).map((conversation) => (
                      <Link key={conversation.id} to={`/admin/concierge?tab=conversations&conversation=${conversation.id}`} className="block border-b border-white/[0.045] px-4 py-3 transition hover:bg-white/[0.03]">
                        <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /><span className="text-[10.5px] text-mist-200">AI Concierge lead</span></div>
                        <p className="mt-1 line-clamp-1 text-[9.5px] text-mist-500">{conversation.facts.company || conversation.visitorRef} · {conversation.score ?? "—"}/100</p>
                      </Link>
                    ))}
                    {pendingApprovals.length === 0 && overdueFollowUps.length === 0 && pendingHandovers.length === 0 && <div className="px-4 py-8 text-center text-[10.5px] text-mist-500">Nothing urgent. The workspace is clear.</div>}
                  </div>
                  <Link to="/admin/ai-intelligence" className="block bg-white/[0.02] px-4 py-2.5 text-center text-[10px] text-electric-300 hover:text-white">Open AI intelligence</Link>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] py-1 pl-1 pr-2.5">
              <Avatar name={user.name} className="h-6 w-6 text-[8px]" />
              <span className="hidden text-[10px] text-mist-300 sm:inline">{user.name.split(" ")[0]}</span>
              <span className="hidden rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-[0.08em] text-mist-500 md:inline">{user.role}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-6 md:py-8">
          <Outlet />
          <footer className="mt-10 flex flex-col gap-2 border-t border-white/[0.05] pt-4 text-[9px] text-mist-600 sm:flex-row sm:items-center sm:justify-between">
            <span>TK Client Intelligence · Internal administration platform</span>
            <span className="flex items-center gap-3">
              <span>Analytics: {summary.sessions} sessions / 30d</span>
              <span className="flex items-center gap-1"><span className="h-1 w-1 rounded-full bg-mint-400" /> Local demo persistence</span>
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
