import { AnimatePresence, motion } from "framer-motion";
import { ClipboardList, Plus } from "lucide-react";
import TaskCard, { type Task } from "./TaskCard";

interface TaskBoardProps {
  tasks: Task[];
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: string) => void;
  onCreateTask: () => void;
}

const columns = [
  {
    id: "To Do",
    title: "To Do",
    color: "bg-gray-400",
    textColor: "text-gray-400",
    borderColor: "border-gray-400/20",
  },
  {
    id: "In Progress",
    title: "In Progress",
    color: "bg-cyan-400",
    textColor: "text-cyan-400",
    borderColor: "border-cyan-400/20",
  },
  {
    id: "Review",
    title: "In Review",
    color: "bg-amber-400",
    textColor: "text-amber-400",
    borderColor: "border-amber-400/20",
  },
  {
    id: "Completed",
    title: "Completed",
    color: "bg-emerald-400",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-400/20",
  },
];

function TaskBoard({
  tasks,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
  onCreateTask,
}: TaskBoardProps) {
  return (
    <div className="space-y-5">
      {/* Board heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Workflow Board
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Track your research activities across each stage.
          </p>
        </div>

        <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400">
          {tasks.length} tasks displayed
        </span>
      </div>

      {/* Kanban columns */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-4">
        {columns.map((column, columnIndex) => {
          const columnTasks = tasks.filter(
            (task) => task.status === column.id
          );

          return (
            <motion.section
              key={column.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: columnIndex * 0.07 }}
              className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#12131d] p-3"
            >
              {/* Column header */}
              <div
                className={`mb-4 flex items-center justify-between border-b ${column.borderColor} px-2 pb-4`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${column.color}`}
                  />

                  <h3 className="text-sm font-semibold text-gray-200">
                    {column.title}
                  </h3>

                  <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-gray-400">
                    {columnTasks.length}
                  </span>
                </div>

                {column.id === "To Do" && (
                  <button
                    onClick={onCreateTask}
                    title="Create task"
                    className="rounded-lg p-1.5 text-gray-500 transition hover:bg-violet-500/10 hover:text-violet-300"
                  >
                    <Plus size={16} />
                  </button>
                )}
              </div>

              {/* Tasks */}
              <div className="custom-scrollbar max-h-[650px] min-h-[180px] space-y-3 overflow-y-auto pr-1">
                <AnimatePresence mode="popLayout">
                  {columnTasks.map((task, index) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      index={index}
                      onView={onView}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onStatusChange={onStatusChange}
                    />
                  ))}
                </AnimatePresence>

                {columnTasks.length === 0 && (
                  <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 text-center">
                    <ClipboardList
                      size={25}
                      className="mb-3 text-gray-600"
                    />

                    <p className="text-xs font-medium text-gray-400">
                      No tasks here yet
                    </p>

                    <p className="mt-1 text-[10px] text-gray-600">
                      Tasks will appear in this column.
                    </p>
                  </div>
                )}
              </div>

              {/* Column footer */}
              <div className="mt-4 border-t border-white/[0.06] pt-3">
                <p className={`text-center text-[10px] ${column.textColor}`}>
                  {columnTasks.length}{" "}
                  {columnTasks.length === 1 ? "task" : "tasks"}
                </p>
              </div>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}

export default TaskBoard;