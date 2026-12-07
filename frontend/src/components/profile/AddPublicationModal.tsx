
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, BookOpen, Save } from "lucide-react";

import type { ResearchPublication } from "./ProfilePublications";

export type PublicationFormData = Omit<ResearchPublication, "id">;

interface AddPublicationModalProps {
  onClose: () => void;
  onSave: (publication: PublicationFormData) => void;
}

function AddPublicationModal({
  onClose,
  onSave,
}: AddPublicationModalProps) {
  const currentYear = new Date().getFullYear();

  const [formData, setFormData] = useState<PublicationFormData>({
    title: "",
    journal: "",
    year: currentYear,
    type: "Journal Article",
    doi: "",
    citations: 0,
  });

  const [error, setError] = useState("");

  const handleChange = (
    field: keyof PublicationFormData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]:
        field === "year" || field === "citations"
          ? value === ""
            ? 0
            : Number(value)
          : value,
    }));

    setError("");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!formData.title.trim()) {
      setError("Please enter the publication title.");
      return;
    }

    if (!formData.journal.trim()) {
      setError("Please enter the journal or publication name.");
      return;
    }

    if (
      !Number.isInteger(formData.year) ||
      formData.year < 1000 ||
      formData.year > currentYear + 1
    ) {
      setError("Please enter a valid publication year.");
      return;
    }

    if (
      !Number.isInteger(formData.citations) ||
      formData.citations < 0
    ) {
      setError("Citation count cannot be negative.");
      return;
    }

    const doi = formData.doi.trim();

    if (
      doi &&
      !/^(10\.\d{4,9}\/\S+)$/i.test(doi)
    ) {
      setError("Enter a valid DOI, for example 10.1000/example.");
      return;
    }

    onSave({
      ...formData,
      title: formData.title.trim(),
      journal: formData.journal.trim(),
      doi,
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#151621] shadow-2xl shadow-black/50"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4 md:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                <BookOpen size={19} />
              </div>

              <div>
                <h2 className="text-base font-semibold text-white">
                  Add Publication
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add an academic contribution to your profile.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-white"
              aria-label="Close modal"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5 md:p-6">
            <div>
              <label className="mb-2 block text-xs font-medium text-gray-300">
                Publication Title *
              </label>

              <input
                value={formData.title}
                onChange={(event) =>
                  handleChange("title", event.target.value)
                }
                placeholder="Enter research paper title"
                className="w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-gray-300">
                Journal / Conference / Publisher *
              </label>

              <input
                value={formData.journal}
                onChange={(event) =>
                  handleChange("journal", event.target.value)
                }
                placeholder="Enter publication name"
                className="w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-300">
                  Publication Year *
                </label>

                <input
                  type="number"
                  min="1000"
                  max={currentYear + 1}
                  value={formData.year}
                  onChange={(event) =>
                    handleChange("year", event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/50"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-300">
                  Publication Type *
                </label>

                <select
                  value={formData.type}
                  onChange={(event) =>
                    handleChange("type", event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/50"
                >
                  <option>Journal Article</option>
                  <option>Conference Paper</option>
                  <option>Book Chapter</option>
                  <option>Book</option>
                  <option>Thesis</option>
                  <option>Preprint</option>
                  <option>Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-300">
                  DOI
                </label>

                <input
                  value={formData.doi}
                  onChange={(event) =>
                    handleChange("doi", event.target.value)
                  }
                  placeholder="10.1000/example"
                  className="w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/50"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-300">
                  Citation Count
                </label>

                <input
                  type="number"
                  min="0"
                  value={formData.citations}
                  onChange={(event) =>
                    handleChange("citations", event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/50"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-5 py-2.5 text-xs font-medium text-gray-300 transition hover:bg-white/5"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110"
              >
                <Save size={14} />
                Save Publication
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default AddPublicationModal;
