import { motion } from "framer-motion";
import {
  Plus,
  Sparkles,
  FolderKanban,
  ArrowUpRight,
} from "lucide-react";

interface ProjectHeaderProps {
  totalProjects: number;
  onCreateProject: () => void;
  onAskAI: () => void;
}

export default function ProjectHeader({
  totalProjects,
  onCreateProject,
  onAskAI,
}: ProjectHeaderProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative mb-8 overflow-hidden pr-4 sm:pr-5 xl:pr-6"
    >
      {/* AMBIENT GLOW */}
      <div className="pointer-events-none absolute -top-32 right-20 h-80 w-80 rounded-full bg-violet-600/10 blur-[110px]" />

      <div className="relative flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
        {/* TITLE */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-500/20 bg-violet-500/10">
              <FolderKanban size={16} className="text-violet-400" />
            </div>

            <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-violet-400">
              Research Workspace
            </span>
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight md:text-[42px]">
            My <span className="gradient-text">Projects.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-400">
            Manage your research initiatives, collaborate with your team and turn
            ideas into meaningful discoveries.
          </p>

          {/* PROJECT COUNT */}
          <div className="mt-5 flex items-center gap-2">
            <span className="text-sm font-bold text-white">
              {String(totalProjects).padStart(2, "0")}
            </span>
            <span className="text-xs text-gray-500">
              Research projects in your workspace
            </span>
            <ArrowUpRight size={13} className="text-emerald-400" />
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAskAI}
            className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#171824] px-4 py-3 text-xs font-semibold text-gray-300 transition hover:border-violet-500/40 hover:text-white"
          >
            <Sparkles size={16} className="text-violet-400" />
            Ask AI
          </button>

          <button
            type="button"
            onClick={onCreateProject}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-xs font-semibold text-white shadow-lg shadow-violet-900/30 transition-all hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500"
          >
            <Plus size={17} />
            Create Project
          </button>
        </div>
      </div>
    </motion.section>
  );
}
