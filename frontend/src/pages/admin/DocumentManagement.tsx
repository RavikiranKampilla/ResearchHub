import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { adminAPI } from "../../services/api";

type AdminDocument = {
  id: string;
  logicalDocumentId: string;
  name: string;
  size: number;
  contentType?: string;
  projectId?: string;
  projectTitle?: string;
  uploadedBy?: { id?: string; name?: string; email?: string } | null;
  description?: string;
  version: number;
  uploadedAt?: string;
};
type Pagination = { page: number; limit: number; total: number; pages: number };
const emptyPagination: Pagination = { page: 1, limit: 20, total: 0, pages: 0 };
const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
const formatDate = (value?: string) => value ? new Date(value).toLocaleString() : "—";

export default function DocumentManagement() {
  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await adminAPI.getDocuments({ page, limit: 20, search, projectId });
      setDocuments(response.documents || []);
      setPagination(response.pagination || emptyPagination);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load documents.";
      setError(message); setDocuments([]);
    } finally { setLoading(false); }
  }, [page, search, projectId]);

  useEffect(() => { void loadDocuments(); }, [loadDocuments]);

  const handleDelete = async (document: AdminDocument) => {
    const confirmed = window.confirm(`Delete version ${document.version} of “${document.name}”? This permanently removes this stored version.`);
    if (!confirmed) return;
    setDeletingId(document.id);
    try {
      await adminAPI.deleteDocument(document.id);
      toast.success("Document version deleted.");
      await loadDocuments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete document.");
    } finally { setDeletingId(null); }
  };

  return (
    <div className="min-h-full p-6 md:p-8 text-white">
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold tracking-[0.2em] text-violet-300">ADMIN CONSOLE</p><h1 className="mt-2 text-3xl font-bold">Document Management</h1><p className="mt-2 text-sm text-gray-400">Review documents stored across research projects and manage individual file versions.</p></div>
        <button onClick={() => void loadDocuments()} disabled={loading} className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-sm text-gray-400">File versions in this page</p><p className="mt-1 text-2xl font-semibold">{documents.length}</p></div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-sm text-gray-400">Total matching versions</p><p className="mt-1 text-2xl font-semibold">{pagination.total}</p></div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-sm text-gray-400">Page</p><p className="mt-1 text-2xl font-semibold">{pagination.pages ? `${pagination.page} / ${pagination.pages}` : "0 / 0"}</p></div>
      </div>
      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search filename…" className="rounded-lg border border-white/10 bg-[#151923] px-4 py-3 text-sm text-white outline-none focus:border-violet-400" />
        <input value={projectId} onChange={e => { setProjectId(e.target.value); setPage(1); }} placeholder="Filter by project ID (optional)" className="rounded-lg border border-white/10 bg-[#151923] px-4 py-3 text-sm text-white outline-none focus:border-violet-400" />
        <button onClick={() => { setSearch(""); setProjectId(""); setPage(1); }} className="rounded-lg border border-white/10 px-4 py-3 text-sm text-gray-300 hover:bg-white/5">Clear filters</button>
      </div>
      {error && <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">{error} <button onClick={() => void loadDocuments()} className="ml-2 underline">Retry</button></div>}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-gray-400"><tr><th className="px-5 py-4">Document</th><th className="px-5 py-4">Project</th><th className="px-5 py-4">Uploaded by</th><th className="px-5 py-4">Version</th><th className="px-5 py-4">Size</th><th className="px-5 py-4">Uploaded</th><th className="px-5 py-4">Action</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {loading ? <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-400">Loading documents…</td></tr> : documents.length === 0 ? <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-400">No documents found.</td></tr> : documents.map(doc => <tr key={doc.id} className="hover:bg-white/[0.025]">
                <td className="px-5 py-4"><p className="max-w-[260px] truncate font-medium text-white" title={doc.name}>{doc.name}</p><p className="mt-1 max-w-[260px] truncate text-xs text-gray-500" title={doc.description}>{doc.description || doc.contentType || "Document"}</p></td>
                <td className="px-5 py-4"><p className="text-gray-200">{doc.projectTitle || "Unknown project"}</p><p className="mt-1 text-xs text-gray-500">{doc.projectId || "—"}</p></td>
                <td className="px-5 py-4"><p className="text-gray-200">{doc.uploadedBy?.name || "Unknown user"}</p><p className="mt-1 text-xs text-gray-500">{doc.uploadedBy?.email || "—"}</p></td>
                <td className="px-5 py-4"><span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-xs text-violet-300">v{doc.version}</span></td>
                <td className="px-5 py-4 text-gray-300">{formatSize(doc.size || 0)}</td><td className="px-5 py-4 text-gray-400">{formatDate(doc.uploadedAt)}</td>
                <td className="px-5 py-4"><button onClick={() => void handleDelete(doc)} disabled={deletingId === doc.id} className="rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50">{deletingId === doc.id ? "Deleting…" : "Delete version"}</button></td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between text-sm text-gray-400"><span>Showing {documents.length} of {pagination.total} file versions</span><div className="flex gap-2"><button disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30">Previous</button><button disabled={page >= pagination.pages || loading} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30">Next</button></div></div>
      <p className="mt-4 text-xs text-gray-500">Deletion removes the selected stored version only. Other versions of the same logical document remain unless deleted separately.</p>
    </div>
  );
}
