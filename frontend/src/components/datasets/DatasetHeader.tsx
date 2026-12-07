
import {
  Database,
  HardDrive,
  Share2,
  Upload,
  FileSpreadsheet,
} from "lucide-react";
import { motion } from "framer-motion";

interface DatasetHeaderProps {
  totalDatasets: number;
  sharedDatasets: number;
  totalRecords: number;
  storageUsed: number;
  storageLimit: number;
  onUpload: () => void;
}

function DatasetHeader({
  totalDatasets,
  sharedDatasets,
  totalRecords,
  storageUsed,
  storageLimit,
  onUpload,
}: DatasetHeaderProps) {
  const stats = [
    {
      label: "Total Datasets",
      value: totalDatasets.toString(),
      icon: Database,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
    {
      label: "Shared Datasets",
      value: sharedDatasets.toString(),
      icon: Share2,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
    },
    {
      label: "Total Records",
      value: totalRecords.toLocaleString(),
      icon: FileSpreadsheet,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Storage Used",
      value: `${storageUsed.toFixed(1)} GB`,
      icon: HardDrive,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
  ];

  const storagePercentage = Math.min(
    (storageUsed / Math.max(storageLimit, 1)) * 100,
    100
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Research Data Library
            </span>
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            Datasets
            <span className="ml-3 text-violet-400">.</span>
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
            Discover, organize, and share research datasets across
            your collaborative projects.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={onUpload}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:shadow-violet-500/20"
        >
          <Upload size={17} />
          Upload Dataset
        </motion.button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-5 transition hover:border-violet-500/20"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">{stat.label}</p>
                <div className={`rounded-xl p-2.5 ${stat.bg}`}>
                  <Icon size={18} className={stat.color} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold tracking-tight text-white">
                {stat.value}
              </p>
            </motion.div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              Dataset Storage
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Your research data storage consumption
            </p>
          </div>

          <span className="text-sm font-semibold text-violet-300">
            {storageUsed.toFixed(1)} / {storageLimit} GB
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${storagePercentage}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
          />
        </div>

        <p className="mt-2 text-right text-xs text-gray-500">
          {storagePercentage.toFixed(1)}% used
        </p>
      </div>
    </div>
  );
}

export default DatasetHeader;
