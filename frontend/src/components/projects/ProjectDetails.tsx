import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, CalendarDays, Clock3, Users, CheckCircle2, Circle, Target,
  FileText, MoreHorizontal, Pencil, Sparkles, FolderKanban, Activity,
  Plus, Trash2, X, RefreshCw,
} from "lucide-react";
import type { Project } from "./ProjectCard";
import { useAuth } from "../../context/AuthContext.tsx";
import { milestoneAPI, type Milestone, type MilestoneData, type MilestoneStatus } from "../../services/api";

interface ProjectDetailsProps {
  project: Project;
  onBack: () => void;
  onEdit: (project: Project) => void;
  onInvite?: (project: Project) => void;
}

type Member = string | { _id?: string; id?: string; name?: string; email?: string; role?: string };

function displayText(value: any, fallback = ""): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object") return value.name || value.title || value.email || fallback;
  return fallback;
}
function initials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : (value.slice(0, 2) || "R").toUpperCase();
}
function formatDate(value: any): string {
  if (!value) return "Not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function dateInput(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

const statusLabel: Record<MilestoneStatus, string> = {
  planned: "Planned", inProgress: "In Progress", completed: "Completed", blocked: "Blocked",
};

export default function ProjectDetails({ project, onBack, onEdit, onInvite }: ProjectDetailsProps) {
  const { user } = useAuth();
  const normalizedRole = String(user?.role || "").toLowerCase().replace(/[\s_-]/g, "");
  const canInvite = ["teamleader", "professor", "admin"].includes(normalizedRole);
  const members: Member[] = Array.isArray(project.members) ? project.members : [];
  const ownerName = displayText(project.owner, "Not assigned");
  const projectName = displayText(project.title) || displayText((project as any).name, "Untitled project");
  const category = displayText((project as any).researchDomain) || displayText((project as any).category, "General");
  const status = displayText(project.status, "In Progress");
  const description = displayText(project.description, "No description provided.");
  const projectId = String((project as any)._id || (project as any).id || "");

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [stats, setStats] = useState({ totalMilestones: 0, completedMilestones: 0, milestoneProgress: 0, totalTasks: Number((project as any).totalTasks || 0), completedTasks: Number((project as any).tasksCompleted || 0), taskProgress: 0 });
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MilestoneData>({ title: "", description: "", dueDate: "", status: "planned" });

  const loadMilestones = useCallback(async () => {
    if (!projectId) { setError("Project ID is missing."); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const response = await milestoneAPI.getAll(projectId);
      setMilestones(Array.isArray(response.milestones) ? response.milestones : []);
      if (response.stats) setStats(response.stats);
      setCanManage(Boolean(response.permissions?.canManage));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load milestones.");
    } finally { setLoading(false); }
  }, [projectId]);

  useEffect(() => { void loadMilestones(); }, [loadMilestones]);

  const tasksCompleted = stats.completedTasks;
  const totalTasks = stats.totalTasks;
  const safeCompletion = Math.max(0, Math.min(100, Number(stats.milestoneProgress || 0)));
  const sortedMilestones = useMemo(() => [...milestones].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [milestones]);

  const openCreate = () => { setEditingId(null); setForm({ title: "", description: "", dueDate: "", status: "planned" }); setShowForm(true); };
  const openEdit = (item: Milestone) => { setEditingId(item._id); setForm({ title: item.title, description: item.description || "", dueDate: dateInput(item.dueDate), status: item.status || "planned" }); setShowForm(true); };

  const saveMilestone = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title?.trim()) return;
    setSaving(true); setError("");
    try {
      const payload: MilestoneData = { ...form, title: form.title.trim(), description: form.description?.trim() || "", dueDate: form.dueDate || null };
      if (editingId) await milestoneAPI.update(projectId, editingId, payload);
      else await milestoneAPI.create(projectId, payload);
      setShowForm(false); await loadMilestones();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save milestone."); }
    finally { setSaving(false); }
  };

  const changeStatus = async (item: Milestone, nextStatus: MilestoneStatus) => {
    try {
      await milestoneAPI.update(projectId, item._id, { title: item.title, description: item.description, dueDate: item.dueDate || null, status: nextStatus });
      await loadMilestones();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update milestone."); }
  };

  const deleteMilestone = async (item: Milestone) => {
    if (!window.confirm(`Delete milestone "${item.title}"?`)) return;
    try { await milestoneAPI.delete(projectId, item._id); await loadMilestones(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to delete milestone."); }
  };

  const statusColor = status.toLowerCase() === "completed" ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" : status.toLowerCase() === "on hold" || status.toLowerCase() === "onhold" ? "text-amber-400 bg-amber-400/10 border-amber-400/20" : "text-violet-300 bg-violet-400/10 border-violet-400/20";

  return (
    <div className="space-y-7 pb-10">
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"><ArrowLeft size={17} />Back to Projects</button>
      <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1b1830] via-[#151624] to-[#11121b] p-6 md:p-8">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl" /><div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative"><div className="mb-5 flex flex-wrap items-center gap-3"><span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300">{category}</span><span className={`rounded-full border px-3 py-1.5 text-xs font-medium ${statusColor}`}>{status}</span></div>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start"><div className="max-w-2xl"><h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">{projectName}</h1><p className="mt-4 text-sm leading-7 text-gray-400">{description}</p><div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-gray-400"><span className="flex items-center gap-2"><CalendarDays size={15} className="text-violet-400" />Started: {formatDate((project as any).startDate)}</span><span className="flex items-center gap-2"><Clock3 size={15} className="text-cyan-400" />Deadline: {formatDate((project as any).deadline)}</span></div></div>
            <div className="flex shrink-0 gap-2"><button type="button" onClick={() => onEdit(project)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-gray-200 transition hover:bg-white/10"><Pencil size={15} />Edit</button><button type="button" aria-label="More project options" className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-gray-300 transition hover:bg-white/10"><MoreHorizontal size={19} /></button></div>
          </div></div>
      </motion.section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: "Milestone Progress", value: `${safeCompletion}%`, icon: Activity, color: "text-violet-400" }, { label: "Completed Tasks", value: `${tasksCompleted}/${totalTasks}`, icon: CheckCircle2, color: "text-emerald-400" }, { label: "Team Members", value: members.length, icon: Users, color: "text-cyan-400" }, { label: "Project Owner", value: ownerName, icon: FolderKanban, color: "text-amber-400" }].map((item, index) => { const Icon = item.icon; return <motion.div key={item.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07 }} className="rounded-xl border border-white/10 bg-[#151621] p-5"><div className="flex items-center justify-between"><p className="text-xs text-gray-500">{item.label}</p><Icon size={18} className={item.color} /></div><p className="mt-4 truncate text-2xl font-bold text-white">{item.value}</p></motion.div>; })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3"><div className="space-y-6 xl:col-span-2">
        <section className="rounded-2xl border border-white/10 bg-[#151621] p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold text-white">Project Progress</h2><p className="mt-1 text-xs text-gray-500">Based on completed milestones</p></div><span className="text-lg font-bold text-violet-300">{safeCompletion}%</span></div><div className="h-3 overflow-hidden rounded-full bg-white/5"><motion.div initial={{ width: 0 }} animate={{ width: `${safeCompletion}%` }} transition={{ duration: 1 }} className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400" /></div><div className="mt-3 flex justify-between text-xs text-gray-500"><span>{stats.completedMilestones} milestones completed</span><span>{stats.totalMilestones} total milestones</span></div></section>

        <section className="rounded-2xl border border-white/10 bg-[#151621] p-6"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-white">Research Milestones</h2><p className="mt-1 text-xs text-gray-500">Manage the stages and deadlines of your research</p></div><div className="flex items-center gap-2"><button type="button" onClick={() => void loadMilestones()} className="rounded-lg border border-white/10 p-2 text-gray-400 hover:bg-white/5" title="Refresh"><RefreshCw size={16} /></button>{canManage && <button type="button" onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white hover:bg-violet-500"><Plus size={15} />Add Milestone</button>}<Target size={20} className="text-violet-400" /></div></div>
          {error && <div className="mb-4 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>}
          {loading ? <p className="py-8 text-center text-sm text-gray-500">Loading milestones...</p> : sortedMilestones.length === 0 ? <div className="rounded-xl border border-dashed border-white/10 py-10 text-center"><Target className="mx-auto mb-3 text-gray-600" size={26} /><p className="text-sm text-gray-400">No milestones added yet.</p>{canManage && <button type="button" onClick={openCreate} className="mt-3 text-xs text-violet-300 hover:text-violet-200">Create your first milestone</button>}</div> : <div className="space-y-5">{sortedMilestones.map((item, index) => <div key={item._id} className="flex gap-3"><div className="flex flex-col items-center">{item.status === "completed" ? <CheckCircle2 size={21} className="shrink-0 text-emerald-400" /> : <Circle size={21} className="shrink-0 text-gray-600" />}{index !== sortedMilestones.length - 1 && <div className="mt-2 h-full min-h-8 w-px bg-white/10" />}</div><div className="min-w-0 flex-1 pb-1"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium text-gray-200">{item.title}</p>{item.description && <p className="mt-1 text-xs leading-5 text-gray-500">{item.description}</p>}<p className="mt-2 flex items-center gap-1.5 text-[11px] text-gray-500"><CalendarDays size={12} />Due: {formatDate(item.dueDate)}</p></div><div className="flex items-center gap-2">{canManage ? <select aria-label={`Status for ${item.title}`} value={item.status || "planned"} onChange={(e) => void changeStatus(item, e.target.value as MilestoneStatus)} className="rounded-lg border border-white/10 bg-[#202130] px-2 py-1.5 text-[11px] text-gray-300"><option value="planned">Planned</option><option value="inProgress">In Progress</option><option value="completed">Completed</option><option value="blocked">Blocked</option></select> : <span className="text-[10px] text-gray-400">{statusLabel[item.status || "planned"]}</span>}{canManage && <><button type="button" onClick={() => openEdit(item)} aria-label="Edit milestone" className="rounded-md p-1.5 text-gray-400 hover:bg-white/10 hover:text-white"><Pencil size={14} /></button><button type="button" onClick={() => void deleteMilestone(item)} aria-label="Delete milestone" className="rounded-md p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-300"><Trash2 size={14} /></button></>}</div></div></div></div>)}</div>}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#151621] p-6"><h2 className="font-semibold text-white">Task Completion</h2><div className="mt-4 flex justify-between text-xs text-gray-400"><span>{tasksCompleted} completed</span><span>{totalTasks} total tasks</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${stats.taskProgress || (totalTasks ? Math.round(tasksCompleted / totalTasks * 100) : 0)}%` }} /></div></section>
      </div>

      <div className="space-y-6"><section className="rounded-2xl border border-white/10 bg-[#151621] p-6"><div className="mb-5 flex items-center justify-between"><h2 className="font-semibold text-white">Research Team</h2><Users size={18} className="text-violet-400" /></div><div className="mb-5"><p className="text-xs text-gray-500">Project Owner</p><p className="mt-2 text-sm font-medium text-white">{ownerName}</p></div><div className="space-y-4">{members.map((member, index) => { const name = displayText(member, "Research collaborator"); const key = typeof member === "object" ? member._id || member.id || member.email || `${name}-${index}` : `${name}-${index}`; return <div key={String(key)} className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-cyan-500/20 text-xs font-semibold text-violet-200">{initials(name)}</div><div className="min-w-0"><p className="truncate text-sm text-gray-200">{name}</p><p className="text-[11px] text-gray-500">{typeof member === "object" && member.role ? displayText(member.role) : "Research collaborator"}</p></div></div>; })}{members.length === 0 && <p className="text-xs text-gray-500">No collaborators added yet.</p>}</div>{canInvite && <button type="button" onClick={() => onInvite?.(project)} disabled={!onInvite} title={!onInvite ? "Invitation action is not connected yet" : "Invite a collaborator"} className="mt-5 w-full rounded-xl border border-violet-400/20 bg-violet-500/10 py-2.5 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50">+ Invite Collaborator</button>}</section>
        <section className="rounded-2xl border border-white/10 bg-[#151621] p-6"><div className="mb-4 flex items-center gap-2"><FileText size={18} className="text-cyan-400" /><h2 className="font-semibold text-white">Research Resources</h2></div><p className="text-xs leading-6 text-gray-500">Keep your research papers, datasets, references, and supporting documents organized in one place.</p><button type="button" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-medium text-gray-300 transition hover:bg-white/10"><Sparkles size={15} className="text-violet-400" />Explore Research Workspace</button></section>
      </div></div>

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"><form onSubmit={saveMilestone} className="w-full max-w-lg space-y-4 rounded-2xl border border-white/10 bg-[#171824] p-6 shadow-2xl"><div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-white">{editingId ? "Edit Milestone" : "Add Milestone"}</h3><button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-1 text-gray-400 hover:bg-white/10"><X size={18} /></button></div><div><label className="mb-1.5 block text-xs text-gray-400">Title *</label><input required maxLength={150} value={form.title} onChange={(e) => setForm((v) => ({ ...v, title: e.target.value }))} className="w-full rounded-lg border border-white/10 bg-[#10111a] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500" placeholder="e.g. Literature Review" /></div><div><label className="mb-1.5 block text-xs text-gray-400">Description</label><textarea rows={3} maxLength={2000} value={form.description || ""} onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))} className="w-full resize-none rounded-lg border border-white/10 bg-[#10111a] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500" placeholder="Describe this research stage" /></div><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs text-gray-400">Due Date</label><input type="date" value={dateInput(form.dueDate)} onChange={(e) => setForm((v) => ({ ...v, dueDate: e.target.value }))} className="w-full rounded-lg border border-white/10 bg-[#10111a] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500" /></div><div><label className="mb-1.5 block text-xs text-gray-400">Status</label><select value={form.status || "planned"} onChange={(e) => setForm((v) => ({ ...v, status: e.target.value as MilestoneStatus }))} className="w-full rounded-lg border border-white/10 bg-[#10111a] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-500"><option value="planned">Planned</option><option value="inProgress">In Progress</option><option value="completed">Completed</option><option value="blocked">Blocked</option></select></div></div><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5">Cancel</button><button disabled={saving} type="submit" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-50">{saving ? "Saving..." : editingId ? "Save Changes" : "Create Milestone"}</button></div></form></div>}
    </div>
  );
}
