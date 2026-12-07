import { useEffect, useMemo, useState } from "react";
import {
  Heart,
  MessageCircle,
  Plus,
  RefreshCw,
  Reply,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext.jsx";
import { discussionAPI, projectAPI } from "../services/api.js";

function idOf(value) {
  if (!value) return "";
  return typeof value === "string" ? value : String(value._id || value.id || "");
}

function displayDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

function authorName(author) {
  return author?.name || author?.email || "Researcher";
}

export default function Discussions() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [discussions, setDiscussions] = useState([]);
  const [message, setMessage] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState("");
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingDiscussions, setLoadingDiscussions] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const currentUserId = idOf(user);
  const selectedProjectName = useMemo(
    () => projects.find((project) => project.id === selectedProject)?.title || "your project",
    [projects, selectedProject],
  );

  useEffect(() => {
    let active = true;
    const loadProjects = async () => {
      try {
        const result = await projectAPI.getAll();
        if (!active) return;
        const availableProjects = result.filter((project) => project.id);
        setProjects(availableProjects);
        setSelectedProject((current) => current || availableProjects[0]?.id || "");
        setError("");
      } catch (loadError) {
        if (active) {
          const messageText = loadError instanceof Error
            ? loadError.message
            : "Unable to load research projects.";
          setError(messageText);
          toast.error(messageText);
        }
      } finally {
        if (active) setLoadingProjects(false);
      }
    };
    void loadProjects();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedProject) {
      return undefined;
    }
    let active = true;
    const loadDiscussions = async () => {
      try {
        setLoadingDiscussions(true);
        setError("");
        const result = await discussionAPI.getAll(selectedProject);
        if (active) setDiscussions(result);
      } catch (loadError) {
        if (active) {
          const messageText = loadError instanceof Error
            ? loadError.message
            : "Unable to load project discussions.";
          setError(messageText);
          toast.error(messageText);
        }
      } finally {
        if (active) setLoadingDiscussions(false);
      }
    };
    void loadDiscussions();
    return () => {
      active = false;
    };
  }, [selectedProject]);

  const refreshDiscussions = async () => {
    if (!selectedProject) return;
    try {
      setLoadingDiscussions(true);
      setError("");
      setDiscussions(await discussionAPI.getAll(selectedProject));
    } catch (loadError) {
      const messageText = loadError instanceof Error
        ? loadError.message
        : "Unable to refresh discussions.";
      setError(messageText);
      toast.error(messageText);
    } finally {
      setLoadingDiscussions(false);
    }
  };

  const postMessage = async (text, parentDiscussion = null) => {
    const trimmed = text.trim();
    if (!selectedProject || !trimmed || sending) return;
    if (trimmed.length > 5000) {
      toast.error("Discussion posts must be 5,000 characters or fewer.");
      return;
    }
    try {
      setSending(true);
      await discussionAPI.create(selectedProject, trimmed, parentDiscussion);
      if (parentDiscussion) {
        setReplyText("");
        setReplyingTo("");
      } else {
        setMessage("");
      }
      await refreshDiscussions();
      toast.success(parentDiscussion ? "Reply posted." : "Discussion posted.");
    } catch (postError) {
      toast.error(postError instanceof Error ? postError.message : "Unable to post your message.");
    } finally {
      setSending(false);
    }
  };

  const toggleLike = async (discussionId) => {
    try {
      await discussionAPI.toggleLike(discussionId);
      await refreshDiscussions();
    } catch (likeError) {
      toast.error(likeError instanceof Error ? likeError.message : "Unable to update this like.");
    }
  };

  const deleteDiscussion = async (discussion) => {
    if (!window.confirm("Delete this discussion and its replies?")) return;
    try {
      await discussionAPI.delete(idOf(discussion));
      setDiscussions((current) => current.filter((item) => idOf(item) !== idOf(discussion)));
      toast.success("Discussion deleted.");
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Unable to delete this discussion.");
    }
  };

  const renderDiscussion = (item) => {
    const discussionId = idOf(item);
    const liked = Array.isArray(item.likes)
      && item.likes.some((like) => idOf(like) === currentUserId);
    const isAuthor = idOf(item.author) === currentUserId;
    const replies = Array.isArray(item.replies) ? item.replies : [];

    return (
      <article key={discussionId} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-[#6478e8]">
            {authorName(item.author).slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-sm font-semibold text-slate-900">{authorName(item.author)}</h3>
              <time className="text-xs text-slate-400" dateTime={item.createdAt}>
                {displayDate(item.createdAt)}
              </time>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
              {item.message}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleLike(discussionId)}
                aria-pressed={liked}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  liked ? "bg-rose-50 text-rose-600" : "text-slate-500 hover:bg-slate-100 hover:text-rose-600"
                }`}
              >
                <Heart size={15} fill={liked ? "currentColor" : "none"}/>
                {Array.isArray(item.likes) ? item.likes.length : 0}
              </button>
              <button
                type="button"
                onClick={() => {
                  setReplyingTo((current) => current === discussionId ? "" : discussionId);
                  setReplyText("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-indigo-50 hover:text-[#6478e8]"
              >
                <Reply size={15}/>
                Reply{replies.length ? ` · ${replies.length}` : ""}
              </button>
              {isAuthor && (
                <button
                  type="button"
                  onClick={() => void deleteDiscussion(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14}/>
                  Delete
                </button>
              )}
            </div>

            {replyingTo === discussionId && (
              <form
                className="mt-3 flex flex-col gap-2 rounded-xl bg-slate-50 p-3 sm:flex-row sm:items-end"
                onSubmit={(event) => {
                  event.preventDefault();
                  void postMessage(replyText, discussionId);
                }}
              >
                <textarea
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  maxLength={5000}
                  rows={2}
                  placeholder="Write a thoughtful reply..."
                  aria-label="Write a reply"
                  className="min-h-16 flex-1 resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-300"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6478e8] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5368d2] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={14}/>
                  Reply
                </button>
              </form>
            )}

            {replies.length > 0 && (
              <div className="mt-4 space-y-3 border-l-2 border-indigo-100 pl-4">
                {replies.map((reply) => (
                  <div key={idOf(reply)} className="rounded-xl bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-xs font-semibold text-slate-800">{authorName(reply.author)}</span>
                      <time className="text-[11px] text-slate-400" dateTime={reply.createdAt}>
                        {displayDate(reply.createdAt)}
                      </time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-5 text-slate-600">
                      {reply.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.6px] text-[#6478e8]">
            Research conversations
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Project discussions
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Share ideas, ask questions, and keep project decisions in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="discussion-project" className="sr-only">Select project</label>
          <select
            id="discussion-project"
            value={selectedProject}
            onChange={(event) => setSelectedProject(event.target.value)}
            disabled={loadingProjects || projects.length === 0}
            className="max-w-[min(100%,20rem)] rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-300 disabled:text-slate-400"
          >
            {projects.length === 0 && <option value="">No projects available</option>}
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title || project.name || "Untitled project"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void refreshDiscussions()}
            disabled={!selectedProject || loadingDiscussions}
            aria-label="Refresh discussions"
            className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-[#6478e8] disabled:opacity-50"
          >
            <RefreshCw size={17} className={loadingDiscussions ? "animate-spin" : ""}/>
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => void refreshDiscussions()} className="font-semibold underline underline-offset-2">
            Try again
          </button>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void postMessage(message);
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-50 text-[#6478e8]">
            <MessageCircle size={18}/>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Start a discussion</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Posting to {selectedProjectName}
            </p>
          </div>
        </div>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={5000}
          rows={3}
          placeholder="Share a research update, question, or idea with your collaborators..."
          aria-label="Write a discussion"
          disabled={!selectedProject}
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        />
        <div className="mt-3 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
          <span className="text-[11px] text-slate-400">{message.length}/5000</span>
          <button
            type="submit"
            disabled={!selectedProject || !message.trim() || sending}
            className="inline-flex items-center justify-center gap-2 self-end rounded-lg bg-[#6478e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5368d2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16}/>
            Post discussion
          </button>
        </div>
      </form>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Discussion thread</h2>
            <p className="mt-1 text-xs text-slate-500">
              {discussions.length} {discussions.length === 1 ? "conversation" : "conversations"}
            </p>
          </div>
        </div>
        {loadingProjects || loadingDiscussions ? (
          <div className="flex min-h-52 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
            <RefreshCw size={17} className="animate-spin text-[#6478e8]"/>
            Loading project discussions...
          </div>
        ) : !selectedProject ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <MessageCircle size={28} className="mx-auto text-slate-300"/>
            <h3 className="mt-3 text-sm font-semibold text-slate-800">No projects yet</h3>
            <p className="mt-1 text-xs text-slate-500">Create or join a project to start a discussion.</p>
          </div>
        ) : discussions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <MessageCircle size={28} className="mx-auto text-slate-300"/>
            <h3 className="mt-3 text-sm font-semibold text-slate-800">No discussions yet</h3>
            <p className="mt-1 text-xs text-slate-500">Start the first conversation for this project.</p>
          </div>
        ) : (
          <div className="space-y-4">{discussions.map(renderDiscussion)}</div>
        )}
      </section>
    </div>
  );
}
