
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Database,
  Download,
  Pencil,
  Share2,
  CalendarDays,
  HardDrive,
  Rows3,
  Columns3,
  UserRound,
  FolderKanban,
  ShieldCheck,
  Globe,
  Lock,
  Users,
  FileSpreadsheet,
  Activity,
  Clock3,
  CheckCircle2,
  Copy,
} from "lucide-react";

import type { ResearchDataset } from "./DatasetCard";

interface DatasetDetailsProps {
  dataset: ResearchDataset;
  onBack: () => void;
  onEdit: (dataset: ResearchDataset) => void;
  onDownload: (dataset: ResearchDataset) => void;
  onShare: (dataset: ResearchDataset) => void;
}

function DatasetDetails({
  dataset,
  onBack,
  onEdit,
  onDownload,
  onShare,
}: DatasetDetailsProps) {
  const accessConfig: Record<
    string,
    { icon: typeof Lock; color: string; description: string }
  > = {
    Private: {
      icon: Lock,
      color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
      description: "Only you can access this dataset.",
    },
    Shared: {
      icon: Users,
      color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
      description: "This dataset is available to selected collaborators.",
    },
    Public: {
      icon: Globe,
      color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      description: "This dataset is marked as publicly accessible.",
    },
  };

  const access =
    accessConfig[dataset.access] ?? accessConfig.Private;

  const AccessIcon = access.icon;

  const metadata = [
    {
      label: "File Format",
      value: dataset.fileType,
      icon: FileSpreadsheet,
    },
    {
      label: "File Size",
      value: dataset.fileSize,
      icon: HardDrive,
    },
    {
      label: "Records",
      value: dataset.records.toLocaleString(),
      icon: Rows3,
    },
    {
      label: "Columns",
      value: dataset.columns.toLocaleString(),
      icon: Columns3,
    },
    {
      label: "Downloads",
      value: dataset.downloads.toLocaleString(),
      icon: Download,
    },
    {
      label: "Category",
      value: dataset.category,
      icon: Database,
    },
  ];

  const copyDatasetName = async () => {
    try {
      await navigator.clipboard.writeText(dataset.name);
    } catch {
      // Clipboard access may be unavailable in some browser contexts.
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Datasets
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onShare(dataset)}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:border-cyan-500/30 hover:text-cyan-300"
          >
            <Share2 size={15} />
            Manage Access
          </button>

          <button
            onClick={() => onEdit(dataset)}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:border-violet-500/30 hover:text-violet-300"
          >
            <Pencil size={15} />
            Edit
          </button>

          <button
            onClick={() => onDownload(dataset)}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Download size={15} />
            Download
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#151621]/80"
      >
        <div className="relative overflow-hidden border-b border-white/[0.07] p-6 md:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet-600/10 blur-[90px]" />

          <div className="relative flex flex-col gap-5 md:flex-row md:items-start">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
              <Database size={30} className="text-violet-400" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                  {dataset.category}
                </span>

                <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-gray-400">
                  {dataset.fileType}
                </span>

                <span className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] ${access.color}`}>
                  <AccessIcon size={12} />
                  {dataset.access}
                </span>
              </div>

              <h1 className="mt-4 break-words font-heading text-2xl font-bold text-white md:text-3xl">
                {dataset.name}
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-400">
                {dataset.description || "No description provided for this dataset."}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-gray-500">
                <span className="flex items-center gap-2">
                  <UserRound size={14} />
                  {dataset.author}
                </span>

                <span className="flex items-center gap-2">
                  <CalendarDays size={14} />
                  Uploaded {dataset.uploadDate}
                </span>

                <span className="flex items-center gap-2">
                  <FolderKanban size={14} />
                  {dataset.project}
                </span>
              </div>
            </div>

            <button
              onClick={copyDatasetName}
              aria-label="Copy dataset name"
              className="rounded-xl border border-white/[0.08] p-3 text-gray-500 transition hover:border-violet-500/30 hover:text-violet-300"
            >
              <Copy size={17} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-white/[0.05] md:grid-cols-3 xl:grid-cols-6">
          {metadata.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="bg-[#151621] p-5"
              >
                <div className="flex items-center gap-2 text-gray-500">
                  <Icon size={15} />
                  <span className="text-xs">{item.label}</span>
                </div>

                <p className="mt-3 break-words text-lg font-semibold text-white">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <div className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-violet-400" />
              <h2 className="font-semibold text-white">
                Dataset Overview
              </h2>
            </div>

            <p className="mt-4 text-sm leading-7 text-gray-400">
              This dataset belongs to the{" "}
              <span className="font-medium text-violet-300">
                {dataset.project}
              </span>{" "}
              research project. It is categorized under{" "}
              <span className="font-medium text-white">
                {dataset.category}
              </span>{" "}
              and is stored in{" "}
              <span className="font-medium text-white">
                {dataset.fileType}
              </span>{" "}
              format.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Rows3 size={14} />
                  Total Records
                </div>
                <p className="mt-2 text-xl font-bold text-white">
                  {dataset.records.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Columns3 size={14} />
                  Total Columns
                </div>
                <p className="mt-2 text-xl font-bold text-white">
                  {dataset.columns.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-cyan-400" />
              <h2 className="font-semibold text-white">
                Access & Permissions
              </h2>
            </div>

            <div className={`mt-5 flex items-start gap-3 rounded-xl border p-4 ${access.color}`}>
              <AccessIcon size={20} className="mt-0.5 shrink-0" />

              <div>
                <p className="text-sm font-semibold">
                  {dataset.access} Access
                </p>
                <p className="mt-1 text-xs leading-5 opacity-80">
                  {access.description}
                </p>
              </div>
            </div>

            <button
              onClick={() => onShare(dataset)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] py-3 text-sm font-medium text-gray-300 transition hover:border-violet-500/30 hover:text-violet-300"
            >
              <Share2 size={15} />
              Manage Dataset Access
            </button>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <div className="flex items-center gap-2">
              <Clock3 size={18} className="text-amber-400" />
              <h2 className="font-semibold text-white">
                Dataset Activity
              </h2>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-200">
                    Dataset uploaded
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {dataset.uploadDate}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10">
                  <Download size={16} className="text-cyan-400" />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-200">
                    Download activity
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {dataset.downloads} recorded downloads
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
                  <Database size={16} className="text-violet-400" />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-200">
                    Project association
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {dataset.project}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <h2 className="text-sm font-semibold text-white">
              File Information
            </h2>

            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">File type</span>
                <span className="text-xs font-medium text-gray-300">
                  {dataset.fileType}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">File size</span>
                <span className="text-xs font-medium text-gray-300">
                  {dataset.fileSize}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">Uploaded by</span>
                <span className="text-xs font-medium text-gray-300">
                  {dataset.author}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DatasetDetails;
