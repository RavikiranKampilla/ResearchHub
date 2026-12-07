
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Upload,
  FileCheck2,
  CloudUpload,
  Trash2,
  Sparkles,
  UserRound,
  FolderKanban,
  Loader2,
} from "lucide-react";

import type { ResearchDocument } from "./DocumentCard";

export type DocumentFormData = Omit<
  ResearchDocument,
  "id" | "downloads" | "isStarred" | "isShared" | "fileUrl"
> & {
  file?: File;
};

interface UploadDocumentModalProps {
  onClose: () => void;
  onUpload: (document: DocumentFormData) => Promise<void>;
  initialDocument?: ResearchDocument | null;
  projects: string[];
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const allowedExtensions = [
  "pdf",
  "doc",
  "docx",
  "pptx",
  "xlsx",
  "txt",
];

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10";

const defaultForm = {
  title: "",
  description: "",
  author: "",
  email: "",
  category: "Artificial Intelligence",
  project: "General Research",
};

function UploadDocumentModal({
  onClose,
  onUpload,
  initialDocument,
  projects,
}: UploadDocumentModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState(defaultForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [existingFileName, setExistingFileName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(initialDocument);

  useEffect(() => {
    if (initialDocument) {
      setForm({
        title: initialDocument.title,
        description: initialDocument.description,
        author: initialDocument.author,
        email: initialDocument.email,
        category: initialDocument.category,
        project: initialDocument.project,
      });

      setExistingFileName(
        `${initialDocument.title}.${initialDocument.fileType.toLowerCase()}`
      );
    }
  }, [initialDocument]);

  const updateField = (
    field: keyof typeof defaultForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleFileSelect = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const extension =
      file.name.split(".").pop()?.toLowerCase() || "";

    if (!allowedExtensions.includes(extension)) {
      setError(
        "Unsupported file type. Upload PDF, DOC, DOCX, PPTX, XLSX, or TXT."
      );
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 20 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedFile(file);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (
      !form.title.trim() ||
      !form.description.trim() ||
      !form.author.trim() ||
      !form.email.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(form.email)) {
      setError("Please enter a valid author email address.");
      return;
    }

    if (!selectedFile && !initialDocument) {
      setError("Please select a document to upload.");
      return;
    }

    const fileType = selectedFile
      ? selectedFile.name.split(".").pop()?.toUpperCase() || "FILE"
      : initialDocument?.fileType || "PDF";

    const fileSize = selectedFile
      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
      : initialDocument?.fileSize || "0 MB";

    const uploadDate = selectedFile
      ? new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : initialDocument?.uploadDate ||
        new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });

    setError("");
    setIsSubmitting(true);

    try {
      await onUpload({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        author: form.author.trim(),
        email: form.email.trim(),
        fileType,
        fileSize,
        uploadDate,
        file: selectedFile || undefined,
      });

      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Document operation failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ duration: 0.25 }}
          onClick={(event) => event.stopPropagation()}
          className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#11121d] shadow-2xl shadow-black/50"
        >
          {/* Header */}
          <div className="relative overflow-hidden border-b border-white/10 px-6 py-6">
            <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet-600/20 blur-3xl" />

            <div className="relative flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/15 text-violet-300">
                  <Upload size={23} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-white">
                    {isEditing ? "Edit Document" : "Upload Document"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-400">
                    Add research resources to your workspace.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            {/* File upload */}
            <div>
              <label className="mb-3 block text-sm font-medium text-gray-300">
                {isEditing ? "Replace Document File (Optional)" : "Select Document"}
                {!isEditing && (
                  <span className="text-rose-400"> *</span>
                )}
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.pptx,.xlsx,.txt"
                onChange={handleFileSelect}
                className="hidden"
                disabled={isSubmitting}
              />

              {selectedFile || existingFileName ? (
                <div className="flex items-center gap-3 rounded-xl border border-violet-400/20 bg-violet-500/5 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                    <FileCheck2 size={22} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-200">
                      {selectedFile?.name || existingFileName}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {selectedFile
                        ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                        : "Current stored document"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={removeSelectedFile}
                    disabled={isSubmitting || !selectedFile}
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                    title="Cancel replacement selection"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                  className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-violet-400/25 bg-violet-500/[0.04] px-5 py-9 text-center transition hover:border-violet-400/50 hover:bg-violet-500/[0.08] disabled:opacity-50"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
                    <CloudUpload size={28} />
                  </div>

                  <p className="mt-4 text-sm font-semibold text-gray-200">
                    Click to browse and upload
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    Supported: PDF, DOC, DOCX, PPTX, XLSX, TXT
                  </p>

                  <p className="mt-1 text-[11px] text-gray-600">
                    Maximum file size: 20 MB
                  </p>
                </button>
              )}

              {(selectedFile || existingFileName) && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                  className="mt-2 text-xs font-medium text-violet-300 hover:text-violet-200 disabled:opacity-50"
                >
                  Choose another file
                </button>
              )}
            </div>

            {/* Title */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Document Title <span className="text-rose-400">*</span>
              </label>

              <input
                value={form.title}
                onChange={(event) =>
                  updateField("title", event.target.value)
                }
                placeholder="e.g. Deep Learning in Medical Imaging"
                className={inputClass}
                disabled={isSubmitting}
              />
            </div>

            {/* Description */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Description <span className="text-rose-400">*</span>
              </label>

              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Briefly describe the document and its research significance..."
                className={`${inputClass} resize-none`}
                disabled={isSubmitting}
              />
            </div>

            {/* Author details */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                  <UserRound size={15} className="text-violet-400" />
                  Author Name *
                </label>

                <input
                  value={form.author}
                  onChange={(event) =>
                    updateField("author", event.target.value)
                  }
                  placeholder="Author name"
                  className={inputClass}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Author Email *
                </label>

                <input
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  placeholder="author@example.com"
                  className={inputClass}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* Category and project */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Research Category
                </label>

                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                  className={inputClass}
                  disabled={isSubmitting}
                >
                  <option>Artificial Intelligence</option>
                  <option>Machine Learning</option>
                  <option>Data Science</option>
                  <option>Healthcare</option>
                  <option>Cybersecurity</option>
                  <option>Cloud Computing</option>
                  <option>Research Methodology</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                  <FolderKanban size={15} className="text-violet-400" />
                  Associated Project
                </label>

                <select
                  value={form.project}
                  onChange={(event) =>
                    updateField("project", event.target.value)
                  }
                  className={inputClass}
                  disabled={isSubmitting}
                >
                  <option>General Research</option>

                  {projects.map((project) => (
                    <option key={project} value={project}>
                      {project}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Information */}
            <div className="flex gap-3 rounded-xl border border-cyan-400/15 bg-cyan-500/5 p-4">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-cyan-400" />

              <p className="text-xs leading-5 text-gray-400">
                Documents are stored through the ResearchHub backend.
                You can update document details or replace the uploaded
                file while editing.
              </p>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    {isEditing ? "Save Changes" : "Upload Document"}
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default UploadDocumentModal;
