
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  BookMarked,
  Quote,
  Star,
  Tag,
  UserRound,
  Library,
  Hash,
  CheckCircle2,
} from "lucide-react";

import {
  formatCitation,
  type ResearchReference,
} from "./ReferenceCard";

interface ReferenceDetailsProps {
  reference: ResearchReference;
  citationStyle: string;
  onBack: () => void;
  onEdit: (reference: ResearchReference) => void;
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

function ReferenceDetails({
  reference,
  citationStyle,
  onBack,
  onEdit,
  onToggleStar,
}: ReferenceDetailsProps) {
  const [copied, setCopied] = useState(false);

  const ReferenceIcon = getReferenceIcon(reference.type);
  const citation = formatCitation(reference, citationStyle);

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const metadata = [
    { label: "Publication Year", value: String(reference.year), icon: CalendarDays },
    { label: "Reference Type", value: reference.type, icon: Library },
    { label: "Publication", value: reference.publication, icon: BookOpen },
    { label: "Volume", value: reference.volume || "Not specified", icon: Hash },
    { label: "Issue", value: reference.issue || "Not specified", icon: Hash },
    { label: "Pages", value: reference.pages || "Not specified", icon: FileText },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to References
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onToggleStar(reference)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${
              reference.isStarred
                ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
                : "border-white/10 text-gray-300 hover:text-amber-400"
            }`}
          >
            <Star
              size={15}
              fill={reference.isStarred ? "currentColor" : "none"}
            />
            {reference.isStarred ? "Favorited" : "Add Favorite"}
          </button>

          <button
            onClick={() => onEdit(reference)}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:border-violet-500/30 hover:text-violet-300"
          >
            Edit Reference
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#151621]/80"
      >
        <div className="relative overflow-hidden border-b border-white/[0.07] p-6 md:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet-600/10 blur-[90px]" />

          <div className="relative flex flex-col gap-5 md:flex-row md:items-start">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
              <ReferenceIcon size={30} className="text-violet-400" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-300">
                  {reference.type}
                </span>

                <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-gray-400">
                  {reference.year}
                </span>
              </div>

              <h1 className="mt-4 break-words font-heading text-2xl font-bold leading-tight text-white md:text-3xl">
                {reference.title}
              </h1>

              <div className="mt-4 flex items-start gap-2 text-sm text-gray-400">
                <UserRound size={16} className="mt-0.5 shrink-0 text-violet-400" />
                <div className="flex flex-wrap gap-x-2 gap-y-1">
                  {reference.authors.map((author, index) => (
                    <span key={`${author}-${index}`}>
                      {author}
                      {index < reference.authors.length - 1 ? "," : ""}
                    </span>
                  ))}
                </div>
              </div>

              <p className="mt-3 text-sm text-gray-500">
                {reference.publication}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-px bg-white/[0.05] sm:grid-cols-2 xl:grid-cols-3">
          {metadata.map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.label} className="bg-[#151621] p-5">
                <div className="flex items-center gap-2 text-gray-500">
                  <Icon size={15} />
                  <span className="text-xs">{item.label}</span>
                </div>

                <p className="mt-3 break-words text-sm font-semibold text-white">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <section className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-violet-400" />
              <h2 className="font-semibold text-white">Abstract</h2>
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-400">
              {reference.abstract || "No abstract has been added for this reference."}
            </p>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Quote size={18} className="text-cyan-400" />
                <h2 className="font-semibold text-white">
                  Citation Preview
                </h2>
              </div>

              <span className="rounded-lg bg-cyan-500/10 px-2.5 py-1 text-xs text-cyan-300">
                {citationStyle}
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-white/[0.06] bg-black/10 p-5">
              <p className="text-sm leading-7 text-gray-300">
                {citation}
              </p>
            </div>

            <button
              onClick={handleCopyCitation}
              className="mt-4 flex items-center gap-2 rounded-xl bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-300 transition hover:bg-violet-500/20"
            >
              {copied ? (
                <CheckCircle2 size={16} />
              ) : (
                <Copy size={16} />
              )}
              {copied ? "Citation Copied" : "Copy Citation"}
            </button>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <div className="flex items-center gap-2">
              <Tag size={18} className="text-amber-400" />
              <h2 className="font-semibold text-white">
                Research Keywords
              </h2>
            </div>

            {reference.keywords.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {reference.keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-xs text-violet-300"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500">
                No research keywords have been added.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <h2 className="text-sm font-semibold text-white">
              Source Information
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs text-gray-500">DOI</p>
                {reference.doi ? (
                  <a
                    href={`https://doi.org/${reference.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-2 break-all text-sm text-cyan-400 transition hover:text-cyan-300"
                  >
                    {reference.doi}
                    <ExternalLink size={13} className="shrink-0" />
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-gray-500">
                    No DOI provided
                  </p>
                )}
              </div>

              <div className="border-t border-white/[0.06] pt-4">
                <p className="text-xs text-gray-500">Source URL</p>
                {reference.url ? (
                  <a
                    href={reference.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-2 break-all text-sm text-cyan-400 transition hover:text-cyan-300"
                  >
                    Open source
                    <ExternalLink size={13} />
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-gray-500">
                    No source URL provided
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-6">
            <h2 className="text-sm font-semibold text-white">
              Reference Activity
            </h2>

            <div className="mt-5 space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                  <BookOpen size={16} className="text-emerald-400" />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-200">
                    Reference added
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {reference.addedDate}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
                  <Star size={16} className="text-violet-400" />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-200">
                    Favorite status
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {reference.isStarred
                      ? "Saved to favorites"
                      : "Not in favorites"}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default ReferenceDetails;
