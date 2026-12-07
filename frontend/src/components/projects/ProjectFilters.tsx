
import {
  Search,
  SlidersHorizontal,
  Grid2X2,
  List,
  ChevronDown,
  X,
} from "lucide-react";

export type ProjectView = "grid" | "list";

export interface ProjectFiltersState {
  search: string;
  status: string;
  category: string;
  sort: string;
  view: ProjectView;
}

interface ProjectFiltersProps {
  filters: ProjectFiltersState;
  onFiltersChange: (filters: ProjectFiltersState) => void;
}

export default function ProjectFilters({
  filters,
  onFiltersChange,
}: ProjectFiltersProps) {
  const updateFilter = (
    key: keyof ProjectFiltersState,
    value: string
  ) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      status: "All",
      category: "All",
      sort: "Newest",
      view: filters.view,
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "All" ||
    filters.category !== "All";

  const selectClass =
    "appearance-none bg-[#171824] border border-white/[0.08] rounded-xl px-3 pr-9 py-3 text-xs text-gray-300 outline-none focus:border-violet-500/50 hover:border-white/20 transition cursor-pointer";

  return (
    <section className="bg-[#151621] border border-white/[0.06] rounded-2xl p-4 md:p-5 mb-6">

      {/* TOP ROW */}
      <div className="flex flex-col lg:flex-row gap-4">

        {/* SEARCH */}
        <div className="relative flex-1 min-w-0">
          <Search
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              updateFilter("search", e.target.value)
            }
            placeholder="Search projects, topics or keywords..."
            className="w-full bg-[#10111a] border border-white/[0.07] rounded-xl pl-11 pr-10 py-3.5 text-xs text-white placeholder:text-gray-600 outline-none focus:border-violet-500/50 transition"
          />

          {filters.search && (
            <button
              type="button"
              onClick={() => updateFilter("search", "")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* FILTER LABEL */}
        <div className="hidden xl:flex items-center gap-2 text-xs text-gray-500">
          <SlidersHorizontal size={16} />
          Filters
        </div>

        {/* STATUS */}
        <div className="relative">
          <select
            value={filters.status}
            onChange={(e) =>
              updateFilter("status", e.target.value)
            }
            className={`${selectClass} w-full lg:w-[150px]`}
          >
            <option value="All">All Status</option>
            <option value="On Track">On Track</option>
            <option value="In Progress">In Progress</option>
            <option value="Almost Done">Almost Done</option>
            <option value="Completed">Completed</option>
            <option value="On Hold">On Hold</option>
          </select>

          <ChevronDown
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
          />
        </div>

        {/* CATEGORY */}
        <div className="relative">
          <select
            value={filters.category}
            onChange={(e) =>
              updateFilter("category", e.target.value)
            }
            className={`${selectClass} w-full lg:w-[175px]`}
          >
            <option value="All">All Categories</option>
            <option value="Machine Learning">Machine Learning</option>
            <option value="Internet of Things">Internet of Things</option>
            <option value="Deep Learning">Deep Learning</option>
            <option value="Data Science">Data Science</option>
            <option value="Cybersecurity">Cybersecurity</option>
            <option value="Other">Other</option>
          </select>

          <ChevronDown
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
          />
        </div>
      </div>

      {/* BOTTOM ROW */}
      <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-white/[0.05]">

        <div className="flex flex-wrap items-center gap-3">

          <span className="text-[11px] text-gray-500">
            Sort by
          </span>

          <div className="relative">
            <select
              value={filters.sort}
              onChange={(e) =>
                updateFilter("sort", e.target.value)
              }
              className={`${selectClass} py-2.5 w-[145px]`}
            >
              <option value="Newest">Newest First</option>
              <option value="Oldest">Oldest First</option>
              <option value="Progress">Highest Progress</option>
              <option value="Deadline">Nearest Deadline</option>
              <option value="Name">Project Name</option>
            </select>

            <ChevronDown
              size={13}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-[11px] text-rose-400 hover:text-rose-300 transition"
            >
              <X size={13} />
              Clear filters
            </button>
          )}
        </div>

        {/* VIEW TOGGLE */}
        <div className="flex items-center gap-1 bg-[#10111a] border border-white/[0.07] rounded-xl p-1">

          <button
            type="button"
            onClick={() => updateFilter("view", "grid")}
            aria-label="Grid view"
            aria-pressed={filters.view === "grid"}
            className={`p-2 rounded-lg transition ${
              filters.view === "grid"
                ? "bg-violet-500/20 text-violet-300"
                : "text-gray-500 hover:text-white"
            }`}
          >
            <Grid2X2 size={17} />
          </button>

          <button
            type="button"
            onClick={() => updateFilter("view", "list")}
            aria-label="List view"
            aria-pressed={filters.view === "list"}
            className={`p-2 rounded-lg transition ${
              filters.view === "list"
                ? "bg-violet-500/20 text-violet-300"
                : "text-gray-500 hover:text-white"
            }`}
          >
            <List size={17} />
          </button>

        </div>
      </div>
    </section>
  );
}
