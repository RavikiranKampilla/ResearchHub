
import { motion } from "framer-motion";
import {
  Target,
  FlaskConical,
  Lightbulb,
  AlertTriangle,
  Network,
  TrendingUp,
  Sparkles,
} from "lucide-react";

interface AIResearchInsightsProps {
  onSelect: (prompt: string) => void;
}

const insights = [
  {
    title: "Key Findings",
    description:
      "Identify the main discoveries, results, and contributions presented in a research paper.",
    prompt:
      "Analyze the key findings, major results, and main contributions of my research paper. Explain their significance.",
    icon: Target,
    color: "text-violet-300",
    background: "bg-violet-500/10",
  },
  {
    title: "Methodology Analysis",
    description:
      "Understand research methods, experimental setups, datasets, and evaluation metrics.",
    prompt:
      "Analyze the research methodology, experimental setup, datasets, algorithms, and evaluation metrics used in my research paper.",
    icon: FlaskConical,
    color: "text-cyan-300",
    background: "bg-cyan-500/10",
  },
  {
    title: "Research Gaps",
    description:
      "Explore limitations and unanswered questions that may lead to future research.",
    prompt:
      "Identify potential research gaps and unanswered questions based on my research paper. Explain why they matter and suggest possible directions.",
    icon: Lightbulb,
    color: "text-amber-300",
    background: "bg-amber-500/10",
  },
  {
    title: "Limitations",
    description:
      "Review constraints, assumptions, and potential weaknesses in research findings.",
    prompt:
      "Analyze the limitations, assumptions, constraints, and weaknesses of my research paper. Distinguish explicitly stated limitations from your own observations.",
    icon: AlertTriangle,
    color: "text-rose-300",
    background: "bg-rose-500/10",
  },
  {
    title: "Related Concepts",
    description:
      "Discover connections between research topics, theories, and technical concepts.",
    prompt:
      "Identify and explain the important concepts, theories, and technical topics related to my research paper. Show how they connect.",
    icon: Network,
    color: "text-fuchsia-300",
    background: "bg-fuchsia-500/10",
  },
  {
    title: "Future Directions",
    description:
      "Explore possible extensions, improvements, and opportunities for further study.",
    prompt:
      "Suggest future research directions and possible improvements based on my research paper, explaining the reasoning behind each suggestion.",
    icon: TrendingUp,
    color: "text-emerald-300",
    background: "bg-emerald-500/10",
  },
];

function AIResearchInsights({ onSelect }: AIResearchInsightsProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Research intelligence
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Explore the insights available through AI-assisted research.
          </p>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 sm:flex">
          <Sparkles size={13} className="text-violet-300" />
          <span className="text-[10px] font-medium text-violet-200">
            AI CAPABILITIES
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {insights.map((item, index) => {
          const Icon = item.icon;

          return (
            <motion.button
              type="button"
              key={item.title}
              onClick={() => onSelect(item.prompt)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="group rounded-2xl border border-white/[0.06] bg-[#151621] p-4 text-left transition-all duration-300 hover:border-violet-400/20 hover:bg-[#191a29]"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.background}`}
              >
                <Icon size={19} className={item.color} />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-white">
                {item.title}
              </h3>

              <p className="mt-2 text-xs leading-6 text-gray-500">
                {item.description}
              </p>
            </motion.button>
          );
        })}
      </div>

      <div className="rounded-xl border border-violet-500/15 bg-gradient-to-r from-violet-500/[0.08] to-cyan-500/[0.04] p-4">
        <div className="flex items-start gap-3">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-violet-300" />

          <div>
            <p className="text-sm font-medium text-white">
              From papers to research insights
            </p>
            <p className="mt-1 text-xs leading-6 text-gray-400">
              Select an insight to ask the AI assistant for an analysis.
              Upload a research paper to receive document-specific findings.
              Always verify AI-generated research claims against the original
              sources.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AIResearchInsights;
