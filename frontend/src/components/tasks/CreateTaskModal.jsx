import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Flag, FolderKanban, ListTodo, Sparkles, UserRound, X } from "lucide-react";

const defaultForm = {
  title: "",
  description: "",
  project: "",
  assignee: "",
  dueDate: "",
  priority: "Medium",
  status: "To Do",
};

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50";

function getId(value) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return String(value?._id || value?.id || "");
}

function initialValues(initialTask, projects) {
  const project = projects.find((item) => item.id === initialTask?.projectId)
    || projects.find((item) => item.name === initialTask?.project)
    || projects[0];
  const assignedUser = Array.isArray(initialTask?.assignedTo)
    ? initialTask.assignedTo[0]
    : null;
  const memberByName = project?.members.find((member) => member.name === initialTask?.assignee);
  return {
    ...defaultForm,
    title: initialTask?.title || "",
    description: initialTask?.description || "",
    project: project?.id || "",
    assignee: getId(assignedUser) || memberByName?.id || "",
    dueDate: initialTask?.dueDate || "",
    priority: initialTask?.priority || "Medium",
    status: initialTask?.status || "To Do",
  };
}

function CreateTaskModal({ onClose, onCreate, projects, initialTask }) {
  const [form, setForm] = useState(() => initialValues(initialTask, projects));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedProject = projects.find((project) => project.id === form.project);
  const members = selectedProject?.members || [];

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleProjectChange = (projectId) => {
    const project = projects.find((item) => item.id === projectId);
    setForm((previous) => ({
      ...previous,
      project: projectId,
      assignee: project?.members.some((member) => member.id === previous.assignee)
        ? previous.assignee
        : "",
    }));
  };

  const handleSubmit = async (event) => {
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
    setSaving(true);
    try {
      await onCreate({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      });
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save this task.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={saving ? undefined : onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          onClick={(event) => event.stopPropagation()}
          className="max-h-[min(90dvh,820px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-5 py-5 backdrop-blur sm:px-7">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-[#6478e8]">
                <ListTodo size={21}/>
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {initialTask ? "Edit task" : "Create task"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add the task details and choose a project collaborator.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Close task form"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              <X size={19}/>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
            <div>
              <label htmlFor="task-title" className="mb-2 block text-sm font-medium text-slate-700">
                Task title <span className="text-rose-500">*</span>
              </label>
              <input
                id="task-title"
                required
                maxLength={150}
                value={form.title}
                onChange={(event) => updateField("title", event.target.value)}
                placeholder="e.g. Complete literature review"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="task-description" className="mb-2 block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="task-description"
                rows={3}
                maxLength={3000}
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
                placeholder="Describe the work and expected outcome..."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="task-project" className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <FolderKanban size={15} className="text-[#6478e8]"/>
                  Research project
                </label>
                <select
                  id="task-project"
                  value={form.project}
                  onChange={(event) => handleProjectChange(event.target.value)}
                  disabled={projects.length === 0 || Boolean(initialTask)}
                  className={inputClass}
                >
                  <option value="">Select project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="task-assignee" className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <UserRound size={15} className="text-cyan-600"/>
                  Assign to
                </label>
                <select
                  id="task-assignee"
                  value={form.assignee}
                  onChange={(event) => updateField("assignee", event.target.value)}
                  className={inputClass}
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}{member.email ? ` · ${member.email}` : ""}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] leading-5 text-slate-500">
                  {members.length > 0
                    ? "Only the project owner and current collaborators can be assigned."
                    : "Add a collaborator to this project before assigning this task."}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="task-priority" className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Flag size={15} className="text-amber-500"/>
                  Priority
                </label>
                <select id="task-priority" value={form.priority} onChange={(event) => updateField("priority", event.target.value)} className={inputClass}>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label htmlFor="task-status" className="mb-2 block text-sm font-medium text-slate-700">
                  Task status
                </label>
                <select id="task-status" value={form.status} onChange={(event) => updateField("status", event.target.value)} className={inputClass}>
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="task-deadline" className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                <CalendarDays size={15} className="text-[#6478e8]"/>
                Task deadline
              </label>
              <input id="task-deadline" type="date" value={form.dueDate} onChange={(event) => updateField("dueDate", event.target.value)} className={inputClass}/>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={saving || projects.length === 0} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6478e8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5368d2] disabled:cursor-not-allowed disabled:opacity-50">
                <Sparkles size={16}/>
                {saving ? "Saving..." : initialTask ? "Save changes" : "Create task"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default CreateTaskModal;
