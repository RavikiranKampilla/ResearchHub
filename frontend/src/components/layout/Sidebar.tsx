import { useEffect, useState, type ComponentType } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  ListTodo,
  FileText,
  Database,
  BookOpen,
  MessageSquare,
  BarChart3,
  Settings,
  ChevronDown,
  FlaskConical,
  Plus,
  PanelLeftClose,
  Shield,
  UserCog,
  FolderCog,
  UsersRound,
  Activity,
  CalendarDays,
} from "lucide-react";
import { projectAPI, taskAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext.tsx";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  profile: {
    name: string;
    academicRole: string;
    avatarUrl: string | null;
  };
}

function getList(response: any, key: string): any[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.[key])) return response[key];
  if (Array.isArray(response?.data?.[key])) return response.data[key];
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { name: "Overview", icon: LayoutDashboard },
      { name: "My Projects", icon: FolderKanban },
      { name: "My Tasks", icon: ListTodo },
      { name: "Teams", icon: Users },
    ],
  },
  {
    label: "RESEARCH",
    items: [
      { name: "Documents", icon: FileText },
      { name: "Datasets", icon: Database },
      { name: "References", icon: BookOpen },
    ],
  },
  {
    label: "COLLABORATION",
    items: [
      { name: "Messages", icon: MessageSquare, count: "3" },
      { name: "Analytics", icon: BarChart3 },
      { name: "Contribution Tracking", icon: Activity },
      { name: "Calendar", icon: CalendarDays },
      { name: "Activity", icon: Activity },
    ],
  },
];

const adminNavigation = {
  label: "ADMINISTRATION",
  items: [
    { name: "User Management", icon: UserCog },
    { name: "Project Management", icon: FolderCog },
    { name: "Team Management", icon: UsersRound },
    { name: "Document Management", icon: FileText },
    { name: "Platform Activities", icon: Activity },
  ],
};

export default function Sidebar({
  activePage,
  onNavigate,
  profile: _profile,
}: SidebarProps) {
  const { hasRole, can } = useAuth();
  const isAdmin = hasRole("Admin");
  const [projectCount, setProjectCount] = useState<number | null>(null);
  const [taskCount, setTaskCount] = useState<number | null>(null);

  const visibleNavigation = navigation.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      if (item.name === "Analytics") {
        return hasRole("Team Leader", "Professor", "Admin");
      }
      return true;
    }),
  }));

  useEffect(() => {
    let active = true;

    const loadNavigationCounts = async () => {
      try {
        const projectResponse = await projectAPI.getAll();
        const projects = getList(projectResponse, "projects");

        const taskGroups = await Promise.all(
          projects.map(async (project: any) => {
            const projectId = String(project?.id ?? project?._id ?? "");
            if (!projectId) return [];
            try {
              const taskResponse = await taskAPI.getAll(projectId);
              return getList(taskResponse, "tasks");
            } catch (error) {
              console.warn(
                "Unable to load sidebar task count for project:",
                error
              );
              return [];
            }
          })
        );

        if (active) {
          setProjectCount(projects.length);
          setTaskCount(
            taskGroups.reduce((total, group) => total + group.length, 0)
          );
        }
      } catch (error) {
        console.warn("Unable to load sidebar navigation counts:", error);
      }
    };

    void loadNavigationCounts();
    return () => {
      active = false;
    };
  }, []);

  const renderNavigationSection = (
    section: {
      label: string;
      items: Array<{
        name: string;
        icon: ComponentType<{ size?: number; className?: string }>;
        count?: string;
      }>;
    }
  ) => (
    <div key={section.label}>
      <p className="mb-2 px-3 text-[10px] font-bold tracking-[1.8px] text-gray-600">
        {section.label}
      </p>
      <div className="space-y-1">
        {section.items.map((item) => {
          const Icon = item.icon;
          const selected = activePage === item.name;
          const count =
            item.name === "My Projects"
              ? projectCount
              : item.name === "My Tasks"
                ? taskCount
                : item.count
                  ? Number(item.count)
                  : null;

          return (
            <button
              type="button"
              key={item.name}
              onClick={() => onNavigate(item.name)}
              className={`group flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left text-[13px] font-medium transition-all duration-200 ${
                selected
                  ? "border-violet-500/20 bg-gradient-to-r from-violet-500/20 to-indigo-500/10 text-violet-300"
                  : "border-transparent text-gray-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  size={17}
                  className={
                    selected
                      ? "text-violet-400"
                      : "text-gray-500 group-hover:text-gray-300"
                  }
                />
                {item.name}
              </span>
              {count !== null && (
                <span className="min-w-7 rounded-md bg-white/[0.06] px-2 py-1 text-center text-[10px] text-gray-400">
                  {String(count).padStart(2, "0")}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#0e0f18] px-3 py-3 sm:px-4">
      <div className="mb-5 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-700 shadow-lg shadow-violet-900/40">
            <FlaskConical size={21} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              Research<span className="text-violet-400">Hub</span>
            </h1>
            <p className="text-[9px] tracking-[2px] text-gray-500">
              RESEARCH WORKSPACE
            </p>
          </div>
        </div>
        <button
          type="button"
          title="Sidebar"
          className="text-gray-600 transition hover:text-white"
        >
          <PanelLeftClose size={17} />
        </button>
      </div>

      <button
        type="button"
        className="mb-5 flex w-full shrink-0 items-center justify-between rounded-xl border border-white/[0.07] bg-[#181925] px-3 py-2.5 transition hover:border-violet-500/30"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/30 to-violet-500/20 text-violet-300">
            <FlaskConical size={17} />
          </div>
          <div className="text-left">
            <p className="text-xs font-semibold text-gray-200">Research Lab</p>
            <p className="text-[10px] text-gray-500">Personal Workspace</p>
          </div>
        </div>
        <ChevronDown size={15} className="text-gray-500" />
      </button>

      <div className="sidebar-navigation-scroll min-h-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto pb-3 pr-2">
        {visibleNavigation.map(renderNavigationSection)}

        {isAdmin && (
          <div className="border-t border-white/[0.07] pt-4">
            <div className="mb-4 flex items-center gap-2 px-3">
              <Shield size={14} className="text-violet-400" />
              <p className="text-[10px] font-bold tracking-[1.8px] text-violet-300">
                ADMIN CONSOLE
              </p>
            </div>
            {renderNavigationSection(adminNavigation)}
          </div>
        )}

        {can("createProject") && (
          <button
            type="button"
            onClick={() => onNavigate("My Projects")}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.12] py-3 text-xs text-gray-400 transition hover:border-violet-500/40 hover:bg-violet-500/[0.04] hover:text-violet-300"
          >
            <Plus size={15} />
            Create new project
          </button>
        )}
      </div>

      <div className="shrink-0 border-t border-white/[0.06] pt-3">
        <button
          type="button"
          onClick={() => onNavigate("Settings")}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${
            activePage === "Settings"
              ? "bg-violet-500/10 text-violet-300"
              : "text-gray-500 hover:bg-white/[0.04] hover:text-white"
          }`}
        >
          <Settings size={18} />
          Settings
        </button>
      </div>
    </div>
  );
}
