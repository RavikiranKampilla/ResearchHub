
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
} from "lucide-react";

export type ReferenceView = "grid" | "list";

export interface ReferenceFiltersState {
  search: string;
  type: string;
  year: string;
  sort: string;
  citationStyle: string;
  view: ReferenceView;
}

interface ReferenceFiltersProps {
  filters: ReferenceFiltersState;
  onFiltersChange: (filters: ReferenceFiltersState) => void;
}

function ReferenceFilters({
  filters,
  onFiltersChange,
}: ReferenceFiltersProps) {
  const updateFilter = (
    key: keyof ReferenceFiltersState,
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
      type: "All Types",
      year: "All Years",
      sort: "Newest",
      citationStyle: "APA 7",
      view: filters.view,
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.type !== "All Types" ||
    filters.year !== "All Years";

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
            placeholder="Search by title, author, journal, DOI, keywords..."
            className="w-full rounded-xl border border-white/[0.08] bg-[#151621]/80 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.type}
            onChange={(event) =>
              updateFilter("type", event.target.value)
            }
            className={selectClass}
          >
            <option>All Types</option>
            <option>Journal Article</option>
            <option>Conference Paper</option>
            <option>Book</option>
            <option>Book Chapter</option>
            <option>Thesis</option>
            <option>Website</option>
            <option>Preprint</option>
          </select>

          <select
            value={filters.year}
            onChange={(event) =>
              updateFilter("year", event.target.value)
            }
            className={selectClass}
          >
            <option>All Years</option>
            <option>2026</option>
            <option>2025</option>
            <option>2024</option>
            <option>2023</option>
            <option>2022</option>
            <option>2021</option>
            <option>2020</option>
            <option>Before 2020</option>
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
            <option>Title A-Z</option>
            <option>Title Z-A</option>
            <option>Author A-Z</option>
          </select>

          <select
            value={filters.citationStyle}
            onChange={(event) =>
              updateFilter("citationStyle", event.target.value)
            }
            className={selectClass}
          >
            <option>APA 7</option>
            <option>MLA 9</option>
            <option>IEEE</option>
            <option>Chicago</option>
            <option>Harvard</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <SlidersHorizontal size={14} />
          <span>Refine your reference library</span>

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

export default ReferenceFilters;
