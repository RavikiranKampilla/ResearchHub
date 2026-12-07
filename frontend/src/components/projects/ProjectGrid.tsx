
import { motion, AnimatePresence } from "framer-motion";
import {
  FolderSearch,
  Plus,
  SearchX,
  FlaskConical,
} from "lucide-react";

import ProjectCard, { type Project } from "./ProjectCard";

interface ProjectGridProps {
  projects: Project[];
  view: "grid" | "list";
  onView: (project: Project) => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
  onCreateProject: () => void;
}

export default function ProjectGrid({
  projects,
  view,
  onView,
  onEdit,
  onDelete,
  onCreateProject,
}: ProjectGridProps) {
  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical size={17} className="text-violet-400" />
            <h2 className="text-base font-semibold text-white">
              Research Projects
            </h2>
          </div>

          <p className="text-xs text-gray-500 mt-1.5">
            Explore and manage your research initiatives
          </p>
        </div>

        <span className="text-[11px] text-gray-400 bg-[#171824] border border-white/[0.07] px-3 py-2 rounded-lg">
          {projects.length} {projects.length === 1 ? "Project" : "Projects"}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {projects.length > 0 ? (
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className={
              view === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5"
                : "flex flex-col gap-4"
            }
          >
            {projects.map((project, index) => (
              <ProjectCard
                key={project.id || (project as any)._id || `project-${index}`}
                project={project}
                index={index}
                view={view}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#151621] border border-dashed border-white/[0.1] rounded-2xl py-16 px-5 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-5">
              <FolderSearch size={28} className="text-violet-400" />
            </div>

            <h3 className="text-lg font-semibold text-white">
              No projects found
            </h3>

            <p className="text-xs text-gray-500 mt-2 max-w-sm mx-auto leading-relaxed">
              We couldn't find any research projects matching your
              search or filters. Try changing your filters or create
              a new research project.
            </p>

            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={onCreateProject}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-semibold hover:from-violet-500 hover:to-indigo-500 transition"
              >
                <Plus size={15} />
                Create Project
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 mt-6 text-[10px] text-gray-600">
              <SearchX size={13} />
              Try searching with different keywords
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
