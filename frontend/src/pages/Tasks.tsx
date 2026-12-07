import { useEffect, useMemo, useState } from "react";
import TaskHeader from "../components/tasks/TaskHeader";
import TaskFilters, {
  type TaskFiltersState,
} from "../components/tasks/TaskFilters";
import TaskBoard from "../components/tasks/TaskBoard";
import TaskCard, { type Task } from "../components/tasks/TaskCard";
import CreateTaskModal, {
  type TaskFormData,
} from "../components/tasks/CreateTaskModal";
import TaskDetails from "../components/tasks/TaskDetails";
import {
  taskAPI,
  projectAPI,
  type TaskData,
} from "../services/api";

interface TasksProps {
  onNavigate: (page: string) => void;
}

interface ProjectOption {
  id: string;
  name: string;
  members: any[];
}

const defaultFilters: TaskFiltersState = {
  search: "",
  status: "All",
  priority: "All",
  project: "All",
  sort: "newest",
  view: "board",
};

function idOf(value: any): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  // MongoDB documents normally use _id; tolerate common API aliases too.
  const id =
    value?._id ||
    value?.id ||
    value?.taskId ||
    value?.projectId ||
    value?.$oid ||
    "";

  return id == null ? "" : String(id);
}

function displayName(value: any, fallback = ""): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (value && typeof value === "object") {
    return value.name || value.fullName || value.email || fallback;
  }
  return fallback;
}

function normalizeStatus(status: any): string {
  const value = String(status || "").toLowerCase().replace(/[\s_-]/g, "");
  switch (value) {
    case "todo":
    case "pending":
      return "To Do";
    case "inprogress":
    case "progress":
      return "In Progress";
    case "review":
    case "inreview":
      return "Review";
    case "completed":
    case "complete":
    case "done":
      return "Completed";
    default:
      return status ? String(status) : "To Do";
  }
}

function backendStatus(status: string): string {
  switch (status.toLowerCase().replace(/[\s_-]/g, "")) {
    case "todo":
    case "pending":
      return "todo";
    case "inprogress":
    case "progress":
      return "inProgress";
    case "review":
    case "inreview":
      return "review";
    case "completed":
    case "complete":
    case "done":
      return "completed";
    default:
      return status;
  }
}

function normalizePriority(priority: any): string {
  if (!priority) return "Medium";

  const value = String(priority).toLowerCase();

  // The backend stores "urgent"; the UI labels that level "Critical".
  if (value === "urgent" || value === "critical") return "Critical";

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function backendPriority(priority: string): string {
  switch (String(priority || "").toLowerCase()) {
    case "critical":
    case "urgent":
      return "urgent";
    case "high":
      return "high";
    case "medium":
      return "medium";
    case "low":
      return "low";
    default:
      return "medium";
  }
}

function dateString(value: any): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().slice(0, 10);
}

function normalizeTask(
  response: any,
  projectLookup: Map<string, string>,
  fallbackProjectName = ""
): Task {
  // The backend returns individual task mutations as { message, task }.
  // Unwrap that envelope before reading MongoDB fields such as _id/title/status.
  const raw =
    response?.task && typeof response.task === "object"
      ? response.task
      : response?.data?.task && typeof response.data.task === "object"
        ? response.data.task
        : response;

  const projectValue = raw?.project;
  const projectId =
    typeof projectValue === "object" ? idOf(projectValue) : String(projectValue || "");
  // When the API returns a project ID string, resolve it to the project
  // name before falling back to displaying the raw ID.
  const projectName =
    (projectId ? projectLookup.get(projectId) : "") ||
    (typeof projectValue === "object" ? displayName(projectValue) : "") ||
    fallbackProjectName ||
    displayName(projectValue) ||
    "Unassigned project";

  const assigned = Array.isArray(raw?.assignedTo)
    ? raw.assignedTo
    : raw?.assignedTo
      ? [raw.assignedTo]
      : raw?.assignee
        ? [raw.assignee]
        : [];

  const assigneeNames = assigned
    .map((person: any) => displayName(person))
    .filter(Boolean);

  const commentsValue = raw?.comments;
  const commentsCount = Array.isArray(commentsValue)
    ? commentsValue.length
    : Number(commentsValue || 0);

  const taskId = idOf(raw);

  return {
    ...raw,
    id: taskId,
    _id: raw?._id || taskId,
    title: String(raw?.title || "Untitled task"),
    description: String(raw?.description || ""),
    project: projectName,
    projectId,
    assignee: assigneeNames.join(", ") || "Unassigned",
    assignedTo: assigned,
    dueDate: dateString(raw?.deadline || raw?.dueDate),
    deadline: dateString(raw?.deadline || raw?.dueDate),
    priority: normalizePriority(raw?.priority),
    status: normalizeStatus(raw?.status),
    createdAt: dateString(raw?.createdAt || raw?.created_at),
    comments: commentsCount,
    attachments: Array.isArray(raw?.attachments)
      ? raw.attachments.length
      : Number(raw?.attachments || 0),
  } as Task;
}

function Tasks({ onNavigate }: TasksProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [filters, setFilters] =
    useState<TaskFiltersState>(defaultFilters);

  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const projectLookup = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects]
  );

  const projectNames = useMemo(
    () => projects.map((project) => project.name),
    [projects]
  );

  const teamMembers = useMemo(() => {
    const unique = new Map<string, string>();

    projects.forEach((project) => {
      project.members.forEach((member) => {
        const name = displayName(member);
        const key = idOf(member) || name;
        if (name && key) unique.set(key, name);
      });
    });

    return Array.from(unique.values());
  }, [projects]);

  // Load projects first, then load tasks using the backend's project-scoped route.
  useEffect(() => {
    let cancelled = false;

    const loadTasks = async () => {
      try {
        setLoading(true);
        setError("");

        const projectResponse = await projectAPI.getAll();
        const projectList = Array.isArray(projectResponse)
          ? projectResponse
          : Array.isArray((projectResponse as any)?.projects)
            ? (projectResponse as any).projects
            : Array.isArray((projectResponse as any)?.data?.projects)
              ? (projectResponse as any).data.projects
              : [];

        const mappedProjects: ProjectOption[] = projectList.map(
          (project: any): ProjectOption => ({
            id: idOf(project),
            name: String(project?.title || project?.name || "Untitled project"),
            members: Array.isArray(project?.members) ? project.members : [],
          })
        );

        const projectOptions: ProjectOption[] = mappedProjects.filter(
          (project: ProjectOption) => Boolean(project.id)
        );

        const taskResponses = await Promise.all(
          projectOptions.map(async (project) => {
            try {
              const result = await taskAPI.getAll(project.id);
              const taskList = Array.isArray(result)
                ? result
                : Array.isArray((result as any)?.tasks)
                  ? (result as any).tasks
                  : Array.isArray((result as any)?.data?.tasks)
                    ? (result as any).data.tasks
                    : [];

              return taskList.map((task: any) =>
                normalizeTask(
                  task,
                  new Map(projectOptions.map((p) => [p.id, p.name])),
                  project.name
                )
              );
            } catch (requestError) {
              // A project with no tasks should not prevent other projects loading.
              console.warn(`Unable to load tasks for ${project.name}:`, requestError);
              return [];
            }
          })
        );

        if (!cancelled) {
          setProjects(projectOptions);
          setTasks(taskResponses.flat());
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load projects and tasks."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTasks();

    return () => {
      cancelled = true;
    };
  }, []);

  // TASK STATISTICS
  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const overdueTasks = tasks.filter(
    (task) =>
      task.status !== "Completed" &&
      task.dueDate &&
      new Date(`${task.dueDate}T23:59:59`) < new Date()
  ).length;

  // SEARCH, FILTER AND SORT
  const filteredTasks = useMemo(() => {
    let result = [...tasks];
    const search = filters.search.toLowerCase().trim();

    if (search) {
      result = result.filter(
        (task) =>
          task.title.toLowerCase().includes(search) ||
          task.description.toLowerCase().includes(search) ||
          task.assignee.toLowerCase().includes(search) ||
          task.project.toLowerCase().includes(search)
      );
    }

    if (filters.status !== "All") {
      result = result.filter((task) => task.status === filters.status);
    }

    if (filters.priority !== "All") {
      result = result.filter((task) => task.priority === filters.priority);
    }

    if (filters.project !== "All") {
      result = result.filter((task) => task.project === filters.project);
    }

    switch (filters.sort) {
      case "oldest":
        result.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
        );
        break;

      case "deadline":
        result.sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        });
        break;

      case "priority": {
        const priorityOrder: Record<string, number> = {
          Critical: 4,
          High: 3,
          Medium: 2,
          Low: 1,
        };
        result.sort(
          (a, b) =>
            (priorityOrder[b.priority] || 0) -
            (priorityOrder[a.priority] || 0)
        );
        break;
      }

      case "name":
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;

      case "newest":
      default:
        result.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        );
        break;
    }

    return result;
  }, [tasks, filters]);

  const resolveProject = (projectValue: any): ProjectOption | undefined => {
    const value = displayName(projectValue);
    const rawId = idOf(projectValue);

    return (
      projects.find((project) => project.id === rawId) ||
      projects.find((project) => project.name === value)
    );
  };

  // CREATE OR EDIT TASK
  const handleSaveTask = async (taskData: TaskFormData) => {
    try {
      setError("");

      if (editingTask) {
        const selectedProject =
          resolveProject((taskData as any).project) ||
          resolveProject((editingTask as any).projectId);

        // Prefer the normalized id, but fall back to MongoDB's original _id.
        const taskId = idOf(editingTask);

        if (!taskId || taskId === "undefined" || taskId === "null") {
          throw new Error(
            "This task is missing its database ID. Refresh My Tasks and try again."
          );
        }

        // Send only fields understood by the backend update controller.
        // In particular, do not send display-only fields such as project,
        // assignee, comments, attachments, or the entire frontend Task object.
        const updatePayload: TaskData = {
          title: String(taskData.title || editingTask.title).trim(),
          description: String(taskData.description ?? editingTask.description ?? ""),
          priority: backendPriority(
            String(taskData.priority || editingTask.priority)
          ),
          status: backendStatus(
            String(taskData.status || editingTask.status)
          ),
          deadline:
            taskData.dueDate ||
            (taskData as any).deadline ||
            editingTask.dueDate ||
            "",
        };

        const updatedResponse = await taskAPI.update(taskId, updatePayload);

        const updatedTask = normalizeTask(
          updatedResponse,
          projectLookup,
          selectedProject?.name || editingTask.project
        );

        setTasks((previous) =>
          previous.map((task) =>
            idOf(task) === taskId ? updatedTask : task
          )
        );

        if (selectedTask && idOf(selectedTask) === taskId) {
          setSelectedTask(updatedTask);
        }

        setEditingTask(null);
        setShowModal(false);
        return;
      }

      const selectedProject = resolveProject((taskData as any).project);

      if (!selectedProject) {
        throw new Error("Select a valid research project before creating a task.");
      }

      const createPayload: TaskData = {
        title: String((taskData as any).title || "").trim(),
        description: String((taskData as any).description || ""),
        priority: backendPriority(String((taskData as any).priority || "Medium")),
        status: backendStatus(String((taskData as any).status || "To Do")),
        deadline: (taskData as any).dueDate || (taskData as any).deadline || undefined,
      } as TaskData;

      const createdResponse = await taskAPI.create(
        createPayload,
        selectedProject.id
      );

      const newTask = normalizeTask(
        createdResponse,
        projectLookup,
        selectedProject.name
      );

      setTasks((previous) => [newTask, ...previous]);
      setFilters((previous) => ({
        ...previous,
        search: "",
        status: "All",
        priority: "All",
        project: "All",
        sort: "newest",
      }));
      setShowModal(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save task.";
      setError(message);
      window.alert(message);
    }
  };

  // UPDATE TASK STATUS
  const handleStatusChange = async (task: Task, status: string) => {
    try {
      setError("");

      const taskId = idOf(task);

      if (!taskId || taskId === "undefined" || taskId === "null") {
        throw new Error(
          "This task is missing its database ID. Refresh My Tasks and try again."
        );
      }

      const updatedResponse = await taskAPI.updateStatus(
        taskId,
        backendStatus(status)
      );

      const updatedTask = normalizeTask(
        updatedResponse,
        projectLookup,
        task.project
      );

      setTasks((previous) =>
        previous.map((item) =>
          idOf(item) === taskId ? updatedTask : item
        )
      );

      if (selectedTask && idOf(selectedTask) === taskId) {
        setSelectedTask(updatedTask);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to update task status.";
      setError(message);
      window.alert(message);
    }
  };

  // EDIT TASK
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowModal(true);
  };

  // DELETE TASK
  const handleDeleteTask = async (task: Task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      const taskId = idOf(task);
      if (!taskId) {
        throw new Error("This task is missing its database ID. Refresh My Tasks and try again.");
      }
      await taskAPI.delete(taskId);

      setTasks((previous) =>
        previous.filter((item) => item.id !== task.id)
      );

      if (selectedTask?.id === task.id) {
        setSelectedTask(null);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to delete task.";
      setError(message);
      window.alert(message);
    }
  };

  const handleCreateClick = () => {
    setEditingTask(null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingTask(null);
  };

  // LOADING STATE
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500" />
          <p className="text-sm text-gray-400">Loading your tasks...</p>
        </div>
      </div>
    );
  }

  // ERROR STATE
  if (error && tasks.length === 0 && projects.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-8 text-center">
        <p className="text-sm text-rose-300">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {selectedTask ? (
        <TaskDetails
          task={selectedTask}
          onBack={() => setSelectedTask(null)}
          onEdit={handleEditTask}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <>
          <TaskHeader
            totalTasks={tasks.length}
            completedTasks={completedTasks}
            pendingTasks={pendingTasks}
            overdueTasks={overdueTasks}
            onCreateTask={handleCreateClick}
            onAskAI={() => onNavigate("AI Assistant")}
          />

          <TaskFilters
            filters={filters}
            onFiltersChange={setFilters}
            projects={projectNames}
          />

          {filters.view === "board" ? (
            <TaskBoard
              tasks={filteredTasks}
              onView={setSelectedTask}
              onEdit={handleEditTask}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange}
              onCreateTask={handleCreateClick}
            />
          ) : (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    All Tasks
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    View and manage your research activities.
                  </p>
                </div>

                <span className="text-xs text-gray-500">
                  {filteredTasks.length} tasks
                </span>
              </div>

              {filteredTasks.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredTasks.map((task, index) => (
                    <TaskCard
                      key={task.id || (task as any)._id || `task-${index}`}
                      task={task}
                      index={index}
                      onView={setSelectedTask}
                      onEdit={handleEditTask}
                      onDelete={handleDeleteTask}
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 bg-[#151621] p-12 text-center">
                  <p className="text-sm text-gray-400">
                    {tasks.length === 0
                      ? "No tasks have been created for your projects yet."
                      : "No tasks match your filters."}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((previous) => ({
                        ...previous,
                        search: "",
                        status: "All",
                        priority: "All",
                        project: "All",
                      }))
                    }
                    className="mt-3 text-xs text-violet-400 hover:text-violet-300"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {showModal && (
        <CreateTaskModal
          onClose={handleCloseModal}
          onCreate={handleSaveTask}
          projects={projectNames}
          members={teamMembers}
          initialTask={editingTask}
        />
      )}
    </div>
  );
}

export default Tasks;
