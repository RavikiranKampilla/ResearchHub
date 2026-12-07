import { motion } from "framer-motion";
import {
  CalendarDays,
  Users,
  MoreHorizontal,
  ArrowUpRight,
  Pencil,
  Trash2,
  Eye,
  CheckCircle2,
  Clock3,
  PauseCircle,
} from "lucide-react";
import { useState } from "react";

type ProjectMember = string | {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

type ProjectOwner = string | {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
};

export interface Project {
  id?: string;
  _id?: string;
  name?: string;
  title?: string;
  description?: string;
  category?: string;
  researchDomain?: string;
  progress?: number;
  status?: string;
  startDate?: string;
  deadline?: string;
  owner?: ProjectOwner;
  members?: ProjectMember[];
  tasksCompleted?: number;
  totalTasks?: number;
  [key: string]: any;
}

interface ProjectCardProps {
  project: Project;
  index?: number;
  view?: "grid" | "list";
  onView: (project: Project) => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

const statusStyles: Record<string, string> = {
  "On Track": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "In Progress": "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  "Almost Done": "bg-violet-500/10 text-violet-400 border-violet-500/20",
  Completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "On Hold": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  planning: "bg-violet-500/10 text-violet-400 border-violet-500/20",
  active: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "on hold": "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

const progressColors: Record<string, string> = {
  "Machine Learning": "#A78BFA",
  "Internet of Things": "#22D3EE",
  "Deep Learning": "#F59E0B",
  "Data Science": "#34D399",
  Cybersecurity: "#F472B6",
  Other: "#818CF8",
};

function displayText(value: any, fallback = ""): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (value && typeof value === "object") {
    if (typeof value.name === "string") return value.name;
    if (typeof value.title === "string") return value.title;
    if (typeof value.email === "string") return value.email;
  }
  return fallback;
}

function memberLabel(member: ProjectMember): string {
  return displayText(member, "Researcher");
}

function initials(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "R";
  const parts = trimmed.split(/\s+/);
  return (parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`
    : trimmed.slice(0, 2)
  ).toUpperCase();
}

function formatDate(value: any): string {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return displayText(value, "Not set");
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ProjectCard({
  project,
  index = 0,
  view = "grid",
  onView,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  // The Express/Mongoose API returns title, researchDomain, _id and
  // populated member/owner objects. The UI also supports its older field names.
  const projectName = displayText(project.title) || displayText(project.name, "Untitled project");
  const category = displayText(project.researchDomain) || displayText(project.category, "General");
  const ownerName = displayText(project.owner, "Not assigned");
  const members = Array.isArray(project.members) ? project.members : [];
  const progressValue = Number(project.progress ?? 0);
  const progress = Math.min(100, Math.max(0, Number.isFinite(progressValue) ? progressValue : 0));
  const tasksCompleted = Number(project.tasksCompleted ?? 0);
  const totalTasks = Number(project.totalTasks ?? 0);
  const status = displayText(project.status, "In Progress");
  const normalizedStatus = status.toLowerCase();

  const color = progressColors[category] ?? "#A78BFA";

  const statusIcon =
    normalizedStatus === "completed" || normalizedStatus === "almost done"
      ? CheckCircle2
      : normalizedStatus === "on hold" || normalizedStatus === "paused"
      ? PauseCircle
      : Clock3;

  const StatusIcon = statusIcon;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.07,
      }}
      whileHover={{ y: -4 }}
      className={`group relative bg-[#151621] border border-white/[0.07] rounded-2xl overflow-hidden hover:border-violet-500/30 hover:shadow-[0_12px_40px_rgba(0,0,0,0.2)] transition-all ${
        view === "list" ? "flex flex-col md:flex-row" : ""
      }`}
    >
      <div
        className="absolute top-0 left-0 h-[2px] w-full opacity-70"
        style={{
          background: `linear-gradient(90deg, ${color}, transparent)`,
        }}
      />

      <div className={`p-5 md:p-6 flex-1 ${view === "list" ? "md:flex md:items-center md:gap-6" : ""}`}>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border border-white/[0.06]"
                style={{ backgroundColor: `${color}18` }}
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor: color,
                    boxShadow: `0 0 12px ${color}90`,
                  }}
                />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white group-hover:text-violet-300 transition truncate">
                  {projectName}
                </h3>

                <span className="inline-block mt-2 text-[10px] text-gray-400 bg-white/[0.05] border border-white/[0.04] px-2.5 py-1 rounded-lg">
                  {category}
                </span>
              </div>
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                aria-label="Project options"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/[0.06] transition"
              >
                <MoreHorizontal size={19} />
              </button>

              {menuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close project menu"
                    className="fixed inset-0 z-20 cursor-default"
                    onClick={() => setMenuOpen(false)}
                  />

                  <div className="absolute right-0 top-10 z-30 w-40 bg-[#202132] border border-white/[0.09] rounded-xl shadow-2xl p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onView(project);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs text-gray-300 hover:bg-white/[0.06] hover:text-white"
                    >
                      <Eye size={14} />
                      View details
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit(project);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs text-gray-300 hover:bg-white/[0.06] hover:text-white"
                    >
                      <Pencil size={14} />
                      Edit project
                    </button>

                    <div className="h-px bg-white/[0.06] my-1" />

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(project);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 size={14} />
                      Delete project
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <p className="text-[11px] text-gray-500 leading-relaxed mt-4 line-clamp-2">
            {displayText(project.description, "No description provided.")}
          </p>
        </div>

        <div className={`${view === "list" ? "md:w-64 md:shrink-0 md:mt-0" : "mt-6"}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-gray-400">Research progress</span>
            <span className="text-xs font-bold" style={{ color }}>
              {progress}%
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{
                duration: 0.9,
                delay: index * 0.07,
              }}
              className="h-full rounded-full"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 10px ${color}60`,
              }}
            />
          </div>

          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] text-gray-500">
              {tasksCompleted}/{totalTasks} tasks completed
            </span>
          </div>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-white/[0.06] ${
          view === "list" ? "md:w-64 md:shrink-0 md:border-t-0 md:pt-0 md:pl-5" : "mt-5"
        }`}>
          <div>
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {members.slice(0, 4).map((member, i) => {
                  const label = memberLabel(member);
                  const memberKey =
                    typeof member === "object"
                      ? member._id || member.id || member.email || `${label}-${i}`
                      : `${label}-${i}`;

                  return (
                    <div
                      key={String(memberKey)}
                      title={label}
                      className="w-7 h-7 rounded-full border-2 border-[#151621] flex items-center justify-center text-[9px] font-bold text-white"
                      style={{
                        background: [
                          "linear-gradient(135deg,#8B5CF6,#4F46E5)",
                          "linear-gradient(135deg,#0891B2,#2563EB)",
                          "linear-gradient(135deg,#D97706,#EA580C)",
                          "linear-gradient(135deg,#059669,#0D9488)",
                        ][i % 4],
                      }}
                    >
                      {initials(label)}
                    </div>
                  );
                })}
              </div>

              <span className="text-[10px] text-gray-500 flex items-center gap-1">
                <Users size={12} />
                {members.length}
              </span>
            </div>

            <p className="text-[10px] text-gray-600 mt-2">
              Owner: {ownerName}
            </p>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5 text-[10px] text-gray-400">
              <CalendarDays size={12} />
              {formatDate(project.deadline)}
            </div>

            <p className="text-[10px] text-gray-600 mt-2">
              Started {formatDate(project.startDate)}
            </p>
          </div>
        </div>

        <div className={`flex items-center justify-between gap-3 ${
          view === "list"
            ? "md:w-40 md:shrink-0 md:border-l md:border-white/[0.06] md:pl-5 md:mt-0"
            : "mt-5 pt-4 border-t border-white/[0.05]"
        }`}>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[10px] font-medium ${
              statusStyles[status] ||
              statusStyles[normalizedStatus] ||
              "bg-gray-500/10 text-gray-400 border-gray-500/20"
            }`}
          >
            <StatusIcon size={12} />
            {status}
          </span>

          <button
            type="button"
            onClick={() => onView(project)}
            className="flex items-center gap-1 text-[11px] font-semibold text-violet-400 hover:text-violet-300 transition"
          >
            View <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
