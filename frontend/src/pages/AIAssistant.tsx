
import { useState } from "react";

import AIHeader from "../components/ai-assistant/AIHeader";
import AIQuickActions from "../components/ai-assistant/AIQuickActions";
import AIChat from "../components/ai-assistant/AIChat";
import AIPaperUpload from "../components/ai-assistant/AIPaperUpload";
import AIResearchInsights from "../components/ai-assistant/AIResearchInsights";

function AIAssistant() {
  const [selectedAction, setSelectedAction] = useState("research-qa");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<{
    id: number;
    prompt: string;
  } | null>(null);

  const handleActionSelect = (action: string) => {
    setSelectedAction(action);

    const chatSection = document.getElementById("ai-chat-section");

    chatSection?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const handleInsightSelect = (prompt: string) => {
    setSelectedAction("research-qa");

    setPendingPrompt({
      id: Date.now(),
      prompt,
    });

    const chatSection = document.getElementById("ai-chat-section");

    chatSection?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div className="space-y-7 p-5 md:p-8">
      <AIHeader />

      <AIQuickActions onSelect={handleActionSelect} />

      <div
        id="ai-chat-section"
        className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.6fr_1fr]"
      >
        <AIChat
          selectedAction={selectedAction}
          selectedFile={selectedFile}
          onRemoveSelectedFile={() => setSelectedFile(null)}
          pendingPrompt={pendingPrompt}
        />

        <div className="space-y-5">
          <AIPaperUpload onFileSelect={setSelectedFile} />

          <div className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5">
            <h3 className="text-sm font-semibold text-white">
              Current workspace
            </h3>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">
                  Selected tool
                </span>
                <span className="rounded-full bg-violet-500/10 px-3 py-1 text-[10px] font-medium capitalize text-violet-300">
                  {selectedAction.replace("-", " ")}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">
                  Research paper
                </span>
                <span className="max-w-[55%] truncate text-xs text-gray-300">
                  {selectedFile?.name ?? "No paper selected"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AIResearchInsights onSelect={handleInsightSelect} />
    </div>
  );
}

export default AIAssistant;
