import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  FileStack,
  FolderKanban,
  Users,
} from "lucide-react";
import PublicHeader from "../../components/public/PublicHeader";
import PublicFooter from "../../components/public/PublicFooter";

const features = [
  { icon: FolderKanban, title: "Project management", text: "Organize milestones, deadlines and research progress in one clear workspace." },
  { icon: Users, title: "Team collaboration", text: "Build teams, assign ownership and keep academic work connected." },
  { icon: ClipboardCheck, title: "Task management", text: "Plan work, track responsibilities and move projects forward together." },
  { icon: FileStack, title: "Documents and datasets", text: "Share research documents and datasets with version-aware collaboration." },
  { icon: Bot, title: "AI research assistance", text: "Get help exploring ideas and reviewing research content from connected tools." },
];

export default function PublicLanding({ onNavigate }) {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <PublicHeader onNavigate={onNavigate} />
      <main>
        <section id="home" className="overflow-hidden border-b border-slate-100 bg-[linear-gradient(135deg,#f8fafc_0%,#eef2ff_100%)]">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              <p className="mb-5 inline-flex rounded-full border border-[#6478e8]/20 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#5269d4]">Research work, better connected</p>
              <h1 className="max-w-3xl font-heading text-4xl font-extrabold leading-tight tracking-tight text-[#1e3157] sm:text-5xl lg:text-[58px]">
                Move every research project from idea to impact.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
                ResearchHub brings projects, people, tasks, documents and research insights into one secure academic workspace.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => onNavigate("/register")} className="inline-flex items-center gap-2 rounded-xl bg-[#6478e8] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-[#5269d4]">
                  Get Started <ArrowRight size={17} />
                </button>
                <button type="button" onClick={() => onNavigate("/login")} className="rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-[#233c75] hover:border-[#6478e8]">Sign In</button>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, delay: 0.08 }} className="rounded-3xl border border-white bg-white/80 p-4 shadow-[0_24px_70px_rgba(36,60,117,.14)]">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div><p className="text-xs font-semibold text-slate-400">ACTIVE PROJECT</p><p className="mt-1 font-heading text-base font-bold text-slate-800">Collaborative Study</p></div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">On track</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {["Tasks", "Members", "Documents"].map((label, index) => (
                    <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-extrabold text-[#5269d4]">{[18, 6, 24][index]}</p><p className="mt-1 text-xs text-slate-500">{label}</p></div>
                  ))}
                </div>
                <div className="mt-5 space-y-3">{["Literature review", "Methodology draft", "Dataset preparation"].map((item, index) => (
                  <div key={item} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3"><CheckCircle2 size={18} className={index < 2 ? "text-emerald-500" : "text-slate-300"} /><span className="text-sm font-medium text-slate-700">{item}</span></div>
                ))}</div>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="max-w-2xl"><p className="text-sm font-bold uppercase tracking-[0.16em] text-[#6478e8]">Everything in one place</p><h2 className="mt-3 font-heading text-3xl font-extrabold text-[#233c75] sm:text-4xl">Built for collaborative research</h2></div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <article key={title} className="card-glow rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#6478e8]"><Icon size={22} /></div>
                <h3 className="mt-5 font-heading text-lg font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-100 bg-slate-50/70">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
            <div className="text-center"><p className="text-sm font-bold uppercase tracking-[0.16em] text-[#6478e8]">How it works</p><h2 className="mt-3 font-heading text-3xl font-extrabold text-[#233c75]">From setup to collaboration</h2></div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                ["01", "Create an account", "Choose your role and set up your ResearchHub profile."],
                ["02", "Start or join a project", "Bring your team, goals and work plan together."],
                ["03", "Collaborate and track progress", "Manage tasks, share files and keep research moving."],
              ].map(([number, title, text]) => (
                <article key={number} className="rounded-2xl bg-white p-6 shadow-sm"><span className="text-sm font-extrabold text-[#6478e8]">{number}</span><h3 className="mt-3 font-heading text-lg font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></article>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-20">
          <div><p className="text-sm font-bold uppercase tracking-[0.16em] text-[#6478e8]">About ResearchHub</p><h2 className="mt-3 font-heading text-3xl font-extrabold text-[#233c75]">Designed around the way research teams work</h2></div>
          <div className="text-base leading-8 text-slate-600"><p>ResearchHub helps researchers, team leaders and professors coordinate academic work without losing context across separate tools.</p><p className="mt-4">The platform combines project structure with communication and research resources so collaboration stays clear from the first discussion to project completion.</p></div>
        </section>
      </main>
      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
