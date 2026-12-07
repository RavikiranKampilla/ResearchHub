
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
} from "lucide-react";

export type DocumentView = "grid" | "list";

export interface DocumentFiltersState {
  search: string;
  category: string;
  fileType: string;
  sort: string;
  view: DocumentView;
}

interface DocumentFiltersProps {
  filters: DocumentFiltersState;
  onFiltersChange: (filters: DocumentFiltersState) => void;
}

function DocumentFilters({
  filters,
  onFiltersChange,
}: DocumentFiltersProps) {
  const updateFilter = (
    field: keyof DocumentFiltersState,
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
      category: "All Categories",
      fileType: "All Types",
      sort: "Newest",
      view: filters.view,
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "All Categories" ||
    filters.fileType !== "All Types";

  return (
    <div className="space-y-4">
      {/* Search and view controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            value={filters.search}
            onChange={(event) =>
              updateFilter("search", event.target.value)
            }
            placeholder="Search documents, authors, keywords..."
            className="w-full rounded-xl border border-white/10 bg-[#151621] py-3 pl-11 pr-10 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
          />

          {filters.search && (
            <button
              type="button"
              onClick={() => updateFilter("search", "")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-500 hover:bg-white/10 hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <SlidersHorizontal size={15} />
            <span>View</span>
          </div>

          <div className="flex items-center rounded-xl border border-white/10 bg-[#151621] p-1">
            <button
              type="button"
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
              type="button"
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

      {/* Filter controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <select
          value={filters.category}
          onChange={(event) =>
            updateFilter("category", event.target.value)
          }
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#151621] px-4 py-3 text-sm text-gray-300 outline-none transition focus:border-violet-500/50 sm:min-w-[170px] sm:flex-none"
        >
          <option>All Categories</option>
          <option>Artificial Intelligence</option>
          <option>Machine Learning</option>
          <option>Data Science</option>
          <option>Healthcare</option>
          <option>Cybersecurity</option>
          <option>Cloud Computing</option>
          <option>Research Methodology</option>
          <option>Other</option>
        </select>

        <select
          value={filters.fileType}
          onChange={(event) =>
            updateFilter("fileType", event.target.value)
          }
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#151621] px-4 py-3 text-sm text-gray-300 outline-none transition focus:border-violet-500/50 sm:min-w-[140px] sm:flex-none"
        >
          <option>All Types</option>
          <option>PDF</option>
          <option>DOCX</option>
          <option>DOC</option>
          <option>PPTX</option>
          <option>XLSX</option>
          <option>TXT</option>
        </select>

        <select
          value={filters.sort}
          onChange={(event) =>
            updateFilter("sort", event.target.value)
          }
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#151621] px-4 py-3 text-sm text-gray-300 outline-none transition focus:border-violet-500/50 sm:min-w-[150px] sm:flex-none"
        >
          <option>Newest</option>
          <option>Oldest</option>
          <option>Name A-Z</option>
          <option>Name Z-A</option>
          <option>Largest First</option>
          <option>Smallest First</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10"
          >
            <X size={14} />
            Clear Filters
          </button>
        )}
      </div>

      {/* Active filter indicator */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-gray-500">
            Active filters:
          </span>

          {filters.category !== "All Categories" && (
            <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[10px] text-violet-300">
              {filters.category}
            </span>
          )}

          {filters.fileType !== "All Types" && (
            <span className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-3 py-1 text-[10px] text-cyan-300">
              {filters.fileType}
            </span>
          )}

          {filters.search && (
            <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-[10px] text-emerald-300">
              Search: {filters.search}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default DocumentFilters;
