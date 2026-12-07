
import { motion } from "framer-motion";
import {
  FileSearch,
  FilePlus2,
  FolderOpen,
  Sparkles,
} from "lucide-react";

import DocumentCard, {
  type ResearchDocument,
} from "./DocumentCard";

interface DocumentGridProps {
  documents: ResearchDocument[];
  view: "grid" | "list";
  isSharedWithMe?: boolean;
  onView: (document: ResearchDocument) => void;
  onEdit: (document: ResearchDocument) => void;
  onDelete: (document: ResearchDocument) => void;
  onDownload: (document: ResearchDocument) => void;
  onToggleStar: (document: ResearchDocument) => void;
  onUpload: () => void;
}

function DocumentGrid({
  documents,
  view,
  isSharedWithMe = false,
  onView,
  onEdit,
  onDelete,
  onDownload,
  onToggleStar,
  onUpload,
}: DocumentGridProps) {
  if (documents.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#151621]/60 px-6 py-12 text-center"
      >
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-violet-500/20 blur-2xl" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
            <FileSearch size={34} />
          </div>
        </div>

        <h3 className="mt-6 text-lg font-semibold text-white">
          {isSharedWithMe
            ? "No shared documents yet"
            : "No documents found"}
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
          {isSharedWithMe
            ? "Documents shared with you by other ResearchHub users will appear here."
            : "We couldn't find any documents matching your search or filters. Try changing your filters or upload a new research document."}
        </p>

        {!isSharedWithMe && (
          <button
            type="button"
            onClick={onUpload}
            className="mt-6 flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110"
          >
            <FilePlus2 size={17} />
            Upload Document
          </button>
        )}
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            {isSharedWithMe
              ? "Documents Shared With Me"
              : "Research Documents"}
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            {documents.length}{" "}
            {documents.length === 1 ? "document" : "documents"} found
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#151621] px-3 py-2">
          <FolderOpen size={14} className="text-violet-400" />
          <span className="text-xs text-gray-400">
            {isSharedWithMe ? "Shared Library" : "Research Library"}
          </span>
          <Sparkles size={13} className="text-violet-400" />
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((document, index) => (
            <DocumentCard
              key={document.id}
              document={document}
              index={index}
              view="grid"
              isSharedWithMe={isSharedWithMe}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onDownload={onDownload}
              onToggleStar={onToggleStar}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((document, index) => (
            <DocumentCard
              key={document.id}
              document={document}
              index={index}
              view="list"
              isSharedWithMe={isSharedWithMe}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onDownload={onDownload}
              onToggleStar={onToggleStar}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default DocumentGrid;
