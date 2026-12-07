
import { motion } from "framer-motion";
import {
  FileText,
  Upload,
  HardDrive,
  BookOpen,
  FileCheck2,
  Clock3,
  Sparkles,
} from "lucide-react";

interface DocumentHeaderProps {
  totalDocuments: number;
  researchPapers: number;
  sharedDocuments: number;
  storageUsed: number;
  storageLimit: number;
  onUpload: () => void;
}

function DocumentHeader({
  totalDocuments,
  researchPapers,
  sharedDocuments,
  storageUsed,
  storageLimit,
  onUpload,
}: DocumentHeaderProps) {
  const storagePercentage =
    storageLimit > 0
      ? Math.min((storageUsed / storageLimit) * 100, 100)
      : 0;

  const stats = [
    {
      label: "Total Documents",
      value: totalDocuments,
      icon: FileText,
      color: "text-violet-300",
      bg: "bg-violet-500/10",
    },
    {
      label: "Research Papers",
      value: researchPapers,
      icon: BookOpen,
      color: "text-cyan-300",
      bg: "bg-cyan-500/10",
    },
    {
      label: "Shared Documents",
      value: sharedDocuments,
      icon: FileCheck2,
      color: "text-emerald-300",
      bg: "bg-emerald-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
              Research Library
            </span>

            <Sparkles size={14} className="text-violet-400" />
          </div>

          <h1 className="font-heading text-2xl font-bold text-white md:text-3xl">
            Documents & Papers
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
            Organize research papers, manage documents, and keep
            your team's knowledge in one collaborative workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={onUpload}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          <Upload size={17} />
          Upload Document
        </button>
      </div>

      {/* Statistics and storage */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-2xl border border-white/10 bg-[#151621] p-5 transition hover:border-violet-400/20"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">
                    {stat.label}
                  </p>

                  <h3 className="mt-2 text-2xl font-bold text-white">
                    {stat.value.toString().padStart(2, "0")}
                  </h3>
                </div>

                <div className={`rounded-xl p-3 ${stat.bg} ${stat.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                In your research workspace
              </p>
            </motion.div>
          );
        })}

        {/* Storage card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24 }}
          className="rounded-2xl border border-white/10 bg-[#151621] p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Storage Used</p>

              <h3 className="mt-2 text-2xl font-bold text-white">
                {storageUsed.toFixed(1)}
                <span className="ml-1 text-sm font-medium text-gray-500">
                  GB
                </span>
              </h3>
            </div>

            <div className="rounded-xl bg-amber-500/10 p-3 text-amber-300">
              <HardDrive size={21} />
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${storagePercentage}%` }}
              transition={{ duration: 0.8 }}
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400"
            />
          </div>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11px] text-gray-500">
              {storagePercentage.toFixed(0)}% used
            </span>

            <span className="text-[11px] text-gray-500">
              {storageLimit} GB available
            </span>
          </div>
        </motion.div>
      </div>

      {/* Research library information */}
      <div className="flex flex-col gap-3 rounded-xl border border-violet-400/10 bg-gradient-to-r from-violet-500/[0.07] to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-violet-500/10 p-2.5 text-violet-300">
            <BookOpen size={19} />
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-200">
              Your Research Library
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Keep important papers and supporting documents organized.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Clock3 size={14} />
          <span>Manage your research resources</span>
        </div>
      </div>
    </div>
  );
}

export default DocumentHeader;
