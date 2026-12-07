import { ArrowLeft, CalendarDays, Database, Download, FileText, HardDrive, Trash2 } from "lucide-react";

function DatasetDetails({ dataset, onBack, onDelete, onDownload }) {
  const metadata = [
    { label: "File format", value: dataset.fileType, icon: FileText },
    { label: "File size", value: dataset.fileSize, icon: HardDrive },
    { label: "Project", value: dataset.project, icon: Database },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-indigo-600">
          <ArrowLeft size={17} />
          Back to datasets
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onDelete(dataset)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:border-rose-200 hover:text-rose-600">
            <Trash2 size={15} />
            Delete
          </button>
          <button type="button" onClick={() => onDownload(dataset)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            <Download size={15} />
            Download
          </button>
        </div>
      </div>

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6 md:p-8">
          <div className="flex flex-col gap-5 md:flex-row">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Database size={30} />
            </span>
            <div className="min-w-0 flex-1">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{dataset.fileType}</span>
              <h1 className="mt-4 break-words text-2xl font-bold text-slate-900">{dataset.name}</h1>
              <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {dataset.description || "No description provided."}
              </p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-500">
                {dataset.uploadedBy && <span>{dataset.uploadedBy}</span>}
                {dataset.uploadDate && (
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays size={14} />
                    Uploaded {dataset.uploadDate}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-px bg-slate-100 sm:grid-cols-3">
          {metadata.map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-white p-5">
              <div className="flex items-center gap-2 text-slate-500">
                <Icon size={15} />
                <span className="text-xs">{label}</span>
              </div>
              <p className="mt-3 break-words text-sm font-semibold text-slate-900">{value || "Not available"}</p>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}

export default DatasetDetails;
