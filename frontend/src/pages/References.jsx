import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import ReferenceHeader from "../components/references/ReferenceHeader";
import ReferenceFilters from "../components/references/ReferenceFilters";
import ReferenceGrid from "../components/references/ReferenceGrid";
import AddReferenceModal from "../components/references/AddReferenceModal";
import ReferenceDetails from "../components/references/ReferenceDetails";
import { projectAPI, referenceAPI } from "../services/api.js";
const initialFilters = { search: "", type: "All Types", year: "All Years", sort: "Newest", citationStyle: "APA 7", view: "grid" };
const typeToBackend = {
    "Journal Article": "journal", "Conference Paper": "conference", Book: "book",
    "Book Chapter": "book", Thesis: "thesis", Website: "website", Preprint: "other",
};
const typeFromBackend = {
    journal: "Journal Article", conference: "Conference Paper", book: "Book",
    website: "Website", thesis: "Thesis", other: "Preprint",
};
function mapReference(data, projectId) {
    const id = String(data._id ?? data.id ?? "");
    const year = Number(data.publicationYear ?? data.year ?? 0);
    const backendType = String(data.referenceType ?? data.type ?? "journal").toLowerCase();
    return {
        id, projectId, title: data.title || "Untitled reference", authors: Array.isArray(data.authors) ? data.authors : [],
        year, type: typeFromBackend[backendType] || "Preprint", publication: data.publication || "",
        volume: "", issue: "", pages: "", doi: data.doi || "", url: data.url || "",
        // The backend has a notes field; the existing abstract UI is mapped to it.
        abstract: data.notes || "", keywords: [], citationCount: 0, isStarred: false,
        addedDate: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : "",
    };
}
function toBackendPayload(data) {
    return {
        title: data.title,
        authors: data.authors,
        publication: data.publication,
        publicationYear: Number(data.year),
        doi: data.doi || "",
        url: data.url || "",
        referenceType: typeToBackend[data.type] || "other",
        notes: data.abstract || "",
    };
}
function References() {
    const [references, setReferences] = useState([]);
    const [projects, setProjects] = useState([]);
    const [activeProjectId, setActiveProjectId] = useState("");
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState(initialFilters);
    const [selectedReference, setSelectedReference] = useState(null);
    const [editingReference, setEditingReference] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    useEffect(() => {
        let active = true;
        const load = async () => {
            setLoading(true);
            try {
                const projectResponse = await projectAPI.getAll();
                const available = projectResponse.map((project) => ({
                    id: String(project._id ?? project.id ?? ""),
                    name: project.title || project.name || "Untitled project",
                })).filter((project) => project.id);
                if (!active)
                    return;
                setProjects(available);
                setActiveProjectId((current) => current || available[0]?.id || "");
                const groups = await Promise.all(available.map(async (project) => {
                    try {
                        const rows = await referenceAPI.getAll(project.id);
                        return rows.map((row) => mapReference(row, project.id));
                    }
                    catch (error) {
                        console.warn(`Could not load references for ${project.name}:`, error);
                        return [];
                    }
                }));
                if (active)
                    setReferences(groups.flat());
            }
            catch (error) {
                if (active)
                    toast.error(error instanceof Error ? error.message : "Failed to load projects and references.");
            }
            finally {
                if (active)
                    setLoading(false);
            }
        };
        void load();
        return () => { active = false; };
    }, []);
    const filteredReferences = useMemo(() => {
        let result = [...references];
        const search = filters.search.trim().toLowerCase();
        if (search)
            result = result.filter((r) => [r.title, r.authors.join(" "), r.publication, r.doi, r.type, r.abstract, String(r.year)].join(" ").toLowerCase().includes(search));
        if (filters.type !== "All Types" && filters.type)
            result = result.filter((r) => r.type === filters.type);
        if (filters.year !== "All Years" && filters.year)
            result = filters.year === "Before 2020" ? result.filter((r) => r.year < 2020) : result.filter((r) => String(r.year) === filters.year);
        switch (filters.sort) {
            case "Newest":
                result.sort((a, b) => b.year - a.year || b.id.localeCompare(a.id));
                break;
            case "Oldest":
                result.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
                break;
            case "Title A-Z":
                result.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case "Title Z-A":
                result.sort((a, b) => b.title.localeCompare(a.title));
                break;
            case "Author A-Z":
                result.sort((a, b) => (a.authors[0] || "").localeCompare(b.authors[0] || ""));
                break;
        }
        return result;
    }, [references, filters]);
    const journalArticles = references.filter((r) => r.type === "Journal Article").length;
    const books = references.filter((r) => r.type === "Book" || r.type === "Book Chapter").length;
    // Citation counts are not part of the backend model.
    const totalCitations = 0;
    const handleSaveReference = async (data) => {
        try {
            if (editingReference) {
                const response = await referenceAPI.update(editingReference.id, toBackendPayload(data));
                const updated = mapReference(response.reference ?? response, editingReference.projectId);
                setReferences((previous) => previous.map((item) => item.id === updated.id ? updated : item));
                if (selectedReference?.id === updated.id)
                    setSelectedReference(updated);
                setEditingReference(null);
                toast.success("Reference updated successfully!");
                return;
            }
            if (!activeProjectId) {
                toast.error("Create or join a project before adding references.");
                return;
            }
            const response = await referenceAPI.create(toBackendPayload(data), activeProjectId);
            const created = mapReference(response.reference ?? response, activeProjectId);
            setReferences((previous) => [created, ...previous]);
            setShowAddModal(false);
            toast.success("Reference added successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to save reference.");
        }
    };
    const handleDelete = async (reference) => {
        if (!window.confirm(`Are you sure you want to delete "${reference.title}"?`))
            return;
        try {
            await referenceAPI.delete(reference.id);
            setReferences((previous) => previous.filter((item) => item.id !== reference.id));
            if (selectedReference?.id === reference.id)
                setSelectedReference(null);
            if (editingReference?.id === reference.id)
                setEditingReference(null);
            toast.success("Reference deleted successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to delete reference.");
        }
    };
    const handleToggleStar = (_reference) => {
        toast.info("Favorites are not supported by the current backend.");
    };
    const openEditModal = (reference) => setEditingReference(references.find((r) => r.id === reference.id) ?? null);
    const openAddModal = () => { setEditingReference(null); setShowAddModal(true); };
    return (<div className="space-y-7 p-5 md:p-8">
      {selectedReference ? (<ReferenceDetails reference={references.find((r) => r.id === selectedReference.id) ?? selectedReference} citationStyle={filters.citationStyle} onBack={() => setSelectedReference(null)} onEdit={openEditModal} onToggleStar={handleToggleStar}/>) : (<>
          <ReferenceHeader totalReferences={references.length} journalArticles={journalArticles} books={books} citations={totalCitations} onAddReference={openAddModal}/>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="reference-project" className="text-xs font-medium text-gray-400">Project for new references</label>
            <select id="reference-project" value={activeProjectId} onChange={(event) => setActiveProjectId(event.target.value)} disabled={!projects.length} className="max-w-md rounded-xl border border-white/10 bg-[#151621] px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50">
              {projects.length ? projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>) : <option value="">No accessible projects</option>}
            </select>
          </div>
          <ReferenceFilters filters={filters} onFiltersChange={setFilters}/>
          {loading ? <div className="flex min-h-64 items-center justify-center"><div className="text-sm text-gray-400">Loading references...</div></div> : (<ReferenceGrid references={filteredReferences} view={filters.view} citationStyle={filters.citationStyle} onView={(reference) => setSelectedReference(references.find((r) => r.id === reference.id) ?? null)} onEdit={openEditModal} onDelete={(reference) => void handleDelete(references.find((r) => r.id === reference.id))} onToggleStar={handleToggleStar} onAddReference={openAddModal}/>)}
        </>)}
      {showAddModal && <AddReferenceModal onClose={() => setShowAddModal(false)} onSave={handleSaveReference}/>}
      {editingReference && <AddReferenceModal initialReference={editingReference} onClose={() => setEditingReference(null)} onSave={handleSaveReference}/>}
    </div>);
}
export default References;
