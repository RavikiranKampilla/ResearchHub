import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, CheckCircle2, Clock3, Activity } from "lucide-react";

interface Point { day: string; completed: number; pending: number; }
export default function ProductivityChart({ data = [], loading = false }: { data?: Point[]; loading?: boolean }) {
  const completed = data.reduce((n, d) => n + d.completed, 0);
  const pending = data.reduce((n, d) => n + d.pending, 0);
  return <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="h-fit self-start rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6">
    <div className="flex items-start justify-between"><div><div className="flex items-center gap-2 text-sm font-semibold text-white"><Activity size={17} className="text-violet-400" /> Task activity</div><p className="mt-1 text-xs text-gray-500">Saved tasks from the last 7 days</p></div><TrendingUp size={18} className="text-cyan-400" /></div>
    <div className="mt-5 h-[230px]">
      {loading ? <div className="grid h-full place-items-center text-sm text-gray-500">Loading task activity…</div> :
      data.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <defs><linearGradient id="dashCompleted" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#A78BFA" stopOpacity={0.3}/><stop offset="95%" stopColor="#A78BFA" stopOpacity={0}/></linearGradient><linearGradient id="dashPending" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22D3EE" stopOpacity={0.2}/><stop offset="95%" stopColor="#22D3EE" stopOpacity={0}/></linearGradient></defs>
        <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#71717a", fontSize: 11 }}/><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#71717a", fontSize: 10 }}/><Tooltip contentStyle={{ background: "#202130", border: "1px solid #353548", borderRadius: 12, color: "#fff" }}/><Area type="monotone" dataKey="completed" name="Completed" stroke="#A78BFA" strokeWidth={2.5} fill="url(#dashCompleted)"/><Area type="monotone" dataKey="pending" name="Open tasks" stroke="#22D3EE" strokeWidth={2} fill="url(#dashPending)"/>
      </AreaChart></ResponsiveContainer> : <div className="grid h-full place-items-center rounded-xl border border-dashed border-white/10 text-center text-sm text-gray-500">No task activity recorded in the last 7 days.</div>}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs text-gray-400">
      <span className="flex items-center gap-2"><CheckCircle2 size={14} className="text-violet-400"/> {completed} completed</span>
      <span className="flex items-center gap-2"><Clock3 size={14} className="text-cyan-400"/> {pending} open tasks</span>
    </div>
  </motion.section>;
}
