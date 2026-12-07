import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, AlertCircle, BarChart3, BookOpen, CheckCircle2, Clock3, Database, FileText, FolderKanban, Loader2, RefreshCw, Users, } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend, LineChart, Line, } from "recharts";
import { analyticsAPI } from "../services/api.js";
const CHART_COLORS = ["#6478e8", "#06b6d4", "#10b981", "#f59e0b", "#f43f5e", "#6366f1", "#14b8a6"];
function formatNumber(value) {
    if (value === null || value === undefined || value === "")
        return "—";
    const number = Number(value);
    return Number.isFinite(number) ? new Intl.NumberFormat("en-IN").format(number) : "—";
}
function EmptyChart({ message = "No data available yet." }) {
    return <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">{message}</div>;
}
function ChartCard({ title, description, children }) {
    return (<div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      </div>
      {children}
    </div>);
}
function SummaryCard({ title, value, description, icon: Icon, color, index }) {
    return (<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">{formatNumber(value)}</h2>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${color}`}><Icon size={21}/></div>
      </div>
    </motion.div>);
}
function DistributionChart({ data, emptyMessage }) {
    if (!data?.length)
        return <EmptyChart message={emptyMessage}/>;
    return (<ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="label" cx="50%" cy="45%" innerRadius={55} outerRadius={90} paddingAngle={3}>
          {data.map((item, index) => <Cell key={`${item.label}-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]}/>)}
        </Pie>
        <Tooltip formatter={(value) => formatNumber(Number(value))} contentStyle={{ background: "#ffffff", border: "1px solid #e4e9f1", borderRadius: 10, color: "#26354d", boxShadow: "0 8px 24px rgba(34, 51, 84, 0.12)" }}/>
        <Legend verticalAlign="bottom" height={45} formatter={(value) => <span className="text-xs text-gray-300">{value}</span>}/>
      </PieChart>
    </ResponsiveContainer>);
}
function BarDistribution({ data, color = "#6478e8" }) {
    if (!data?.length)
        return <EmptyChart />;
    return (<ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e9f1"/>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={0} angle={-15} textAnchor="end" height={55}/>
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false}/>
        <Tooltip formatter={(value) => formatNumber(Number(value))} contentStyle={{ background: "#ffffff", border: "1px solid #e4e9f1", borderRadius: 10, color: "#26354d", boxShadow: "0 8px 24px rgba(34, 51, 84, 0.12)" }}/>
        <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={48}/>
      </BarChart>
    </ResponsiveContainer>);
}
function TrendChart({ data }) {
    if (!data?.length)
        return <EmptyChart message="Completion history will appear when completed tasks have recorded completion dates."/>;
    return (<ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 10, right: 15, left: -15, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e9f1"/>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false}/>
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false}/>
        <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e4e9f1", borderRadius: 10, color: "#26354d", boxShadow: "0 8px 24px rgba(34, 51, 84, 0.12)" }}/>
        <Line type="monotone" dataKey="value" name="Completed tasks" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: "#10b981" }} activeDot={{ r: 6 }}/>
      </LineChart>
    </ResponsiveContainer>);
}
function MetricCard({ label, value, icon: Icon, color }) {
    return (<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3"><Icon className={color} size={20}/><span className="text-sm text-slate-500">{label}</span></div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{formatNumber(value)}</p>
    </div>);
}
function Analytics() {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const fetchAnalytics = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await analyticsAPI.getAll();
            setAnalytics(response);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Unable to load analytics.");
        }
        finally {
            setLoading(false);
        }
    };
    // Load persisted analytics from the API when this page mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void fetchAnalytics(); }, []);
    if (loading) {
        return <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3"><Loader2 className="animate-spin text-[#6478e8]" size={34}/><p className="text-sm text-slate-500">Loading analytics...</p></div>;
    }
    if (error || !analytics?.overview) {
        return (<div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <div className="mb-4 rounded-full bg-rose-50 p-4 text-rose-600"><AlertCircle size={30}/></div>
        <h2 className="text-xl font-semibold text-slate-900">Unable to load analytics</h2>
        <p className="mt-2 text-sm text-slate-500">{error || "The analytics service did not return workspace statistics."}</p>
        <button type="button" onClick={() => void fetchAnalytics()} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#6478e8] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#5368d2]"><RefreshCw size={16}/>Retry</button>
      </div>);
    }
    const {
        overview,
        projects = {},
        tasks = {},
        teams = {},
        documents = {},
        datasets = {},
        references = {},
    } = analytics;
    const totalTasks = Number(overview.totalTasks);
    const completedTasks = Number(overview.completedTasks);
    const completionRate = Number.isFinite(totalTasks) && Number.isFinite(completedTasks)
        ? totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
        : null;
    const averageProjectProgress = Number(projects?.averageProgress);
    const hasAverageProjectProgress = Number.isFinite(averageProjectProgress);
    const summaryCards = [
        { title: "Total Projects", value: overview.totalProjects, description: "Projects you can access", icon: FolderKanban, color: "bg-violet-500/10 text-violet-500" },
        { title: "Total Tasks", value: overview.totalTasks, description: "Tasks across projects", icon: CheckCircle2, color: "bg-cyan-500/10 text-cyan-500" },
        { title: "Completed Tasks", value: overview.completedTasks, description: "Successfully completed", icon: Activity, color: "bg-emerald-500/10 text-emerald-500" },
        { title: "Overdue Tasks", value: overview.overdueTasks, description: "Past their due date", icon: Clock3, color: "bg-rose-500/10 text-rose-500" },
        { title: "Teams", value: overview.totalTeams, description: "Projects with team members", icon: Users, color: "bg-blue-500/10 text-blue-500" },
        { title: "Collaborators", value: overview.totalCollaborators, description: "Unique project members", icon: Users, color: "bg-indigo-500/10 text-indigo-500" },
        { title: "Documents", value: overview.totalDocuments, description: "Unique logical documents", icon: FileText, color: "bg-amber-500/10 text-amber-500" },
        { title: "Datasets", value: overview.totalDatasets, description: "Uploaded research datasets", icon: Database, color: "bg-teal-500/10 text-teal-500" },
        { title: "References", value: overview.totalReferences, description: "Saved publications", icon: BookOpen, color: "bg-pink-500/10 text-pink-500" },
        { title: "Pending Tasks", value: overview.pendingTasks, description: "Tasks not completed", icon: Clock3, color: "bg-yellow-500/10 text-yellow-600" },
        { title: "Document Versions", value: overview.totalDocumentVersions, description: "All stored document versions", icon: FileText, color: "bg-orange-500/10 text-orange-500" },
    ];
    return (<div className="mx-auto min-h-full max-w-[1500px] space-y-7 p-4 pb-10 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#6478e8]"><BarChart3 size={17}/><span className="font-semibold">ResearchHub insights</span></div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Analytics</h1>
          <p className="mt-2 text-sm text-slate-500">Understand your research activity and track your progress.</p>
        </div>
        <button type="button" onClick={() => void fetchAnalytics()} className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"><RefreshCw size={16}/>Refresh data</button>
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">Workspace overview</h2><span className="text-xs text-slate-400">Live data</span></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card, index) => <SummaryCard key={card.title} {...card} index={index}/>)}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#151521] p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div><h2 className="text-lg font-semibold text-white">Task Completion</h2><p className="mt-1 text-sm text-gray-400">Completed tasks compared with all tasks.</p></div>
          <span className="text-2xl font-bold text-emerald-500">{completionRate === null ? "—" : `${completionRate}%`}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-700" style={{ width: `${completionRate ?? 0}%` }}/></div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-gray-400"><span>{formatNumber(overview.completedTasks)} completed</span><span>{formatNumber(overview.pendingTasks)} remaining</span></div>
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-white">Project Analytics</h2><p className="mt-1 text-sm text-gray-400">Project status, research domains, and task-based progress.</p></div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#151521] p-5">
            <p className="text-sm text-gray-400">Average Project Progress</p>
            <p className="mt-3 text-3xl font-bold text-violet-500">{hasAverageProjectProgress ? `${averageProjectProgress}%` : "—"}</p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-500" style={{ width: `${hasAverageProjectProgress ? Math.min(100, Math.max(0, averageProjectProgress)) : 0}%` }}/></div>
            <p className="mt-2 text-xs text-gray-400">Calculated from completed tasks per project.</p>
          </div>
          <ChartCard title="Projects by Status"><DistributionChart data={projects.statusDistribution}/></ChartCard>
          <ChartCard title="Projects by Research Domain"><DistributionChart data={projects.categoryDistribution}/></ChartCard>
        </div>
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-white">Task Analytics</h2><p className="mt-1 text-sm text-gray-400">Task distribution, priorities, and completion history.</p></div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <ChartCard title="Tasks by Status"><BarDistribution data={tasks.statusDistribution} color="#6478e8"/></ChartCard>
          <ChartCard title="Tasks by Priority"><BarDistribution data={tasks.priorityDistribution} color="#06b6d4"/></ChartCard>
          <div className="xl:col-span-2"><ChartCard title="Task Completion Trend" description="Daily completions based on recorded completedAt dates."><TrendChart data={tasks.completionTrend}/></ChartCard></div>
        </div>
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-white">Team Analytics</h2><p className="mt-1 text-sm text-gray-400">Membership across your accessible research projects.</p></div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#151521] p-5"><p className="text-sm text-gray-400">Total Team Members</p><p className="mt-3 text-3xl font-bold text-cyan-500">{formatNumber(teams.totalMembers)}</p><p className="mt-2 text-xs text-gray-400">Membership entries across projects</p></div>
          <ChartCard title="Members by Role"><DistributionChart data={teams.roleDistribution}/></ChartCard>
          <ChartCard title="Team Projects by Status"><DistributionChart data={teams.statusDistribution}/></ChartCard>
        </div>
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-white">Document Analytics</h2><p className="mt-1 text-sm text-gray-400">Uploaded documents, stored versions, and file formats.</p></div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <MetricCard label="Unique Documents" value={documents.totalDocuments} icon={FileText} color="text-amber-500"/>
          <MetricCard label="Stored Versions" value={documents.totalVersions} icon={Activity} color="text-violet-500"/>
        </div>
        <ChartCard title="Documents by File Type"><DistributionChart data={documents.fileTypeDistribution}/></ChartCard>
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-white">Dataset Analytics</h2><p className="mt-1 text-sm text-gray-400">Uploaded research datasets and file formats.</p></div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><MetricCard label="Total Datasets" value={datasets.totalDatasets} icon={Database} color="text-teal-500"/></div>
        <ChartCard title="Datasets by File Type"><DistributionChart data={datasets.fileTypeDistribution}/></ChartCard>
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-white">Reference Analytics</h2><p className="mt-1 text-sm text-gray-400">Saved publication types and publication years.</p></div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><MetricCard label="Total References" value={references.totalReferences} icon={BookOpen} color="text-violet-500"/></div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <ChartCard title="References by Publication Type"><DistributionChart data={references.typeDistribution}/></ChartCard>
          <ChartCard title="References by Publication Year"><BarDistribution data={references.publicationYearDistribution} color="#6478e8"/></ChartCard>
        </div>
      </section>

      <p className="pb-2 text-center text-xs text-gray-500">Analytics are calculated from your accessible ResearchHub projects and saved records.</p>
    </div>);
}
export default Analytics;
