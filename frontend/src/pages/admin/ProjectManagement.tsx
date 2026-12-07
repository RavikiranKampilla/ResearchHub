import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  FolderKanban,
  CalendarDays,
  Users,
  Trash2,
  Eye,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminAPI,
  projectAPI,
  type AdminProject,
} from "../../services/api";

const STATUS_LABELS: Record<string, string> = {
  planning: "Planning",
  active: "Active",
  completed: "Completed",
  onHold: "On hold",
};

const STATUS_OPTIONS = ["planning", "active", "completed", "onHold"];

const statusClass = (status?: string) => {
  switch (status) {
    case "active":
      return "bg-emerald-500/10 text-emerald-300";
    case "completed":
      return "bg-sky-500/10 text-sky-300";
    case "onHold":
      return "bg-amber-500/10 text-amber-300";
    default:
      return "bg-violet-500/10 text-violet-300";
  }
};

const idOf = (value: any): string =>
  String(value?._id ?? value?.id ?? value ?? "");

const ownerName = (owner: AdminProject["owner"]) =>
  owner && typeof owner === "object" ? owner.name || owner.email || "Unknown owner" : "Unknown owner";

const ownerEmail = (owner: AdminProject["owner"]) =>
  owner && typeof owner === "object" ? owner.email || "" : "";

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : "—";

export default function ProjectManagement() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<AdminProject | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getProjects({
        page,
        limit: 20,
        search,
        status: statusFilter,
      });
      setProjects(response.projects || []);
      setTotal(response.pagination?.total || 0);
      setPages(Math.max(1, response.pagination?.pages || 1));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const handleStatusChange = async (project: AdminProject, status: string) => {
    const projectId = idOf(project);
    if (!projectId || status === project.status) return;

    setUpdatingId(projectId);
    try {
      await projectAPI.update(projectId, { status });
      toast.success("Project status updated.");
      await loadProjects();
      if (selectedProject && idOf(selectedProject) === projectId) {
        setSelectedProject({ ...selectedProject, status });
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update project status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleVisibilityChange = async (
    project: AdminProject,
    visibility: "private" | "public"
  ) => {
    const projectId = idOf(project);
    if (!projectId || visibility === project.visibility) return;

    setUpdatingId(projectId);
    try {
      await projectAPI.update(projectId, { visibility });
      toast.success("Project visibility updated.");
      await loadProjects();
      if (selectedProject && idOf(selectedProject) === projectId) {
        setSelectedProject({ ...selectedProject, visibility });
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update visibility."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (project: AdminProject) => {
    const projectId = idOf(project);
    const confirmed = window.confirm(
      `Permanently delete "${project.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setUpdatingId(projectId);
    try {
      await adminAPI.deleteProject(projectId);
      toast.success("Project deleted.");
      if (selectedProject && idOf(selectedProject) === projectId) {
        setSelectedProject(null);
      }
      if (projects.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadProjects();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete project."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const submitSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="min-h-full bg-[#09090f] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-violet-300">
              ADMIN CONSOLE
            </p>
            <h1 className="text-2xl font-bold md:text-3xl">
              Project Management
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Monitor all research projects, update project status and manage platform visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadProjects()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-gray-200 hover:bg-white/[0.08] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#12131d] p-4">
            <div className="flex items-center justify-between text-sm text-gray-400">
              Total research projects
              <FolderKanban size={18} className="text-violet-300" />
            </div>
            <p className="mt-2 text-3xl font-semibold">{total}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#12131d] p-4">
            <div className="flex items-center justify-between text-sm text-gray-400">
              Projects on this page
              <Users size={18} className="text-cyan-300" />
            </div>
            <p className="mt-2 text-3xl font-semibold">{projects.length}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#12131d] p-4 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") submitSearch();
              }}
              placeholder="Search project title"
              aria-label="Search project title"
              className="w-full rounded-xl border border-white/10 bg-[#0b0c14] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500/60"
            />
          </div>
          <button
            type="button"
            onClick={submitSearch}
            className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
          >
            Search
          </button>
          <select
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            aria-label="Filter projects by status"
            className="rounded-xl border border-white/10 bg-[#0b0c14] px-4 py-3 text-sm text-gray-100 outline-none focus:border-violet-500/60"
            style={{ colorScheme: "dark" }}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12131d]">
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-400">
              Loading research projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-400">
              No projects found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="bg-white/[0.035] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Project</th>
                    <th className="px-5 py-4 font-semibold">Owner</th>
                    <th className="px-5 py-4 font-semibold">Members</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Visibility</th>
                    <th className="px-5 py-4 font-semibold">Deadline</th>
                    <th className="px-5 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {projects.map((project) => {
                    const projectId = idOf(project);
                    const isUpdating = updatingId === projectId;
                    return (
                      <tr key={projectId} className="hover:bg-white/[0.025]">
                        <td className="max-w-[280px] px-5 py-4">
                          <p className="truncate font-medium text-gray-100">
                            {project.title || "Untitled project"}
                          </p>
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {project.researchDomain || "Research domain not set"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-gray-200">{ownerName(project.owner)}</p>
                          <p className="mt-1 text-xs text-gray-500">{ownerEmail(project.owner)}</p>
                        </td>
                        <td className="px-5 py-4 text-gray-300">
                          {(project.members || []).length}
                        </td>
                        <td className="px-5 py-4">
                          <select
                            value={project.status || "planning"}
                            disabled={isUpdating}
                            onChange={(event) =>
                              void handleStatusChange(project, event.target.value)
                            }
                            aria-label={`Change status for ${project.title}`}
                            className={`rounded-lg border border-white/10 bg-[#0b0c14] px-2.5 py-2 text-xs outline-none focus:border-violet-500/60 disabled:opacity-50 ${statusClass(project.status)}`}
                            style={{ colorScheme: "dark" }}
                          >
                            {STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            value={project.visibility || "private"}
                            disabled={isUpdating}
                            onChange={(event) =>
                              void handleVisibilityChange(
                                project,
                                event.target.value as "private" | "public"
                              )
                            }
                            aria-label={`Change visibility for ${project.title}`}
                            className="rounded-lg border border-white/10 bg-[#0b0c14] px-2.5 py-2 text-xs text-gray-100 outline-none focus:border-violet-500/60 disabled:opacity-50"
                            style={{ colorScheme: "dark" }}
                          >
                            <option value="private">Private</option>
                            <option value="public">Public</option>
                          </select>
                        </td>
                        <td className="px-5 py-4 text-xs text-gray-400">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={13} />
                            {formatDate(project.deadline)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedProject(project)}
                              title="View project details"
                              aria-label={`View ${project.title}`}
                              className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/[0.06] hover:text-white"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handleDelete(project)}
                              title="Delete project"
                              aria-label={`Delete ${project.title}`}
                              className="rounded-lg border border-red-500/20 p-2 text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-4 text-xs text-gray-400">
            <span>
              {total} total projects · Page {page} of {pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-white/10 px-3 py-2 hover:bg-white/[0.05] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-white/10 px-3 py-2 hover:bg-white/[0.05] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedProject(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-project-detail-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151521] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-violet-300">
                  PROJECT DETAILS
                </p>
                <h2 id="admin-project-detail-title" className="mt-2 text-xl font-bold">
                  {selectedProject.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="rounded-lg p-2 text-gray-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-white/[0.04] p-4">
                <p className="text-xs text-gray-500">Research domain</p>
                <p className="mt-1 text-sm text-gray-200">
                  {selectedProject.researchDomain || "—"}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-4">
                <p className="text-xs text-gray-500">Owner</p>
                <p className="mt-1 text-sm text-gray-200">
                  {ownerName(selectedProject.owner)}
                </p>
                <p className="text-xs text-gray-500">
                  {ownerEmail(selectedProject.owner)}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-4">
                <p className="text-xs text-gray-500">Status / Visibility</p>
                <p className="mt-1 text-sm text-gray-200">
                  {STATUS_LABELS[selectedProject.status || "planning"] || selectedProject.status || "Planning"}
                  {" · "}
                  {selectedProject.visibility || "private"}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-4">
                <p className="text-xs text-gray-500">Timeline</p>
                <p className="mt-1 text-sm text-gray-200">
                  {formatDate(selectedProject.startDate)} – {formatDate(selectedProject.deadline)}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-200">Description</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-400">
                  {selectedProject.description || "No description provided."}
                </p>
              </div>
              {selectedProject.problemStatement && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-200">Problem statement</h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-400">
                    {selectedProject.problemStatement}
                  </p>
                </div>
              )}
              {!!selectedProject.objectives?.length && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-200">Objectives</h3>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-gray-400">
                    {selectedProject.objectives.map((objective, index) => (
                      <li key={`${index}-${objective}`}>{objective}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!!selectedProject.topics?.length && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-200">Topics</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedProject.topics.map((topic, index) => (
                      <span key={`${index}-${topic}`} className="rounded-full bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h3 className="text-sm font-semibold text-gray-200">
                  Members ({(selectedProject.members || []).length})
                </h3>
                <div className="mt-2 space-y-2">
                  {(selectedProject.members || []).length === 0 ? (
                    <p className="text-sm text-gray-500">No members added.</p>
                  ) : (
                    selectedProject.members?.map((member, index) => {
                      const person = member.user && typeof member.user === "object" ? member.user : null;
                      return (
                        <div key={`${idOf(person)}-${index}`} className="flex items-center justify-between rounded-lg bg-white/[0.035] px-3 py-2">
                          <div>
                            <p className="text-sm text-gray-200">{person?.name || "Project member"}</p>
                            <p className="text-xs text-gray-500">{person?.email || ""}</p>
                          </div>
                          <span className="text-xs capitalize text-violet-300">
                            {(member.role || person?.role || "researcher").replace(/([A-Z])/g, " $1")}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
