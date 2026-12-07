
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  BookOpen,
  Plus,
  Trash2,
  FileText,
  Link2,
  Tag,
  UserRound,
} from "lucide-react";

import type { ResearchReference } from "./ReferenceCard";

export type ReferenceFormData = Omit<
  ResearchReference,
  "id" | "citationCount" | "isStarred" | "addedDate"
>;

interface AddReferenceModalProps {
  onClose: () => void;
  onSave: (reference: ReferenceFormData) => void;
  initialReference?: ResearchReference | null;
}

const referenceTypes = [
  "Journal Article",
  "Conference Paper",
  "Book",
  "Book Chapter",
  "Thesis",
  "Website",
  "Preprint",
];

function AddReferenceModal({
  onClose,
  onSave,
  initialReference,
}: AddReferenceModalProps) {
  const [authors, setAuthors] = useState<string[]>([""]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    year: new Date().getFullYear().toString(),
    type: "Journal Article",
    publication: "",
    volume: "",
    issue: "",
    pages: "",
    doi: "",
    url: "",
    abstract: "",
  });

  useEffect(() => {
    if (initialReference) {
      setForm({
        title: initialReference.title,
        year: String(initialReference.year),
        type: initialReference.type,
        publication: initialReference.publication,
        volume: initialReference.volume,
        issue: initialReference.issue,
        pages: initialReference.pages,
        doi: initialReference.doi,
        url: initialReference.url,
        abstract: initialReference.abstract,
      });

      setAuthors(
        initialReference.authors.length
          ? initialReference.authors
          : [""]
      );

      setKeywords(initialReference.keywords);
    }
  }, [initialReference]);

  const updateField = (field: string, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const addAuthor = () => {
    setAuthors((previous) => [...previous, ""]);
  };

  const updateAuthor = (index: number, value: string) => {
    setAuthors((previous) =>
      previous.map((author, i) => (i === index ? value : author))
    );
  };

  const removeAuthor = (index: number) => {
    setAuthors((previous) =>
      previous.length === 1
        ? [""]
        : previous.filter((_, i) => i !== index)
    );
  };

  const addKeyword = () => {
    const keyword = keywordInput.trim();

    if (
      keyword &&
      !keywords.some(
        (item) => item.toLowerCase() === keyword.toLowerCase()
      )
    ) {
      setKeywords((previous) => [...previous, keyword]);
    }

    setKeywordInput("");
  };

  const removeKeyword = (keyword: string) => {
    setKeywords((previous) =>
      previous.filter((item) => item !== keyword)
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const year = Number(form.year);
    const currentYear = new Date().getFullYear();

    if (
      !Number.isInteger(year) ||
      year < 1000 ||
      year > currentYear + 1
    ) {
      setError("Please enter a valid publication year.");
      return;
    }

    const validAuthors = authors
      .map((author) => author.trim())
      .filter(Boolean);

    if (validAuthors.length === 0) {
      setError("Please add at least one author.");
      return;
    }

    if (!form.title.trim() || !form.publication.trim()) {
      setError("Please enter the title and publication/source.");
      return;
    }

    if (form.url.trim()) {
      try {
        const parsedUrl = new URL(form.url.trim());

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Invalid protocol");
        }
      } catch {
        setError("Please enter a valid HTTP or HTTPS source URL.");
        return;
      }
    }

    if (form.doi.trim() && /\s/.test(form.doi.trim())) {
      setError("Please enter a valid DOI without spaces.");
      return;
    }

    onSave({
      title: form.title.trim(),
      authors: validAuthors,
      year,
      type: form.type,
      publication: form.publication.trim(),
      volume: form.volume.trim(),
      issue: form.issue.trim(),
      pages: form.pages.trim(),
      doi: form.doi.trim(),
      url: form.url.trim(),
      abstract: form.abstract.trim(),
      keywords,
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
          className="custom-scrollbar max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151621] shadow-2xl shadow-black/50"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-[#151621]/95 px-6 py-5 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10">
                <BookOpen size={21} className="text-violet-400" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-white">
                  {initialReference ? "Edit Reference" : "Add Reference"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add scholarly publication details to your library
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
              <div className="mb-4 flex items-center gap-2">
                <FileText size={16} className="text-violet-400" />
                <h3 className="text-sm font-semibold text-white">
                  Publication Information
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={labelClass}>
                    Publication Title *
                  </label>
                  <input
                    value={form.title}
                    onChange={(event) =>
                      updateField("title", event.target.value)
                    }
                    placeholder="Enter research paper or publication title"
                    className={inputClass}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Reference Type *
                    </label>
                    <select
                      value={form.type}
                      onChange={(event) =>
                        updateField("type", event.target.value)
                      }
                      className={inputClass}
                    >
                      {referenceTypes.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Publication Year *
                    </label>
                    <input
                      type="number"
                      min="1000"
                      max={new Date().getFullYear() + 1}
                      value={form.year}
                      onChange={(event) =>
                        updateField("year", event.target.value)
                      }
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Journal / Conference / Publisher *
                  </label>
                  <input
                    value={form.publication}
                    onChange={(event) =>
                      updateField("publication", event.target.value)
                    }
                    placeholder="e.g. IEEE Transactions on Neural Networks"
                    className={inputClass}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className={labelClass}>Volume</label>
                    <input
                      value={form.volume}
                      onChange={(event) =>
                        updateField("volume", event.target.value)
                      }
                      placeholder="Vol. 12"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Issue</label>
                    <input
                      value={form.issue}
                      onChange={(event) =>
                        updateField("issue", event.target.value)
                      }
                      placeholder="Issue 3"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Pages</label>
                    <input
                      value={form.pages}
                      onChange={(event) =>
                        updateField("pages", event.target.value)
                      }
                      placeholder="120-135"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserRound size={16} className="text-cyan-400" />
                  <h3 className="text-sm font-semibold text-white">
                    Authors *
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={addAuthor}
                  className="flex items-center gap-1.5 text-xs font-medium text-violet-400 transition hover:text-violet-300"
                >
                  <Plus size={14} />
                  Add author
                </button>
              </div>

              <div className="space-y-3">
                {authors.map((author, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      value={author}
                      onChange={(event) =>
                        updateAuthor(index, event.target.value)
                      }
                      placeholder={`Author ${index + 1} full name`}
                      className={inputClass}
                    />

                    <button
                      type="button"
                      onClick={() => removeAuthor(index)}
                      aria-label={`Remove author ${index + 1}`}
                      className="shrink-0 rounded-xl border border-white/[0.08] px-3 text-gray-500 transition hover:border-rose-500/30 hover:text-rose-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-6">
              <div className="mb-4 flex items-center gap-2">
                <Link2 size={16} className="text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  DOI & Source Links
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={labelClass}>DOI</label>
                  <input
                    value={form.doi}
                    onChange={(event) =>
                      updateField("doi", event.target.value)
                    }
                    placeholder="10.1109/EXAMPLE.2026.123456"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Source URL</label>
                  <input
                    type="url"
                    value={form.url}
                    onChange={(event) =>
                      updateField("url", event.target.value)
                    }
                    placeholder="https://example.com/research-paper"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-6">
              <div className="mb-4 flex items-center gap-2">
                <Tag size={16} className="text-amber-400" />
                <h3 className="text-sm font-semibold text-white">
                  Abstract & Keywords
                </h3>
              </div>

              <div>
                <label className={labelClass}>Abstract</label>
                <textarea
                  value={form.abstract}
                  onChange={(event) =>
                    updateField("abstract", event.target.value)
                  }
                  rows={4}
                  placeholder="Enter a brief summary of the publication..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="mt-4">
                <label className={labelClass}>Research Keywords</label>

                <div className="flex gap-2">
                  <input
                    value={keywordInput}
                    onChange={(event) =>
                      setKeywordInput(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addKeyword();
                      }
                    }}
                    placeholder="Type a keyword and press Enter"
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={addKeyword}
                    className="rounded-xl bg-violet-500/10 px-4 text-violet-300 transition hover:bg-violet-500/20"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                {keywords.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {keywords.map((keyword) => (
                      <span
                        key={keyword}
                        className="flex items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-500/10 px-2.5 py-1.5 text-xs text-violet-300"
                      >
                        {keyword}
                        <button
                          type="button"
                          onClick={() => removeKeyword(keyword)}
                          aria-label={`Remove ${keyword}`}
                          className="hover:text-rose-400"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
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
                <Plus size={16} />
                {initialReference ? "Save Changes" : "Add Reference"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default AddReferenceModal;
