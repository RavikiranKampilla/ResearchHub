import { useCallback, useEffect, useMemo, useState } from "react";
import ProjectHeader from "../components/projects/ProjectHeader";
import ProjectFilters from "../components/projects/ProjectFilters";
import ProjectGrid from "../components/projects/ProjectGrid";
import CreateProjectModal from "../components/projects/CreateProjectModal";
import ProjectDetails from "../components/projects/ProjectDetails";
import InviteMemberModal from "../components/collaboration/InviteMemberModal";
import { projectAPI, teamAPI, } from "../services/api.js";
const defaultFilters = {
    search: "",
    status: "All",
    category: "All",
    sort: "newest",
    view: "grid",
};
function toProjectData(project) {
    return {
        title: project.name,
        name: project.name,
        description: project.description,
        researchDomain: project.category,
        category: project.category,
        progress: project.progress,
        status: project.status,
        startDate: project.startDate,
        deadline: project.deadline,
        members: project.members,
        tasksCompleted: project.tasksCompleted,
        totalTasks: project.totalTasks,
    };
}
function Projects({ onNavigate, openCreateProject = false, onCreateProjectHandled }) {
    const [projects, setProjects] = useState([]);
    const [filters, setFilters] = useState(defaultFilters);
    const [showModal, setShowModal] = useState(openCreateProject);
    const [editingProject, setEditingProject] = useState(null);
    const [selectedProject, setSelectedProject] = useState(null);
    const [inviteProject, setInviteProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const loadProjects = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await projectAPI.getAll();
            setProjects(response.map((project) => ({
                ...project,
                id: project.id,
                name: project.title || project.name || "Untitled Project",
                description: project.description || "",
                category: project.researchDomain || project.category || "Research",
                owner: project.owner || "You",
            })));
        }
        catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to load projects. Please try again.");
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        // Load project data when the workspace opens.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadProjects();
    }, [loadProjects]);
    const filteredProjects = useMemo(() => {
        let result = [...projects];
        const search = filters.search.toLowerCase().trim();
        if (search) {
            result = result.filter((project) => (project.name || "").toLowerCase().includes(search) ||
                (project.description || "").toLowerCase().includes(search) ||
                (project.category || "").toLowerCase().includes(search));
        }
        if (filters.status !== "All") {
            result = result.filter((project) => project.status === filters.status);
        }
        if (filters.category !== "All") {
            result = result.filter((project) => project.category === filters.category);
        }
        switch (filters.sort) {
            case "oldest":
                result.reverse();
                break;
            case "name":
                result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
                break;
            case "progress":
                result.sort((a, b) => (b.progress || 0) - (a.progress || 0));
                break;
            case "newest":
            default:
                break;
        }
        return result;
    }, [projects, filters]);
    const handleCreateProject = async (projectData) => {
        setError("");
        try {
            if (editingProject) {
                const updatedData = {
                    ...toProjectData(editingProject),
                    ...projectData,
                };
                const updated = await projectAPI.update(editingProject.id || "", updatedData);
                const updatedProject = {
    ...updated,
    owner:
        updated.owner && typeof updated.owner === "object"
            ? updated.owner
            : editingProject.owner,
};
                setProjects((previous) => previous.map((project) => project.id === updatedProject.id ? updatedProject : project));
                if (selectedProject?.id === updatedProject.id) {
                    setSelectedProject(updatedProject);
                }
                setEditingProject(null);
                return;
            }
            const newProject = await projectAPI.create({
                ...projectData,
                progress: 0,
                tasksCompleted: 0,
                totalTasks: 0,
            });
            setProjects((previous) => [
                { ...newProject, owner: newProject.owner || "You" },
                ...previous,
            ]);
            setFilters((previous) => ({
                ...previous,
                status: "All",
                category: "All",
                search: "",
                sort: "newest",
            }));
        }
        catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to save the project.");
        }
    };
    const handleEditProject = (project) => {
        setEditingProject(project);
        setShowModal(true);
    };
    const handleDeleteProject = async (project) => {
        const confirmed = window.confirm(`Are you sure you want to delete "${project.name || "Untitled Project"}"?`);
        if (!confirmed)
            return;
        setError("");
        try {
            await projectAPI.delete(project.id || "");
            setProjects((previous) => previous.filter((item) => item.id !== project.id));
            if (selectedProject?.id === project.id) {
                setSelectedProject(null);
            }
        }
        catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to delete the project.");
        }
    };
    const handleInviteMember = async (data) => {
        if (!inviteProject) {
            throw new Error("No project selected.");
        }
        await teamAPI.addMember(inviteProject.id || "", {
            email: data.email,
            role: data.role,
        });
    };
    const handleCloseModal = () => {
        setShowModal(false);
        setEditingProject(null);
        onCreateProjectHandled?.();
    };
    const handleCreateClick = () => {
        setEditingProject(null);
        setShowModal(true);
    };
    return (<div className="mx-auto w-full max-w-[1500px] space-y-7 px-4 py-6 pb-10 sm:px-6 lg:px-8">
      {selectedProject ? (<ProjectDetails project={selectedProject} onBack={() => setSelectedProject(null)} onEdit={handleEditProject} onInvite={setInviteProject}/>) : (<>
          <ProjectHeader totalProjects={projects.length} onCreateProject={handleCreateClick} onAskAI={() => onNavigate("AI Assistant")}/>

          <ProjectFilters filters={filters} onFiltersChange={setFilters}/>

          {loading ? (<div className="rounded-2xl border border-white/[0.07] bg-[#151621] p-10 text-center text-sm text-gray-400">
              Loading your research projects...
            </div>) : error ? (<div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 text-center">
              <p className="text-sm text-rose-300">{error}</p>

              <button type="button" onClick={() => void loadProjects()} className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500">
                Try Again
              </button>
            </div>) : (<ProjectGrid projects={filteredProjects} view={filters.view} onView={setSelectedProject} onEdit={handleEditProject} onDelete={handleDeleteProject} onCreateProject={handleCreateClick}/>)}
        </>)}

      {error && !loading && !selectedProject && !projects.length && null}

      {showModal && (<CreateProjectModal onClose={handleCloseModal} onCreate={handleCreateProject} initialProject={editingProject}/>)}

      {inviteProject && (<InviteMemberModal teamName={inviteProject.name} onClose={() => setInviteProject(null)} onInvite={handleInviteMember}/>)}
    </div>);
}
export default Projects;
