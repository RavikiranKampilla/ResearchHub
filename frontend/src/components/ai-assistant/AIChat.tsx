
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Bot,
  Send,
  Sparkles,
  User,
  Trash2,
  Paperclip,
  FileText,
  X,
} from "lucide-react";

import { aiAPI, documentAPI, projectAPI } from "../../services/api";

interface ChatMessage {
  id: number;
  role: "assistant" | "user";
  content: string;
}

interface AIChatProps {
  selectedAction: string;
  selectedFile: File | null;
  onRemoveSelectedFile: () => void;
  pendingPrompt: {
    id: number;
    prompt: string;
  } | null;
}

const WELCOME_MESSAGE =
  "Hello! I'm your AI Research Assistant. I can help you explore research topics, understand complex concepts, organize literature reviews, and analyze academic papers. What would you like to work on today?";

const suggestions = [
  "Explain the difference between supervised and unsupervised learning.",
  "How do I identify a research gap?",
  "What are the key sections of a research paper?",
];

const actionPrompts: Record<string, string> = {
  summarize: "I want to summarize a research paper.",
  "research-qa": "I have a question about my research.",
  explain: "I want to understand a complex research concept.",
  literature: "I want help preparing a literature review.",
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
};

function AIChat({
  selectedAction,
  selectedFile,
  onRemoveSelectedFile,
  pendingPrompt,
}: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: "assistant",
      content: WELCOME_MESSAGE,
    },
  ]);

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");
  const [uploadedFileId, setUploadedFileId] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastHandledPromptRef = useRef<number | null>(null);

  // Load accessible projects so the uploaded paper is stored in the correct project.
  useEffect(() => {
    let cancelled = false;

    const loadProjects = async () => {
      try {
        const result = await projectAPI.getAll();
        if (cancelled) return;

        const list = Array.isArray(result) ? result : [];
        setProjects(list);

        if (list.length) {
          setProjectId(String(list[0]._id || list[0].id));
        }
      } catch (err) {
        if (!cancelled) {
          setError(`Unable to load projects: ${getErrorMessage(err)}`);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadProjects();
    return () => {
      cancelled = true;
    };
  }, []);

  // Prefill input when a quick action is selected.
  useEffect(() => {
    const prompt = actionPrompts[selectedAction];

    if (prompt) {
      setInput(prompt);
    }
  }, [selectedAction]);

  // Scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isSending]);

  // Upload a file selected from the parent paper-upload panel.
  useEffect(() => {
    if (selectedFile) handlePaperSelection(selectedFile);
    // The parent controls when a new file is selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFile]);

  const handlePaperSelection = async (file: File) => {
    const valid =
      file.type === "application/pdf" ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      /\.(pdf|docx)$/i.test(file.name);

    if (!valid) {
      setError("Please select a PDF or DOCX research paper.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("File size must be less than 20 MB.");
      return;
    }

    setUploadedFileId("");
    setUploadedFileName(file.name);
    setError("");

    if (!projectId) {
      setError("Please select a project before uploading a paper.");
      return;
    }

    try {
      setIsUploading(true);

      const result = await documentAPI.upload(
        {
          title: file.name,
          description: "Uploaded from AI Research Assistant",
        },
        file,
        projectId
      );

      const saved = result.file;

      if (!saved?.id) {
        throw new Error("Upload completed but no document ID was returned.");
      }

      setUploadedFileId(saved.id);
      setUploadedFileName(saved.name || file.name);
    } catch (err) {
      setError(`Paper upload failed: ${getErrorMessage(err)}`);
    } finally {
      setIsUploading(false);
    }
  };

  const analyzePaper = async () => {
    if (!uploadedFileId || isAnalyzing || isUploading) return;

    try {
      setIsAnalyzing(true);
      setError("");

      const question =
        input.trim() ||
        "Analyze this research paper. Explain its abstract, key findings, methodology, research gaps, limitations and future directions.";

      const token = sessionStorage.getItem("researchhub_token");

      const baseUrl = (
        import.meta.env.VITE_API_URL || "http://localhost:5000/api"
      ).replace(/\/$/, "");

      const response = await fetch(
        `${baseUrl}/ai/analyze/${uploadedFileId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ question }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Paper analysis failed.");
      }

      const userText = question;

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now(),
          role: "user",
          content: `Analyze paper: ${uploadedFileName}\n${userText}`,
        },
        {
          id: Date.now() + 1,
          role: "assistant",
          content: data.reply || "No analysis was returned.",
        },
      ]);

      setInput("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const removePaper = () => {
    setUploadedFileId("");
    setUploadedFileName("");

    if (selectedFile) onRemoveSelectedFile();

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Send the recent chat context to the AI backend.
  // Gemini expects assistant replies as role "model".
  const sendMessage = async (message?: string) => {
    const content = (message ?? input).trim();

    if (!content || isSending || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now(),
      role: "user",
      content,
    };

    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setIsSending(true);
    setError("");

    try {
      const history = nextMessages
        .filter(
          (item, index) =>
            !(
              index === 0 &&
              item.role === "assistant" &&
              item.content === WELCOME_MESSAGE
            )
        )
        .slice(-11)
        .map((item) => ({
          role:
            item.role === "assistant"
              ? ("model" as const)
              : ("user" as const),
          text: item.content,
        }));

      const response = await aiAPI.sendMessage({
        messages: history,
      });

      if (!response?.reply) {
        throw new Error("The AI service returned an empty response.");
      }

      const assistantMessage: ChatMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: response.reply,
      };

      setMessages((previous) => [...previous, assistantMessage]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  };

  // Automatically send a selected Research Intelligence prompt.
  // Wait until the chat is ready and no response is being generated.
  useEffect(() => {
    if (!pendingPrompt) return;
    if (isLoading || isSending) return;

    if (lastHandledPromptRef.current === pendingPrompt.id) return;

    lastHandledPromptRef.current = pendingPrompt.id;
    sendMessage(pendingPrompt.prompt);
  }, [pendingPrompt, isLoading, isSending]);

  // Attachments are intentionally disabled until the backend supports document analysis.

  // Clear the current in-memory chat.
  // The backend has no conversation-delete endpoint.
  const clearChat = () => {
    if (isSending || isLoading) return;

    setError("");

    setMessages([
      {
        id: Date.now(),
        role: "assistant",
        content:
          "Conversation cleared. What research topic would you like to explore next?",
      },
    ]);
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const hasUserMessages = messages.some(
    (message) => message.role === "user"
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151621]">
      {/* Chat header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/20">
            <Sparkles size={19} className="text-white" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">
              Research Assistant
            </h3>

            <p className="mt-1 text-[11px] text-gray-500">
              AI research workspace · Connected
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearChat}
          disabled={isSending || isLoading}
          className="flex items-center gap-2 rounded-lg border border-white/[0.07] px-3 py-2 text-xs text-gray-400 transition hover:border-red-400/30 hover:text-red-300 disabled:opacity-40"
        >
          <Trash2 size={14} />
          <span className="hidden sm:inline">Clear chat</span>
        </button>
      </div>

      {/* Messages */}
      <div className="max-h-[480px] min-h-[340px] space-y-5 overflow-y-auto p-5">
        {isLoading && (
          <div className="flex items-center justify-center py-10 text-sm text-gray-500">
            Loading your conversation...
          </div>
        )}

        {!isLoading &&
          messages.map((message) => {
            const isAssistant = message.role === "assistant";

            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${
                  isAssistant ? "justify-start" : "justify-end"
                }`}
              >
                {isAssistant && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                    <Bot size={17} />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    isAssistant
                      ? "rounded-tl-sm border border-white/[0.06] bg-[#1d1f2c] text-gray-300"
                      : "rounded-tr-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white"
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-7">
                    {message.content}
                  </p>
                </div>

                {!isAssistant && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
                    <User size={17} />
                  </div>
                )}
              </motion.div>
            );
          })}

        {isSending && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
              <Bot size={17} />
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#1d1f2c] px-4 py-3">
              <div className="flex gap-1.5">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      delay: dot * 0.2,
                    }}
                    className="h-1.5 w-1.5 rounded-full bg-violet-300"
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error message */}
      {error && (
        <div className="mx-5 mb-3 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Suggested prompts */}
      {!isLoading && !hasUserMessages && (
        <div className="border-t border-white/[0.05] px-5 py-4">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Suggested questions
          </p>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => sendMessage(suggestion)}
                disabled={isSending}
                className="rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-left text-xs text-gray-400 transition hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-violet-200 disabled:opacity-40"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="border-t border-white/[0.06] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label
            className="text-xs text-gray-500"
            htmlFor="ai-project"
          >
            Project for paper
          </label>

          <select
            id="ai-project"
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setUploadedFileId("");
              setUploadedFileName("");
            }}
            disabled={isUploading || isAnalyzing}
            className="max-w-full rounded-lg border border-white/[0.08] bg-[#0e0f18] px-3 py-2 text-xs text-gray-200"
          >
            {projects.length === 0 && (
              <option value="">No projects available</option>
            )}

            {projects.map((project) => (
              <option
                key={project._id || project.id}
                value={project._id || project.id}
              >
                {project.title || project.name || "Untitled project"}
              </option>
            ))}
          </select>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handlePaperSelection(file);
            e.target.value = "";
          }}
        />

        {uploadedFileName && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs text-violet-200">
            <span className="flex min-w-0 items-center gap-2">
              <FileText size={15} />
              <span className="truncate">{uploadedFileName}</span>
              <span className="shrink-0">
                {isUploading
                  ? "Uploading..."
                  : uploadedFileId
                    ? "Uploaded"
                    : "Selected"}
              </span>
            </span>

            <button
              type="button"
              onClick={removePaper}
              disabled={isAnalyzing || isUploading}
              title="Remove paper"
              className="ml-2 text-gray-400 hover:text-red-300"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className="flex items-end gap-3 rounded-xl border border-white/[0.08] bg-[#0e0f18] p-3 transition focus-within:border-violet-500/40">
          <button
            type="button"
            title="Upload PDF or DOCX research paper"
            onClick={() => fileInputRef.current?.click()}
            disabled={!projectId || isUploading || isAnalyzing}
            className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white/[0.05] hover:text-gray-300 disabled:opacity-40"
          >
            <Paperclip size={17} />
          </button>

          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your research..."
            rows={1}
            disabled={isLoading || isUploading || isAnalyzing}
            className="max-h-32 min-h-9 flex-1 resize-y bg-transparent py-2 text-sm text-white outline-none placeholder:text-gray-600 disabled:opacity-50"
          />

          {uploadedFileId && (
            <button
              type="button"
              onClick={analyzePaper}
              disabled={isAnalyzing || isUploading || isSending}
              className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-cyan-500 disabled:opacity-40"
            >
              {isAnalyzing ? "Analyzing..." : "Analyze Paper"}
            </button>
          )}

          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={
              !input.trim() ||
              isSending ||
              isLoading ||
              isUploading ||
              isAnalyzing
            }
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </div>

        <p className="mt-2 text-center text-[10px] text-gray-600">
          {isUploading
            ? "Uploading research paper..."
            : isAnalyzing
              ? "Analyzing paper with Gemini..."
              : "AI research assistant · Upload PDF/DOCX to analyze · Press Enter to send · Shift + Enter for a new line."}
        </p>
      </div>
    </section>
  );
}

export default AIChat;
