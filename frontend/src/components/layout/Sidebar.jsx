import { LayoutDashboard, FolderKanban, Users, ListTodo, FileText, Database, BookOpen, MessageSquare, BarChart3, Settings, UserCog, FolderCog, UsersRound, Activity, CalendarDays, Search, Sparkles, GraduationCap, Bell } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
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
            { name: "Research Search", icon: Search },
            { name: "AI Assistant", icon: Sparkles },
            { name: "Literature Review", icon: GraduationCap },
        ],
    },
    {
        label: "COMMUNICATION",
        items: [
            { name: "Messages", icon: MessageSquare },
            { name: "Discussions", icon: MessageSquare },
            { name: "Notifications", icon: Bell },
        ],
    },
    {
        label: "COLLABORATION",
        items: [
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
export default function Sidebar({ activePage, onNavigate }) {
    const { hasRole } = useAuth();
    const isAdmin = hasRole("Admin");
    const visibleNavigation = navigation.map((section) => ({
        ...section,
        items: section.items.filter((item) => {
            if (item.name === "Analytics") {
                return hasRole("Team Leader", "Professor", "Admin");
            }
            if (item.name === "Contribution Tracking") {
                return hasRole("Team Leader", "Professor", "Admin");
            }
            return true;
        }),
    }));
    const renderNavigationSection = (section) => (<div key={section.label}>
      <p className="mb-2 px-3 text-[10px] font-bold tracking-[1.6px] text-blue-100/60">
        {section.label}
      </p>
      <div className="space-y-1">
        {section.items.map((item) => {
            const Icon = item.icon;
            const selected = activePage === item.name;
            return (<button type="button" key={item.name} onClick={() => onNavigate(item.name)} className={`group flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left text-[13px] font-medium transition-all duration-200 ${selected
                    ? "border-l-[3px] border-l-[#8b9cff] border-y-transparent border-r-transparent bg-[#354f89] text-white"
                    : "border-transparent text-blue-50/80 hover:bg-white/[0.08] hover:text-white"}`}>
              <span className="flex items-center gap-3">
                <Icon size={17} className={selected
                    ? "text-blue-100"
                    : "text-blue-100/65 group-hover:text-white"}/>
                {{ "My Projects": "Projects", "My Tasks": "Tasks" }[item.name] || item.name}
              </span>
            </button>);
        })}
      </div>
    </div>);
    return (<div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#243e6c] px-3 py-4 sm:px-4">
      <div className="mb-5 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6578e8] text-base font-bold text-white shadow-md shadow-blue-950/25">
            R
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              Research<span className="text-blue-200">Hub</span>
            </h1>
            <p className="text-[11px] text-blue-100/65">Research workspace</p>
          </div>
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="sidebar-navigation-scroll min-h-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto pb-3 pr-2">
        {visibleNavigation.map(renderNavigationSection)}

        {isAdmin && (<div className="border-t border-white/[0.14] pt-4">
            {renderNavigationSection(adminNavigation)}
          </div>)}
      </nav>

      <div className="shrink-0 border-t border-white/[0.12] pt-3">
        <button type="button" onClick={() => onNavigate("Settings")} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${activePage === "Settings"
            ? "bg-white/[0.1] text-white"
            : "text-blue-50/80 hover:bg-white/[0.08] hover:text-white"}`}>
          <Settings size={18}/>
          Settings
        </button>
        <div className="mt-3 flex items-center gap-2 border-t border-white/[0.12] px-3 pt-4 text-[11px] text-blue-100/65">
          <span className="h-2 w-2 rounded-full bg-emerald-400"/>
          Workspace online
        </div>
      </div>
    </div>);
}
