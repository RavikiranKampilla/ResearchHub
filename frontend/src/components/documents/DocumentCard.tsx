
import { useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  FileSpreadsheet,
  FileImage,
  File,
  MoreVertical,
  Download,
  Eye,
  Pencil,
  Trash2,
  CalendarDays,
  HardDrive,
  UserRound,
  BookOpen,
  Share2,
  Star,
} from "lucide-react";

export interface ResearchDocument {
  id: string;
  title: string;
  description: string;
  author: string;
  email: string;
  category: string;
  fileType: string;
  fileSize: string;
  uploadDate: string;
  project: string;
  downloads: number;
  isStarred: boolean;
  isShared: boolean;
  fileUrl?: string;
}

interface DocumentCardProps {
  document: ResearchDocument;
  index?: number;
  view: "grid" | "list";
  isSharedWithMe?: boolean;
  onView: (document: ResearchDocument) => void;
  onEdit: (document: ResearchDocument) => void;
  onDelete: (document: ResearchDocument) => void;
  onDownload: (document: ResearchDocument) => void;
  onToggleStar: (document: ResearchDocument) => void;
}

const getFileIcon = (fileType: string) => {
  switch (fileType.toUpperCase()) {
    case "PDF":
    case "DOC":
    case "DOCX":
      return FileText;
    case "XLSX":
    case "XLS":
      return FileSpreadsheet;
    case "PNG":
    case "JPG":
    case "JPEG":
      return FileImage;
    default:
      return File;
  }
};

const getFileStyle = (fileType: string) => {
  switch (fileType.toUpperCase()) {
    case "PDF":
      return "bg-rose-500/10 text-rose-300 border-rose-400/20";
    case "DOC":
    case "DOCX":
      return "bg-blue-500/10 text-blue-300 border-blue-400/20";
    case "XLSX":
    case "XLS":
      return "bg-emerald-500/10 text-emerald-300 border-emerald-400/20";
    case "PPTX":
      return "bg-orange-500/10 text-orange-300 border-orange-400/20";
    default:
      return "bg-violet-500/10 text-violet-300 border-violet-400/20";
  }
};

function DocumentCard({
  document,
  index = 0,
  view,
  isSharedWithMe = false,
  onView,
  onEdit,
  onDelete,
  onDownload,
  onToggleStar,
}: DocumentCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const FileIcon = getFileIcon(document.fileType);
  const fileStyle = getFileStyle(document.fileType);

  const canManage = !isSharedWithMe;

  if (view === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04 }}
        className="group flex flex-col gap-4 rounded-xl border border-white/10 bg-[#151621] p-4 transition hover:border-violet-400/20 hover:bg-[#191a27] md:flex-row md:items-center"
      >
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${fileStyle}`}
        >
          <FileIcon size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onView(document)}
              className="truncate text-left text-sm font-semibold text-gray-200 transition hover:text-violet-300"
            >
              {document.title}
            </button>

            {canManage && document.isStarred && (
              <Star
                size={13}
                className="fill-amber-400 text-amber-400"
              />
            )}
          </div>

          <p className="mt-1 line-clamp-1 text-xs text-gray-500">
            {document.description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500">
            <span className="flex items-center gap-1">
              <UserRound size={12} />
              {document.author}
            </span>

            <span className="flex items-center gap-1">
              <CalendarDays size={12} />
              {document.uploadDate}
            </span>

            <span className="flex items-center gap-1">
              <HardDrive size={12} />
              {document.fileSize}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${fileStyle}`}>
              {document.fileType}
            </span>

            <span className="max-w-32 truncate rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-gray-400">
              {document.category}
            </span>

            {(document.isShared || isSharedWithMe) && (
              <span className="rounded-md border border-cyan-400/20 bg-cyan-500/10 px-2 py-1 text-[10px] text-cyan-300">
                {isSharedWithMe ? "Shared with me" : "Shared"}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {canManage && (
              <button
                type="button"
                onClick={() => onToggleStar(document)}
                title="Toggle favorite"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-amber-300"
              >
                <Star
                  size={16}
                  className={
                    document.isStarred
                      ? "fill-amber-400 text-amber-400"
                      : ""
                  }
                />
              </button>
            )}

            <button
              type="button"
              onClick={() => onView(document)}
              title="View document"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-violet-300"
            >
              <Eye size={16} />
            </button>

            <button
              type="button"
              onClick={() => onDownload(document)}
              title="Download document"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-cyan-300"
            >
              <Download size={16} />
            </button>

            {canManage && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  title="More actions"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-white"
                >
                  <MoreVertical size={17} />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-full z-30 mt-2 w-40 rounded-xl border border-white/10 bg-[#202130] p-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit(document);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-gray-300 hover:bg-white/5"
                    >
                      <Pencil size={14} />
                      Edit Details
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(document);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group relative flex flex-col rounded-2xl border border-white/10 bg-[#151621] p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-400/25 hover:shadow-xl hover:shadow-violet-950/10"
    >
      {/* Card top */}
      <div className="flex items-start justify-between">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${fileStyle}`}
        >
          <FileIcon size={24} />
        </div>

        <div className="flex items-center gap-1">
          {canManage && (
            <button
              type="button"
              onClick={() => onToggleStar(document)}
              title="Toggle favorite"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-amber-300"
            >
              <Star
                size={16}
                className={
                  document.isStarred
                    ? "fill-amber-400 text-amber-400"
                    : ""
                }
              />
            </button>
          )}

          {canManage && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                title="More actions"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-white"
              >
                <MoreVertical size={17} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full z-30 mt-2 w-40 rounded-xl border border-white/10 bg-[#202130] p-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(document);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-gray-300 hover:bg-white/5"
                  >
                    <Pencil size={14} />
                    Edit Details
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(document);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Document information */}
      <div className="mt-5 flex-1">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${fileStyle}`}>
            {document.fileType}
          </span>

          {(document.isShared || isSharedWithMe) && (
            <span className="flex items-center gap-1 rounded-md border border-cyan-400/20 bg-cyan-500/10 px-2 py-1 text-[10px] text-cyan-300">
              <Share2 size={10} />
              {isSharedWithMe ? "Shared with me" : "Shared"}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onView(document)}
          className="line-clamp-2 text-left text-base font-semibold leading-6 text-white transition hover:text-violet-300"
        >
          {document.title}
        </button>

        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-gray-500">
          {document.description}
        </p>

        <div className="mt-4 flex items-center gap-2">
          <BookOpen size={13} className="shrink-0 text-violet-400" />

          <span className="truncate text-xs text-gray-400">
            {document.category}
          </span>
        </div>

        <div className="mt-4 space-y-2 border-t border-white/5 pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <UserRound size={13} />
              Author
            </span>

            <span className="truncate text-xs text-gray-300">
              {document.author}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <CalendarDays size={13} />
              Uploaded
            </span>

            <span className="text-xs text-gray-300">
              {document.uploadDate}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <HardDrive size={13} />
              File Size
            </span>

            <span className="text-xs text-gray-300">
              {document.fileSize}
            </span>
          </div>
        </div>
      </div>

      {/* Card actions */}
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => onView(document)}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-xs font-medium text-gray-300 transition hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-violet-300"
        >
          <Eye size={14} />
          View
        </button>

        <button
          type="button"
          onClick={() => onDownload(document)}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-500/10 px-4 py-2.5 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20"
        >
          <Download size={14} />
          Download
        </button>
      </div>
    </motion.div>
  );
}

export default DocumentCard;
