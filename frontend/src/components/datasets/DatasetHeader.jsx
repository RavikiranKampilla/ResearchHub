
import { Database, HardDrive, Upload } from "lucide-react";

function DatasetHeader({ totalDatasets, storageUsed, onUpload }) {
  const stats = [
    { label: "Total datasets", value: totalDatasets.toLocaleString(), icon: Database },
    { label: "Storage used", value: `${storageUsed.toFixed(2)} GB`, icon: HardDrive },
  ];

  return (
    <header className="space-y-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
            Research data library
          </p>

          <h1 className="font-heading text-2xl font-bold text-white md:text-3xl">
            Datasets
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
            Research files associated with projects you can access.
          </p>
        </div>


        <button type="button" onClick={onUpload} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold !text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:brightness-110">
          <Upload size={17}/>
          Upload Dataset
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-white/10 bg-[#151621] p-5 transition hover:border-violet-400/20"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">{label}</p>

              <span className="rounded-xl bg-violet-500/10 p-3 text-violet-300">
                <Icon size={21} />
              </span>
            </div>

            <p className="mt-4 text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>
    </header>
  );
}

export default DatasetHeader;
