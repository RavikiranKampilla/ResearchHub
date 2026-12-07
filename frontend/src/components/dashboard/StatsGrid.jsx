import { motion } from "framer-motion";
import { FolderKanban, ListTodo, FileText, Users } from "lucide-react";
const visuals = [
    { Icon: FolderKanban, tile: "bg-indigo-50", icon: "text-indigo-600" },
    { Icon: ListTodo, tile: "bg-teal-50", icon: "text-teal-600" },
    { Icon: FileText, tile: "bg-emerald-50", icon: "text-emerald-600" },
    { Icon: Users, tile: "bg-amber-50", icon: "text-amber-600" },
];
export default function StatsGrid({ stats, loading, onNavigate }) {
    return <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 md:gap-5">
    {stats.map((stat, index) => {
            const v = visuals[index];
            const Icon = v.Icon;
            const value = typeof stat.value === "number"
                ? new Intl.NumberFormat("en-IN").format(stat.value)
                : stat.value;
            const isLoading = stat.loading ?? loading;
            return <motion.button key={stat.title} type="button" whileHover={{ y: -3 }} onClick={() => onNavigate(stat.page)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-200 hover:shadow-md">
          <div className={`grid h-11 w-11 place-items-center rounded-xl ${v.tile}`}>
            <Icon size={20} className={v.icon}/>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500">{stat.title}</p>
          <div className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">
            {isLoading ? "—" : value ?? "—"}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">{stat.description}</p>
      </motion.button>;
        })}
  </section>;
}
