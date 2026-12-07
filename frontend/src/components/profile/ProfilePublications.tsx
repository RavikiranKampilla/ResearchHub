
import { motion } from "framer-motion";
import {
  BookOpen,
  ExternalLink,
  CalendarDays,
  Quote,
  Plus,
  Trash2,
} from "lucide-react";

export interface ResearchPublication {
  id: string | number;
  title: string;
  journal: string;
  year: number;
  type: string;
  doi: string;
  citations: number;
}

interface ProfilePublicationsProps {
  publications: ResearchPublication[];
  onAddPublication: () => void;
  onDeletePublication: (id: string | number) => void;
}

function ProfilePublications({
  publications,
  onAddPublication,
  onDeletePublication,
}: ProfilePublicationsProps) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
            <BookOpen size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold text-white">
              Publications
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Research papers and academic contributions
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddPublication}
          className="flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
        >
          <Plus size={15} />
          Add Publication
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {publications.length > 0 ? (
          publications.map((publication, index) => (
            <motion.article
              key={publication.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-cyan-400/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                    <BookOpen size={18} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold leading-6 text-white">
                      {publication.title}
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-gray-400">
                      {publication.journal}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-violet-400/15 bg-violet-500/10 px-2.5 py-1 text-[10px] text-violet-200">
                    {publication.type}
                  </span>

                  <button
                    type="button"
                    onClick={() => onDeletePublication(publication.id)}
                    title="Delete publication"
                    aria-label={`Delete ${publication.title}`}
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.05] pt-3">
                <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                  <CalendarDays size={13} />
                  {publication.year}
                </span>

                <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                  <Quote size={13} />
                  {publication.citations} citations
                </span>

                {publication.doi && (
                  <a
                    href={`https://doi.org/${publication.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto flex items-center gap-1.5 text-[11px] text-cyan-300 transition hover:text-cyan-200"
                  >
                    View DOI
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </motion.article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 px-5 py-10 text-center">
            <BookOpen size={25} className="mx-auto text-gray-600" />
            <p className="mt-3 text-sm font-medium text-gray-300">
              No publications yet
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Add your academic publications to your profile.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default ProfilePublications;
