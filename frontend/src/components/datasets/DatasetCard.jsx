import { motion } from "framer-motion";
import { CalendarDays, Database, Download, Eye, FileSpreadsheet, FileText, Trash2 } from "lucide-react";

function DatasetCard({ dataset, index = 0, view, onView, onDelete, onDownload }) {
  const FileIcon = ["CSV", "XLSX"].includes(dataset.fileType) ? FileSpreadsheet : FileText;
  const fileStyle = ["CSV", "XLSX"].includes(dataset.fileType)
    ? "bg-emerald-50 text-emerald-600"
    : "bg-indigo-50 text-indigo-600";
  const dateLabel = dataset.uploadDate ? `Uploaded ${dataset.uploadDate}` : "Upload date unavailable";

  if (view === "list") {
    return (
      <motion.article
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.03 }}
        className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center"
      >
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${fileStyle}`}>
          <FileIcon size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => onView(dataset)} className="block max-w-full truncate text-left font-semibold text-slate-900 hover:text-indigo-600">
            {dataset.name}
          </button>
          <p className="mt-1 truncate text-xs text-slate-500">{dataset.description || "No description provided."}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>{dataset.fileType}</span>
            <span>{dataset.fileSize}</span>
            <span>{dataset.project}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onView(dataset)} aria-label="View dataset" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-indigo-600">
            <Eye size={16} />
          </button>
          <button type="button" onClick={() => onDownload(dataset)} aria-label="Download dataset" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-indigo-600">
            <Download size={16} />
          </button>
          <button type="button" onClick={() => onDelete(dataset)} aria-label="Delete dataset" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-rose-600">
            <Trash2 size={16} />
          </button>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-12 w-12 place-items-center rounded-xl ${fileStyle}`}>
          {dataset.fileType ? <FileIcon size={22} /> : <Database size={22} />}
        </span>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
          {dataset.fileType}
        </span>
      </div>

      <div className="mt-5">
        <button type="button" onClick={() => onView(dataset)} className="line-clamp-1 text-left text-base font-semibold text-slate-900 hover:text-indigo-600">
          {dataset.name}
        </button>
        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
          {dataset.description || "No description provided."}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
        <div>
          <p className="text-[11px] text-slate-500">File size</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">{dataset.fileSize}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500">Project</p>
          <p className="mt-1 truncate text-sm font-semibold text-slate-800">{dataset.project}</p>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-5">
        <div className="min-w-0">
          {dataset.uploadedBy && <p className="truncate text-xs font-medium text-slate-700">{dataset.uploadedBy}</p>}
          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
            <CalendarDays size={11} />
            {dateLabel}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onDelete(dataset)} aria-label="Delete dataset" className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
            <Trash2 size={16} />
          </button>
          <button type="button" onClick={() => onDownload(dataset)} aria-label="Download dataset" className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600 hover:bg-indigo-100">
            <Download size={16} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export default DatasetCard;
