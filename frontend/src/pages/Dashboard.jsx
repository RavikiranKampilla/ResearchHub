import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  FileText,
  FolderKanban,
  ListTodo,
  Users,
  UserCog,
} from "lucide-react";
import WelcomeSection from "../components/dashboard/WelcomeSection";
import StatsGrid from "../components/dashboard/StatsGrid";
import ProjectOverview from "../components/dashboard/ProjectOverview";
import { useAuth } from "../context/AuthContext.jsx";
import {
  adminAPI,
  datasetAPI,
  documentAPI,
  projectAPI,
  taskAPI,
} from "../services/api.js";

const list = (value, key) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.[key])) return value[key];
  if (Array.isArray(value?.data?.[key])) return value.data[key];
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const idOf = (value) => String(value?._id ?? value?.id ?? value ?? "");
const isComplete = (task) =>
  ["completed", "complete", "done"].includes(String(task.status).toLowerCase());

async function loadProjectResources(api, key, projectIds) {
  const results = await Promise.allSettled(
    projectIds.map((projectId) => api.getAll(projectId))
  );

  return {
    items: results.flatMap((result) =>
      result.status === "fulfilled" ? list(result.value, key) : []
    ),
    failed: results.some((result) => result.status === "rejected"),
  };
}

const quickAccessByRole = {
  Researcher: {
    actions: [
      { label: "Projects", description: "Manage research projects", page: "My Projects", icon: FolderKanban },
      { label: "Tasks", description: "Review your assigned work", page: "My Tasks", icon: ListTodo },
      { label: "Documents", description: "Open shared research files", page: "Documents", icon: FileText },
      { label: "References", description: "Manage citations and sources", page: "References", icon: BookOpen },
    ],
  },
  "Team Leader": {
    actions: [
      { label: "Projects", description: "Keep research moving forward", page: "My Projects", icon: FolderKanban },
      { label: "Teams", description: "Coordinate your collaborators", page: "Teams", icon: Users },
      { label: "Tasks", description: "Assign and track team work", page: "My Tasks", icon: ListTodo },
      { label: "Analytics", description: "Review project progress", page: "Analytics", icon: BarChart3 },
    ],
  },
  Professor: {
    actions: [
      { label: "Projects", description: "Browse supervised research", page: "My Projects", icon: FolderKanban },
      { label: "Teams", description: "Support research collaborators", page: "Teams", icon: Users },
      { label: "Analytics", description: "Review research progress", page: "Analytics", icon: BarChart3 },
      { label: "Calendar", description: "Track milestones and deadlines", page: "Calendar", icon: CalendarDays },
    ],
  },
  Admin: {
    actions: [
      { label: "Users", description: "Manage platform accounts", page: "User Management", icon: UserCog },
      { label: "Projects", description: "Review platform research", page: "Project Management", icon: FolderKanban },
      { label: "Documents", description: "Manage shared research files", page: "Document Management", icon: FileText },
      { label: "Teams", description: "Manage research teams", page: "Team Management", icon: Users },
    ],
  },
};

export default function Dashboard({ onNavigate, onCreateProject, role: assignedRole }) {
  const { user } = useAuth();
  const rawRole = assignedRole || user?.role;
  const role = ({
    researcher: "Researcher",
    teamLeader: "Team Leader",
    professor: "Professor",
    admin: "Admin",
  })[rawRole] || rawRole;
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [failedSections, setFailedSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setLoadError("");
      setFailedSections([]);

      try {
        const projectResult = await projectAPI.getAll();
        const projectList = list(projectResult, "projects");
        if (!active) return;

        setProjects(projectList);
        const projectIds = projectList.map(idOf).filter(Boolean);
        const results = await Promise.allSettled([
          loadProjectResources(taskAPI, "tasks", projectIds),
          loadProjectResources(documentAPI, "documents", projectIds),
          loadProjectResources(datasetAPI, "datasets", projectIds),
          role === "Admin" ? adminAPI.getDashboard() : Promise.resolve(null),
        ]);

        if (!active) return;
        const [taskResponse, documentResponse, datasetResponse, adminResponse] = results;
        const taskResult = taskResponse.status === "fulfilled" ? taskResponse.value : { items: [], failed: true };
        const documentResult = documentResponse.status === "fulfilled" ? documentResponse.value : { items: [], failed: true };
        const datasetResult = datasetResponse.status === "fulfilled" ? datasetResponse.value : { items: [], failed: true };
        const adminResult = adminResponse.status === "fulfilled" ? adminResponse.value : null;
        setTasks(taskResult.items);
        setDocuments(documentResult.items);
        setDatasets(datasetResult.items);
        setAdminOverview(adminResult?.overview || null);

        const failedSections = [
          taskResult.failed && "tasks",
          documentResult.failed && "documents",
          datasetResult.failed && "datasets",
          role === "Admin" && adminResponse.status === "rejected" && "admin overview",
        ].filter(Boolean);
        setFailedSections(failedSections);
        if (failedSections.length) {
          setLoadError(`Some ${failedSections.join(", ")} could not be loaded.`);
        }
      } catch (error) {
        if (active) {
          setFailedSections(["projects", "tasks", "documents", "datasets", "admin overview"]);
          setLoadError(
            error instanceof Error
              ? error.message
              : "Dashboard data could not be loaded."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [role]);

  const userId = idOf(user);
  const assignedTasks = useMemo(
    () =>
      role === "Researcher"
        ? tasks.filter((task) =>
            (Array.isArray(task.assignedTo) ? task.assignedTo : []).some(
              (assignee) => idOf(assignee?.user || assignee) === userId
            )
          )
        : tasks,
    [role, tasks, userId]
  );
  const pendingTasks = assignedTasks.filter((task) => !isComplete(task));
  const activeProjects = projects.filter(
    (project) => !["completed", "onhold"].includes(String(project.status || "").toLowerCase())
  );
  const completedProjects = projects.filter(
    (project) => String(project.status || "").toLowerCase() === "completed"
  );
  const collaboratorIds = new Set();
  projects.forEach((project) => {
    const members = Array.isArray(project.members) ? project.members : [];
    members.forEach((member) => {
      const id = idOf(member?.user || member);
      if (id) collaboratorIds.add(id);
    });
  });
  const milestoneCount = projects.reduce((total, project) => {
    const milestones = Array.isArray(project.milestones) ? project.milestones : [];
    return total + milestones.filter((milestone) => milestone.status !== "completed").length;
  }, 0);

  const statsByRole = {
    Researcher: [
      { title: "Total projects", value: failedSections.includes("projects") ? null : projects.length, description: "Your research projects", page: "My Projects" },
      { title: "Active projects", value: failedSections.includes("projects") ? null : activeProjects.length, description: "Currently in progress", page: "My Projects" },
      { title: "Completed projects", value: failedSections.includes("projects") ? null : completedProjects.length, description: "Successfully completed", page: "My Projects" },
      { title: "Account role", value: role, description: "Your workspace access", page: "My Profile" },
    ],
    "Team Leader": [
      { title: "Active Projects", value: failedSections.includes("projects") ? null : activeProjects.length, description: "Projects currently underway", page: "My Projects" },
      { title: "Open Tasks", value: failedSections.includes("tasks") ? null : pendingTasks.length, description: "Work that still needs attention", page: "My Tasks" },
      { title: "Collaborators", value: failedSections.includes("projects") ? null : collaboratorIds.size, description: "Researchers across your projects", page: "Teams" },
      { title: "Datasets", value: failedSections.includes("datasets") ? null : datasets.length, description: "Research datasets shared with your teams", page: "Datasets" },
    ],
    Professor: [
      { title: "Research Projects", value: failedSections.includes("projects") ? null : activeProjects.length, description: "Active projects in your workspace", page: "My Projects" },
      { title: "Researchers", value: failedSections.includes("projects") ? null : collaboratorIds.size, description: "Collaborators across active projects", page: "Teams" },
      { title: "Papers & Documents", value: failedSections.includes("documents") ? null : documents.length, description: "Research content available to review", page: "Documents" },
      { title: "Open Milestones", value: failedSections.includes("projects") ? null : milestoneCount, description: "Project milestones not yet completed", page: "Calendar" },
    ],
    Admin: [
      { title: "Platform Users", value: adminOverview?.totalUsers ?? null, description: "Registered platform accounts", page: "User Management" },
      { title: "Research Projects", value: adminOverview?.totalProjects ?? null, description: "Projects across the platform", page: "Project Management" },
      { title: "Research Documents", value: adminOverview?.totalDocuments ?? null, description: "Shared documents on the platform", page: "Document Management" },
      { title: "Pending Invitations", value: adminOverview?.pendingInvitations ?? null, description: "Invitations awaiting a response", page: "Team Management" },
    ],
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-5 md:p-7 xl:p-8">
      <WelcomeSection
        name={user?.name}
        onCreateProject={onCreateProject}
      />
      {loadError && (
        <div className="mb-5 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-300">
          {loadError}
        </div>
      )}
      <StatsGrid
        loading={loading}
        stats={statsByRole[role] || []}
        onNavigate={onNavigate}
      />
      <div className="mt-2 grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <ProjectOverview
            projects={projects}
            loading={loading}
            onViewAll={() => onNavigate("My Projects")}
            onCreateProject={onCreateProject}
          />
        </div>
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6 xl:col-span-2">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">Quick access</h2>
            <p className="mt-1 text-xs text-slate-500">Manage your research resources</p>
          </div>
          <div className="divide-y divide-slate-100">
            {(quickAccessByRole[role] || quickAccessByRole.Researcher).actions.map(
              ({ label, description, page, icon: Icon }) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => onNavigate(page)}
                  className="group flex w-full items-center gap-3 py-3 text-left transition hover:bg-slate-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-[#6478e8]">
                    <Icon size={17}/>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-800">{label}</span>
                    <span className="mt-1 block truncate text-[11px] text-slate-500">{description}</span>
                  </span>
                  <ArrowUpRight size={15} className="shrink-0 text-slate-400 transition group-hover:text-[#6478e8]"/>
                </button>
              ),
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
