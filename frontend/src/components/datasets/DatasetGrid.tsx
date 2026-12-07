
import { Database, Upload, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import DatasetCard, {
  type ResearchDataset,
} from "./DatasetCard";

interface DatasetGridProps {
  datasets: ResearchDataset[];
  view: "grid" | "list";
  onView: (dataset: ResearchDataset) => void;
  onEdit: (dataset: ResearchDataset) => void;
  onDelete: (dataset: ResearchDataset) => void;
  onDownload: (dataset: ResearchDataset) => void;
  onShare: (dataset: ResearchDataset) => void;
  onUpload: () => void;
}

function DatasetGrid({
  datasets,
  view,
  onView,
  onEdit,
  onDelete,
  onDownload,
  onShare,
  onUpload,
}: DatasetGridProps) {
  if (datasets.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#151621]/50 px-6 py-12 text-center"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
          <Database size={28} className="text-violet-400" />
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          No datasets found
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
          We couldn't find any datasets matching your search or filters.
          Try adjusting your filters or upload a new research dataset.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={onUpload}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Upload size={16} />
            Upload Dataset
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2 text-xs text-gray-600">
          <Search size={13} />
          <span>Try searching with a different keyword</span>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-400">
          Showing{" "}
          <span className="font-semibold text-white">
            {datasets.length}
          </span>{" "}
          {datasets.length === 1 ? "dataset" : "datasets"}
        </p>

        <button
          onClick={onUpload}
          className="flex items-center gap-2 text-xs font-medium text-violet-400 transition hover:text-violet-300"
        >
          <Upload size={14} />
          Add dataset
        </button>
      </div>

      <AnimatePresence mode="popLayout">
        <div
          className={
            view === "grid"
              ? "grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3"
              : "flex flex-col gap-3"
          }
        >
          {datasets.map((dataset, index) => (
            <motion.div
              key={dataset.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <DatasetCard
                dataset={dataset}
                index={index}
                view={view}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
                onDownload={onDownload}
                onShare={onShare}
              />
            </motion.div>
          ))}
        </div>
      </AnimatePresence>
    </div>
  );
}

export default DatasetGrid;
