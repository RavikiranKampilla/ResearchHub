
import { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  BookMarked,
  FileText,
  Globe,
  GraduationCap,
  Quote,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Copy,
  Star,
  CalendarDays,
  ExternalLink,
} from "lucide-react";

export interface ResearchReference {
  id: string;
  title: string;
  authors: string[];
  year: number;
  type: string;
  publication: string;
  volume: string;
  issue: string;
  pages: string;
  doi: string;
  url: string;
  abstract: string;
  keywords: string[];
  citationCount: number;
  isStarred: boolean;
  addedDate: string;
}

interface ReferenceCardProps {
  reference: ResearchReference;
  index?: number;
  view: "grid" | "list";
  citationStyle: string;
  onView: (reference: ResearchReference) => void;
  onEdit: (reference: ResearchReference) => void;
  onDelete: (reference: ResearchReference) => void;
  onToggleStar: (reference: ResearchReference) => void;
}

function getReferenceIcon(type: string) {
  switch (type) {
    case "Journal Article":
      return BookOpen;
    case "Conference Paper":
      return FileText;
    case "Book":
    case "Book Chapter":
      return BookMarked;
    case "Thesis":
      return GraduationCap;
    case "Website":
      return Globe;
    default:
      return Quote;
  }
}

function getReferenceColor(type: string) {
  switch (type) {
    case "Journal Article":
      return "bg-violet-500/10 text-violet-400";
    case "Conference Paper":
      return "bg-cyan-500/10 text-cyan-400";
    case "Book":
    case "Book Chapter":
      return "bg-emerald-500/10 text-emerald-400";
    case "Thesis":
      return "bg-amber-500/10 text-amber-400";
    case "Website":
      return "bg-blue-500/10 text-blue-400";
    default:
      return "bg-gray-500/10 text-gray-400";
  }
}

export function formatCitation(
  reference: ResearchReference,
  style: string
) {
  const authors = reference.authors.join(", ");

  if (style === "IEEE") {
    return `${authors}, "${reference.title}," ${reference.publication}, ${reference.year}.`;
  }

  if (style === "MLA 9") {
    return `${authors}. "${reference.title}." ${reference.publication}, ${reference.year}.`;
  }

  if (style === "Chicago") {
    return `${authors}. "${reference.title}." ${reference.publication} (${reference.year}).`;
  }

  if (style === "Harvard") {
    return `${authors} (${reference.year}) '${reference.title}', ${reference.publication}.`;
  }

  // APA 7 default.
  return `${authors} (${reference.year}). ${reference.title}. ${reference.publication}.${reference.doi ? ` https://doi.org/${reference.doi}` : ""}`;
}

function ReferenceCard({
  reference,
  index = 0,
  view,
  citationStyle,
  onView,
  onEdit,
  onDelete,
  onToggleStar,
}: ReferenceCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const ReferenceIcon = getReferenceIcon(reference.type);
  const colorClass = getReferenceColor(reference.type);

  const citation = formatCitation(reference, citationStyle);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard permission may be unavailable.
    }
  };

  if (view === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04 }}
        className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-4 transition hover:border-violet-500/30 md:flex-row md:items-center"
      >
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colorClass}`}
        >
          <ReferenceIcon size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <button
            onClick={() => onView(reference)}
            className="block max-w-full truncate text-left font-semibold text-white transition hover:text-violet-300"
          >
            {reference.title}
          </button>

          <p className="mt-1 truncate text-xs text-gray-500">
            {reference.authors.join(", ")}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span>{reference.publication}</span>
            <span>{reference.year}</span>
            <span>{reference.type}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleStar(reference)}
            aria-label="Toggle favorite"
            className={`rounded-lg p-2 transition ${
              reference.isStarred
                ? "text-amber-400"
                : "text-gray-500 hover:text-amber-400"
            }`}
          >
            <Star
              size={17}
              fill={reference.isStarred ? "currentColor" : "none"}
            />
          </button>

          <button
            onClick={handleCopy}
            aria-label="Copy citation"
            className="rounded-lg border border-white/[0.08] p-2 text-gray-400 transition hover:text-violet-300"
          >
            <Copy size={16} />
          </button>

          <button
            onClick={() => onView(reference)}
            aria-label="View reference"
            className="rounded-lg border border-white/[0.08] p-2 text-gray-400 transition hover:text-violet-300"
          >
            <Eye size={16} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group relative flex h-full flex-col overflow-visible rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-500/30 hover:shadow-xl hover:shadow-violet-950/10"
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${colorClass}`}
        >
          <ReferenceIcon size={23} />
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onToggleStar(reference)}
            aria-label="Toggle favorite"
            className={`rounded-lg p-2 transition ${
              reference.isStarred
                ? "text-amber-400"
                : "text-gray-500 hover:text-amber-400"
            }`}
          >
            <Star
              size={17}
              fill={reference.isStarred ? "currentColor" : "none"}
            />
          </button>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((previous) => !previous)}
              aria-label="Reference actions"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/[0.06] hover:text-white"
            >
              <MoreHorizontal size={19} />
            </button>

            {menuOpen && (
              <>
                <button
                  aria-label="Close menu"
                  className="fixed inset-0 z-20 cursor-default"
                  onClick={() => setMenuOpen(false)}
                />

                <div className="absolute right-0 top-10 z-30 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#202130] p-1.5 shadow-2xl">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onView(reference);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-300 transition hover:bg-white/[0.06]"
                  >
                    <Eye size={14} />
                    View details
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(reference);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-300 transition hover:bg-white/[0.06]"
                  >
                    <Pencil size={14} />
                    Edit reference
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      void handleCopy();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-300 transition hover:bg-white/[0.06]"
                  >
                    <Copy size={14} />
                    Copy citation
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(reference);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-rose-400 transition hover:bg-rose-500/10"
                  >
                    <Trash2 size={14} />
                    Delete reference
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5">
        <button
          onClick={() => onView(reference)}
          className="line-clamp-2 min-h-12 text-left text-base font-semibold leading-6 text-white transition hover:text-violet-300"
        >
          {reference.title}
        </button>

        <p className="mt-2 line-clamp-1 text-xs text-gray-400">
          {reference.authors.join(", ")}
        </p>

        <p className="mt-2 line-clamp-1 text-xs text-gray-500">
          {reference.publication}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${colorClass}`}
        >
          {reference.type}
        </span>

        <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[11px] text-gray-400">
          {reference.year}
        </span>
      </div>

      <div className="mt-5 rounded-xl border border-white/[0.05] bg-black/10 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
          <Quote size={12} />
          {citationStyle} Citation
        </div>

        <p className="mt-2 line-clamp-3 text-xs leading-5 text-gray-400">
          {citation}
        </p>
      </div>

      <div className="mt-auto mt-5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-[11px] text-gray-500">
          <CalendarDays size={12} />
          Added {reference.addedDate}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          {reference.url && (
            <a
              href={reference.url}
              target="_blank"
              rel="noreferrer"
              aria-label="Open source link"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/[0.06] hover:text-cyan-300"
            >
              <ExternalLink size={15} />
            </a>
          )}

          <button
            onClick={() => void handleCopy()}
            aria-label="Copy citation"
            className="flex items-center gap-1.5 rounded-lg bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20"
          >
            <Copy size={13} />
            {copied ? "Copied" : "Cite"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default ReferenceCard;
