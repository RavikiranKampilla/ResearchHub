
import { motion } from "framer-motion";
import {
  FileText,
  MessageSquareText,
  Lightbulb,
  BookOpenCheck,
  ArrowUpRight,
} from "lucide-react";

interface AIQuickActionsProps {
  onSelect: (action: string) => void;
}

const actions = [
  {
    id: "summarize",
    title: "Summarize a Paper",
    description:
      "Extract the abstract, methodology, key findings, and conclusions from a research paper.",
    icon: FileText,
    color: "violet",
    shortcut: "PAPER ANALYSIS",
  },
  {
    id: "research-qa",
    title: "Research Q&A",
    description:
      "Ask questions about research topics and explore ideas through guided discussions.",
    icon: MessageSquareText,
    color: "cyan",
    shortcut: "ASK QUESTIONS",
  },
  {
    id: "explain",
    title: "Explain a Concept",
    description:
      "Understand complex academic concepts with clear explanations and examples.",
    icon: Lightbulb,
    color: "amber",
    shortcut: "LEARN CONCEPTS",
  },
  {
    id: "literature",
    title: "Literature Review",
    description:
      "Organize research themes, compare findings, and identify potential research gaps.",
    icon: BookOpenCheck,
    color: "fuchsia",
    shortcut: "REVIEW RESEARCH",
  },
];

const colorStyles: Record<
  string,
  { icon: string; glow: string; border: string }
> = {
  violet: {
    icon: "bg-violet-500/15 text-violet-300",
    glow: "group-hover:border-violet-400/30",
    border: "group-hover:bg-violet-500/[0.04]",
  },
  cyan: {
    icon: "bg-cyan-500/15 text-cyan-300",
    glow: "group-hover:border-cyan-400/30",
    border: "group-hover:bg-cyan-500/[0.04]",
  },
  amber: {
    icon: "bg-amber-500/15 text-amber-300",
    glow: "group-hover:border-amber-400/30",
    border: "group-hover:bg-amber-500/[0.04]",
  },
  fuchsia: {
    icon: "bg-fuchsia-500/15 text-fuchsia-300",
    glow: "group-hover:border-fuchsia-400/30",
    border: "group-hover:bg-fuchsia-500/[0.04]",
  },
};

function AIQuickActions({ onSelect }: AIQuickActionsProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-white">
          Research tools
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose how you want to work with your research.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action, index) => {
          const Icon = action.icon;
          const styles = colorStyles[action.color];

          return (
            <motion.button
              key={action.id}
              type="button"
              onClick={() => onSelect(action.id)}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.98 }}
              className={`group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151621] p-5 text-left transition-all duration-300 ${styles.glow} ${styles.border}`}
            >
              <div className="flex items-start justify-between">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.icon}`}
                >
                  <Icon size={21} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="text-gray-600 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-white"
                />
              </div>

              <div className="mt-5">
                <p className="text-[10px] font-semibold tracking-[0.15em] text-gray-500">
                  {action.shortcut}
                </p>

                <h3 className="mt-2 text-base font-semibold text-white">
                  {action.title}
                </h3>

                <p className="mt-2 min-h-[60px] text-xs leading-6 text-gray-400">
                  {action.description}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-gray-400 transition-colors group-hover:text-white">
                <span>Start exploring</span>
                <ArrowUpRight size={13} />
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

export default AIQuickActions;
