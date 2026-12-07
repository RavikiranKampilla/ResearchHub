import { useState } from "react";
import AIChat from "../components/ai-assistant/AIChat";

const tools = [
  { id: "research-qa", label: "Research Q&A" },
  { id: "summarize", label: "Summarize a paper" },
  { id: "explain", label: "Explain a concept" },
  { id: "literature", label: "Literature review" },
];

export default function AIAssistant() {
  const [selectedAction, setSelectedAction] = useState("research-qa");

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.6px] text-[#6478e8]">
          Research tools
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          AI Research Assistant
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Ask research questions or upload a PDF or DOCX for analysis.
        </p>
      </header>

      <nav className="flex flex-wrap gap-2" aria-label="Choose an AI research task">
        {tools.map((tool) => (
          <button
            type="button"
            key={tool.id}
            aria-pressed={selectedAction === tool.id}
            onClick={() => setSelectedAction(tool.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition sm:text-sm ${
              selectedAction === tool.id
                ? "border-[#6478e8] bg-indigo-50 text-[#5269d4]"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tool.label}
          </button>
        ))}
      </nav>

      <AIChat selectedAction={selectedAction}/>
    </div>
  );
}
