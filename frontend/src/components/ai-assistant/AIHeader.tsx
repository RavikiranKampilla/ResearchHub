
import { motion } from "framer-motion";
import {
  Sparkles,
  BrainCircuit,
  FileText,
  MessageSquareText,
} from "lucide-react";

function AIHeader() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-[#151522] p-6 md:p-8">
      <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-600/15 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-500/10 blur-[80px]" />

      <div className="relative z-10 flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5"
          >
            <Sparkles size={14} className="text-violet-300" />
            <span className="text-xs font-semibold tracking-wide text-violet-200">
              RESEARCH INTELLIGENCE
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-bold tracking-tight text-white md:text-4xl"
          >
            AI Research Assistant
          </motion.h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-gray-400 md:text-base">
            Explore research papers, understand complex concepts, summarize
            findings, and accelerate your academic research with an AI-powered
            workspace.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-3 gap-3"
        >
          <div className="flex min-w-24 flex-col items-center rounded-2xl border border-white/5 bg-white/[0.04] p-4">
            <BrainCircuit size={22} className="text-violet-300" />
            <span className="mt-3 text-xs font-semibold text-white">
              Smart AI
            </span>
            <span className="mt-1 text-[10px] text-gray-500">
              Assistance
            </span>
          </div>

          <div className="flex min-w-24 flex-col items-center rounded-2xl border border-white/5 bg-white/[0.04] p-4">
            <FileText size={22} className="text-cyan-300" />
            <span className="mt-3 text-xs font-semibold text-white">
              Papers
            </span>
            <span className="mt-1 text-[10px] text-gray-500">
              Analysis
            </span>
          </div>

          <div className="flex min-w-24 flex-col items-center rounded-2xl border border-white/5 bg-white/[0.04] p-4">
            <MessageSquareText size={22} className="text-fuchsia-300" />
            <span className="mt-3 text-xs font-semibold text-white">
              Research
            </span>
            <span className="mt-1 text-[10px] text-gray-500">
              Q&A
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default AIHeader;
