
import { motion, AnimatePresence } from "framer-motion";
import {
  BookMarked,
  Plus,
  Search,
  Library,
} from "lucide-react";

import ReferenceCard, {
  type ResearchReference,
} from "./ReferenceCard";

interface ReferenceGridProps {
  references: ResearchReference[];
  view: "grid" | "list";
  citationStyle: string;
  onView: (reference: ResearchReference) => void;
  onEdit: (reference: ResearchReference) => void;
  onDelete: (reference: ResearchReference) => void;
  onToggleStar: (reference: ResearchReference) => void;
  onAddReference: () => void;
}

function ReferenceGrid({
  references,
  view,
  citationStyle,
  onView,
  onEdit,
  onDelete,
  onToggleStar,
  onAddReference,
}: ReferenceGridProps) {
  if (references.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#151621]/50 px-6 py-12 text-center"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
          <Library size={28} className="text-violet-400" />
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          No references found
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
          No scholarly references match your search or filters.
          Add a new reference or adjust your search criteria.
        </p>

        <button
          onClick={onAddReference}
          className="mt-6 flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Plus size={16} />
          Add Reference
        </button>

        <div className="mt-5 flex items-center gap-2 text-xs text-gray-600">
          <Search size={13} />
          <span>Try another title, author, or keyword</span>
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
            {references.length}
          </span>{" "}
          {references.length === 1 ? "reference" : "references"}
        </p>

        <button
          onClick={onAddReference}
          className="flex items-center gap-2 text-xs font-medium text-violet-400 transition hover:text-violet-300"
        >
          <Plus size={14} />
          Add reference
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
          {references.map((reference, index) => (
            <motion.div
              key={reference.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <ReferenceCard
                reference={reference}
                index={index}
                view={view}
                citationStyle={citationStyle}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleStar={onToggleStar}
              />
            </motion.div>
          ))}
        </div>
      </AnimatePresence>

      <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#151621]/50 p-4 text-xs text-gray-500">
        <BookMarked size={15} className="shrink-0 text-violet-400" />
        <span>
          Citation previews automatically update when you change the
          selected citation style.
        </span>
      </div>
    </div>
  );
}

export default ReferenceGrid;
