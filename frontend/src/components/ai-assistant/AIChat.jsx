import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Send, Sparkles, User, Trash2, Paperclip, FileText, X, } from "lucide-react";
import { aiAPI, documentAPI, projectAPI } from "../../services/api.js";
const actionPrompts = {
    summarize: "I want to summarize a research paper.",
    "research-qa": "I have a question about my research.",
    explain: "I want to understand a complex research concept.",
    literature: "I want help preparing a literature review.",
};
const getErrorMessage = (error) => {
    if (error instanceof Error)
        return error.message;
    return "Something went wrong. Please try again.";
};
function AIChat({ selectedAction }) {
    const [messages, setMessages] = useState([]);
    const [inputDraft, setInputDraft] = useState({ action: selectedAction, value: "" });
    const input = inputDraft.action === selectedAction
        ? inputDraft.value
        : actionPrompts[selectedAction] || "";
    const setInput = (value) => setInputDraft({ action: selectedAction, value });
    const [isSending, setIsSending] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [projects, setProjects] = useState([]);
    const [projectId, setProjectId] = useState("");
    const [uploadedFileId, setUploadedFileId] = useState("");
    const [uploadedFileName, setUploadedFileName] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const fileInputRef = useRef(null);
    const messagesEndRef = useRef(null);
    // Load accessible projects so the uploaded paper is stored in the correct project.
    useEffect(() => {
        let cancelled = false;
        const loadProjects = async () => {
            try {
                const result = await projectAPI.getAll();
                if (cancelled)
                    return;
                const list = Array.isArray(result) ? result : [];
                setProjects(list);
                if (list.length)
                    setProjectId(String(list[0]._id || list[0].id));
            }
            catch (err) {
                if (!cancelled)
                    setError(`Unable to load projects: ${getErrorMessage(err)}`);
            }
            finally {
                if (!cancelled)
                    setIsLoading(false);
            }
        };
        loadProjects();
        return () => { cancelled = true; };
    }, []);
    // Scroll to the latest message.
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, isSending]);
    const handlePaperSelection = async (file) => {
        const valid = file.type === "application/pdf" ||
            file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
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
            const result = await documentAPI.upload({ title: file.name, description: "Uploaded from AI Research Assistant" }, file, projectId);
            const saved = result.file;
            if (!saved?.id)
                throw new Error("Upload completed but no document ID was returned.");
            setUploadedFileId(saved.id);
            setUploadedFileName(saved.name || file.name);
        }
        catch (err) {
            setError(`Paper upload failed: ${getErrorMessage(err)}`);
        }
        finally {
            setIsUploading(false);
        }
    };
    const analyzePaper = async () => {
        if (!uploadedFileId || isAnalyzing || isUploading)
            return;
        try {
            setIsAnalyzing(true);
            setError("");
            const question = input.trim() || "Analyze this research paper. Explain its abstract, key findings, methodology, research gaps, limitations and future directions.";
            const data = await aiAPI.analyzePaper(uploadedFileId, question);
            const userText = question;
            setMessages((previous) => [
                ...previous,
                { id: Date.now(), role: "user", content: `Analyze paper: ${uploadedFileName}\n${userText}` },
                { id: Date.now() + 1, role: "assistant", content: data.reply || "No analysis was returned." },
            ]);
            setInputDraft({ action: selectedAction, value: "" });
        }
        catch (err) {
            setError(getErrorMessage(err));
        }
        finally {
            setIsAnalyzing(false);
        }
    };
    const removePaper = () => {
        setUploadedFileId("");
        setUploadedFileName("");
        if (fileInputRef.current)
            fileInputRef.current.value = "";
    };
    // Send the recent chat context to the AI backend. Gemini expects assistant replies as role "model".
    const sendMessage = useCallback(async (message) => {
        const content = (message ?? input).trim();
        if (!content || isSending || isLoading)
            return;
        const userMessage = { id: Date.now(), role: "user", content };
        const nextMessages = [...messages, userMessage];
        setMessages(nextMessages);
        setInputDraft({ action: selectedAction, value: "" });
        setIsSending(true);
        setError("");
        try {
            const history = nextMessages
                .slice(-11)
                .map((item) => ({
                role: item.role === "assistant" ? "model" : "user",
                text: item.content,
            }));
            const response = await aiAPI.sendMessage({ messages: history });
            if (!response?.reply)
                throw new Error("The AI service returned an empty response.");
            const assistantMessage = {
                id: Date.now() + 1,
                role: "assistant",
                content: response.reply,
            };
            setMessages((previous) => [...previous, assistantMessage]);
        }
        catch (err) {
            setError(getErrorMessage(err));
        }
        finally {
            setIsSending(false);
        }
    }, [input, isLoading, isSending, messages, selectedAction]);
    // Attachments are intentionally disabled until the backend supports document analysis.
    // Clear the current in-memory chat. The backend has no conversation-delete endpoint.
    const clearChat = () => {
        if (isSending || isLoading)
            return;
        setError("");
        setMessages([]);
    };
    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    };
    return (<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Chat header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6478e8]">
            <Sparkles size={19} className="text-white"/>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Research conversation</h3>

            <p className="mt-1 text-[11px] text-slate-500">
              Ask questions or analyze a paper
            </p>
          </div>
        </div>

        <button type="button" onClick={clearChat} disabled={isSending || isLoading} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500 transition hover:border-rose-200 hover:text-rose-600 disabled:opacity-40">
          <Trash2 size={14}/>
          <span className="hidden sm:inline">Clear chat</span>
        </button>
      </div>

      {/* Messages */}
      <div className="max-h-[min(58dvh,620px)] min-h-[340px] space-y-5 overflow-y-auto bg-[#f7f9fc] p-4 sm:p-5">
        {isLoading && (<div className="flex items-center justify-center py-10 text-sm text-slate-500">
            Loading your conversation...
          </div>)}

        {!isLoading && messages.length === 0 && (<div className="flex min-h-48 flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-slate-700">Start a research conversation</p>
            <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">Ask a question or upload a paper for a focused analysis.</p>
          </div>)}

        {!isLoading &&
            messages.map((message) => {
                const isAssistant = message.role === "assistant";
                return (<motion.div key={message.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${isAssistant ? "justify-start" : "justify-end"}`}>
                {isAssistant && (<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#6478e8]">
                    <Bot size={17}/>
                  </div>)}

                <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${isAssistant
                        ? "rounded-tl-sm border border-slate-200 bg-white text-slate-700 shadow-sm"
                        : "rounded-tr-sm bg-[#6478e8] text-white"}`}>
                  <p className="whitespace-pre-wrap text-sm leading-7">
                    {message.content}
                  </p>
                </div>

                {!isAssistant && (<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <User size={17}/>
                  </div>)}
              </motion.div>);
            })}

        {isSending && (<div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#6478e8]">
              <Bot size={17}/>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div className="flex gap-1.5">
                {[0, 1, 2].map((dot) => (<motion.span key={dot} animate={{ opacity: [0.3, 1, 0.3] }} transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: dot * 0.2,
                }} className="h-1.5 w-1.5 rounded-full bg-[#6478e8]"/>))}
              </div>
            </div>
          </div>)}

        <div ref={messagesEndRef}/>
      </div>

      {/* Error message */}
      {error && (<div role="alert" className="mx-4 mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 sm:mx-5">
          {error}
        </div>)}

      {/* Input area */}
      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-slate-600" htmlFor="ai-project">Project</label>
          <select id="ai-project" value={projectId} onChange={(e) => { setProjectId(e.target.value); setUploadedFileId(""); setUploadedFileName(""); }} disabled={isUploading || isAnalyzing} className="max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
            {projects.length === 0 && <option value="">No projects available</option>}
            {projects.map((project) => <option key={project._id || project.id} value={project._id || project.id}>{project.title || project.name || "Untitled project"}</option>)}
          </select>
        </div>
        <input ref={fileInputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file)
        handlePaperSelection(file); e.target.value = ""; }}/>
        {uploadedFileName && (<div className="mb-3 flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs text-slate-700">
            <span className="flex min-w-0 items-center gap-2"><FileText size={15}/><span className="truncate">{uploadedFileName}</span><span className="shrink-0">{isUploading ? "Uploading..." : uploadedFileId ? "Uploaded" : "Selected"}</span></span>
            <button type="button" onClick={removePaper} disabled={isAnalyzing || isUploading} title="Remove paper" className="ml-2 text-slate-400 hover:text-rose-600"><X size={15}/></button>
          </div>)}
        <div className="flex items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 transition focus-within:border-indigo-300">
          <button type="button" title="Upload PDF or DOCX research paper" onClick={() => fileInputRef.current?.click()} disabled={!projectId || isUploading || isAnalyzing} className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white hover:text-slate-800 disabled:opacity-40">
            <Paperclip size={17}/>
          </button>

          <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="Ask anything about your research..." rows={1} disabled={isLoading || isUploading || isAnalyzing} className="max-h-32 min-h-9 flex-1 resize-y bg-transparent py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-50"/>

          {uploadedFileId && (<button type="button" onClick={analyzePaper} disabled={isAnalyzing || isUploading || isSending} className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-cyan-500 disabled:opacity-40">
              {isAnalyzing ? "Analyzing..." : "Analyze Paper"}
            </button>)}
          <button type="button" onClick={() => sendMessage()} disabled={!input.trim() || isSending || isLoading || isUploading || isAnalyzing} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
            <Send size={16}/>
          </button>
        </div>

        <p className="mt-2 text-center text-[10px] text-slate-400">
          {isUploading ? "Uploading research paper..." : isAnalyzing ? "Analyzing paper..." : "AI research assistant · Upload PDF/DOCX to analyze · Press Enter to send · Shift + Enter for a new line."}
        </p>
      </div>
    </section>);
}
export default AIChat;
