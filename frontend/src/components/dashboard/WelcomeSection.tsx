import { Plus, Sparkles, CalendarDays } from "lucide-react";
import type { UserRole } from "../../context/AuthContext";

interface WelcomeSectionProps {
  role: UserRole;
  onCreateProject?: () => void;
  onAskAI?: () => void;
}

export default function WelcomeSection({
  role,
  onCreateProject,
  onAskAI,
}: WelcomeSectionProps) {
  const today = new Date();

  const formattedDate = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const hour = today.getHours();
  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  return (
    <section className="relative mb-9 overflow-hidden">
      {/* BACKGROUND GLOW */}
      <div className="absolute -top-20 right-10 w-72 h-72 bg-violet-600/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="relative flex flex-col xl:flex-row xl:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-[1.5px]">
              Workspace Active
            </span>
          </div>

          <h1 className="text-3xl md:text-[42px] font-bold tracking-tight font-heading leading-tight">
            {greeting},{" "}
            <span className="gradient-text">{role}.</span>
          </h1>

          <p className="text-sm text-gray-400 mt-3 max-w-xl leading-relaxed">
            Here's what's happening across your research workspace.
            Keep collaborating, exploring and discovering.
          </p>

          <div className="flex items-center gap-2 mt-5 text-xs text-gray-500">
            <CalendarDays size={15} className="text-violet-400" />
            {formattedDate}
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onAskAI}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171824] border border-white/[0.08] text-gray-300 hover:text-white hover:border-violet-500/40 transition text-xs font-semibold"
          >
            <Sparkles size={16} className="text-violet-400" />
            Ask AI
          </button>

          <button
            onClick={onCreateProject}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-violet-900/30 transition"
          >
            <Plus size={17} />
            New Project
          </button>
        </div>
      </div>
    </section>
  );
}
