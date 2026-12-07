import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Database, FileUp, Loader2, Upload, X } from "lucide-react";

const supportedFormats = ["CSV", "XLSX", "JSON", "ZIP", "TXT", "PARQUET"];

function UploadDatasetModal({ onClose, onUpload, projects }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({ description: "", project: projects[0]?.id ?? "" });

  const processFile = (file) => {
    const extension = file.name.split(".").pop()?.toUpperCase() ?? "";
    if (!supportedFormats.includes(extension)) {
      setError("Choose a CSV, XLSX, JSON, ZIP, TXT, or PARQUET file.");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError("File size must be less than 100 MB.");
      return;
    }
    setError("");
    setSelectedFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError("Select a dataset file to upload.");
      return;
    }
    if (!form.project) {
      setError("Select a project before uploading.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await onUpload({
        description: form.description.trim(),
        project: form.project,
        file: selectedFile,
      });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Dataset upload failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400";
  const labelClass = "mb-2 block text-xs font-medium text-slate-600";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm md:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isSubmitting) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Database size={21} />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Upload dataset</h2>
                <p className="mt-1 text-xs text-slate-500">Add a file to one of your accessible projects</p>
              </div>
            </div>
            <button type="button" onClick={onClose} disabled={isSubmitting} aria-label="Close modal" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            <div>
              <label className={labelClass}>Dataset file</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.json,.zip,.txt,.parquet"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) processFile(file);
                }}
              />
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  const file = event.dataTransfer.files?.[0];
                  if (file) processFile(file);
                }}
                className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition ${dragging ? "border-indigo-400 bg-indigo-50" : "border-slate-300 bg-slate-50 hover:border-indigo-300"}`}
              >
                {selectedFile ? (
                  <>
                    <CheckCircle2 size={30} className="text-emerald-600" />
                    <p className="mt-3 max-w-full truncate text-sm font-semibold text-slate-900">{selectedFile.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </>
                ) : (
                  <>
                    <FileUp size={30} className="text-indigo-600" />
                    <p className="mt-3 text-sm font-semibold text-slate-900">Drop a dataset here or browse</p>
                    <p className="mt-1 text-xs text-slate-500">CSV, XLSX, JSON, ZIP, TXT, PARQUET · Max 100 MB</p>
                  </>
                )}
              </button>
            </div>

            <div>
              <label className={labelClass} htmlFor="dataset-project">Research project</label>
              <select
                id="dataset-project"
                required
                value={form.project}
                onChange={(event) => setForm((current) => ({ ...current, project: event.target.value }))}
                className={inputClass}
                disabled={isSubmitting}
              >
                <option value="">Select a project</option>
                {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="dataset-description">Description</label>
              <textarea
                id="dataset-description"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="Describe this dataset and its research purpose."
                rows={3}
                className={`${inputClass} resize-none`}
                disabled={isSubmitting}
              />
            </div>

            <p className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-xs leading-5 text-slate-600">
              The file and description will be sent to the ResearchHub backend. If the service is unavailable, the upload will fail without saving local placeholder data.
            </p>

            {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
              <button type="button" onClick={onClose} disabled={isSubmitting} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting || !projects.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                {isSubmitting ? "Uploading..." : "Upload dataset"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default UploadDatasetModal;
