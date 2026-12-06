import { useMemo, useState } from "react";
import { CheckCircle, Clock, Plus, WarningCircle } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Avatar, Modal, Panel, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { addTask, can, updateTaskStatus, useCurrentUser, useDb } from "../../lib/store";
import { formatDate } from "../../lib/utils";
import type { Task } from "../../lib/types";

const COLUMNS: { key: Task["status"]; label: string; tone: string }[] = [
  { key: "todo", label: "To do", tone: "bg-mist-500" },
  { key: "in-progress", label: "In progress", tone: "bg-electric-400" },
  { key: "review", label: "In review", tone: "bg-royal-400" },
  { key: "done", label: "Done", tone: "bg-mint-400" },
];

const NEXT: Record<string, Task["status"] | null> = { todo: "in-progress", "in-progress": "review", review: "done", done: null };

export function TasksPage() {
  const db = useDb();
  const user = useCurrentUser();
  const [assignee, setAssignee] = useState("all");
  const [priority, setPriority] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", projectId: "", assignee: user?.name ?? "", priority: "medium" as Task["priority"], due: "" });
  const [feedback, setFeedback] = useState("");
  const canWrite = can(user?.role, "projects:write");

  const tasks = useMemo(() => db.tasks.filter((task) => (assignee === "all" || task.assignee === assignee) && (priority === "all" || task.priority === priority)), [db.tasks, assignee, priority]);
  const overdue = db.tasks.filter((task) => task.status !== "done" && new Date(task.due).getTime() < Date.now());

  const toggle = (task: Task) => {
    const next = NEXT[task.status];
    if (next) {
      try { updateTaskStatus(task.id, next); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update task."); }
    }
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Delivery"
        title="Tasks"
        description="The working queue across active projects. Update status directly; every change is written to the audit trail."
        actions={canWrite ? <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus size={13} /> New task</button> : undefined}
      />

      {feedback && <div className="mb-3 rounded-lg border border-rose-400/20 bg-rose-400/[0.05] p-3 text-[10px] text-mist-300">{feedback}</div>}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Total tasks" value={String(db.tasks.length)} hint="Across all projects" tone="blue" icon={<CheckCircle size={13} />} />
        <AdminStat label="Open" value={String(db.tasks.filter((task) => task.status !== "done").length)} hint="To do, active or review" tone="violet" icon={<Clock size={13} />} />
        <AdminStat label="Overdue" value={String(overdue.length)} hint="Past due and not done" tone="rose" icon={<WarningCircle size={13} />} />
        <AdminStat label="Completed" value={String(db.tasks.filter((task) => task.status === "done").length)} hint="Marked done" tone="mint" icon={<CheckCircle size={13} />} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Select value={assignee} onChange={setAssignee} options={[{ value: "all", label: "All assignees" }, ...db.team.map((member) => ({ value: member.name, label: member.name }))]} label="Filter by assignee" className="w-[150px]" />
        <Select value={priority} onChange={setPriority} options={[{ value: "all", label: "All priorities" }, { value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }]} label="Filter by priority" className="w-[130px]" />
        <span className="ml-auto font-mono text-[9px] text-mist-600">{tasks.length} tasks shown</span>
      </div>

      <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column.key);
          return (
            <div key={column.key} className="rounded-xl border border-white/[0.06] bg-white/[0.012]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2.5">
                <div className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${column.tone}`} /><span className="text-[10px] font-medium text-mist-200">{column.label}</span></div>
                <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[8px] text-mist-500">{columnTasks.length}</span>
              </div>
              <div className="space-y-2 p-2">
                {columnTasks.map((task) => {
                  const project = db.projects.find((item) => item.id === task.projectId);
                  const isOverdue = task.status !== "done" && new Date(task.due).getTime() < Date.now();
                  return (
                    <div key={task.id} className="rounded-lg border border-white/[0.07] bg-[#080726] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[9.5px] leading-4 text-mist-200">{task.title}</span>
                        <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${task.priority === "high" ? "bg-rose-400" : task.priority === "medium" ? "bg-amber-400" : "bg-mist-600"}`} title={`${task.priority} priority`} />
                      </div>
                      {project && <div className="mt-1.5 truncate text-[8px] text-mist-600">{project.name}</div>}
                      <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.05] pt-2">
                        <div className="flex items-center gap-1.5"><Avatar name={task.assignee} className="h-5 w-5 text-[6px]" /><span className="text-[8px] text-mist-500">{task.assignee.split(" ")[0]}</span></div>
                        <span className={`text-[8px] ${isOverdue ? "text-rose-400" : "text-mist-600"}`}>{formatDate(task.due, { day: "2-digit", month: "short" })}</span>
                      </div>
                      {canWrite && NEXT[task.status] && (
                        <button type="button" onClick={() => toggle(task)} className="mt-2 w-full rounded-md border border-white/[0.07] py-1 text-[8px] text-mist-400 transition hover:border-electric-400/25 hover:text-white">
                          Move to {NEXT[task.status]}
                        </button>
                      )}
                    </div>
                  );
                })}
                {columnTasks.length === 0 && <div className="rounded-lg border border-dashed border-white/[0.07] px-3 py-8 text-center text-[8.5px] text-mist-600">Nothing here</div>}
              </div>
            </div>
          );
        })}
      </div>

      <Panel className="mt-3" title="Priority and overdue" description="Tasks needing attention this week" noPadding>
        <div className="divide-y divide-white/[0.045]">
          {overdue.slice(0, 5).map((task) => (
            <div key={task.id} className="flex items-center gap-3 px-4 py-2.5">
              <WarningCircle size={13} className="text-rose-400" />
              <span className="flex-1 text-[10px] text-mist-300">{task.title}</span>
              <span className="text-[8.5px] text-mist-500">{task.assignee}</span>
              <span className="font-mono text-[8.5px] text-rose-400">{formatDate(task.due)}</span>
              <StatusBadge status={task.status} className="scale-[0.8]" />
            </div>
          ))}
          {overdue.length === 0 && <div className="px-4 py-8 text-center text-[10px] text-mist-500">No overdue tasks.</div>}
        </div>
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title="Create a task" width="max-w-lg">
        <div className="space-y-3">
          <div><label htmlFor="task-title" className="field-label">Title</label><input id="task-title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="A clear, actionable task" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="field-label">Project</label><Select value={form.projectId} onChange={(value) => setForm({ ...form, projectId: value })} options={[{ value: "", label: "No project / internal" }, ...db.projects.map((project) => ({ value: project.id, label: project.name }))]} label="Project" className="[&>select]:h-10" /></div>
            <div><label className="field-label">Assignee</label><Select value={form.assignee} onChange={(value) => setForm({ ...form, assignee: value })} options={db.team.map((member) => ({ value: member.name, label: member.name }))} label="Assignee" className="[&>select]:h-10" /></div>
            <div><label className="field-label">Priority</label><Select value={form.priority} onChange={(value) => setForm({ ...form, priority: value as Task["priority"] })} options={[{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }]} label="Priority" className="[&>select]:h-10" /></div>
            <div><label htmlFor="task-due" className="field-label">Due date</label><input id="task-due" type="date" className="input" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!form.title.trim()}
              onClick={() => {
                try {
                  addTask({
                    title: form.title,
                    projectId: form.projectId || undefined,
                    assignee: form.assignee,
                    priority: form.priority,
                    status: "todo",
                    due: form.due ? new Date(form.due).toISOString() : new Date(Date.now() + 7 * 86_400_000).toISOString(),
                  });
                  setOpen(false);
                  setForm({ ...form, title: "", due: "" });
                  setFeedback("Task created.");
                } catch (error) {
                  setFeedback(error instanceof Error ? error.message : "Could not create task.");
                }
              }}
            >
              Create task
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
