
import { motion } from "framer-motion";
import {
  BookOpen,
  BookMarked,
  Quote,
  Library,
  Plus,
} from "lucide-react";

interface ReferenceHeaderProps {
  totalReferences: number;
  journalArticles: number;
  books: number;
  citations: number;
  onAddReference: () => void;
}

function ReferenceHeader({
  totalReferences,
  journalArticles,
  books,
  citations,
  onAddReference,
}: ReferenceHeaderProps) {
  const stats = [
    {
      label: "Total References",
      value: totalReferences,
      icon: Library,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
    {
      label: "Journal Articles",
      value: journalArticles,
      icon: BookOpen,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
    },
    {
      label: "Books & Chapters",
      value: books,
      icon: BookMarked,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Citations",
      value: citations,
      icon: Quote,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Research Knowledge Base
            </span>
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            References & Citations
            <span className="ml-2 text-violet-400">.</span>
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
            Organize scholarly sources, manage bibliographies, and
            generate citations for your research publications.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={onAddReference}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:shadow-violet-500/20"
        >
          <Plus size={17} />
          Add Reference
        </motion.button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-2xl border border-white/[0.07] bg-[#151621]/80 p-5 transition hover:border-violet-500/20"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">{stat.label}</p>

                <div className={`rounded-xl p-2.5 ${stat.bg}`}>
                  <Icon size={18} className={stat.color} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold tracking-tight text-white">
                {stat.value.toLocaleString()}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default ReferenceHeader;
