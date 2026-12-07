import { motion } from "framer-motion";
import { ArrowUpRight, FolderKanban, Plus } from "lucide-react";

const idOf = (value) => String(value?._id ?? value?.id ?? value ?? "");

export default function ProjectOverview({
  projects = [],
  loading,
  onViewAll,
  onCreateProject,
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent projects</h2>
          <p className="mt-1 text-xs text-slate-500">Your latest research work</p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="shrink-0 text-xs font-medium text-[#6478e8] hover:text-[#4f63ce]"
        >
          View all <ArrowUpRight size={13} className="inline"/>
        </button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="py-10 text-center">
          <FolderKanban size={28} className="mx-auto text-slate-400"/>
          <h3 className="mt-3 text-sm font-medium text-slate-800">No projects yet</h3>
          <p className="mt-1 text-xs text-slate-500">
            Create a research project to get your workspace started.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          {projects.slice(0, 4).map((project, index) => {
            const status = String(project.status || "planning");
            return (
              <motion.article
                key={idOf(project) || project.title}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className="flex items-center gap-3 border-b border-slate-100 py-4 last:border-0"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50">
                  <FolderKanban size={19} className="text-indigo-600"/>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-slate-900">
                    {project.title || project.name || "Untitled project"}
                  </h3>
                  <p className="mt-1 truncate text-[11px] text-slate-500">
                    {project.researchDomain || "Research project"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-50 px-3 py-1.5 text-[10px] font-medium capitalize text-slate-600">
                  {status.replace(/([A-Z])/g, " $1")}
                </span>
              </motion.article>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={onCreateProject}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 py-3 text-xs font-medium text-slate-500 transition hover:border-indigo-300 hover:text-[#6478e8]"
      >
        <Plus size={15}/>
        Create new research project
      </button>
    </section>
  );
}
