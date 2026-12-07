import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ListTodo,
  CalendarDays,
  UserRound,
  FolderKanban,
  Flag,
  Sparkles,
} from "lucide-react";
import type { Task } from "./TaskCard";

export type TaskFormData = Omit<
  Task,
  "id" | "createdAt" | "comments" | "attachments"
>;

interface CreateTaskModalProps {
  onClose: () => void;
  onCreate: (task: TaskFormData) => void;
  projects: string[];
  members: string[];
  initialTask?: Task | null;
}

const defaultForm: TaskFormData = {
  title: "",
  description: "",
  project: "",
  assignee: "",
  dueDate: "",
  priority: "Medium",
  status: "To Do",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10";

function CreateTaskModal({
  onClose,
  onCreate,
  projects,
  members,
  initialTask,
}: CreateTaskModalProps) {
  const [form, setForm] = useState<TaskFormData>(defaultForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialTask) {
      setForm({
        title: initialTask.title,
        description: initialTask.description,
        project: initialTask.project,
        assignee: initialTask.assignee,
        dueDate: initialTask.dueDate,
        priority: initialTask.priority,
        status: initialTask.status,
      });
    } else if (projects.length > 0) {
      setForm((previous) => ({
        ...previous,
        project: projects[0],
      }));
    }
  }, [initialTask, projects]);

  const updateField = (field: keyof TaskFormData, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    if (!form.project) {
      setError("Please select a project.");
      return;
    }

    setError("");

    onCreate({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
    });

    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ duration: 0.25 }}
          onClick={(event) => event.stopPropagation()}
          className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#11121d] shadow-2xl shadow-black/50"
        >
          {/* Header */}
          <div className="relative overflow-hidden border-b border-white/10 px-6 py-6">
            <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet-600/20 blur-3xl" />

            <div className="relative flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/15 text-violet-300">
                  <ListTodo size={23} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-white">
                    {initialTask ? "Edit Task" : "Create New Task"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Organize your research work and assign responsibilities.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Task Title <span className="text-rose-400">*</span>
              </label>

              <input
                type="text"
                value={form.title}
                onChange={(event) =>
                  updateField("title", event.target.value)
                }
                placeholder="e.g. Complete literature review"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Description
              </label>

              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Describe the task, expected outcome, and requirements..."
                className={`${inputClass} resize-none`}
              />
            </div>

            {/* Project and assignee */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                  <FolderKanban size={15} className="text-violet-400" />
                  Research Project
                </label>

                <select
                  value={form.project}
                  onChange={(event) =>
                    updateField("project", event.target.value)
                  }
                  className={inputClass}
                  disabled={projects.length === 0}
                >
                  <option value="">Select project</option>

                  {projects.map((project) => (
                    <option key={project} value={project}>
                      {project}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                  <UserRound size={15} className="text-cyan-400" />
                  Assign To
                </label>

                <select
                  value={form.assignee}
                  onChange={(event) =>
                    updateField("assignee", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Unassigned</option>

                  {members.map((member) => (
                    <option key={member} value={member}>
                      {member}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Priority and status */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Flag size={15} className="text-amber-400" />
                  Priority
                </label>

                <select
                  value={form.priority}
                  onChange={(event) =>
                    updateField("priority", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Task Status
                </label>

                <select
                  value={form.status}
                  onChange={(event) =>
                    updateField("status", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            {/* Deadline */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                <CalendarDays size={15} className="text-violet-400" />
                Task Deadline
              </label>

              <input
                type="date"
                value={form.dueDate}
                onChange={(event) =>
                  updateField("dueDate", event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div className="flex gap-3 rounded-xl border border-violet-400/15 bg-violet-500/5 p-4">
              <Sparkles
                size={18}
                className="mt-0.5 shrink-0 text-violet-400"
              />
              <p className="text-xs leading-5 text-gray-400">
                Keep tasks linked to a research project so your team can
                track responsibilities and project progress together.
              </p>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110"
              >
                <Sparkles size={16} />
                {initialTask ? "Save Changes" : "Create Task"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default CreateTaskModal;