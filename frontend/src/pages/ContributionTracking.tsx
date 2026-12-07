import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, BookOpen, CheckCircle2, ClipboardList, Database, FileText,
  MessageSquare, RefreshCw, Target, TrendingUp, Users,
} from "lucide-react";
import { toast } from "sonner";
import { contributionAPI, projectAPI, type ProjectContributionMember, type ProjectContributionResponse, type ProjectResponse } from "../services/api";

const idOf = (value: any) => String(value?._id ?? value?.id ?? value ?? "");

function MetricCard({ label, value, icon: Icon, hint }: {
  label: string; value: number; icon: React.ElementType; hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#151622] p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-gray-400">{label}</p>
        <span className="rounded-xl bg-violet-500/10 p-2.5 text-violet-300"><Icon size={18} /></span>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-white">{value.toLocaleString()}</p>
      {hint && <p className="mt-1 text-[11px] text-gray-500">{hint}</p>}
    </div>
  );
}

function MemberRow({ member, maxScore }: { member: ProjectContributionMember; maxScore: number }) {
  const width = maxScore > 0 ? Math.max(3, (member.contributionScore / maxScore) * 100) : 0;
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-700 text-sm font-bold text-white">
            {(member.name || "M").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{member.name}</p>
            <p className="truncate text-xs text-gray-500">{member.email}</p>
          </div>
          <span className="rounded-full border border-violet-400/15 bg-violet-400/[0.08] px-2.5 py-1 text-[10px] font-medium capitalize text-violet-200">
            {(member.role || "member").replace(/([A-Z])/g, " $1")}
          </span>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xl font-bold text-white">{member.contributionScore}</p>
          <p className="text-[10px] text-gray-500">recorded activities</p>
        </div>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
        <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400 transition-all" style={{ width: `${width}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          ["Tasks created", member.tasksCreated],
          ["Assigned", member.tasksAssigned],
          ["Completed", member.assignedTasksCompleted],
          ["Comments", member.taskComments],
          ["Documents", member.documentsUploaded],
          ["Datasets", member.datasetsUploaded],
          ["References", member.referencesAdded],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <p className="text-base font-semibold text-gray-200">{Number(value)}</p>
            <p className="text-[10px] text-gray-500">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-gray-500">
        <span>{member.documentVersionsUploaded} document versions</span>
        <span>{member.milestonesCreated} milestones created</span>
        <span>{member.taskCompletionRate}% assigned-task completion</span>
        <span>{member.assignedTasksPending} assigned tasks not completed</span>
      </div>
    </div>
  );
}


function AnalyticsCharts({ data }: { data: ProjectContributionResponse }) {
  const totals = data.totals;
  const categories = [
    { label: "Tasks created", value: totals.tasksCreated || 0, color: "#8B5CF6" },
    { label: "Documents", value: totals.documentsUploaded || 0, color: "#22D3EE" },
    { label: "Datasets", value: totals.datasetsUploaded || 0, color: "#34D399" },
    { label: "References", value: totals.referencesAdded || 0, color: "#F59E0B" },
  ];
  const totalActivity = categories.reduce((sum, item) => sum + item.value, 0);
  let cursor = 0;
  const gradient = totalActivity > 0
    ? `conic-gradient(${categories.map((item) => {
        const start = cursor;
        cursor += (item.value / totalActivity) * 100;
        return `${item.color} ${start}% ${cursor}%`;
      }).join(", ")})`
    : "conic-gradient(#343447 0% 100%)";
  const members = [...data.members]
    .sort((a, b) => b.contributionScore - a.contributionScore)
    .slice(0, 6);
  const maxScore = Math.max(1, ...members.map((member) => member.contributionScore));

  return (
    <div className="mt-7 grid grid-cols-1 gap-4 xl:grid-cols-2">
      <section className="rounded-2xl border border-white/[0.07] bg-[#151622] p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Contribution mix</h2>
            <p className="mt-1 text-xs text-gray-500">Distribution across research activities</p>
          </div>
          <span className="rounded-xl bg-violet-500/10 p-2.5 text-violet-300"><Activity size={17} /></span>
        </div>
        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
          <div className="relative h-44 w-44 shrink-0 rounded-full p-[15px]" style={{ background: gradient }}>
            <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-white/[0.05] bg-[#151622]">
              <span className="text-3xl font-bold text-white">{totalActivity}</span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.16em] text-gray-500">Activities</span>
            </div>
          </div>
          <div className="w-full space-y-3">
            {categories.map((item) => {
              const percentage = totalActivity ? Math.round((item.value / totalActivity) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
                      <span className="text-xs text-gray-300">{item.label}</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-white">{item.value} <span className="font-normal text-gray-500">({percentage}%)</span></span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${percentage}%`, background: item.color }} />
                  </div>
                </div>
              );
            })}
            {totalActivity === 0 && <p className="text-[11px] leading-5 text-gray-500">Activity distribution will appear here as members add tasks, documents, datasets and references.</p>}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-[#151622] p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Member activity comparison</h2>
            <p className="mt-1 text-xs text-gray-500">Recorded activity counts by project member</p>
          </div>
          <span className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-300"><TrendingUp size={17} /></span>
        </div>
        {members.length ? (
          <div className="mt-7 space-y-5">
            {members.map((member, index) => {
              const width = member.contributionScore > 0 ? Math.max(2, (member.contributionScore / maxScore) * 100) : 0;
              return (
                <div key={member.userId}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[10px] font-bold text-gray-300">{index + 1}</span>
                      <span className="truncate text-xs font-medium text-gray-200">{member.name}</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-white">{member.contributionScore}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-cyan-400 transition-all duration-500" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-7 rounded-xl border border-dashed border-white/10 p-8 text-center">
            <Users size={22} className="mx-auto text-gray-600" />
            <p className="mt-2 text-xs text-gray-500">Member comparison will appear when project activity is recorded.</p>
          </div>
        )}
        <p className="mt-5 text-[10px] text-gray-600">Counts reflect recorded activity, not contribution quality.</p>
      </section>
    </div>
  );
}

export default function ContributionTracking() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [data, setData] = useState<ProjectContributionResponse | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    try {
      setLoadingProjects(true);
      const result = await projectAPI.getAll();
      setProjects(result);
      setSelectedProjectId((current) => current && result.some((p) => idOf(p) === current)
        ? current : idOf(result[0]));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load projects.";
      setError(message);
      toast.error(message);
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  const loadContributions = useCallback(async (projectId: string) => {
    if (!projectId) { setData(null); return; }
    try {
      setLoadingData(true);
      setError("");
      const result = await contributionAPI.getProject(projectId);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load contribution data.";
      setData(null);
      setError(message);
      toast.error(message);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => { void loadProjects(); }, [loadProjects]);
  useEffect(() => { if (selectedProjectId) void loadContributions(selectedProjectId); }, [selectedProjectId, loadContributions]);

  const totals = data?.totals;
  const maxScore = useMemo(() => Math.max(0, ...(data?.members || []).map((member) => member.contributionScore)), [data]);

  return (
    <div className="min-h-full bg-[#0b0c14] px-4 py-6 text-white md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              <Activity size={14} /> Project insights
            </div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Contribution Tracking</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-400">
              Review each member's recorded work across tasks, documents, datasets and references.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={selectedProjectId}
              onChange={(event) => setSelectedProjectId(event.target.value)}
              disabled={loadingProjects || projects.length === 0}
              className="min-w-[220px] rounded-xl border border-white/10 bg-[#171824] px-4 py-3 text-sm text-gray-200 outline-none focus:border-violet-500/60"
            >
              {projects.length === 0 && <option value="">No projects available</option>}
              {projects.map((project) => (
                <option key={idOf(project)} value={idOf(project)}>{project.title || project.name || "Untitled project"}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => selectedProjectId ? void loadContributions(selectedProjectId) : void loadProjects()}
              disabled={loadingProjects || loadingData}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50"
            >
              <RefreshCw size={15} className={loadingData ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        {loadingProjects || loadingData ? (
          <div className="mt-10 flex items-center justify-center gap-3 rounded-2xl border border-white/[0.06] bg-[#12131e] p-12 text-sm text-gray-400">
            <RefreshCw size={17} className="animate-spin text-violet-300" /> Loading contribution data...
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-6">
            <p className="text-sm font-medium text-red-300">Unable to display contributions</p>
            <p className="mt-1 text-xs text-gray-400">{error}</p>
            <p className="mt-3 text-xs text-gray-500">Check that the backend is running and that you have access to the selected project.</p>
          </div>
        ) : !selectedProjectId ? (
          <div className="mt-8 rounded-2xl border border-white/[0.06] bg-[#12131e] p-12 text-center">
            <Users size={28} className="mx-auto text-gray-500" />
            <p className="mt-3 text-sm font-medium text-gray-300">No accessible projects found</p>
            <p className="mt-1 text-xs text-gray-500">Create a project or join a team to view contribution data.</p>
          </div>
        ) : data ? (
          <>
            <div className="mt-7 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-200">{data.project?.title || "Selected project"}</p>
                <p className="mt-1 text-xs text-gray-500">{data.members.length} project members included</p>
              </div>
              <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.07] px-3 py-1 text-[10px] font-medium text-emerald-300">Live project data</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Assigned tasks completed" value={totals?.assignedTasksCompleted || 0} icon={CheckCircle2} hint={`${totals?.assignedTasksPending || 0} assigned tasks not completed`} />
              <MetricCard label="Documents uploaded" value={totals?.documentsUploaded || 0} icon={FileText} hint={`${totals?.documentVersionsUploaded || 0} total document versions`} />
              <MetricCard label="Datasets uploaded" value={totals?.datasetsUploaded || 0} icon={Database} />
              <MetricCard label="References added" value={totals?.referencesAdded || 0} icon={BookOpen} />
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
              <MetricCard label="Tasks created" value={totals?.tasksCreated || 0} icon={ClipboardList} />
              <MetricCard label="Task comments" value={totals?.taskComments || 0} icon={MessageSquare} />
              <MetricCard label="Milestones created" value={totals?.milestonesCreated || 0} icon={Target} />
            </div>

            <AnalyticsCharts data={data} />

            <div className="mt-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Member contributions</h2>
                  <p className="mt-1 text-xs text-gray-500">Activity counts are descriptive, not productivity ratings.</p>
                </div>
                <div className="hidden items-center gap-1 text-xs text-gray-500 sm:flex"><TrendingUp size={14} /> Ranked by recorded activity count</div>
              </div>
              {data.members.length ? (
                <div className="space-y-3">
                  {data.members.map((member) => <MemberRow key={member.userId} member={member} maxScore={maxScore} />)}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/[0.06] bg-[#12131e] p-10 text-center text-sm text-gray-500">No member contribution records found for this project yet.</div>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-white/[0.06] bg-[#12131e] p-5">
              <h3 className="text-sm font-semibold text-gray-200">How these figures are calculated</h3>
              <ul className="mt-3 space-y-2 text-xs leading-5 text-gray-400">
                <li>• Completed task counts are credited to assigned members. The current Task model does not record who changed a task's status.</li>
                <li>• A logical document is credited to the uploader of its latest stored version; document version uploads are counted separately.</li>
                <li>• Contribution score is a simple count of recorded activities, not a quality or performance judgement.</li>
              </ul>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
