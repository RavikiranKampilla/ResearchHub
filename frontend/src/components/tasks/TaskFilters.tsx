import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
} from "lucide-react";

export type TaskView = "board" | "list";

export interface TaskFiltersState {
  search: string;
  status: string;
  priority: string;
  project: string;
  sort: string;
  view: TaskView;
}

interface TaskFiltersProps {
  filters: TaskFiltersState;
  onFiltersChange: (filters: TaskFiltersState) => void;
  projects: string[];
}

function TaskFilters({
  filters,
  onFiltersChange,
  projects,
}: TaskFiltersProps) {
  const updateFilter = (
    field: keyof TaskFiltersState,
    value: string
  ) => {
    onFiltersChange({
      ...filters,
      [field]: value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      status: "All",
      priority: "All",
      project: "All",
      sort: "newest",
      view: filters.view,
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "All" ||
    filters.priority !== "All" ||
    filters.project !== "All";

  const selectClass =
    "rounded-xl border border-white/10 bg-[#191a27] px-3 py-3 text-xs text-gray-300 outline-none transition focus:border-violet-500/60";

  return (
    <div className="rounded-2xl border border-white/10 bg-[#151621] p-4 md:p-5">
      <div className="flex flex-col gap-4">
        {/* Search */}
        <div className="relative">
          <Search
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            value={filters.search}
            onChange={(event) =>
              updateFilter("search", event.target.value)
            }
            placeholder="Search tasks by title, description or assignee..."
            className="w-full rounded-xl border border-white/10 bg-[#191a27] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 flex items-center gap-2 text-xs text-gray-500">
              <SlidersHorizontal size={15} />
              Filters
            </span>

            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter("status", event.target.value)
              }
              className={selectClass}
            >
              <option value="All">All Statuses</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={filters.priority}
              onChange={(event) =>
                updateFilter("priority", event.target.value)
              }
              className={selectClass}
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={filters.project}
              onChange={(event) =>
                updateFilter("project", event.target.value)
              }
              className={selectClass}
            >
              <option value="All">All Projects</option>

              {projects.map((project) => (
                <option key={project} value={project}>
                  {project}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-rose-400 transition hover:bg-rose-400/10"
              >
                <X size={14} />
                Clear
              </button>
            )}
          </div>

          {/* Sort and view */}
          <div className="flex items-center justify-between gap-3">
            <select
              value={filters.sort}
              onChange={(event) =>
                updateFilter("sort", event.target.value)
              }
              className={selectClass}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="deadline">Deadline</option>
              <option value="priority">Priority</option>
              <option value="name">Task Name</option>
            </select>

            <div className="flex items-center rounded-xl border border-white/10 bg-[#191a27] p-1">
              <button
                onClick={() => updateFilter("view", "board")}
                title="Board view"
                className={`rounded-lg p-2 transition ${
                  filters.view === "board"
                    ? "bg-violet-500/20 text-violet-300"
                    : "text-gray-500 hover:text-white"
                }`}
              >
                <LayoutGrid size={17} />
              </button>

              <button
                onClick={() => updateFilter("view", "list")}
                title="List view"
                className={`rounded-lg p-2 transition ${
                  filters.view === "list"
                    ? "bg-violet-500/20 text-violet-300"
                    : "text-gray-500 hover:text-white"
                }`}
              >
                <List size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TaskFilters;