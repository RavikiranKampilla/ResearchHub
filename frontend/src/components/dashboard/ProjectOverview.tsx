import { motion } from "framer-motion";
import { ArrowUpRight, CalendarDays, Plus, CheckCircle2, Clock3, FolderKanban } from "lucide-react";

const projects = [
  { id: "demo-1", name: "AI in Healthcare", description: "Exploring machine learning applications in medical diagnosis and patient care.", category: "Machine Learning", progress: 78, status: "On Track", deadline: "Dec 18, 2026", tasks: "18/24", color: "#A78BFA", gradient: "from-violet-500/20 to-indigo-500/5" },
  { id: "demo-2", name: "Smart Agriculture", description: "IoT-based intelligent monitoring and precision farming research.", category: "Internet of Things", progress: 52, status: "In Progress", deadline: "Dec 22, 2026", tasks: "13/25", color: "#22D3EE", gradient: "from-cyan-500/20 to-blue-500/5" },
  { id: "demo-3", name: "Neural Language Models", description: "Research on transformer architectures and natural language understanding.", category: "Deep Learning", progress: 91, status: "Almost Done", deadline: "Dec 28, 2026", tasks: "—", color: "#F59E0B", gradient: "from-amber-500/20 to-orange-500/5" },
];
interface Props { onViewAll: () => void; onCreateProject: () => void; }
export default function ProjectOverview({ onViewAll, onCreateProject }: Props) {
  return <section className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6">
    <div className="flex items-center justify-between"><div><h2 className="text-base font-semibold text-white">Project overview</h2><p className="mt-1 text-xs text-gray-500">Design preview projects</p></div><button type="button" onClick={onViewAll} className="text-xs text-violet-400 hover:text-violet-300">View all <ArrowUpRight size={13} className="inline"/></button></div>
    <div className="mt-5 space-y-4">{projects.map((p,i)=><motion.article key={p.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*.06}} className={`rounded-2xl border border-white/[0.06] bg-gradient-to-br ${p.gradient} p-5`}>
      <div className="flex items-start gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/[0.06] bg-black/10"><FolderKanban size={20} style={{color:p.color}}/></div><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold text-white">{p.name}</h3><span className="mt-1 inline-block rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-gray-400">{p.category}</span></div></div>
      <p className="mt-4 text-xs leading-relaxed text-gray-500">{p.description}</p>
      <div className="mt-5 flex items-center justify-between text-xs"><span className="text-gray-400">Project progress</span><strong style={{color:p.color}}>{p.progress}%</strong></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full" style={{width:`${p.progress}%`,background:p.color}}/></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[10px] text-gray-500"><span>Demo project · no live member data</span><span className="flex items-center gap-1"><CheckCircle2 size={12}/>{p.tasks} tasks</span><span className="flex items-center gap-1"><CalendarDays size={12}/>{p.deadline}</span></div>
      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3"><span className="flex items-center gap-1.5 rounded-full border border-white/[0.08] px-2.5 py-1 text-[10px] text-gray-300">{p.status==="Almost Done"?<CheckCircle2 size={12}/>:<Clock3 size={12}/>} {p.status}</span><button type="button" onClick={onViewAll} className="flex items-center gap-1 text-xs text-gray-400 hover:text-violet-300">View projects <ArrowUpRight size={13}/></button></div>
    </motion.article>)}</div>
    <button type="button" onClick={onCreateProject} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.12] py-3 text-xs text-gray-400 hover:border-violet-500/40 hover:text-violet-300"><Plus size={15}/> Create new research project</button>
  </section>;
}
