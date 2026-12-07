import { motion } from "framer-motion";
import { ArrowUpRight, Clock3, Sparkles, FileUp, MessageSquare, CheckCircle2, Users, FileText, Activity } from "lucide-react";

interface ActivityItem { id: string; actorName?: string; actionText?: string; targetText?: string; projectText?: string; createdAt?: string; type?: string; }
interface Props { activities: ActivityItem[]; loading?: boolean; onViewAll: () => void; }
function relativeTime(value?: string) {
  if (!value) return "Time unavailable";
  const ms = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(ms)) return "Time unavailable";
  const mins = Math.max(0, Math.floor(ms / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.floor(hours / 24)} days ago`;
}
function iconFor(type = "") {
  const s = type.toLowerCase();
  if (s.includes("task") || s.includes("completed")) return CheckCircle2;
  if (s.includes("document") || s.includes("upload")) return FileUp;
  if (s.includes("reference")) return FileText;
  if (s.includes("member") || s.includes("team") || s.includes("join")) return Users;
  if (s.includes("comment") || s.includes("message")) return MessageSquare;
  return Activity;
}
const colors = ["text-violet-400 bg-violet-500/10", "text-cyan-400 bg-cyan-500/10", "text-emerald-400 bg-emerald-500/10", "text-amber-400 bg-amber-500/10"];
export default function RecentActivity({ activities, loading, onViewAll }: Props) {
  return <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6">
    <div className="flex items-start justify-between gap-3"><div><h2 className="flex items-center gap-2 text-base font-semibold text-white"><Sparkles size={18} className="text-violet-400"/> Recent activity</h2><p className="mt-1 text-xs text-gray-500">Latest recorded updates from your workspace</p></div><span className="rounded-full border border-emerald-500/15 bg-emerald-500/[0.08] px-3 py-1.5 text-[10px] text-emerald-400">Live feed</span></div>
    <div className="mt-5">
      {loading ? <p className="py-10 text-center text-sm text-gray-500">Loading activity…</p> : activities.length ? activities.slice(0,6).map((a,i) => {
        const Icon = iconFor(a.type || a.actionText);
        const [fg,bg] = colors[i % colors.length].split(" ");
        const initials = (a.actorName || "M").split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
        return <div key={a.id || `${a.actorName}-${a.createdAt}-${i}`} className="flex gap-3 border-b border-white/[0.04] py-4 last:border-0">
          <div className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full ${bg} text-xs font-bold ${fg}`}>{initials}<span className={`absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#151621] ${bg}`}><Icon size={10}/></span></div>
          <div className="min-w-0 flex-1"><p className="text-xs leading-relaxed text-gray-400"><strong className="font-semibold text-gray-200">{a.actorName || "Workspace member"}</strong> {a.actionText || "updated the workspace"} {a.targetText && <strong className="font-medium text-violet-300">{a.targetText}</strong>}</p><div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-gray-600">{a.projectText && <span>{a.projectText}</span>}<span className="flex items-center gap-1"><Clock3 size={10}/>{relativeTime(a.createdAt)}</span></div></div>
        </div>;
      }) : <div className="py-10 text-center"><Activity size={24} className="mx-auto text-gray-600"/><p className="mt-3 text-sm text-gray-400">No activity has been recorded yet.</p><p className="mt-1 text-xs text-gray-600">Updates will appear here as your team uses the workspace.</p></div>}
    </div>
    <button type="button" onClick={onViewAll} className="mt-3 flex w-full items-center justify-center gap-2 border-t border-white/[0.06] pt-4 text-xs font-medium text-gray-400 hover:text-violet-300">View all activity <ArrowUpRight size={14}/></button>
  </motion.section>;
}
