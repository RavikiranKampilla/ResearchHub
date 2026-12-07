import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import TeamHeader from "../components/collaboration/TeamHeader";
import TeamFilters from "../components/collaboration/TeamFilters";
import TeamGrid from "../components/collaboration/TeamGrid";
import CreateTeamModal from "../components/collaboration/CreateTeamModal";
import TeamDetails from "../components/collaboration/TeamDetails";
import InviteMemberModal from "../components/collaboration/InviteMemberModal";
import { projectAPI, teamAPI } from "../services/api.js";
const initialFilters = { search: "", category: "All", role: "All", sort: "newest", view: "grid" };
const idOf = (value) => String(value?._id ?? value?.id ?? value ?? "");
const displayStatus = (status) => ({ planning: "Planning", active: "Active", completed: "Completed", onHold: "On Hold" }[status || "planning"] || "Planning");
const backendStatus = (status) => ({ Planning: "planning", Active: "active", Completed: "completed", "On Hold": "onHold" }[status] || "planning");
const displayRole = (role) => ({ teamLeader: "Team Leader", researcher: "Researcher", professor: "Professor" }[role || "researcher"] || "Researcher");
const backendRole = (role) => ({ "Team Leader": "teamLeader", Researcher: "researcher", Professor: "professor" }[role] || "researcher");
const dateLabel = (date) => date ? new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
function mapProject(project) {
    const owner = project.owner && typeof project.owner === "object" ? project.owner : {};
    const members = (Array.isArray(project.members) ? project.members : []).map((entry) => {
        const user = entry.user && typeof entry.user === "object" ? entry.user : {};
        return { id: idOf(user._id || user.id || entry.user), name: user.name || "Researcher", email: user.email || "", role: displayRole(entry.role), expertise: user.institution || "" };
    });
    return { id: idOf(project), name: project.title || "Untitled Project", description: project.description || "", category: project.researchDomain || "General", leader: owner.name || "Project Owner", leaderRole: "Project Owner", members, projectCount: 1, progress: 0, status: displayStatus(project.status), createdAt: dateLabel(project.createdAt) };
}
function Teams() {
    const [teams, setTeams] = useState([]);
    const [filters, setFilters] = useState(initialFilters);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingTeam, setEditingTeam] = useState(null);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [inviteTeam, setInviteTeam] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const loadTeams = async () => {
        setError("");
        const projects = await projectAPI.getAll();
        const mapped = (Array.isArray(projects) ? projects : []).map(mapProject);
        setTeams(mapped);
        setSelectedTeam(current => current ? mapped.find(item => item.id === current.id) || null : null);
        setInviteTeam(current => current ? mapped.find(item => item.id === current.id) || null : null);
    };
    useEffect(() => {
        let active = true;
        (async () => {
            try {
                setLoading(true);
                const projects = await projectAPI.getAll();
                if (active)
                    setTeams((Array.isArray(projects) ? projects : []).map(mapProject));
            }
            catch (err) {
                if (active) {
                    const message = err instanceof Error ? err.message : "Unable to load research teams.";
                    setError(message);
                    toast.error(message);
                }
            }
            finally {
                if (active)
                    setLoading(false);
            }
        })();
        return () => { active = false; };
    }, []);
    const filteredTeams = useMemo(() => {
        let result = [...teams];
        const search = filters.search.toLowerCase().trim();
        if (search)
            result = result.filter(team => [team.name, team.description, team.category, team.leader, ...team.members.map(member => member.name)].join(" ").toLowerCase().includes(search));
        if (filters.category && filters.category !== "All")
            result = result.filter(team => team.category === filters.category);
        if (filters.role && filters.role !== "All")
            result = result.filter(team => team.leaderRole === filters.role || team.members.some(member => member.role === filters.role));
        const sort = String(filters.sort).toLowerCase();
        if (sort.includes("oldest"))
            result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        else if (sort.includes("name"))
            result.sort((a, b) => a.name.localeCompare(b.name));
        else if (sort.includes("member"))
            result.sort((a, b) => b.members.length - a.members.length);
        else
            result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return result;
    }, [teams, filters]);
    const totalMembers = new Set(teams.flatMap(team => team.members.map(member => member.id))).size;
    const activeProjects = teams.filter(team => team.status === "Active").length;
    const handleCreateTeam = async (data) => {
        const payload = { title: data.name, description: data.description, researchDomain: data.category, status: backendStatus(data.status), visibility: "private" };
        await projectAPI.create(payload);
        await loadTeams();
        toast.success("Research team created successfully!");
    };
    const handleEditTeam = async (data) => {
        if (!editingTeam)
            return;
        const payload = { title: data.name, description: data.description, researchDomain: data.category, status: backendStatus(data.status) };
        await projectAPI.update(editingTeam.id, payload);
        await loadTeams();
        setEditingTeam(null);
        toast.success("Research team updated successfully!");
    };
    const handleDeleteTeam = async (team) => {
        if (!window.confirm(`Are you sure you want to delete the project workspace “${team.name}”? This also deletes the project record.`))
            return;
        try {
            await projectAPI.delete(team.id);
            setTeams(prev => prev.filter(item => item.id !== team.id));
            if (selectedTeam?.id === team.id)
                setSelectedTeam(null);
            toast.success("Research project deleted successfully.");
        }
        catch (err) {
            toast.error(err instanceof Error ? err.message : "Unable to delete this project.");
        }
    };
    const handleInviteMember = async (data) => {
        if (!inviteTeam)
            return;
        await teamAPI.addMember(inviteTeam.id, { email: data.email, role: data.role });
        toast.success("Invitation sent. The researcher must accept it before joining the team.");
    };
    const handleRemoveMember = async (team, member) => {
        if (!window.confirm(`Remove ${member.name} from ${team.name}?`))
            return;
        try {
            await teamAPI.removeMember(team.id, member.id);
            await loadTeams();
            toast.success(`${member.name} removed from the team.`);
        }
        catch (err) {
            toast.error(err instanceof Error ? err.message : "Unable to remove team member.");
        }
    };
    const handleUpdateMemberRole = async (team, member, role) => {
        try {
            await teamAPI.updateMemberRole(team.id, String(member.id), backendRole(role));
            await loadTeams();
            toast.success("Member role updated.");
        }
        catch (err) {
            toast.error(err instanceof Error ? err.message : "Unable to update member role.");
        }
    };
    const openInvite = (team) => setInviteTeam(team);
    if (loading)
        return <div className="flex min-h-[60vh] items-center justify-center"><div className="flex flex-col items-center gap-4"><div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500"/><p className="text-sm text-gray-400">Loading your research teams...</p></div></div>;
    if (error && teams.length === 0)
        return <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-8 text-center"><p className="text-sm text-rose-300">{error}</p><button onClick={() => { setLoading(true); loadTeams().catch(err => { setError(err instanceof Error ? err.message : "Unable to load teams."); }).finally(() => setLoading(false)); }} className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm text-white">Try Again</button></div>;
    return <div className="space-y-7 p-5 md:p-8">
    {error && <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-xs text-rose-300">{error}</div>}
    {selectedTeam ? <TeamDetails team={teams.find(team => team.id === selectedTeam.id) ?? selectedTeam} onBack={() => setSelectedTeam(null)} onEdit={setEditingTeam} onInviteMember={openInvite} onRemoveMember={handleRemoveMember} onUpdateMemberRole={handleUpdateMemberRole}/> : <>
      <TeamHeader totalTeams={teams.length} totalMembers={totalMembers} activeProjects={activeProjects} onCreateTeam={() => setShowCreateModal(true)} onInviteMember={() => { if (!teams.length) {
            toast.error("Create a research team before inviting members.");
            return;
        } setInviteTeam(teams[0]); }}/>
      <TeamFilters filters={filters} onFiltersChange={setFilters}/>
      <TeamGrid teams={filteredTeams} view={filters.view} onView={setSelectedTeam} onEdit={setEditingTeam} onDelete={handleDeleteTeam} onCreateTeam={() => setShowCreateModal(true)}/>
    </>}
    <AnimatePresence>
      {showCreateModal && <CreateTeamModal onClose={() => setShowCreateModal(false)} onCreate={handleCreateTeam}/>}
      {editingTeam && <CreateTeamModal initialTeam={editingTeam} onClose={() => setEditingTeam(null)} onCreate={handleEditTeam}/>}
      {inviteTeam && <InviteMemberModal teamName={inviteTeam.name} onClose={() => setInviteTeam(null)} onInvite={handleInviteMember}/>}
    </AnimatePresence>
  </div>;
}
export default Teams;
