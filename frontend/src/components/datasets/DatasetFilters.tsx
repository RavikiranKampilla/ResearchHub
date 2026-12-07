
import { Search, SlidersHorizontal, LayoutGrid, List, X } from "lucide-react";

export type DatasetView = "grid" | "list";

export interface DatasetFiltersState {
  search: string;
  category: string;
  fileType: string;
  access: string;
  sort: string;
  view: DatasetView;
}

interface DatasetFiltersProps {
  filters: DatasetFiltersState;
  onFiltersChange: (filters: DatasetFiltersState) => void;
}

function DatasetFilters({
  filters,
  onFiltersChange,
}: DatasetFiltersProps) {
  const updateFilter = (
    key: keyof DatasetFiltersState,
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
      category: "All Categories",
      fileType: "All Types",
      access: "All Access",
      sort: "Newest",
      view: filters.view,
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "All Categories" ||
    filters.fileType !== "All Types" ||
    filters.access !== "All Access";

  const selectClass =
    "rounded-xl border border-white/[0.08] bg-[#151621] px-3 py-2.5 text-sm text-gray-300 outline-none transition focus:border-violet-500/50";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative min-w-0 flex-1">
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
            placeholder="Search datasets by name, description, project..."
            className="w-full rounded-xl border border-white/[0.08] bg-[#151621]/80 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.category}
            onChange={(event) =>
              updateFilter("category", event.target.value)
            }
            className={selectClass}
          >
            <option>All Categories</option>
            <option>Healthcare</option>
            <option>Machine Learning</option>
            <option>Data Science</option>
            <option>Agriculture</option>
            <option>Computer Vision</option>
            <option>Natural Language Processing</option>
            <option>Other</option>
          </select>

          <select
            value={filters.fileType}
            onChange={(event) =>
              updateFilter("fileType", event.target.value)
            }
            className={selectClass}
          >
            <option>All Types</option>
            <option>CSV</option>
            <option>XLSX</option>
            <option>JSON</option>
            <option>ZIP</option>
            <option>TXT</option>
            <option>PARQUET</option>
          </select>

          <select
            value={filters.access}
            onChange={(event) =>
              updateFilter("access", event.target.value)
            }
            className={selectClass}
          >
            <option>All Access</option>
            <option>Public</option>
            <option>Shared</option>
            <option>Private</option>
          </select>

          <select
            value={filters.sort}
            onChange={(event) =>
              updateFilter("sort", event.target.value)
            }
            className={selectClass}
          >
            <option>Newest</option>
            <option>Oldest</option>
            <option>Name A-Z</option>
            <option>Name Z-A</option>
            <option>Largest First</option>
            <option>Smallest First</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <SlidersHorizontal size={14} />
          <span>Refine your dataset library</span>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="ml-2 flex items-center gap-1 text-violet-400 transition hover:text-violet-300"
            >
              <X size={13} />
              Clear filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#151621] p-1">
          <button
            onClick={() => updateFilter("view", "grid")}
            aria-label="Grid view"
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
            aria-label="List view"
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
  );
}

export default DatasetFilters;
