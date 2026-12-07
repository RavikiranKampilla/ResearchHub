import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity as ActivityIcon, BookOpen, FileText, Database, Flag, ListTodo, MessageSquare, RefreshCw, Search, Users, ShieldCheck, } from "lucide-react";
import { toast } from "sonner";
import { activityAPI } from "../services/api.js";
const iconFor = (type) => {
    const value = type.toLowerCase();
    if (value.includes("task"))
        return ListTodo;
    if (value.includes("comment"))
        return MessageSquare;
    if (value.includes("document"))
        return FileText;
    if (value.includes("dataset"))
        return Database;
    if (value.includes("reference"))
        return BookOpen;
    if (value.includes("milestone"))
        return Flag;
    if (value.includes("user"))
        return Users;
    if (value.includes("project"))
        return ShieldCheck;
    return ActivityIcon;
};
const colorFor = (type) => {
    const value = type.toLowerCase();
    if (value.includes("task"))
        return "border-violet-400/20 bg-violet-500/10 text-violet-300";
    if (value.includes("document"))
        return "border-cyan-400/20 bg-cyan-500/10 text-cyan-300";
    if (value.includes("dataset"))
        return "border-emerald-400/20 bg-emerald-500/10 text-emerald-300";
    if (value.includes("reference"))
        return "border-amber-400/20 bg-amber-500/10 text-amber-300";
    if (value.includes("milestone"))
        return "border-fuchsia-400/20 bg-fuchsia-500/10 text-fuchsia-300";
    return "border-white/10 bg-white/[0.05] text-gray-300";
};
function relativeTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime()))
        return "Time unavailable";
    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (seconds < 60)
        return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60)
        return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24)
        return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    if (days < 7)
        return `${days} day${days === 1 ? "" : "s"} ago`;
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function fullDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "Date unavailable"
        : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
function ActivityItem({ item }) {
    const Icon = iconFor(item.type);
    const actorName = item.actor?.name || "A workspace member";
    return (<article className="relative flex gap-4 pb-7 last:pb-0">
      <div className="absolute bottom-0 left-[19px] top-11 w-px bg-white/[0.07] last:hidden"/>
      <div className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${colorFor(item.type)}`}>
        <Icon size={17}/>
      </div>
      <div className="min-w-0 flex-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-violet-400/20 hover:bg-white/[0.035]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <p className="min-w-0 text-sm leading-6 text-gray-300">
            <span className="font-semibold text-white">{actorName}</span>{" "}
            {item.action}
            {item.target && <> <span className="font-semibold text-violet-200">{item.target}</span></>}
          </p>
          <span className="shrink-0 text-[11px] text-gray-500" title={fullDate(item.createdAt)}>{relativeTime(item.createdAt)}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
          {item.projectTitle && <span>{item.projectTitle}</span>}
          {item.projectTitle && item.targetType && <span>•</span>}
          {item.targetType && <span className="capitalize">{item.targetType}</span>}
          <span title={fullDate(item.createdAt)}>• {fullDate(item.createdAt)}</span>
        </div>
      </div>
    </article>);
}
export default function Activity() {
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const result = await activityAPI.getRecent({ page, limit: 30 });
            setItems(result.activities || []);
            setPages(result.pagination?.pages || 1);
            setTotal(result.pagination?.total || 0);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unable to load recent activity.";
            setError(message);
            toast.error(message);
        }
        finally {
            setLoading(false);
        }
    }, [page]);
    useEffect(() => { void load(); }, [load]);
    const filtered = useMemo(() => items.filter((item) => {
        const matchesType = filter === "all" || item.type.toLowerCase().includes(filter);
        const text = `${item.actor?.name || ""} ${item.action} ${item.target || ""} ${item.projectTitle || ""}`.toLowerCase();
        return matchesType && text.includes(search.toLowerCase().trim());
    }), [items, filter, search]);
    const counts = useMemo(() => ({
        tasks: items.filter((item) => item.type.toLowerCase().includes("task")).length,
        files: items.filter((item) => ["document", "dataset"].some((type) => item.type.toLowerCase().includes(type))).length,
        research: items.filter((item) => ["reference", "milestone"].some((type) => item.type.toLowerCase().includes(type))).length,
    }), [items]);
    return (<div className="min-h-full bg-[#0b0c14] px-4 py-6 text-white md:px-8 md:py-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300"><ActivityIcon size={14}/> Workspace timeline</div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Recent Activity</h1>
            <p className="mt-2 text-sm text-gray-400">Follow the latest updates across the projects you can access.</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50">
            <RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Refresh feed
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-4"><p className="text-xs text-gray-500">Activities on this page</p><p className="mt-2 text-2xl font-bold">{items.length}</p></div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-4"><p className="text-xs text-gray-500">Task activity</p><p className="mt-2 text-2xl font-bold">{counts.tasks}</p></div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-4"><p className="text-xs text-gray-500">Research resources</p><p className="mt-2 text-2xl font-bold">{counts.files + counts.research}</p></div>
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-[#151622] p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people, actions, projects..." className="w-full rounded-xl border border-white/10 bg-[#10111a] py-3 pl-10 pr-4 text-sm text-gray-200 outline-none placeholder:text-gray-600 focus:border-violet-500/50"/>
          </div>
          <select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-xl border border-white/10 bg-[#10111a] px-4 py-3 text-sm text-gray-200 outline-none focus:border-violet-500/50">
            <option value="all">All activity</option>
            <option value="task">Tasks and comments</option>
            <option value="document">Documents</option>
            <option value="dataset">Datasets</option>
            <option value="reference">References</option>
            <option value="milestone">Milestones</option>
            <option value="user">User and admin actions</option>
          </select>
        </div>

        <section className="mt-5 rounded-2xl border border-white/[0.07] bg-[#151622] p-4 md:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-semibold">Workspace timeline</h2><p className="mt-1 text-xs text-gray-500">{total} recorded activities</p></div>
            <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.07] px-3 py-1 text-[10px] font-medium text-emerald-300">Live database feed</span>
          </div>
          {loading ? (<div className="flex min-h-48 items-center justify-center gap-2 text-sm text-gray-400"><RefreshCw size={16} className="animate-spin text-violet-300"/> Loading activity...</div>) : error ? (<div className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-5 text-sm text-red-200">{error}</div>) : filtered.length ? (<div>{filtered.map((item) => <ActivityItem key={item.id} item={item}/>)}</div>) : (<div className="rounded-xl border border-dashed border-white/10 px-5 py-12 text-center">
              <ActivityIcon size={28} className="mx-auto text-gray-600"/>
              <p className="mt-3 text-sm font-medium text-gray-300">No matching activity yet</p>
              <p className="mt-1 text-xs text-gray-500">Activity will appear here as your team creates tasks, comments, uploads resources and adds references or milestones.</p>
            </div>)}
          {!loading && pages > 1 && (<div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
              <p className="text-xs text-gray-500">Page {page} of {pages}</p>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 disabled:opacity-40">Next</button>
              </div>
            </div>)}
        </section>
      </div>
    </div>);
}
