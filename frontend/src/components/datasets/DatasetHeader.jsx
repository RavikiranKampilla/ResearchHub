import { Database, HardDrive, Upload } from "lucide-react";

function DatasetHeader({ totalDatasets, storageUsed, onUpload }) {
  const stats = [
    { label: "Total datasets", value: totalDatasets.toLocaleString(), icon: Database },
    { label: "Storage used", value: `${storageUsed.toFixed(2)} GB`, icon: HardDrive },
  ];

  return (
    <header className="space-y-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-500">
            Research data library
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Datasets</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Research files associated with projects you can access.
          </p>
        </div>
        <button
          type="button"
          onClick={onUpload}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <Upload size={17} />
          Upload dataset
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          </div>
        ))}
      </div>
    </header>
  );
}

export default DatasetHeader;
