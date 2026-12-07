
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Upload,
  Database,
  FileUp,
  CheckCircle2,
  Lock,
  Globe,
  Users,
} from "lucide-react";
import type { ResearchDataset } from "./DatasetCard";

export type DatasetFormData = Omit<
  ResearchDataset,
  "id" | "downloads" | "fileUrl"
> & {
  file?: File;
};

interface UploadDatasetModalProps {
  onClose: () => void;
  onUpload: (dataset: DatasetFormData) => void;
  initialDataset?: ResearchDataset | null;
  projects: string[];
}

const categories = [
  "Healthcare",
  "Machine Learning",
  "Data Science",
  "Agriculture",
  "Computer Vision",
  "Natural Language Processing",
  "Other",
];

const supportedFormats = [
  "CSV",
  "XLSX",
  "JSON",
  "ZIP",
  "TXT",
  "PARQUET",
];

function UploadDatasetModal({
  onClose,
  onUpload,
  initialDataset,
  projects,
}: UploadDatasetModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Data Science",
    fileType: "CSV",
    fileSize: "",
    records: "1000",
    columns: "10",
    author: "Rahul",
    uploadDate: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }),
    project: projects[0] ?? "General Research",
    access: "Private",
  });

  // Populate the form when editing an existing dataset.
  useEffect(() => {
    if (initialDataset) {
      setForm({
        name: initialDataset.name,
        description: initialDataset.description,
        category: initialDataset.category,
        fileType: initialDataset.fileType,
        fileSize: initialDataset.fileSize,
        records: String(initialDataset.records),
        columns: String(initialDataset.columns),
        author: initialDataset.author,
        uploadDate: initialDataset.uploadDate,
        project: initialDataset.project,
        access: initialDataset.access,
      });
    }
  }, [initialDataset]);

  // Synchronize the project selection when projects load from the backend.
  useEffect(() => {
    if (!initialDataset && projects.length > 0) {
      setForm((previous) => ({
        ...previous,
        project: projects.includes(previous.project)
          ? previous.project
          : projects[0],
      }));
    }
  }, [projects, initialDataset]);

  const updateField = (field: string, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Validate and process the selected file.
  const processFile = (file: File) => {
    const extension = file.name.split(".").pop()?.toUpperCase() ?? "";

    if (!supportedFormats.includes(extension)) {
      setError(
        "Unsupported file format. Please select CSV, XLSX, JSON, ZIP, TXT, or PARQUET."
      );
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setError("File size must be less than 100 MB.");
      return;
    }

    setError("");
    setSelectedFile(file);

    const sizeInMB = file.size / (1024 * 1024);

    const formattedSize =
      sizeInMB >= 1
        ? `${sizeInMB.toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;

    setForm((previous) => ({
      ...previous,
      name: previous.name || file.name.replace(/\.[^/.]+$/, ""),
      fileType: extension,
      fileSize: formattedSize,
    }));
  };

  // Submit dataset metadata and the optional file.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Please enter a dataset name.");
      return;
    }

    if (!initialDataset && !selectedFile) {
      setError("Please select a dataset file to upload.");
      return;
    }

    if (!form.fileSize.trim()) {
      setError("Please select a dataset file.");
      return;
    }

    const records = Number(form.records);
    const columns = Number(form.columns);

    if (
      !Number.isSafeInteger(records) ||
      records < 0 ||
      !Number.isSafeInteger(columns) ||
      columns < 0
    ) {
      setError("Records and columns must be valid non-negative numbers.");
      return;
    }

    onUpload({
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      fileType: form.fileType,
      fileSize: form.fileSize,
      records,
      columns,
      author: form.author.trim() || "Researcher",
      uploadDate: form.uploadDate,
      project: form.project,
      access: form.access,
      file: selectedFile ?? undefined,
    });
  };

  const inputClass =
    "w-full rounded-xl border border-white/[0.08] bg-[#11121c] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10";

  const labelClass =
    "mb-2 block text-xs font-medium text-gray-400";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm md:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          transition={{ duration: 0.22 }}
          className="custom-scrollbar max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151621] shadow-2xl shadow-black/50"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-[#151621]/95 px-6 py-5 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10">
                <Database size={21} className="text-violet-400" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-white">
                  {initialDataset ? "Edit Dataset" : "Upload Dataset"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add research data to your workspace
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/[0.06] hover:text-white"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            <div>
              <label className={labelClass}>
                Dataset File
              </label>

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
                className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition ${
                  dragging
                    ? "border-violet-400 bg-violet-500/10"
                    : "border-white/15 bg-[#11121c] hover:border-violet-500/40 hover:bg-violet-500/[0.04]"
                }`}
              >
                {selectedFile ? (
                  <>
                    <CheckCircle2
                      size={30}
                      className="text-emerald-400"
                    />
                    <p className="mt-3 max-w-full truncate text-sm font-semibold text-white">
                      {selectedFile.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                    <span className="mt-3 text-xs text-violet-400">
                      Click to replace file
                    </span>
                  </>
                ) : (
                  <>
                    <FileUp size={30} className="text-violet-400" />
                    <p className="mt-3 text-sm font-semibold text-white">
                      {initialDataset
                        ? "Choose a replacement file"
                        : "Drop your dataset here or browse"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      CSV, XLSX, JSON, ZIP, TXT, PARQUET · Max 100 MB
                    </p>
                    {initialDataset && (
                      <span className="mt-2 text-xs text-gray-500">
                        Leave empty to keep the existing file
                      </span>
                    )}
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>
                  Dataset Name *
                </label>
                <input
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="e.g. Healthcare Patient Records"
                  className={inputClass}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe the dataset and its research purpose..."
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                  className={inputClass}
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Research Project
                </label>
                <select
                  value={form.project}
                  onChange={(event) =>
                    updateField("project", event.target.value)
                  }
                  className={inputClass}
                >
                  {projects.map((project) => (
                    <option key={project}>{project}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Number of Records
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.records}
                  onChange={(event) =>
                    updateField("records", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Number of Columns
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.columns}
                  onChange={(event) =>
                    updateField("columns", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Uploaded By
                </label>
                <input
                  value={form.author}
                  onChange={(event) =>
                    updateField("author", event.target.value)
                  }
                  placeholder="Researcher name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Access Permission
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "Private", icon: Lock },
                    { value: "Shared", icon: Users },
                    { value: "Public", icon: Globe },
                  ].map((option) => {
                    const Icon = option.icon;
                    const active = form.access === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          updateField("access", option.value)
                        }
                        className={`flex flex-col items-center gap-2 rounded-xl border py-3 text-xs transition ${
                          active
                            ? "border-violet-500/40 bg-violet-500/10 text-violet-300"
                            : "border-white/[0.07] bg-[#11121c] text-gray-500 hover:text-white"
                        }`}
                      >
                        <Icon size={16} />
                        {option.value}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/[0.07] pt-5 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-400 transition hover:bg-white/[0.05] hover:text-white"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:opacity-90"
              >
                <Upload size={16} />
                {initialDataset ? "Save Changes" : "Upload Dataset"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default UploadDatasetModal;
