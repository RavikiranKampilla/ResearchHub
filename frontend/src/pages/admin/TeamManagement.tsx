import { useCallback, useEffect, useState } from "react";
import { adminAPI } from "../../services/api";

type AdminPerson = {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  institution?: string;
};

type TeamMember = {
  user?: AdminPerson | string;
  role?: string;
  joinedAt?: string;
};

type AdminTeam = {
  projectId: string;
  projectTitle: string;
  owner?: AdminPerson | null;
  members: TeamMember[];
  totalMembers: number;
  status?: string;
  updatedAt?: string;
};

type AdminInvitation = {
  _id: string;
  email: string;
  role: string;
  status: string;
  expiresAt?: string;
  createdAt?: string;
  project?: { _id?: string; title?: string } | null;
  invitedBy?: { name?: string; email?: string } | null;
};

type Pagination = { page: number; limit: number; total: number; pages: number };

const emptyPagination: Pagination = { page: 1, limit: 10, total: 0, pages: 0 };

const pretty = (value?: string) =>
  (value || "unknown").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

const personName = (person?: AdminPerson | string | null) =>
  typeof person === "string" ? person : person?.name || person?.email || "Unknown user";

const personEmail = (person?: AdminPerson | string | null) =>
  typeof person === "string" ? "" : person?.email || "";

export default function TeamManagement() {
  const [tab, setTab] = useState<"teams" | "invitations">("teams");
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [teamPagination, setTeamPagination] = useState<Pagination>(emptyPagination);
  const [invitationPagination, setInvitationPagination] = useState<Pagination>(emptyPagination);
  const [teamPage, setTeamPage] = useState(1);
  const [invitationPage, setInvitationPage] = useState(1);
  const [search, setSearch] = useState("");
  const [invitationStatus, setInvitationStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<AdminTeam | null>(null);

  const loadTeams = useCallback(async () => {
    const response = await adminAPI.getTeams({ page: teamPage, limit: 10, search });
    setTeams(response.teams || []);
    setTeamPagination(response.pagination || emptyPagination);
  }, [teamPage, search]);

  const loadInvitations = useCallback(async () => {
    const response = await adminAPI.getInvitations({
      page: invitationPage,
      limit: 10,
      status: invitationStatus,
    });
    setInvitations(response.invitations || []);
    setInvitationPagination(response.pagination || emptyPagination);
  }, [invitationPage, invitationStatus]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "teams") await loadTeams();
      else await loadInvitations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load team data.");
    } finally {
      setLoading(false);
    }
  }, [tab, loadTeams, loadInvitations]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 250);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    setTeamPage(1);
  }, [search]);

  useEffect(() => {
    setInvitationPage(1);
  }, [invitationStatus]);

  const pagination = tab === "teams" ? teamPagination : invitationPagination;
  const page = tab === "teams" ? teamPage : invitationPage;
  const setPage = tab === "teams" ? setTeamPage : setInvitationPage;

  return (
    <div className="min-h-full space-y-6 p-5 text-white md:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-violet-300">ADMIN CONSOLE</p>
          <h1 className="mt-2 text-3xl font-bold">Team Management</h1>
          <p className="mt-2 text-sm text-gray-400">
            View project teams, their members, and invitation activity across ResearchHub.
          </p>
        </div>
        <button onClick={() => void refresh()} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10">
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <button onClick={() => setTab("teams")} className={`rounded-lg px-4 py-2 text-sm ${tab === "teams" ? "bg-violet-600 text-white" : "bg-white/5 text-gray-300 hover:bg-white/10"}`}>
          Project Teams
        </button>
        <button onClick={() => setTab("invitations")} className={`rounded-lg px-4 py-2 text-sm ${tab === "invitations" ? "bg-violet-600 text-white" : "bg-white/5 text-gray-300 hover:bg-white/10"}`}>
          Invitations
        </button>
      </div>

      {tab === "teams" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm text-gray-400">Teams on this page</p>
              <p className="mt-2 text-2xl font-semibold">{teams.length}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm text-gray-400">Total project teams</p>
              <p className="mt-2 text-2xl font-semibold">{teamPagination.total}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm text-gray-400">Current page</p>
              <p className="mt-2 text-2xl font-semibold">{teamPagination.pages ? `${teamPage} / ${teamPagination.pages}` : "0"}</p>
            </div>
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by project name..." className="w-full rounded-xl border border-white/10 bg-[#11111b] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500 sm:max-w-md" />
          {loading ? <div className="rounded-2xl border border-white/10 p-10 text-center text-gray-400">Loading teams...</div> :
            error ? <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-300">{error}</div> :
            teams.length === 0 ? <div className="rounded-2xl border border-white/10 p-10 text-center text-gray-400">No project teams found.</div> :
            <div className="grid gap-4 lg:grid-cols-2">
              {teams.map((team) => (
                <button key={team.projectId} onClick={() => setSelectedTeam(team)} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-violet-500/40 hover:bg-white/[0.05]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold">{team.projectTitle || "Untitled project"}</h2>
                      <p className="mt-1 text-xs text-gray-500">Project ID: {team.projectId}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-violet-500/10 px-3 py-1 text-xs text-violet-300">{pretty(team.status)}</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div><p className="text-xs text-gray-500">Project owner</p><p className="mt-1">{personName(team.owner)}</p><p className="text-xs text-gray-500">{personEmail(team.owner)}</p></div>
                    <div><p className="text-xs text-gray-500">Total members</p><p className="mt-1 text-xl font-semibold">{team.totalMembers ?? (team.members?.length || 0) + 1}</p></div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-gray-500">
                    <span>{team.members?.length || 0} collaborator(s)</span>
                    <span>View members →</span>
                  </div>
                </button>
              ))}
            </div>
          }
        </>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select value={invitationStatus} onChange={(e) => setInvitationStatus(e.target.value)} className="rounded-xl border border-white/10 bg-[#11111b] px-4 py-3 text-sm text-white outline-none">
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
          </div>
          {loading ? <div className="rounded-2xl border border-white/10 p-10 text-center text-gray-400">Loading invitations...</div> :
            error ? <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-300">{error}</div> :
            invitations.length === 0 ? <div className="rounded-2xl border border-white/10 p-10 text-center text-gray-400">No invitations found for this filter.</div> :
            <div className="overflow-hidden rounded-2xl border border-white/10">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-gray-400">
                    <tr><th className="px-4 py-3">Invitee</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Invited by</th><th className="px-4 py-3">Project role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th></tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {invitations.map((invitation) => (
                      <tr key={invitation._id} className="hover:bg-white/[0.03]">
                        <td className="px-4 py-3"><p>{invitation.email}</p><p className="text-xs text-gray-500">ID: {invitation._id}</p></td>
                        <td className="px-4 py-3">{invitation.project?.title || "Project unavailable"}</td>
                        <td className="px-4 py-3">{invitation.invitedBy?.name || invitation.invitedBy?.email || "Unknown"}</td>
                        <td className="px-4 py-3">{pretty(invitation.role)}</td>
                        <td className="px-4 py-3"><span className="rounded-full bg-white/10 px-2.5 py-1 text-xs">{pretty(invitation.status)}</span></td>
                        <td className="px-4 py-3 text-gray-400">{invitation.createdAt ? new Date(invitation.createdAt).toLocaleDateString() : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          }
        </>
      )}

      {!loading && !error && pagination.pages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
          <p className="text-sm text-gray-400">Page {page} of {pagination.pages} · {pagination.total} records</p>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-white/10 px-3 py-2 text-sm disabled:opacity-40">Previous</button>
            <button disabled={page >= pagination.pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-white/10 px-3 py-2 text-sm disabled:opacity-40">Next</button>
          </div>
        </div>
      )}

      {selectedTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSelectedTeam(null)}>
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#11111b] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-semibold tracking-widest text-violet-300">TEAM DETAILS</p><h2 className="mt-2 text-xl font-bold">{selectedTeam.projectTitle}</h2><p className="mt-1 text-sm text-gray-500">Owner: {personName(selectedTeam.owner)}</p></div>
              <button onClick={() => setSelectedTeam(null)} className="rounded-lg px-3 py-1 text-gray-400 hover:bg-white/10 hover:text-white">✕</button>
            </div>
            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-gray-500">Project owner</p><p className="mt-1 font-medium">{personName(selectedTeam.owner)}</p><p className="text-sm text-gray-400">{personEmail(selectedTeam.owner)}</p></div>
              {(selectedTeam.members || []).length === 0 ? <p className="text-sm text-gray-400">No additional members.</p> :
                selectedTeam.members.map((member, index) => (
                  <div key={`${typeof member.user === "string" ? member.user : member.user?._id || index}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
                    <div><p className="font-medium">{personName(member.user)}</p><p className="text-sm text-gray-500">{personEmail(member.user)}</p></div>
                    <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs text-violet-300">{pretty(member.role)}</span>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
