
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  FolderKanban,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Crown,
  CalendarDays,
  ArrowUpRight,
  Activity,
} from "lucide-react";

export interface TeamMember {
  id: string | number;
  name: string;
  email: string;
  role: string;
  expertise?: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  category: string;
  leader: string;
  leaderRole: string;
  members: TeamMember[];
  projectCount: number;
  progress: number;
  status: string;
  createdAt: string;
}

interface TeamCardProps {
  team: Team;
  index?: number;
  view?: "grid" | "list";
  onView: (team: Team) => void;
  onEdit: (team: Team) => void;
  onDelete: (team: Team) => void;
}

const domainColors: Record<string, string> = {
  "Artificial Intelligence":
    "text-violet-300 bg-violet-500/10 border-violet-500/20",
  "Machine Learning":
    "text-cyan-300 bg-cyan-500/10 border-cyan-500/20",
  "Data Science":
    "text-blue-300 bg-blue-500/10 border-blue-500/20",
  Healthcare:
    "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  Cybersecurity:
    "text-rose-300 bg-rose-500/10 border-rose-500/20",
  "Cloud Computing":
    "text-sky-300 bg-sky-500/10 border-sky-500/20",
  Robotics:
    "text-amber-300 bg-amber-500/10 border-amber-500/20",
};

const avatarColors = [
  "bg-violet-500/25 text-violet-200",
  "bg-cyan-500/25 text-cyan-200",
  "bg-emerald-500/25 text-emerald-200",
  "bg-amber-500/25 text-amber-200",
  "bg-pink-500/25 text-pink-200",
];

function TeamCard({
  team,
  index = 0,
  view = "grid",
  onView,
  onEdit,
  onDelete,
}: TeamCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const domainStyle =
    domainColors[team.category] ||
    "text-violet-300 bg-violet-500/10 border-violet-500/20";

  const isList = view === "list";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.25 }}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#151621] transition duration-200 hover:-translate-y-1 hover:border-violet-400/25 hover:shadow-xl hover:shadow-violet-950/10 ${
        isList
          ? "flex flex-col gap-5 p-5 md:flex-row md:items-center"
          : "p-5"
      }`}
    >
      {!isList && (
        <div className="pointer-events-none absolute -right-16 -top-20 h-40 w-40 rounded-full bg-violet-600/5 blur-3xl transition group-hover:bg-violet-600/15" />
      )}

      {/* Team identity */}
      <div className={`relative ${isList ? "min-w-0 flex-1" : ""}`}>
        <div className="mb-4 flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/10">
            <Users size={22} className="text-violet-300" />
          </div>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((previous) => !previous)}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/10 hover:text-white"
              title="Team options"
            >
              <MoreHorizontal size={18} />
            </button>

            {menuOpen && (
              <>
                <button
                  aria-label="Close team menu"
                  className="fixed inset-0 z-10 cursor-default"
                  onClick={() => setMenuOpen(false)}
                />

                <div className="absolute right-0 top-9 z-20 w-40 rounded-xl border border-white/10 bg-[#222331] p-1.5 shadow-2xl">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onView(team);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-300 hover:bg-white/10"
                  >
                    <Eye size={14} />
                    View Team
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(team);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-300 hover:bg-white/10"
                  >
                    <Pencil size={14} />
                    Edit Team
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(team);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 size={14} />
                    Delete Team
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${domainStyle}`}
          >
            {team.category}
          </span>

          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300">
            {team.status}
          </span>
        </div>

        <button
          onClick={() => onView(team)}
          className="mt-3 block text-left"
        >
          <h3 className="text-base font-semibold text-white transition group-hover:text-violet-300">
            {team.name}
          </h3>

          <p className="mt-2 line-clamp-2 text-xs leading-5 text-gray-500">
            {team.description}
          </p>
        </button>
      </div>

      {/* Team leader */}
      <div
        className={`relative flex items-center gap-3 ${
          isList
            ? "md:w-48"
            : "mt-5 border-t border-white/[0.07] pt-4"
        }`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-indigo-500/20 text-xs font-semibold text-violet-200">
          {team.leader.slice(0, 2).toUpperCase()}
        </div>

        <div className="min-w-0">
          <p className="text-[10px] text-gray-500">Team Leader</p>
          <p className="truncate text-xs font-medium text-gray-200">
            {team.leader}
          </p>
        </div>

        <Crown size={14} className="ml-auto text-amber-400" />
      </div>

      {/* Team metrics */}
      <div
        className={`relative grid grid-cols-2 gap-4 ${
          isList
            ? "md:w-52"
            : "mt-5 border-t border-white/[0.07] pt-4"
        }`}
      >
        <div>
          <div className="flex items-center gap-1.5 text-gray-500">
            <Users size={13} />
            <span className="text-[10px]">Members</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-white">
            {team.members.length}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-gray-500">
            <FolderKanban size={13} />
            <span className="text-[10px]">Projects</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-white">
            {team.projectCount}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className={`relative ${isList ? "md:w-48" : "mt-5"}`}>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10px] text-gray-500">
            <Activity size={12} />
            Team Progress
          </span>
          <span className="text-xs font-semibold text-violet-300">
            {team.progress}%
          </span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${team.progress}%` }}
            transition={{ duration: 0.8 }}
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400"
          />
        </div>
      </div>

      {/* Footer */}
      <div
        className={`relative flex items-center justify-between gap-3 ${
          isList
            ? "md:w-44 md:flex-col md:items-end"
            : "mt-5 border-t border-white/[0.07] pt-4"
        }`}
      >
        <div className="flex items-center">
          {team.members.slice(0, 4).map((member, memberIndex) => (
            <div
              key={member.id}
              title={member.name}
              className={`-ml-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#151621] text-[9px] font-semibold first:ml-0 ${
                avatarColors[memberIndex % avatarColors.length]
              }`}
            >
              {member.name.slice(0, 2).toUpperCase()}
            </div>
          ))}

          {team.members.length > 4 && (
            <span className="ml-2 text-[10px] text-gray-500">
              +{team.members.length - 4} more
            </span>
          )}
        </div>

        <button
          onClick={() => onView(team)}
          className="flex items-center gap-1.5 text-xs font-medium text-violet-300 transition hover:text-violet-200"
        >
          View Team
          <ArrowUpRight size={14} />
        </button>
      </div>

      <div className="sr-only">
        <CalendarDays size={12} />
      </div>
    </motion.div>
  );
}

export default TeamCard;
