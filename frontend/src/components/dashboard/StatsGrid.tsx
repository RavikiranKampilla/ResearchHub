import { motion } from "framer-motion";
import { FolderKanban, ListTodo, FileText, Users, ArrowUpRight } from "lucide-react";

interface Stat { title: string; value: number; description: string; page: string; }
interface Props { stats: Stat[]; loading?: boolean; onNavigate: (page: string) => void; }

const visuals = [
  { Icon: FolderKanban, gradient: "from-violet-500/20 to-purple-600/5", icon: "text-violet-400", bar: "bg-violet-500" },
  { Icon: ListTodo, gradient: "from-cyan-500/20 to-blue-600/5", icon: "text-cyan-400", bar: "bg-cyan-500" },
  { Icon: FileText, gradient: "from-amber-500/20 to-orange-600/5", icon: "text-amber-400", bar: "bg-amber-500" },
  { Icon: Users, gradient: "from-emerald-500/20 to-teal-600/5", icon: "text-emerald-400", bar: "bg-emerald-500" },
];

export default function StatsGrid({ stats, loading, onNavigate }: Props) {
  return <section className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4 md:gap-5 mb-7">
    {stats.map((stat, index) => {
      const v = visuals[index];
      const Icon = v.Icon;
      return <motion.button key={stat.title} type="button" whileHover={{ y: -4 }} onClick={() => onNavigate(stat.page)}
        className={`relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151621] p-5 text-left transition hover:border-violet-500/30`}>
        <div className={`absolute inset-0 bg-gradient-to-br ${v.gradient} opacity-60 pointer-events-none`} />
        <div className="relative">
          <div className="mb-5 flex items-center justify-between">
            <div className={`grid h-11 w-11 place-items-center rounded-xl border border-white/[0.05] bg-gradient-to-br ${v.gradient}`}><Icon size={20} className={v.icon} /></div>
            <ArrowUpRight size={17} className="text-gray-600" />
          </div>
          <div className="text-3xl font-bold text-white tabular-nums">{loading ? "—" : String(stat.value).padStart(2, "0")}</div>
          <p className="mt-1 text-sm font-medium text-gray-200">{stat.title}</p>
          <p className="mt-3 text-[11px] text-gray-500">{stat.description}</p>
          <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full w-full rounded-full ${v.bar}`} /></div>
        </div>
      </motion.button>;
    })}
  </section>;
}
