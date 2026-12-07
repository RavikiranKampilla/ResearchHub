import { useEffect, useMemo, useState } from "react";
import WelcomeSection from "../components/dashboard/WelcomeSection.tsx";
import StatsGrid from "../components/dashboard/StatsGrid.tsx";
import ProjectOverview from "../components/dashboard/ProjectOverview.tsx";
import ProductivityChart from "../components/dashboard/ProductivityChart.tsx";
import UpcomingDeadlines from "../components/dashboard/UpcomingDeadlines.tsx";
import RecentActivity from "../components/dashboard/RecentActivity.tsx";
import type { UserRole } from "../context/AuthContext.tsx";
import {
  projectAPI, taskAPI, documentAPI, datasetAPI, referenceAPI, activityAPI,
} from "../services/api";

interface DashboardProps { onNavigate: (page: string) => void; role: UserRole; }

const list = (value: any, key: string) =>
  Array.isArray(value) ? value : Array.isArray(value?.[key]) ? value[key] : [];

const idOf = (value: any) => String(value?._id ?? value?.id ?? value ?? "");
const dateOf = (value: any) => value ? new Date(value) : null;

export default function Dashboard({ onNavigate, role }: DashboardProps) {
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [datasets, setDatasets] = useState<any[]>([]);
  const [references, setReferences] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const projectResult = await projectAPI.getAll();
        const projectList = list(projectResult, "projects");
        if (!active) return;
        setProjects(projectList);

        // Load each dashboard section independently and in parallel.
        // A slow activity/resource endpoint no longer blocks task counts or the chart.
        const projectIds = projectList.map((project: any) => idOf(project)).filter(Boolean);

        const taskPromise = Promise.all(projectIds.map(async (projectId: string) => {
          try { return await taskAPI.getAll(projectId); } catch { return []; }
        })).then((results) => {
          if (active) setTasks(results.flatMap((result) => list(result, "tasks")));
        });

        const documentsPromise = Promise.all(projectIds.map(async (projectId: string) => {
          try { return await documentAPI.getAll(projectId); } catch { return []; }
        })).then((results) => {
          if (active) setDocuments(results.flatMap((result) => list(result, "documents")));
        });

        const datasetsPromise = Promise.all(projectIds.map(async (projectId: string) => {
          try { return await datasetAPI.getAll(projectId); } catch { return []; }
        })).then((results) => {
          if (active) setDatasets(results.flatMap((result) => list(result, "datasets")));
        });

        const referencesPromise = Promise.all(projectIds.map(async (projectId: string) => {
          try { return await referenceAPI.getAll(projectId); } catch { return []; }
        })).then((results) => {
          if (active) setReferences(results.flatMap((result) => list(result, "references")));
        });

        const activityPromise = activityAPI.getRecent({ page: 1, limit: 8 })
          .then((result) => { if (active) setActivities(list(result, "activities")); })
          .catch(() => { if (active) setActivities([]); });

        // Release the dashboard loading state as soon as requests are started.
        // Each section's state is updated independently when its API call returns.
        if (active) setLoading(false);
        void Promise.all([
          taskPromise, documentsPromise, datasetsPromise, referencesPromise, activityPromise,
        ]);
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : "Dashboard data could not be loaded.");
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const now = new Date();
  const pendingTasks = tasks.filter((t) => !["completed", "complete", "done"].includes(String(t.status).toLowerCase()));
  const activeProjects = projects.filter((p) => !["completed", "onhold"].includes(String(p.status || "").toLowerCase()));
  const collaboratorIds = new Set<string>();
  projects.forEach((p) => (Array.isArray(p.members) ? p.members : []).forEach((m: any) => {
    const user = m?.user && typeof m.user === "object" ? m.user : m;
    const id = idOf(user);
    if (id) collaboratorIds.add(id);
  }));
  const productivity = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i)); d.setHours(0,0,0,0);
      return { day: d.toLocaleDateString("en-US", { weekday: "short" }), date: d.toDateString(), completed: 0, pending: 0 };
    });
    tasks.forEach((task) => {
      const completed = ["completed", "complete", "done"].includes(String(task.status).toLowerCase());
      const stamp = completed ? (task.completedAt || task.updatedAt) : (task.createdAt || task.updatedAt);
      const d = dateOf(stamp);
      if (!d) return;
      const bucket = days.find((x) => x.date === new Date(d).toDateString());
      if (bucket) bucket[completed ? "completed" : "pending"] += 1;
    });
    return days.map(({ day, completed, pending }) => ({ day, completed, pending }));
  }, [tasks]);

  const deadlines = useMemo(() => tasks
    .filter((t) => t.deadline || t.dueDate)
    .filter((t) => !["completed", "complete", "done"].includes(String(t.status).toLowerCase()))
    .map((t) => {
      const due = new Date(t.deadline || t.dueDate);
      const diff = Math.ceil((new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
      const project = projects.find((p) => idOf(p) === idOf(t.project));
      return { ...t, due, diff, projectTitle: project?.title || project?.name || (typeof t.project === "object" ? t.project.title : "") || "Research project" };
    })
    .filter((t) => !Number.isNaN(t.due.getTime()) && t.diff >= -365)
    .sort((a, b) => a.due.getTime() - b.due.getTime())
    .slice(0, 5), [tasks, projects]);

  const recentItems = activities.map((a) => ({
    ...a,
    id: idOf(a),
    actorName: a.actor?.name || a.user?.name || a.actorName || "Workspace member",
    actionText: a.actionText || a.description || a.action || "updated the workspace",
    targetText: a.target || a.targetName || a.details?.title || a.details?.name || "",
    projectText: a.projectTitle || a.project?.title || "",
    createdAt: a.createdAt || a.timestamp,
  }));

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-5 md:p-8 xl:p-9">
      <WelcomeSection role={role} onCreateProject={() => onNavigate("My Projects")} onAskAI={() => onNavigate("AI Assistant")} />
      {loadError && <div className="mb-5 rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-300">{loadError}</div>}
      <StatsGrid
        loading={loading}
        stats={[
          { title: "Active Projects", value: activeProjects.length, description: "Projects currently in progress", page: "My Projects" },
          { title: "Pending Tasks", value: pendingTasks.length, description: "Tasks not yet completed", page: "My Tasks" },
          { title: "Research Papers", value: documents.length, description: "Documents uploaded to your projects", page: "Documents" },
          { title: "Collaborators", value: collaboratorIds.size, description: "Unique members across your projects", page: "Teams" },
        ]}
        onNavigate={onNavigate}
      />
      <div className="grid grid-cols-1 2xl:grid-cols-5 gap-6">
        <div className="2xl:col-span-3 min-w-0">
          <ProjectOverview onViewAll={() => onNavigate("My Projects")} onCreateProject={() => onNavigate("My Projects")} />
        </div>
        <div className="2xl:col-span-2 min-w-0">
          <ProductivityChart data={productivity} loading={loading} />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
        <UpcomingDeadlines deadlines={deadlines} loading={loading} onViewCalendar={() => onNavigate("Calendar")} onOpenTask={() => onNavigate("My Tasks")} />
        <RecentActivity activities={recentItems} loading={loading} onViewAll={() => onNavigate("Activity")} />
      </div>
      <div className="mt-8 flex flex-wrap gap-4 text-xs text-gray-500">
        <span>{datasets.length} datasets</span><span>{references.length} references</span>
        <span>Dashboard metrics are calculated from saved workspace records.</span>
      </div>
      <footer className="mt-8 border-t border-white/[0.05] pt-5 flex flex-col sm:flex-row justify-between gap-3 text-[11px] text-gray-600">
        <p>© 2026 ResearchHub. All rights reserved.</p><p>Built for researchers, powered by collaboration.</p>
      </footer>
    </div>
  );
}
