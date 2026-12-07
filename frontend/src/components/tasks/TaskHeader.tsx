import { motion } from "framer-motion";
import {
  Plus,
  Sparkles,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  ListTodo,
} from "lucide-react";

interface TaskHeaderProps {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  onCreateTask: () => void;
  onAskAI: () => void;
}

function TaskHeader({
  totalTasks,
  completedTasks,
  pendingTasks,
  overdueTasks,
  onCreateTask,
  onAskAI,
}: TaskHeaderProps) {
  const stats = [
    {
      label: "Total Tasks",
      value: totalTasks,
      icon: ListTodo,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
    {
      label: "Completed",
      value: completedTasks,
      icon: CheckCircle2,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "In Progress",
      value: pendingTasks,
      icon: Clock3,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
    },
    {
      label: "Overdue",
      value: overdueTasks,
      icon: AlertTriangle,
      color: "text-rose-400",
      bg: "bg-rose-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1b1830] via-[#151624] to-[#11121b] p-6 md:p-8">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/15 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <span className="text-xs font-medium uppercase tracking-[0.18em] text-violet-300">
                Productivity Workspace
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              Task Management
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
              Organize research activities, collaborate with your team,
              and keep every milestone on track.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={onAskAI}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-200 transition hover:bg-white/10"
            >
              <Sparkles size={16} className="text-violet-400" />
              Ask AI
            </button>

            <button
              onClick={onCreateTask}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110"
            >
              <Plus size={17} />
              Create Task
            </button>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
              className="rounded-xl border border-white/10 bg-[#151621] p-4 transition hover:border-violet-400/20 md:p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">{stat.label}</p>

                <div className={`rounded-lg p-2 ${stat.bg}`}>
                  <Icon size={17} className={stat.color} />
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

export default TaskHeader;