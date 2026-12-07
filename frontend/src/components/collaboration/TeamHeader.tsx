
import { motion } from "framer-motion";
import {
  Users,
  UserPlus,
  FolderKanban,
  GraduationCap,
  Sparkles,
} from "lucide-react";

interface TeamHeaderProps {
  totalTeams: number;
  totalMembers: number;
  activeProjects: number;
  onCreateTeam: () => void;
  onInviteMember: () => void;
}

function TeamHeader({
  totalTeams,
  totalMembers,
  activeProjects,
  onCreateTeam,
  onInviteMember,
}: TeamHeaderProps) {
  const stats = [
    {
      label: "Research Teams",
      value: totalTeams,
      icon: Users,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
    {
      label: "Team Members",
      value: totalMembers,
      icon: GraduationCap,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
    },
    {
      label: "Active Projects",
      value: activeProjects,
      icon: FolderKanban,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero section */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1b1830] via-[#151624] to-[#11121b] p-6 md:p-8">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/15 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <span className="text-xs font-medium uppercase tracking-[0.18em] text-violet-300">
                Research Network
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              Teams & Collaboration
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-400">
              Bring researchers together, share expertise, manage
              responsibilities, and accelerate research through meaningful
              collaboration.
            </p>

            <div className="mt-5 flex items-center gap-2 text-xs text-gray-400">
              <Sparkles size={15} className="text-violet-400" />
              One workspace for every research team.
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={onInviteMember}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-200 transition hover:bg-white/10"
            >
              <UserPlus size={16} className="text-violet-400" />
              Invite Member
            </button>

            <button
              onClick={onCreateTeam}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110"
            >
              <Users size={17} />
              Create Team
            </button>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-xl border border-white/10 bg-[#151621] p-5 transition hover:border-violet-400/20"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">{stat.label}</p>

                <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                  <Icon size={18} className={stat.color} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold text-white">
                {stat.value.toString().padStart(2, "0")}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default TeamHeader;
