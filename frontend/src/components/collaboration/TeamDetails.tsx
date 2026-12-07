
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Users,
  FolderKanban,
  Target,
  CalendarDays,
  UserPlus,
  MoreHorizontal,
  Pencil,
  Mail,
  BriefcaseBusiness,
  Crown,
  CheckCircle2,
  Clock3,
  Sparkles,
  Activity,
} from "lucide-react";
import type { Team, TeamMember } from "./TeamCard";

interface TeamDetailsProps {
  team: Team;
  onBack: () => void;
  onEdit: (team: Team) => void;
  onInviteMember: (team: Team) => void;
  onRemoveMember: (team: Team, member: TeamMember) => void;
  onUpdateMemberRole?: (team: Team, member: TeamMember, role: string) => void;
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const avatarColors = [
  "bg-violet-500/20 text-violet-300",
  "bg-cyan-500/20 text-cyan-300",
  "bg-emerald-500/20 text-emerald-300",
  "bg-amber-500/20 text-amber-300",
  "bg-pink-500/20 text-pink-300",
];

function TeamDetails({
  team,
  onBack,
  onEdit,
  onInviteMember,
  onRemoveMember,
  onUpdateMemberRole,
}: TeamDetailsProps) {
  const completedTasks = Math.round((team.progress / 100) * 40);
  const remainingTasks = 40 - completedTasks;

  // The backend stores the project owner separately from project.members.
  // Show the owner in this list as the team leader without duplicating them.
  const ownerAlreadyListed = team.members.some(
    (member) => member.name === team.leader
  );
  const displayMembers: TeamMember[] = ownerAlreadyListed
    ? team.members
    : [
        {
          id: `owner-${team.id}`,
          name: team.leader || "Project Owner",
          email: "",
          role: team.leaderRole || "Team Leader",
          expertise: "Project owner",
        },
        ...team.members,
      ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-7"
    >
      {/* Back navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Teams
      </button>

      {/* Team hero */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#19172d] via-[#151624] to-[#101722] p-6 md:p-8">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/15 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/15 text-violet-300">
                <Users size={30} />
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-300">
                    {team.category}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                      team.status === "Active"
                        ? "border border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                        : "border border-amber-400/20 bg-amber-400/10 text-amber-300"
                    }`}
                  >
                    {team.status}
                  </span>
                </div>

                <h1 className="text-2xl font-bold text-white md:text-3xl">
                  {team.name}
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
                  {team.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays size={14} />
                    Created {team.createdAt}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Users size={14} />
                    {displayMembers.length} members
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onInviteMember(team)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10"
              >
                <UserPlus size={16} />
                Invite Member
              </button>

              <button
                type="button"
                onClick={() => onEdit(team)}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Pencil size={15} />
                Edit Team
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Team Members",
            value: displayMembers.length.toString(),
            icon: Users,
            color: "text-violet-300",
            bg: "bg-violet-500/10",
            detail: "Researchers in this team",
          },
          {
            label: "Active Projects",
            value: team.projectCount.toString(),
            icon: FolderKanban,
            color: "text-cyan-300",
            bg: "bg-cyan-500/10",
            detail: "Associated projects",
          },
          {
            label: "Overall Progress",
            value: `${team.progress}%`,
            icon: Target,
            color: "text-emerald-300",
            bg: "bg-emerald-500/10",
            detail: "Research progress",
          },
          {
            label: "Team Status",
            value: team.status,
            icon: Activity,
            color: "text-amber-300",
            bg: "bg-amber-500/10",
            detail: "Current team status",
          },
        ].map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="rounded-2xl border border-white/10 bg-[#151621] p-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                  <h3 className="mt-2 text-2xl font-bold text-white">
                    {stat.value}
                  </h3>
                </div>

                <div className={`rounded-xl p-3 ${stat.bg} ${stat.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500">{stat.detail}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Members */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#151621] xl:col-span-2">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div>
              <h2 className="font-semibold text-white">Team Members</h2>
              <p className="mt-1 text-xs text-gray-500">
                Researchers collaborating in this workspace
              </p>
            </div>

            <button
              type="button"
              onClick={() => onInviteMember(team)}
              className="flex items-center gap-2 rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20"
            >
              <UserPlus size={14} />
              Add Member
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {displayMembers.map((member, index) => {
              const isLeader = member.name === team.leader || String(member.id) === `owner-${team.id}`;

              return (
                <div
                  key={member.id}
                  className="flex flex-col gap-3 px-5 py-4 transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        avatarColors[index % avatarColors.length]
                      }`}
                    >
                      {getInitials(member.name)}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-gray-200">
                          {member.name}
                        </p>

                        {isLeader && (
                          <span className="flex items-center gap-1 rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                            <Crown size={11} />
                            Leader
                          </span>
                        )}
                      </div>

                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-gray-500">
                        <Mail size={12} />
                        {member.email || (isLeader ? "Project owner" : "Email not available")}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                        <BriefcaseBusiness size={12} />
                        {member.expertise || "Research team member"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    {onUpdateMemberRole && !isLeader ? (
                      <select
                        aria-label={`Change ${member.name}'s role`}
                        value={member.role}
                        onChange={(event) => onUpdateMemberRole(team, member, event.target.value)}
                        className="rounded-full border border-white/10 bg-[#191a27] px-3 py-1.5 text-[11px] text-gray-300 outline-none"
                      >
                        <option value="Researcher">Researcher</option>
                        <option value="Team Leader">Team Leader</option>
                        <option value="Professor">Professor</option>
                      </select>
                    ) : (
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-gray-300">{member.role}</span>
                    )}

                    {!isLeader && (
                      <button
                        type="button"
                        title={`Remove ${member.name}`}
                        onClick={() => onRemoveMember(team, member)}
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {displayMembers.length === 0 && (
              <div className="p-10 text-center">
                <Users className="mx-auto text-gray-600" size={30} />
                <p className="mt-3 text-sm text-gray-400">
                  No members added yet.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Team overview */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-5">
            <div className="flex items-center gap-2">
              <Target size={17} className="text-violet-400" />
              <h2 className="font-semibold text-white">Research Progress</h2>
            </div>

            <div className="mt-6 flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-white">
                  {team.progress}%
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Overall completion
                </p>
              </div>

              <Sparkles size={23} className="text-violet-400" />
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${team.progress}%` }}
                transition={{ duration: 0.8 }}
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[0.03] p-3">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <p className="mt-2 text-lg font-bold text-white">
                  {completedTasks}
                </p>
                <p className="text-[11px] text-gray-500">Completed tasks</p>
              </div>

              <div className="rounded-xl bg-white/[0.03] p-3">
                <Clock3 size={16} className="text-amber-400" />
                <p className="mt-2 text-lg font-bold text-white">
                  {remainingTasks}
                </p>
                <p className="text-[11px] text-gray-500">Remaining tasks</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#151621] p-5">
            <div className="flex items-center gap-2">
              <Crown size={17} className="text-amber-400" />
              <h2 className="font-semibold text-white">Team Leadership</h2>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/10 text-sm font-bold text-amber-300">
                {getInitials(team.leader)}
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-200">
                  {team.leader}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {team.leaderRole}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-xs leading-5 text-gray-500">
                The team leader coordinates research activities, manages
                collaboration, and guides project progress.
              </p>
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

export default TeamDetails;
