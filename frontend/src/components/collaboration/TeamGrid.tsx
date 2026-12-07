
import { AnimatePresence, motion } from "framer-motion";
import { Users, Plus } from "lucide-react";
import TeamCard, { type Team } from "./TeamCard";

interface TeamGridProps {
  teams: Team[];
  view: "grid" | "list";
  onView: (team: Team) => void;
  onEdit: (team: Team) => void;
  onDelete: (team: Team) => void;
  onCreateTeam: () => void;
}

function TeamGrid({
  teams,
  view,
  onView,
  onEdit,
  onDelete,
  onCreateTeam,
}: TeamGridProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Research Teams
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Explore and manage your research collaboration groups.
          </p>
        </div>

        <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400">
          {teams.length} teams displayed
        </span>
      </div>

      <AnimatePresence mode="popLayout">
        {teams.length > 0 ? (
          <motion.div
            layout
            className={
              view === "grid"
                ? "grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3"
                : "flex flex-col gap-4"
            }
          >
            {teams.map((team, index) => (
              <TeamCard
                key={team.id}
                team={team}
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#151621] px-6 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
              <Users size={28} className="text-violet-400" />
            </div>

            <h3 className="text-base font-semibold text-white">
              No research teams found
            </h3>

            <p className="mt-2 max-w-sm text-xs leading-6 text-gray-500">
              Try adjusting your search filters or create a new research
              team to start collaborating.
            </p>

            <button
              onClick={onCreateTeam}
              className="mt-5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-xs font-semibold text-white transition hover:brightness-110"
            >
              <Plus size={15} />
              Create Your First Team
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default TeamGrid;
