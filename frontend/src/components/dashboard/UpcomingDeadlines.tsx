import { motion } from "framer-motion";
import { CalendarDays, Clock3, ArrowUpRight, AlertCircle, ChevronRight } from "lucide-react";

interface Deadline { id?: string; _id?: string; title?: string; name?: string; deadline?: string; dueDate?: string; priority?: string; projectTitle?: string; diff: number; }
interface Props { deadlines: Deadline[]; loading?: boolean; onViewCalendar: () => void; onOpenTask: (task: Deadline) => void; }

const priorityClass: Record<string,string> = { urgent: "border-rose-500/20 bg-rose-500/10 text-rose-300", critical: "border-rose-500/20 bg-rose-500/10 text-rose-300", high: "border-orange-500/20 bg-orange-500/10 text-orange-300", medium: "border-amber-500/20 bg-amber-500/10 text-amber-300", low: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300" };
const formatDate = (v: string) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
export default function UpcomingDeadlines({ deadlines, loading, onViewCalendar, onOpenTask }: Props) {
  const urgent = deadlines.filter(d => ["urgent","critical","high"].includes(String(d.priority || "").toLowerCase()) && d.diff >= 0).length;
  return <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6">
    <div className="flex items-start justify-between gap-3"><div><h2 className="flex items-center gap-2 text-base font-semibold text-white"><CalendarDays size={18} className="text-violet-400"/> Upcoming deadlines</h2><p className="mt-1 text-xs text-gray-500">Based on saved task deadlines</p></div><button type="button" onClick={onViewCalendar} className="flex items-center gap-1 text-sm text-violet-400 hover:text-violet-300">Calendar <ArrowUpRight size={14}/></button></div>
    <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl border border-rose-500/10 bg-rose-500/[0.06] p-4"><p className="flex items-center gap-2 text-[11px] text-gray-400"><AlertCircle size={14} className="text-rose-400"/> High priority</p><p className="mt-2 text-2xl font-bold text-white">{String(urgent).padStart(2,"0")}</p></div><div className="rounded-xl border border-violet-500/10 bg-violet-500/[0.06] p-4"><p className="flex items-center gap-2 text-[11px] text-gray-400"><Clock3 size={14} className="text-violet-400"/> Upcoming tasks</p><p className="mt-2 text-2xl font-bold text-white">{String(deadlines.filter(d => d.diff >= 0).length).padStart(2,"0")}</p></div></div>
    <div className="mt-3">
      {loading ? <p className="py-8 text-center text-sm text-gray-500">Loading deadlines…</p> : deadlines.length ? deadlines.map((d) => {
        const date = d.deadline || d.dueDate || "";
        const priority = String(d.priority || "medium").toLowerCase();
        return <button key={d.id || d._id || `${d.title}-${date}`} type="button" onClick={() => onOpenTask(d)} className="group flex w-full items-center gap-3 border-b border-white/[0.05] px-2 py-4 text-left last:border-0 hover:bg-white/[0.02]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/10"><CalendarDays size={18} className="text-violet-300"/></span>
          <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="truncate text-xs font-semibold text-gray-200">{d.title || d.name || "Untitled task"}</span><span className={`rounded-full border px-2 py-0.5 text-[9px] ${priorityClass[priority] || priorityClass.medium}`}>{priority}</span></span><span className="mt-1 block truncate text-[10px] text-gray-500">{d.projectTitle || "Research project"}</span><span className="mt-2 flex items-center gap-2 text-[10px] text-gray-400"><CalendarDays size={11}/>{formatDate(date)}<span className="text-violet-400">{d.diff < 0 ? `${Math.abs(d.diff)} days overdue` : d.diff === 0 ? "Due today" : `${d.diff} days left`}</span></span></span><ChevronRight size={17} className="shrink-0 text-gray-600 group-hover:text-violet-400"/>
        </button>;
      }) : <p className="py-9 text-center text-sm text-gray-500">No upcoming task deadlines found.</p>}
    </div>
    <button type="button" onClick={onViewCalendar} className="mt-4 w-full rounded-xl border border-white/[0.06] bg-white/[0.03] py-3 text-xs font-medium text-gray-400 hover:border-violet-500/30 hover:text-violet-300">View calendar <ArrowUpRight size={14} className="ml-1 inline"/></button>
  </motion.section>;
}
