
import { useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays,
  MessageSquare,
  Paperclip,
  MoreHorizontal,
  Pencil,
  Trash2,
  Eye,
  Flag,
} from "lucide-react";

export interface Task {
  id: string;
  title: string;
  description: string;
  project: string;
  assignee: string;
  dueDate: string;
  priority: string;
  status: string;
  createdAt: string;
  comments: number;
  attachments: number;
}

interface TaskCardProps {
  task: Task;
  index?: number;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: string) => void;
}

const priorityStyles: Record<string, string> = {
  Critical: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  High: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  Medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Low: "bg-sky-500/10 text-sky-400 border-sky-500/20",
};

const priorityDots: Record<string, string> = {
  Critical: "bg-rose-400",
  High: "bg-orange-400",
  Medium: "bg-amber-400",
  Low: "bg-sky-400",
};

function TaskCard({
  task,
  index = 0,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isOverdue =
    task.dueDate &&
    task.status !== "Completed" &&
    new Date(`${task.dueDate}T23:59:59`) < new Date();

  const priorityClass =
    priorityStyles[task.priority] || priorityStyles.Medium;

  const priorityDot =
    priorityDots[task.priority] || priorityDots.Medium;

  const formattedDate = task.dueDate
    ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short",
        }
      )
    : "No deadline";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, delay: index * 0.04 }}
      className="group relative rounded-xl border border-white/[0.08] bg-[#191a27] p-4 transition duration-200 hover:-translate-y-1 hover:border-violet-400/25 hover:bg-[#1d1e2c] hover:shadow-xl hover:shadow-black/20"
    >
      {/* Card header */}
      <div className="mb-3 flex items-center justify-between">
        <span
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${priorityClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${priorityDot}`} />
          {task.priority} Priority
        </span>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((previous) => !previous)}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white/10 hover:text-white"
            title="Task options"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <>
              <button
                aria-label="Close task menu"
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setMenuOpen(false)}
              />

              <div className="absolute right-0 top-8 z-20 w-40 rounded-xl border border-white/10 bg-[#222331] p-1.5 shadow-2xl">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onView(task);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-300 transition hover:bg-white/10"
                >
                  <Eye size={14} />
                  View Details
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(task);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-300 transition hover:bg-white/10"
                >
                  <Pencil size={14} />
                  Edit Task
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(task);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-400 transition hover:bg-rose-500/10"
                >
                  <Trash2 size={14} />
                  Delete Task
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Task title and description */}
      <button
        onClick={() => onView(task)}
        className="block w-full text-left"
      >
        <h3 className="text-sm font-semibold leading-5 text-gray-100 transition group-hover:text-violet-300">
          {task.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-xs leading-5 text-gray-500">
          {task.description}
        </p>
      </button>

      {/* Project */}
      <div className="mt-4 flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/10">
          <Flag size={12} className="text-violet-400" />
        </div>

        <span className="truncate text-[11px] text-gray-400">
          {task.project}
        </span>
      </div>

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-cyan-500/20 text-[10px] font-semibold text-violet-200">
            {task.assignee
              ? task.assignee.slice(0, 2).toUpperCase()
              : "NA"}
          </div>

          <span className="max-w-24 truncate text-[11px] text-gray-400">
            {task.assignee || "Unassigned"}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 text-[10px] ${
            isOverdue ? "text-rose-400" : "text-gray-500"
          }`}
        >
          <CalendarDays size={13} />
          {isOverdue ? "Overdue · " : ""}
          {formattedDate}
        </div>
      </div>

      {/* Activity and status */}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-3 text-[10px] text-gray-500">
          <span className="flex items-center gap-1">
            <MessageSquare size={12} />
            {task.comments}
          </span>

          <span className="flex items-center gap-1">
            <Paperclip size={12} />
            {task.attachments}
          </span>
        </div>

        <select
          aria-label={`Change status of ${task.title}`}
          value={task.status}
          onChange={(event) =>
            onStatusChange(task, event.target.value)
          }
          className="max-w-32 rounded-lg border border-white/10 bg-[#222331] px-2 py-1.5 text-[10px] text-gray-300 outline-none focus:border-violet-500/50"
        >
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Review">Review</option>
          <option value="Completed">Completed</option>
        </select>
      </div>
    </motion.div>
  );
}

export default TaskCard;
