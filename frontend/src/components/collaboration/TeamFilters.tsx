
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
} from "lucide-react";

export type TeamView = "grid" | "list";

export interface TeamFiltersState {
  search: string;
  category: string;
  role: string;
  sort: string;
  view: TeamView;
}

interface TeamFiltersProps {
  filters: TeamFiltersState;
  onFiltersChange: (filters: TeamFiltersState) => void;
}

const selectClass =
  "rounded-xl border border-white/10 bg-[#191a27] px-3 py-3 text-xs text-gray-300 outline-none transition focus:border-violet-500/60";

function TeamFilters({
  filters,
  onFiltersChange,
}: TeamFiltersProps) {
  const updateFilter = (
    field: keyof TeamFiltersState,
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
      category: "All",
      role: "All",
      sort: "newest",
      view: filters.view,
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "All" ||
    filters.role !== "All";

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
            placeholder="Search teams by name, description or domain..."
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
              value={filters.category}
              onChange={(event) =>
                updateFilter("category", event.target.value)
              }
              className={selectClass}
            >
              <option value="All">All Domains</option>
              <option value="Artificial Intelligence">
                Artificial Intelligence
              </option>
              <option value="Machine Learning">
                Machine Learning
              </option>
              <option value="Data Science">Data Science</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Cybersecurity">Cybersecurity</option>
              <option value="Cloud Computing">Cloud Computing</option>
              <option value="Robotics">Robotics</option>
            </select>

            <select
              value={filters.role}
              onChange={(event) =>
                updateFilter("role", event.target.value)
              }
              className={selectClass}
            >
              <option value="All">All Roles</option>
              <option value="Team Leader">Team Leader</option>
              <option value="Professor">Professor</option>
              <option value="Researcher">Researcher</option>
              <option value="Admin">Admin</option>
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
              <option value="name">Team Name</option>
              <option value="members">Most Members</option>
              <option value="projects">Most Projects</option>
            </select>

            <div className="flex items-center rounded-xl border border-white/10 bg-[#191a27] p-1">
              <button
                onClick={() => updateFilter("view", "grid")}
                title="Grid view"
                className={`rounded-lg p-2 transition ${
                  filters.view === "grid"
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

export default TeamFilters;
