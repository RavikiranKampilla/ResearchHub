import { motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDays,
  UserRound,
  FolderKanban,
  Flag,
  Clock3,
  Pencil,
  CheckCircle2,
  MessageSquare,
  Paperclip,
  Activity,
  MoreHorizontal,
} from "lucide-react";
import type { Task } from "./TaskCard";

interface TaskDetailsProps {
  task: Task;
  onBack: () => void;
  onEdit: (task: Task) => void;
  onStatusChange: (task: Task, status: string) => void;
}

const priorityStyles: Record<string, string> = {
  Critical: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  High: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  Medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Low: "bg-sky-500/10 text-sky-400 border-sky-500/20",
};

const statusStyles: Record<string, string> = {
  "To Do": "text-gray-300 bg-gray-500/10 border-gray-500/20",
  "In Progress": "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  Review: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  Completed: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
};

function TaskDetails({
  task,
  onBack,
  onEdit,
  onStatusChange,
}: TaskDetailsProps) {
  const isOverdue =
    task.dueDate &&
    task.status !== "Completed" &&
    new Date(`${task.dueDate}T23:59:59`) < new Date();

  const formattedDate = task.dueDate
    ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      )
    : "No deadline assigned";

  return (
    <div className="space-y-7 pb-10">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Tasks
      </button>

      {/* Task header */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1b1830] via-[#151624] to-[#11121b] p-6 md:p-8"
      >
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl" />

        <div className="relative">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                priorityStyles[task.priority] || priorityStyles.Medium
              }`}
            >
              <Flag size={12} className="mr-1.5 inline" />
              {task.priority} Priority
            </span>

            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                statusStyles[task.status] || statusStyles["To Do"]
              }`}
            >
              {task.status}
            </span>

            {isOverdue && (
              <span className="rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400">
                Overdue
              </span>
            )}
          </div>

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                {task.title}
              </h1>

              <p className="mt-4 text-sm leading-7 text-gray-400">
                {task.description || "No description has been added yet."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-gray-400">
                <span className="flex items-center gap-2">
                  <FolderKanban size={15} className="text-violet-400" />
                  {task.project}
                </span>

                <span className="flex items-center gap-2">
                  <CalendarDays size={15} className="text-cyan-400" />
                  Due: {formattedDate}
                </span>
              </div>
            </div>

            <button
              onClick={() => onEdit(task)}
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-200 transition hover:bg-white/10"
            >
              <Pencil size={15} />
              Edit Task
            </button>
          </div>
        </div>
      </motion.section>

      {/* Main content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Task information */}
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-lg bg-violet-500/10 p-2.5">
                <Activity size={19} className="text-violet-400" />
              </div>

              <div>
                <h2 className="font-semibold text-white">
                  Task Information
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Details and current workflow
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Task ID</p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  TASK-{task.id}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Research Project</p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {task.project}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Priority Level</p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {task.priority}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Created On</p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {task.createdAt
                    ? new Date(task.createdAt).toLocaleDateString("en-IN")
                    : "Not available"}
                </p>
              </div>
            </div>
          </section>

          {/* Status update */}
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-cyan-500/10 p-2.5">
                <CheckCircle2 size={19} className="text-cyan-400" />
              </div>

              <div>
                <h2 className="font-semibold text-white">
                  Update Task Status
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Move this task through the workflow
                </p>
              </div>
            </div>

            <select
              value={task.status}
              onChange={(event) =>
                onStatusChange(task, event.target.value)
              }
              className="w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-gray-200 outline-none transition focus:border-violet-500/60"
            >
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Completed">Completed</option>
            </select>
          </section>

          {/* Activity placeholder */}
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-emerald-500/10 p-2.5">
                <Clock3 size={19} className="text-emerald-400" />
              </div>

              <div>
                <h2 className="font-semibold text-white">
                  Task Activity
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Collaboration and progress history
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center">
              <MoreHorizontal
                size={23}
                className="mx-auto mb-2 text-gray-600"
              />

              <p className="text-sm text-gray-400">
                Activity history will appear here.
              </p>

              <p className="mt-1 text-xs text-gray-600">
                Updates and comments will be connected in the collaboration module.
              </p>
            </div>
          </section>
        </div>

        {/* Sidebar details */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-6">
            <div className="mb-5 flex items-center gap-2">
              <UserRound size={18} className="text-violet-400" />
              <h2 className="font-semibold text-white">Assignment</h2>
            </div>

            <p className="mb-3 text-xs text-gray-500">Assigned To</p>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-cyan-500/20 text-sm font-semibold text-violet-200">
                {task.assignee
                  ? task.assignee.slice(0, 2).toUpperCase()
                  : "NA"}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-200">
                  {task.assignee || "Unassigned"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Task assignee
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#151621] p-6">
            <h2 className="mb-5 font-semibold text-white">
              Task Schedule
            </h2>

            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <CalendarDays
                  size={17}
                  className="mt-0.5 text-violet-400"
                />

                <div>
                  <p className="text-xs text-gray-500">Deadline</p>
                  <p className="mt-1 text-sm text-gray-200">
                    {formattedDate}
                  </p>

                  {isOverdue && (
                    <p className="mt-1 text-xs text-rose-400">
                      This task is overdue.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#151621] p-6">
            <h2 className="mb-5 font-semibold text-white">
              Task Activity Summary
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-gray-400">
                  <MessageSquare size={15} />
                  Comments
                </span>

                <span className="text-sm font-semibold text-white">
                  {task.comments}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-gray-400">
                  <Paperclip size={15} />
                  Attachments
                </span>

                <span className="text-sm font-semibold text-white">
                  {task.attachments}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default TaskDetails;