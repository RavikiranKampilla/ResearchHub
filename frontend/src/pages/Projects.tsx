
import { useCallback, useEffect, useMemo, useState } from "react";

import ProjectHeader from "../components/projects/ProjectHeader";
import ProjectFilters, {
  type ProjectFiltersState,
} from "../components/projects/ProjectFilters";
import ProjectGrid from "../components/projects/ProjectGrid";
import CreateProjectModal from "../components/projects/CreateProjectModal";
import ProjectDetails from "../components/projects/ProjectDetails";

import InviteMemberModal, {
  type InviteFormData,
} from "../components/collaboration/InviteMemberModal";

import type { Project } from "../components/projects/ProjectCard";
import {
  projectAPI,
  teamAPI,
  type ProjectData,
} from "../services/api";

interface ProjectsProps {
  onNavigate: (page: string) => void;
}

const initialProjects: Project[] = [
  {
    id: "demo-1",
    name: "AI in Healthcare",
    description:
      "Developing machine learning models to support early disease detection and improve clinical decision-making.",
    category: "Artificial Intelligence",
    progress: 72,
    status: "In Progress",
    startDate: "2026-09-01",
    deadline: "2027-02-15",
    owner: "You",
    members: ["Alex Morgan", "Sarah Chen", "David Kim"],
    tasksCompleted: 18,
    totalTasks: 25,
  },
  {
    id: "demo-2",
    name: "Smart Agriculture System",
    description:
      "Building an intelligent agriculture platform using IoT sensors and predictive analytics for crop monitoring.",
    category: "Machine Learning",
    progress: 45,
    status: "In Progress",
    startDate: "2026-10-10",
    deadline: "2027-03-20",
    owner: "You",
    members: ["Emma Wilson", "James Lee"],
    tasksCompleted: 9,
    totalTasks: 20,
  },
  {
    id: "demo-3",
    name: "Neural Language Models",
    description:
      "Exploring transformer architectures and natural language processing techniques for intelligent text generation.",
    category: "Artificial Intelligence",
    progress: 30,
    status: "Planning",
    startDate: "2026-11-01",
    deadline: "2027-04-10",
    owner: "You",
    members: ["Olivia Brown", "Noah Garcia", "Sophia Davis"],
    tasksCompleted: 6,
    totalTasks: 20,
  },
  {
    id: "demo-4",
    name: "Cloud Security Analysis",
    description:
      "Researching modern cloud security threats and designing practical approaches to secure cloud environments.",
    category: "Cybersecurity",
    progress: 90,
    status: "In Progress",
    startDate: "2026-07-15",
    deadline: "2026-12-20",
    owner: "You",
    members: ["Ethan Taylor", "Mia Anderson"],
    tasksCompleted: 27,
    totalTasks: 30,
  },
  {
    id: "demo-5",
    name: "Research Data Analytics",
    description:
      "Creating a data analytics workflow to process, visualize, and extract insights from large research datasets.",
    category: "Data Science",
    progress: 100,
    status: "Completed",
    startDate: "2026-05-01",
    deadline: "2026-10-30",
    owner: "You",
    members: ["Ava Thomas", "Lucas Martin"],
    tasksCompleted: 15,
    totalTasks: 15,
  },
  {
    id: "demo-6",
    name: "Robotic Vision System",
    description:
      "Investigating computer vision techniques for object recognition and navigation in autonomous robotic systems.",
    category: "Robotics",
    progress: 15,
    status: "On Hold",
    startDate: "2026-11-15",
    deadline: "2027-05-15",
    owner: "You",
    members: ["Isabella Clark"],
    tasksCompleted: 3,
    totalTasks: 20,
  },
];

const defaultFilters: ProjectFiltersState = {
  search: "",
  status: "All",
  category: "All",
  sort: "newest",
  view: "grid",
};

function toProjectData(project: Project): ProjectData {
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

function Projects({ onNavigate }: ProjectsProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filters, setFilters] =
    useState<ProjectFiltersState>(defaultFilters);

  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [inviteProject, setInviteProject] = useState<Project | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      let response = await projectAPI.getAll();

      // Seed demo projects only when the account has no projects.
      if (response.length === 0) {
        const createdProjects = await Promise.all(
          initialProjects.map((project) =>
            projectAPI.create(toProjectData(project))
          )
        );

        response = createdProjects;
      }

      setProjects(
        response.map((project) => ({
          ...project,
          id: project.id,
          name: project.title || project.name || "Untitled Project",
          description: project.description || "",
          category: project.researchDomain || project.category || "Research",
          owner: project.owner || "You",
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load projects. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const filteredProjects = useMemo(() => {
    let result = [...projects];

    const search = filters.search.toLowerCase().trim();

    if (search) {
      result = result.filter(
        (project) =>
          project.name.toLowerCase().includes(search) ||
          project.description.toLowerCase().includes(search) ||
          project.category.toLowerCase().includes(search)
      );
    }

    if (filters.status !== "All") {
      result = result.filter(
        (project) => project.status === filters.status
      );
    }

    if (filters.category !== "All") {
      result = result.filter(
        (project) => project.category === filters.category
      );
    }

    switch (filters.sort) {
      case "oldest":
        result.reverse();
        break;

      case "name":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;

      case "progress":
        result.sort((a, b) => b.progress - a.progress);
        break;

      case "newest":
      default:
        break;
    }

    return result;
  }, [projects, filters]);

  const handleCreateProject = async (
    projectData: Omit<
      Project,
      "id" | "progress" | "tasksCompleted" | "totalTasks"
    >
  ) => {
    setError("");

    try {
      if (editingProject) {
        const updatedData: ProjectData = {
          ...toProjectData(editingProject),
          ...projectData,
        };

        const updated = await projectAPI.update(
          editingProject.id,
          updatedData
        );

        const updatedProject: Project = {
          ...updated,
          owner: updated.owner || editingProject.owner,
        };

        setProjects((previous) =>
          previous.map((project) =>
            project.id === updatedProject.id ? updatedProject : project
          )
        );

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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the project."
      );
    }
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setShowModal(true);
  };

  const handleDeleteProject = async (project: Project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await projectAPI.delete(project.id);

      setProjects((previous) =>
        previous.filter((item) => item.id !== project.id)
      );

      if (selectedProject?.id === project.id) {
        setSelectedProject(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete the project."
      );
    }
  };

  const handleInviteMember = async (data: InviteFormData) => {
    if (!inviteProject) {
      throw new Error("No project selected.");
    }

    await teamAPI.addMember(inviteProject.id, {
      email: data.email,
      role: data.role,
    });
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProject(null);
  };

  const handleCreateClick = () => {
    setEditingProject(null);
    setShowModal(true);
  };

  return (
    <div className="space-y-7 pb-10">
      {selectedProject ? (
        <ProjectDetails
          project={selectedProject}
          onBack={() => setSelectedProject(null)}
          onEdit={handleEditProject}
          onInvite={setInviteProject}
        />
      ) : (
        <>
          <ProjectHeader
            totalProjects={projects.length}
            onCreateProject={handleCreateClick}
            onAskAI={() => onNavigate("AI Assistant")}
          />

          <ProjectFilters
            filters={filters}
            onFiltersChange={setFilters}
          />

          {loading ? (
            <div className="rounded-2xl border border-white/[0.07] bg-[#151621] p-10 text-center text-sm text-gray-400">
              Loading your research projects...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 text-center">
              <p className="text-sm text-rose-300">{error}</p>

              <button
                type="button"
                onClick={() => void loadProjects()}
                className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
              >
                Try Again
              </button>
            </div>
          ) : (
            <ProjectGrid
              projects={filteredProjects}
              view={filters.view}
              onView={setSelectedProject}
              onEdit={handleEditProject}
              onDelete={handleDeleteProject}
              onCreateProject={handleCreateClick}
            />
          )}
        </>
      )}

      {error && !loading && !selectedProject && !projects.length && null}

      {showModal && (
        <CreateProjectModal
          onClose={handleCloseModal}
          onCreate={handleCreateProject}
          initialProject={editingProject}
        />
      )}

      {inviteProject && (
        <InviteMemberModal
          teamName={inviteProject.name}
          onClose={() => setInviteProject(null)}
          onInvite={handleInviteMember}
        />
      )}
    </div>
  );
}

export default Projects;
