import { LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";

function DatasetFilters({ filters, onFiltersChange }) {
  const updateFilter = (key, value) => onFiltersChange({ ...filters, [key]: value });
  const clearFilters = () => onFiltersChange({
    search: "",
    fileType: "All Types",
    sort: "Newest",
    view: filters.view,
  });
  const hasActiveFilters = filters.search !== "" || filters.fileType !== "All Types";
  const selectClass = "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative min-w-0 flex-1">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filters.search}
            onChange={(event) => updateFilter("search", event.target.value)}
            placeholder="Search datasets by name, description, or project"
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={filters.fileType} onChange={(event) => updateFilter("fileType", event.target.value)} className={selectClass}>
            <option>All Types</option>
            <option>CSV</option>
            <option>XLSX</option>
            <option>JSON</option>
            <option>ZIP</option>
            <option>TXT</option>
            <option>PARQUET</option>
          </select>
          <select value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)} className={selectClass}>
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
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <SlidersHorizontal size={14} />
          <span>Filter project datasets</span>
          {hasActiveFilters && (
            <button type="button" onClick={clearFilters} className="ml-2 inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700">
              <X size={13} />
              Clear filters
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button type="button" onClick={() => updateFilter("view", "grid")} aria-label="Grid view" className={`rounded-lg p-2 ${filters.view === "grid" ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}>
            <LayoutGrid size={17} />
          </button>
          <button type="button" onClick={() => updateFilter("view", "list")} aria-label="List view" className={`rounded-lg p-2 ${filters.view === "list" ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}>
            <List size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default DatasetFilters;
