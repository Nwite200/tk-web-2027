import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, CalendarBlank, Check, CheckCircle, Clock, Robot, WarningCircle } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Panel, ProgressBar, SearchInput, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { addProjectUpdate, can, toggleProjectMilestone, updateProjectStatus, useCurrentUser, useDb } from "../../lib/store";
import { formatDate, money } from "../../lib/utils";
import { projectHealth, toNgn } from "../../lib/metrics";
import type { Project } from "../../lib/types";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "discovery", label: "Discovery" },
  { value: "design", label: "Design" },
  { value: "build", label: "Build" },
  { value: "qa", label: "QA" },
  { value: "launch", label: "Launch" },
  { value: "live", label: "Live" },
  { value: "on-hold", label: "On hold" },
];

const PROJECT_STATUSES = STATUS_OPTIONS.slice(1);

function intelligence(project: Project, openTasks: number, openSupport: number) {
  const done = project.milestones.filter((milestone) => milestone.done).length;
  const nextMilestone = project.milestones.find((milestone) => !milestone.done);
  const highRisks = project.risks.filter((risk) => risk.severity === "high");
  return `${project.name} is ${project.progress}% complete and currently in ${project.status.replace("-", " ")}. ${done} of ${project.milestones.length} milestones are complete. ${openTasks} linked task${openTasks === 1 ? "" : "s"} remain open${openSupport ? ` and ${openSupport} support request${openSupport === 1 ? " is" : "s are"} unresolved` : ""}. ${nextMilestone ? `The next milestone is “${nextMilestone.title}”, due ${formatDate(nextMilestone.due)}.` : "All milestones are marked complete."} ${highRisks.length ? `High-severity risk: ${highRisks.map((risk) => risk.title).join("; ")}. Mitigation is documented in the risk register.` : "No high-severity risks are currently recorded."}`;
}

export function ProjectsPage() {
  const db = useDb();
  const user = useCurrentUser();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(db.projects[0]?.id ?? null);
  const [update, setUpdate] = useState("");
  const [feedback, setFeedback] = useState("");
  const canWrite = can(user?.role, "projects:write");

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return db.projects.filter((project) => {
      const client = db.clients.find((item) => item.id === project.clientId);
      const matches = !query || [project.name, project.summary, client?.name ?? "", project.lead].join(" ").toLowerCase().includes(query);
      return matches && (status === "all" || project.status === status);
    });
  }, [db.projects, db.clients, search, status]);

  const selected = db.projects.find((project) => project.id === selectedId) ?? filtered[0];
  const selectedClient = selected ? db.clients.find((client) => client.id === selected.clientId) : undefined;
  const tasks = selected ? db.tasks.filter((task) => task.projectId === selected.id) : [];
  const support = selected ? db.supportRequests.filter((request) => request.clientId === selected.clientId && request.status !== "resolved") : [];
  const atRisk = db.projects.filter((project) => projectHealth(project) === "at-risk").length;
  const portfolio = db.projects.reduce((sum, project) => sum + toNgn(project.value, project.currency), 0);

  const act = (fn: () => void, message: string) => {
    try { fn(); setFeedback(message); } catch (error) { setFeedback(error instanceof Error ? error.message : "Action failed."); }
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Delivery"
        title="Projects"
        description="Delivery health, milestones, risks and the tasks that keep each programme moving."
        actions={<Link to="/admin/tasks" className="btn btn-secondary btn-sm">Open tasks <ArrowRight size={13} /></Link>}
      />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Total projects" value={String(db.projects.length)} hint="Including live programmes" tone="blue" icon={<Briefcase size={13} />} />
        <AdminStat label="Active delivery" value={String(db.projects.filter((project) => !["live", "on-hold"].includes(project.status)).length)} hint="Discovery through launch" tone="violet" icon={<Clock size={13} />} />
        <AdminStat label="At risk" value={String(atRisk)} hint="High risk or overdue" tone="rose" icon={<WarningCircle size={13} />} />
        <AdminStat label="Portfolio value" value={money(portfolio, "NGN", true)} hint="Naira equivalent" tone="mint" icon={<CheckCircle size={13} />} />
      </div>

      {feedback && <div className="mt-3 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">{feedback}<button type="button" onClick={() => setFeedback("")} className="ml-3 text-[8px] uppercase tracking-[0.1em] text-mist-600">Dismiss</button></div>}

      <div className="mt-3 grid gap-3 xl:grid-cols-[360px_1fr]">
        <div>
          <div className="mb-2 flex gap-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Search projects..." className="flex-1" />
            <Select value={status} onChange={setStatus} options={STATUS_OPTIONS} label="Filter projects" className="w-[120px]" />
          </div>
          <div className="space-y-2">
            {filtered.map((project) => {
              const health = projectHealth(project);
              const client = db.clients.find((item) => item.id === project.clientId);
              return (
                <button key={project.id} type="button" onClick={() => setSelectedId(project.id)} className={`w-full rounded-xl border p-3.5 text-left transition ${selected?.id === project.id ? "border-electric-400/25 bg-electric-500/[0.05]" : "border-white/[0.07] bg-white/[0.015] hover:bg-white/[0.03]"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[10.5px] font-medium text-mist-100">{project.name}</div>
                      <div className="mt-0.5 text-[8.5px] text-mist-500">{client?.name} · {project.lead}</div>
                    </div>
                    <StatusBadge status={project.status} className="scale-[0.85]" />
                  </div>
                  <div className="mt-3 flex items-center gap-2"><ProgressBar value={project.progress} className="flex-1" tone={health === "at-risk" ? "rose" : health === "attention" ? "amber" : "mint"} /><span className="font-mono text-[8.5px] text-mist-500">{project.progress}%</span></div>
                  <div className="mt-2 flex items-center justify-between text-[8px]">
                    <span className={`${health === "at-risk" ? "text-rose-400" : health === "attention" ? "text-amber-400" : "text-mint-400"}`}>{health.replace("-", " ")}</span>
                    <span className="text-mist-600">Due {formatDate(project.dueDate)}</span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && <div className="rounded-xl border border-dashed border-white/10 px-4 py-10 text-center text-[10px] text-mist-500">No projects match.</div>}
          </div>
        </div>

        {selected && (
          <div className="space-y-3">
            <Panel>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-[15px] font-medium text-white">{selected.name}</h2><StatusBadge status={selected.status} /></div>
                  <div className="mt-1 text-[9.5px] text-mist-500">{selectedClient?.name} · Led by {selected.lead} · {formatDate(selected.startDate)} → {formatDate(selected.dueDate)}</div>
                  <p className="mt-2 max-w-xl text-[10px] leading-5 text-mist-400">{selected.summary}</p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-[15px] font-medium text-white">{money(selected.value, selected.currency, true)}</div>
                  <div className="text-[8px] text-mist-600">contract value</div>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <ProgressBar value={selected.progress} className="flex-1" tone={projectHealth(selected) === "at-risk" ? "rose" : projectHealth(selected) === "attention" ? "amber" : "mint"} />
                <span className="font-mono text-[10px] text-mist-300">{selected.progress}%</span>
                {canWrite && <Select value={selected.status} onChange={(value) => act(() => updateProjectStatus(selected.id, value as Project["status"]), "Project status updated.")} options={PROJECT_STATUSES} label="Project status" className="w-[120px]" />}
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-[9px] text-mist-500">
                <span className="flex items-center gap-1.5"><CalendarBlank size={11} /> Due {formatDate(selected.dueDate)}</span>
                <span className="flex items-center gap-1.5"><CheckCircle size={11} /> {selected.milestones.filter((milestone) => milestone.done).length}/{selected.milestones.length} milestones</span>
                <span className="flex items-center gap-1.5"><WarningCircle size={11} /> {selected.risks.length} risks</span>
              </div>
            </Panel>

            <div className="grid gap-3 md:grid-cols-2">
              <Panel title="Milestones" description="Toggle completion to update progress" action={!canWrite ? <span className="text-[8px] text-mist-600">Read-only</span> : undefined}>
                <div className="space-y-2">
                  {selected.milestones.map((milestone, index) => (
                    <button key={milestone.title} type="button" disabled={!canWrite} onClick={() => act(() => toggleProjectMilestone(selected.id, index), "Milestone updated and progress recalculated.")} className="flex w-full items-start gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 text-left transition hover:bg-white/[0.03] disabled:cursor-default">
                      <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${milestone.done ? "border-mint-400/40 bg-mint-400/15 text-mint-400" : "border-white/20 text-transparent"}`}>{milestone.done && <Check size={9} weight="bold" />}</span>
                      <div className="min-w-0 flex-1"><div className={`text-[9.5px] ${milestone.done ? "text-mist-500 line-through" : "text-mist-200"}`}>{milestone.title}</div><div className="mt-0.5 text-[8px] text-mist-600">Due {formatDate(milestone.due)}</div></div>
                    </button>
                  ))}
                </div>
              </Panel>

              <Panel title="Project intelligence" description="Rule-based summary from authorised records">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-royal-400"><Robot size={11} /> Assistant draft</div>
                <p className="text-[10px] leading-5 text-mist-300">{intelligence(selected, tasks.filter((task) => task.status !== "done").length, support.length)}</p>
                <div className="mt-3 border-t border-white/[0.06] pt-3">
                  <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Risks</div>
                  <div className="mt-2 space-y-1.5">
                    {selected.risks.map((risk) => (
                      <div key={risk.title} className="rounded-lg border border-white/[0.06] bg-white/[0.018] p-2">
                        <div className="flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${risk.severity === "high" ? "bg-rose-400" : risk.severity === "medium" ? "bg-amber-400" : "bg-mint-400"}`} /><span className="text-[9px] text-mist-200">{risk.title}</span></div>
                        <p className="mt-1 pl-3 text-[8px] leading-4 text-mist-500">{risk.mitigation}</p>
                      </div>
                    ))}
                    {selected.risks.length === 0 && <div className="text-[9px] text-mist-600">No risks recorded.</div>}
                  </div>
                </div>
              </Panel>
            </div>

            <Panel title="Linked tasks" description={`${tasks.length} tasks on this project`} action={<Link to="/admin/tasks" className="text-[9px] text-electric-300">All tasks</Link>}>
              <div className="space-y-1.5">
                {tasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${task.status === "done" ? "bg-mint-400" : task.status === "in-progress" ? "bg-electric-400" : "bg-mist-600"}`} />
                    <span className="flex-1 text-[9.5px] text-mist-300">{task.title}</span>
                    <span className="text-[8px] text-mist-500">{task.assignee}</span>
                    <StatusBadge status={task.status} className="scale-[0.8]" />
                  </div>
                ))}
                {tasks.length === 0 && <div className="py-4 text-center text-[9px] text-mist-500">No linked tasks.</div>}
              </div>
            </Panel>

            {canWrite && (
              <Panel title="Add project update" description="Recorded in the activity log">
                <textarea value={update} onChange={(e) => setUpdate(e.target.value)} className="textarea min-h-[80px] text-[11px]" placeholder="A decision, blocker, client update or delivery milestone..." />
                <div className="mt-2 flex justify-end">
                  <button type="button" disabled={!update.trim()} className="btn btn-primary btn-sm" onClick={() => { act(() => addProjectUpdate(selected.id, update), "Project update recorded."); setUpdate(""); }}>Save update</button>
                </div>
              </Panel>
            )}
          </div>
        )}
      </div>
    </>
  );
}
