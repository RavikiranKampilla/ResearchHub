
import { motion } from "framer-motion";
import {
  ArrowLeft,
  FileText,
  Download,
  Star,
  CalendarDays,
  HardDrive,
  UserRound,
  FolderKanban,
  Tag,
  Mail,
  Share2,
  Eye,
  BookOpen,
  Sparkles,
  FileCheck2,
} from "lucide-react";

import type { ResearchDocument } from "./DocumentCard";

interface DocumentDetailsProps {
  document: ResearchDocument;
  onBack: () => void;
  onEdit: (document: ResearchDocument) => void;
  onDownload: (document: ResearchDocument) => void;
  onToggleStar: (document: ResearchDocument) => void;
  readOnly?: boolean;
}

function DocumentDetails({
  document,
  onBack,
  onEdit,
  onDownload,
  onToggleStar,
  readOnly = false,
}: DocumentDetailsProps) {
  const fileColors: Record<string, string> = {
    PDF: "text-rose-300 bg-rose-500/10 border-rose-400/20",
    DOC: "text-blue-300 bg-blue-500/10 border-blue-400/20",
    DOCX: "text-blue-300 bg-blue-500/10 border-blue-400/20",
    PPTX: "text-orange-300 bg-orange-500/10 border-orange-400/20",
    XLSX: "text-emerald-300 bg-emerald-500/10 border-emerald-400/20",
  };

  const fileStyle =
    fileColors[document.fileType.toUpperCase()] ||
    "text-violet-300 bg-violet-500/10 border-violet-400/20";

  const isPreviewable =
    document.fileType.toUpperCase() === "PDF" &&
    Boolean(document.fileUrl);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-7"
    >
      {/* Navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Documents
      </button>

      {/* Document heading */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#19172d] via-[#151624] to-[#101722] p-6 md:p-8">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/15 blur-3xl" />

        <div className="relative">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="flex min-w-0 items-start gap-4">
              <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border ${fileStyle}`}>
                <FileText size={30} />
              </div>

              <div className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className={`rounded-md border px-2.5 py-1 text-[10px] font-semibold ${fileStyle}`}>
                    {document.fileType}
                  </span>

                  <span className="rounded-md border border-violet-400/20 bg-violet-500/10 px-2.5 py-1 text-[10px] text-violet-300">
                    {document.category}
                  </span>

                  {document.isShared && (
                    <span className="rounded-md border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-1 text-[10px] text-cyan-300">
                      Shared
                    </span>
                  )}
                </div>

                <h1 className="break-words text-2xl font-bold text-white md:text-3xl">
                  {document.title}
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-400">
                  {document.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1.5">
                    <UserRound size={14} />
                    {document.author}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <CalendarDays size={14} />
                    {document.uploadDate}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <HardDrive size={14} />
                    {document.fileSize}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              {!readOnly && (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleStar(document)}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10"
                  >
                    <Star
                      size={16}
                      className={document.isStarred ? "fill-amber-400 text-amber-400" : ""}
                    />
                    {document.isStarred ? "Starred" : "Favorite"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(document)}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10"
                  >
                    Edit Details
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => onDownload(document)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Download size={16} />
                Download
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Preview */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#151621] xl:col-span-2">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div className="flex items-center gap-2">
              <Eye size={17} className="text-violet-400" />
              <h2 className="font-semibold text-white">
                Document Preview
              </h2>
            </div>

            <span className="text-[11px] text-gray-500">
              {document.fileType} Document
            </span>
          </div>

          <div className="flex min-h-[420px] flex-col items-center justify-center bg-[#10111a] p-6">
            {isPreviewable ? (
              <iframe
                src={document.fileUrl}
                title={document.title}
                className="h-[600px] w-full rounded-xl border border-white/10 bg-white"
              />
            ) : (
              <>
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
                  <FileText size={38} />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-white">
                  Preview not available
                </h3>

                <p className="mt-2 max-w-sm text-center text-sm leading-6 text-gray-500">
                  {document.fileUrl
                    ? "This file type cannot be previewed here. Download the document to view its contents."
                    : "The actual file preview will be available after file storage is connected."}
                </p>

                <button
                  type="button"
                  onClick={() => onDownload(document)}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <Download size={16} />
                  Download Document
                </button>
              </>
            )}
          </div>
        </section>

        {/* Document information */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-5">
            <div className="flex items-center gap-2">
              <FileCheck2 size={17} className="text-violet-400" />
              <h2 className="font-semibold text-white">
                Document Information
              </h2>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="flex items-center gap-2 text-xs text-gray-500">
                  <Tag size={14} />
                  Category
                </p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {document.category}
                </p>
              </div>

              <div className="border-t border-white/5 pt-4">
                <p className="flex items-center gap-2 text-xs text-gray-500">
                  <FolderKanban size={14} />
                  Associated Project
                </p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {document.project}
                </p>
              </div>

              <div className="border-t border-white/5 pt-4">
                <p className="flex items-center gap-2 text-xs text-gray-500">
                  <CalendarDays size={14} />
                  Upload Date
                </p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {document.uploadDate}
                </p>
              </div>

              <div className="border-t border-white/5 pt-4">
                <p className="flex items-center gap-2 text-xs text-gray-500">
                  <HardDrive size={14} />
                  File Size
                </p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {document.fileSize}
                </p>
              </div>

              <div className="border-t border-white/5 pt-4">
                <p className="flex items-center gap-2 text-xs text-gray-500">
                  <BookOpen size={14} />
                  File Format
                </p>
                <p className="mt-2 text-sm font-medium text-gray-200">
                  {document.fileType}
                </p>
              </div>
            </div>
          </section>

          {/* Author */}
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-5">
            <div className="flex items-center gap-2">
              <UserRound size={17} className="text-cyan-400" />
              <h2 className="font-semibold text-white">
                Author Information
              </h2>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-500/15 text-sm font-bold text-cyan-300">
                {document.author
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-200">
                  {document.author}
                </p>

                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-gray-500">
                  <Mail size={12} />
                  {document.email}
                </p>
              </div>
            </div>
          </section>

          {/* Document activity */}
          <section className="rounded-2xl border border-white/10 bg-[#151621] p-5">
            <div className="flex items-center gap-2">
              <Share2 size={17} className="text-emerald-400" />
              <h2 className="font-semibold text-white">
                Document Activity
              </h2>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[0.03] p-3">
                <Eye size={16} className="text-violet-400" />
                <p className="mt-2 text-xl font-bold text-white">
                  {document.downloads}
                </p>
                <p className="text-[11px] text-gray-500">
                  Downloads
                </p>
              </div>

              <div className="rounded-xl bg-white/[0.03] p-3">
                <Star size={16} className="text-amber-400" />
                <p className="mt-2 text-sm font-bold text-white">
                  {document.isStarred ? "Favorite" : "Not starred"}
                </p>
                <p className="text-[11px] text-gray-500">
                  Your library
                </p>
              </div>
            </div>
          </section>

          {/* AI research suggestion */}
          <section className="rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-violet-300" />
              <h2 className="text-sm font-semibold text-white">
                AI Research Assistant
              </h2>
            </div>

            <p className="mt-3 text-xs leading-5 text-gray-400">
              AI-powered paper summaries, concept extraction, and
              question answering will be available when the AI
              assistant module is integrated.
            </p>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

export default DocumentDetails;
