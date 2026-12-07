
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Database,
  FileSpreadsheet,
  FileJson,
  FileArchive,
  FileText,
  Download,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Share2,
  CalendarDays,
  HardDrive,
  Rows3,
  Lock,
  Globe,
  Users,
} from "lucide-react";

export interface ResearchDataset {
  id: string;
  name: string;
  description: string;
  category: string;
  fileType: string;
  fileSize: string;
  records: number;
  columns: number;
  author: string;
  uploadDate: string;
  project: string;
  downloads: number;
  access: string;
  fileUrl?: string;
}

interface DatasetCardProps {
  dataset: ResearchDataset;
  index?: number;
  view: "grid" | "list";
  onView: (dataset: ResearchDataset) => void;
  onEdit: (dataset: ResearchDataset) => void;
  onDelete: (dataset: ResearchDataset) => void;
  onDownload: (dataset: ResearchDataset) => void;
  onShare: (dataset: ResearchDataset) => void;
}

function getFileIcon(fileType: string) {
  const type = fileType.toUpperCase();

  if (type === "CSV" || type === "XLSX") {
    return FileSpreadsheet;
  }

  if (type === "JSON") {
    return FileJson;
  }

  if (type === "ZIP") {
    return FileArchive;
  }

  if (type === "TXT") {
    return FileText;
  }

  return Database;
}

function getFileStyle(fileType: string) {
  const type = fileType.toUpperCase();

  if (type === "CSV" || type === "XLSX") {
    return "bg-emerald-500/10 text-emerald-400";
  }

  if (type === "JSON") {
    return "bg-amber-500/10 text-amber-400";
  }

  if (type === "ZIP") {
    return "bg-violet-500/10 text-violet-400";
  }

  if (type === "TXT") {
    return "bg-cyan-500/10 text-cyan-400";
  }

  return "bg-indigo-500/10 text-indigo-400";
}

function DatasetCard({
  dataset,
  index = 0,
  view,
  onView,
  onEdit,
  onDelete,
  onDownload,
  onShare,
}: DatasetCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const FileIcon = getFileIcon(dataset.fileType);
  const fileStyle = getFileStyle(dataset.fileType);

  const accessConfig: Record<
    string,
    { icon: typeof Lock; color: string; label: string }
  > = {
    Public: {
      icon: Globe,
      color: "text-emerald-400 bg-emerald-500/10",
      label: "Public",
    },
    Shared: {
      icon: Users,
      color: "text-cyan-400 bg-cyan-500/10",
      label: "Shared",
    },
    Private: {
      icon: Lock,
      color: "text-amber-400 bg-amber-500/10",
      label: "Private",
    },
  };

  const access = accessConfig[dataset.access] ?? accessConfig.Private;
  const AccessIcon = access.icon;

  if (view === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04 }}
        className="group relative flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-4 transition hover:border-violet-500/30 md:flex-row md:items-center"
      >
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${fileStyle}`}
        >
          <FileIcon size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <button
            onClick={() => onView(dataset)}
            className="block max-w-full truncate text-left font-semibold text-white transition hover:text-violet-300"
          >
            {dataset.name}
          </button>

          <p className="mt-1 truncate text-xs text-gray-500">
            {dataset.description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span>{dataset.fileType}</span>
            <span>{dataset.fileSize}</span>
            <span>{dataset.records.toLocaleString()} records</span>
            <span>{dataset.project}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs ${access.color}`}
          >
            <AccessIcon size={13} />
            {access.label}
          </span>

          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <Download size={14} />
            {dataset.downloads}
          </span>

          <button
            onClick={() => onView(dataset)}
            aria-label="View dataset"
            className="rounded-lg border border-white/[0.08] p-2 text-gray-400 transition hover:border-violet-500/30 hover:text-violet-300"
          >
            <Eye size={16} />
          </button>

          <button
            onClick={() => onDownload(dataset)}
            aria-label="Download dataset"
            className="rounded-lg border border-white/[0.08] p-2 text-gray-400 transition hover:border-violet-500/30 hover:text-violet-300"
          >
            <Download size={16} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group relative flex h-full flex-col overflow-visible rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-500/30 hover:shadow-xl hover:shadow-violet-950/10"
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${fileStyle}`}
        >
          <FileIcon size={23} />
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((previous) => !previous)}
            aria-label="Dataset actions"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-white/[0.06] hover:text-white"
          >
            <MoreHorizontal size={19} />
          </button>

          {menuOpen && (
            <>
              <button
                aria-label="Close dataset menu"
                className="fixed inset-0 z-20 cursor-default"
                onClick={() => setMenuOpen(false)}
              />

              <div className="absolute right-0 top-10 z-30 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#202130] p-1.5 shadow-2xl">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onView(dataset);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-300 transition hover:bg-white/[0.06]"
                >
                  <Eye size={14} />
                  View details
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(dataset);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-300 transition hover:bg-white/[0.06]"
                >
                  <Pencil size={14} />
                  Edit dataset
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onShare(dataset);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-300 transition hover:bg-white/[0.06]"
                >
                  <Share2 size={14} />
                  Manage access
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(dataset);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-rose-400 transition hover:bg-rose-500/10"
                >
                  <Trash2 size={14} />
                  Delete dataset
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-5">
        <button
          onClick={() => onView(dataset)}
          className="line-clamp-1 text-left text-base font-semibold text-white transition hover:text-violet-300"
        >
          {dataset.name}
        </button>

        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-gray-500">
          {dataset.description}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[11px] text-gray-400">
          {dataset.category}
        </span>

        <span
          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${fileStyle}`}
        >
          {dataset.fileType}
        </span>

        <span
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] ${access.color}`}
        >
          <AccessIcon size={11} />
          {access.label}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.05] bg-black/10 p-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
            <Rows3 size={12} />
            Records
          </p>

          <p className="mt-1 text-sm font-semibold text-white">
            {dataset.records.toLocaleString()}
          </p>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
            <HardDrive size={12} />
            File size
          </p>

          <p className="mt-1 text-sm font-semibold text-white">
            {dataset.fileSize}
          </p>
        </div>
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between border-t border-white/[0.06] pt-4">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-gray-300">
              {dataset.author}
            </p>

            <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-600">
              <CalendarDays size={11} />
              {dataset.uploadDate}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onShare(dataset)}
              aria-label="Manage dataset access"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/[0.06] hover:text-cyan-300"
            >
              <Share2 size={16} />
            </button>

            <button
              onClick={() => onDownload(dataset)}
              aria-label="Download dataset"
              className="rounded-lg bg-violet-500/10 p-2.5 text-violet-300 transition hover:bg-violet-500/20"
            >
              <Download size={16} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default DatasetCard;
