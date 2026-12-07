import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, RefreshCw, CalendarCheck2, Filter, AlertCircle, } from "lucide-react";
import { toast } from "sonner";
import { milestoneAPI, projectAPI, taskAPI } from "../services/api.js";
const asId = (value) => String(value?._id ?? value?.id ?? value ?? "");
function parseLocalDate(value) {
    if (!value)
        return null;
    const raw = String(value).slice(0, 10);
    const parts = raw.split("-").map(Number);
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part)))
        return null;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return Number.isNaN(date.getTime()) ? null : date;
}
function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function formatDate(value) {
    const date = parseLocalDate(value);
    return date ? date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Date not set";
}
function monthTitle(date) {
    return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}
export default function Calendar() {
    const [projects, setProjects] = useState([]);
    const [events, setEvents] = useState([]);
    const [selectedProject, setSelectedProject] = useState("all");
    const [visibleMonth, setVisibleMonth] = useState(() => new Date());
    const [selectedDate, setSelectedDate] = useState(() => new Date());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const loadCalendar = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const [projectList, taskResponse] = await Promise.all([
                projectAPI.getAll(),
                taskAPI.getAll(),
            ]);
            setProjects(projectList);
            const accessibleTasks = Array.isArray(taskResponse?.tasks) ? taskResponse.tasks : taskResponse;
            const tasksByProject = new Map();
            accessibleTasks.forEach((task) => {
                const projectId = asId(task.project);
                if (!tasksByProject.has(projectId)) tasksByProject.set(projectId, []);
                tasksByProject.get(projectId).push(task);
            });
            const results = await Promise.all(projectList.map(async (project) => {
                const projectId = asId(project);
                const milestoneResult = await milestoneAPI.getAll(projectId).catch(() => null);
                const projectTitle = project.title || project.name || "Untitled project";
                const taskEvents = (tasksByProject.get(projectId) || []).flatMap((task) => {
                    const date = task.deadline || task.dueDate;
                    if (!date || task.status === "completed")
                        return [];
                    return [{
                            id: `task-${task.id || task._id}`,
                            title: task.title || "Untitled task",
                            date: String(date),
                            kind: "task",
                            projectId,
                            projectTitle,
                            status: task.status || "todo",
                            priority: task.priority,
                        }];
                });
                const milestones = milestoneResult?.milestones || [];
                const milestoneEvents = milestones.flatMap((milestone) => {
                    if (!milestone.dueDate || milestone.status === "completed")
                        return [];
                    return [{
                            id: `milestone-${milestone._id}`,
                            title: milestone.title || "Untitled milestone",
                            date: milestone.dueDate,
                            kind: "milestone",
                            projectId,
                            projectTitle,
                            status: milestone.status || "planned",
                        }];
                });
                return [...taskEvents, ...milestoneEvents];
            }));
            setEvents(results.flat().filter((event) => parseLocalDate(event.date) !== null));
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Unable to load calendar events.";
            setError(message);
            toast.error(message);
        }
        finally {
            setLoading(false);
        }
    }, []);
    // This effect starts the async data load; state updates occur in its request lifecycle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void loadCalendar(); }, [loadCalendar]);
    const filteredEvents = useMemo(() => events.filter((event) => selectedProject === "all" || event.projectId === selectedProject), [events, selectedProject]);
    const calendarDays = useMemo(() => {
        const first = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
        const start = new Date(first);
        start.setDate(first.getDate() - first.getDay());
        return Array.from({ length: 42 }, (_, index) => {
            const date = new Date(start);
            date.setDate(start.getDate() + index);
            return date;
        });
    }, [visibleMonth]);
    const selectedEvents = useMemo(() => filteredEvents.filter((event) => event.date.slice(0, 10) === dateKey(selectedDate))
        .sort((a, b) => a.date.localeCompare(b.date)), [filteredEvents, selectedDate]);
    const upcomingEvents = useMemo(() => {
        const today = dateKey(new Date());
        return [...filteredEvents]
            .filter((event) => event.date.slice(0, 10) >= today)
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(0, 6);
    }, [filteredEvents]);
    const goMonth = (offset) => {
        setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
    };
    const goToday = () => {
        const today = new Date();
        setVisibleMonth(today);
        setSelectedDate(today);
    };
    const taskCount = filteredEvents.filter((event) => event.kind === "task").length;
    const milestoneCount = filteredEvents.filter((event) => event.kind === "milestone").length;
    return (<div className="min-h-full bg-[#0b0c14] px-4 py-6 text-white md:px-8 md:py-8">
      <div className="mx-auto max-w-[1500px]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              <CalendarDays size={14}/> Research workspace
            </div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Calendar</h1>
            <p className="mt-2 text-sm text-gray-400">Keep track of research tasks and milestone deadlines across your projects.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <Filter size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
              <select value={selectedProject} onChange={(event) => setSelectedProject(event.target.value)} className="w-full min-w-[210px] rounded-xl border border-white/10 bg-[#171824] py-3 pl-9 pr-4 text-sm text-gray-200 outline-none focus:border-violet-500/60">
                <option value="all">All projects</option>
                {projects.map((project) => <option key={asId(project)} value={asId(project)}>{project.title || project.name}</option>)}
              </select>
            </label>
            <button type="button" onClick={() => void loadCalendar()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50">
              <RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Refresh
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-4">
            <p className="text-xs text-gray-400">Open task deadlines</p>
            <p className="mt-2 text-2xl font-bold text-white">{taskCount}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-4">
            <p className="text-xs text-gray-400">Upcoming milestones</p>
            <p className="mt-2 text-2xl font-bold text-white">{milestoneCount}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-4">
            <p className="text-xs text-gray-400">Projects included</p>
            <p className="mt-2 text-2xl font-bold text-white">{selectedProject === "all" ? projects.length : 1}</p>
          </div>
        </div>

        {error && <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-4 text-sm text-red-200"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}

        <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151622]">
            <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold">{monthTitle(visibleMonth)}</h2>
                <button type="button" onClick={goToday} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-gray-300 transition hover:border-violet-400/30 hover:text-white">Today</button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Previous month" onClick={() => goMonth(-1)} className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/[0.05]"><ChevronLeft size={17}/></button>
                <button type="button" aria-label="Next month" onClick={() => goMonth(1)} className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/[0.05]"><ChevronRight size={17}/></button>
              </div>
            </div>
            <div className="overflow-x-auto"><div className="min-w-[560px] grid grid-cols-7 border-b border-white/[0.06]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="py-3 text-center text-[10px] font-semibold uppercase tracking-wider text-gray-500 sm:text-xs">{day}</div>)}
            </div>
            {loading ? (<div className="flex min-h-[420px] items-center justify-center gap-2 text-sm text-gray-400"><RefreshCw size={16} className="animate-spin text-violet-300"/> Loading calendar...</div>) : (<div className="min-w-[560px] grid grid-cols-7">
                {calendarDays.map((day) => {
                const dayEvents = filteredEvents.filter((event) => event.date.slice(0, 10) === dateKey(day));
                const inMonth = day.getMonth() === visibleMonth.getMonth();
                const isSelected = sameDay(day, selectedDate);
                const isToday = sameDay(day, new Date());
                return (<button key={dateKey(day)} type="button" onClick={() => setSelectedDate(day)} className={`min-h-[86px] border-b border-r border-white/[0.045] p-1.5 text-left transition sm:min-h-[112px] sm:p-2 ${isSelected ? "bg-violet-500/[0.12] ring-1 ring-inset ring-violet-400/40" : "hover:bg-white/[0.035]"}`}>
                      <span className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs ${isToday ? "bg-violet-500 font-bold text-white" : inMonth ? "text-gray-200" : "text-gray-600"}`}>{day.getDate()}</span>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 2).map((event) => <div key={event.id} className={`truncate rounded px-1 py-0.5 text-[9px] sm:text-[10px] ${event.kind === "task" ? "bg-violet-500/15 text-violet-200" : "bg-cyan-500/15 text-cyan-200"}`}>{event.title}</div>)}
                        {dayEvents.length > 2 && <p className="px-1 text-[9px] text-gray-500">+{dayEvents.length - 2} more</p>}
                      </div>
                    </button>);
            })}
              </div>)}
            </div>
            <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.06] px-4 py-3 text-[11px] text-gray-400">
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-violet-400"/> Task deadline</span>
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-cyan-400"/> Milestone deadline</span>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-white/[0.07] bg-[#151622] p-5">
              <div className="flex items-center gap-2"><CalendarCheck2 size={17} className="text-violet-300"/><h2 className="font-semibold">Selected day</h2></div>
              <p className="mt-2 text-xs text-gray-500">{selectedDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
              <div className="mt-4 space-y-3">
                {selectedEvents.length ? selectedEvents.map((event) => (<div key={event.id} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-semibold uppercase tracking-wide ${event.kind === "task" ? "text-violet-300" : "text-cyan-300"}`}>{event.kind}</span>
                      <span className="text-[10px] text-gray-500">{event.status}</span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-gray-100">{event.title}</p>
                    <p className="mt-1 text-xs text-gray-500">{event.projectTitle}</p>
                    {event.priority && <p className="mt-2 text-[10px] text-gray-500">Priority: {event.priority}</p>}
                  </div>)) : <p className="rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-gray-500">No deadlines on this day.</p>}
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-[#151622] p-5">
              <div className="flex items-center gap-2"><Clock3 size={17} className="text-cyan-300"/><h2 className="font-semibold">Upcoming deadlines</h2></div>
              <div className="mt-4 space-y-3">
                {upcomingEvents.length ? upcomingEvents.map((event) => (<button key={event.id} type="button" onClick={() => {
                const date = parseLocalDate(event.date);
                if (date) {
                    setSelectedDate(date);
                    setVisibleMonth(date);
                }
            }} className="w-full rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-left transition hover:border-violet-400/25 hover:bg-white/[0.045]">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-semibold uppercase ${event.kind === "task" ? "text-violet-300" : "text-cyan-300"}`}>{event.kind}</span>
                      <span className="text-[10px] text-gray-500">{formatDate(event.date)}</span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-medium text-gray-200">{event.title}</p>
                    <p className="mt-1 truncate text-[10px] text-gray-500">{event.projectTitle}</p>
                  </button>)) : <p className="text-xs leading-5 text-gray-500">No upcoming task or milestone deadlines found.</p>}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>);
}
