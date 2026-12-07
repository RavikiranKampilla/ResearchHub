import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { FileText, Users, FolderOpen, History, Download, RotateCcw, X, Loader2 } from "lucide-react";

import DocumentHeader from "../components/documents/DocumentHeader";
import DocumentFilters, {
  type DocumentFiltersState,
} from "../components/documents/DocumentFilters";
import DocumentGrid from "../components/documents/DocumentGrid";
import UploadDocumentModal, {
  type DocumentFormData,
} from "../components/documents/UploadDocumentModal";
import DocumentDetails from "../components/documents/DocumentDetails";

import type { ResearchDocument } from "../components/documents/DocumentCard";
import {
  documentAPI,
  projectAPI,
  type DocumentResponse,
  type DocumentVersionsResponse,
  type DocumentData,
  type ProjectResponse,
} from "../services/api";

const initialFilters: DocumentFiltersState = {
  search: "",
  category: "All Categories",
  fileType: "All Types",
  sort: "Newest",
  view: "grid",
};

type DocumentTab = "mine" | "shared";
type ProjectOption = { id: string; name: string };
type UiDocument = ResearchDocument & {
  projectId: string;
  logicalDocumentId: string;
  version: number;
  isCurrent: boolean;
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getSizeInBytes(size: string): number {
  const value = Number.parseFloat(size);
  if (!Number.isFinite(value)) return 0;
  if (size.toUpperCase().includes("GB")) return value * 1024 * 1024 * 1024;
  if (size.toUpperCase().includes("MB")) return value * 1024 * 1024;
  if (size.toUpperCase().includes("KB")) return value * 1024;
  return value;
}

function getExtension(filename: string): string {
  const extension = filename.split(".").pop() || "FILE";
  return extension.toUpperCase();
}

function getProjectId(project: ProjectResponse): string {
  return String(project._id || project.id || "");
}

function getProjectName(project: ProjectResponse): string {
  return String(project.title || project.name || "Untitled project");
}

function mapDocument(
  doc: DocumentResponse,
  project: ProjectOption
): UiDocument {
  const uploader = doc.uploadedBy;
  const fileType = getExtension(doc.name);
  return {
    id: String(doc.id),
    title: doc.name,
    description: doc.description || "",
    author: typeof uploader === "object" ? uploader?.name || "Project member" : "Project member",
    email: typeof uploader === "object" ? uploader?.email || "" : "",
    category: "General",
    fileType,
    fileSize: formatFileSize(doc.size),
    uploadDate: doc.uploadedAt,
    project: project.name,
    downloads: 0,
    isStarred: false,
    isShared: false,
    projectId: project.id,
    logicalDocumentId: String(doc.logicalDocumentId || doc.id),
    version: Number(doc.version || 1),
    isCurrent: Boolean(doc.isCurrent),
  } as UiDocument;
}

function Documents() {
  const [documents, setDocuments] = useState<UiDocument[]>([]);
  const [activeTab, setActiveTab] = useState<DocumentTab>("mine");
  const [filters, setFilters] = useState<DocumentFiltersState>(initialFilters);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingDocument, setEditingDocument] = useState<UiDocument | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<UiDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [versionHistoryDocument, setVersionHistoryDocument] = useState<UiDocument | null>(null);
  const [versions, setVersions] = useState<DocumentVersionsResponse["versions"]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);

  const projectNames = projects.map((project) => project.name);

  const loadDocuments = async (projectList: ProjectOption[] = projects) => {
    if (!projectList.length) {
      setDocuments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const results = await Promise.all(
        projectList.map(async (project) => {
          const files = await documentAPI.getAll(project.id);
          return files.map((file) => mapDocument(file, project));
        })
      );

      // The API returns all versions. Show only the current version of each logical document.
      const latestDocuments = results.flat().filter((document) => document.isCurrent);
      latestDocuments.sort(
        (a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()
      );
      setDocuments(latestDocuments);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    setLoadingProjects(true);
    try {
      const response = await projectAPI.getAll();
      const projectList = response
        .map((project) => ({ id: getProjectId(project), name: getProjectName(project) }))
        .filter((project) => project.id);
      setProjects(projectList);
      await loadDocuments(projectList);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load projects.");
      setLoading(false);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    void loadProjects();
    // Initial load only; loadDocuments receives the fetched project list directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentDocuments = activeTab === "mine" ? documents : [];

  const filteredDocuments = useMemo(() => {
    let result = [...currentDocuments];
    const search = filters.search.toLowerCase().trim();

    if (search) {
      result = result.filter((document) =>
        [document.title, document.description, document.author, document.email,
          document.category, document.project, document.fileType]
          .join(" ").toLowerCase().includes(search)
      );
    }

    if (filters.category && filters.category !== "All Categories") {
      result = result.filter((document) => document.category === filters.category);
    }
    if (filters.fileType && filters.fileType !== "All Types") {
      result = result.filter((document) => document.fileType.toUpperCase() === filters.fileType.toUpperCase());
    }

    if (filters.sort === "Newest") {
      result.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
    } else if (filters.sort === "Oldest") {
      result.sort((a, b) => new Date(a.uploadDate).getTime() - new Date(b.uploadDate).getTime());
    } else if (filters.sort === "Name A-Z") {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else if (filters.sort === "Name Z-A") {
      result.sort((a, b) => b.title.localeCompare(a.title));
    } else if (filters.sort === "Largest First") {
      result.sort((a, b) => getSizeInBytes(b.fileSize) - getSizeInBytes(a.fileSize));
    } else if (filters.sort === "Smallest First") {
      result.sort((a, b) => getSizeInBytes(a.fileSize) - getSizeInBytes(b.fileSize));
    }
    return result;
  }, [currentDocuments, filters]);

  const researchPapers = documents.filter((document) => document.fileType === "PDF").length;
  const storageUsed = documents.reduce((total, document) => total + getSizeInBytes(document.fileSize), 0) / (1024 * 1024 * 1024);

  const getDocumentData = (data: DocumentFormData): DocumentData => ({
    title: data.title,
    description: data.description,
    author: data.author,
    email: data.email,
    category: data.category,
    project: data.project,
  });

  const handleUpload = async (data: DocumentFormData) => {
    if (!data.file) throw new Error("Please select a file.");
    const selectedProject = projects.find((project) => project.name === data.project);
    const projectId = editingDocument?.projectId || selectedProject?.id;
    if (!projectId) throw new Error("Please select a valid project before uploading.");

    const documentData = getDocumentData(data);
    await documentAPI.upload(
      documentData,
      data.file,
      projectId,
      editingDocument?.id
    );

    await loadDocuments();
    setShowUploadModal(false);
    setEditingDocument(null);
    toast.success(editingDocument ? "New document version uploaded successfully!" : "Document uploaded successfully!");
  };

  const handleDelete = async (document: ResearchDocument) => {
    const item = document as UiDocument;
    const confirmed = window.confirm(
      `Delete the current version of "${document.title}"? Earlier versions, if any, will remain available.`
    );
    if (!confirmed) return;

    try {
      await documentAPI.delete(item.id);
      await loadDocuments();
      if (selectedDocument?.id === item.id) setSelectedDocument(null);
      toast.success("Document version deleted successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete document version.");
    }
  };

  const handleDownload = async (document: ResearchDocument) => {
    try {
      const item = document as UiDocument;
      const blob = await documentAPI.download(item.id);
      const fileUrl = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = fileUrl;
      link.download = document.title;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
      toast.success("Document download started!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to download document.");
    }
  };

  const openNewVersionModal = (document: ResearchDocument) => {
    const item = document as UiDocument;
    setEditingDocument(item);
  };

  const openVersionHistory = async (document: ResearchDocument) => {
    const item = document as UiDocument;
    setVersionHistoryDocument(item);
    setVersions([]);
    setLoadingVersions(true);
    try {
      const response = await documentAPI.getVersions(item.id);
      setVersions(response.versions || []);
    } catch (error) {
      setVersionHistoryDocument(null);
      toast.error(error instanceof Error ? error.message : "Failed to load version history.");
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleDownloadVersion = async (version: DocumentVersionsResponse["versions"][number]) => {
    try {
      const blob = await documentAPI.download(version.id);
      const fileUrl = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = fileUrl;
      link.download = version.name;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
      toast.success(`Version ${version.version} download started.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to download this version.");
    }
  };

  const handleRestoreVersion = async (version: DocumentVersionsResponse["versions"][number]) => {
    if (!versionHistoryDocument) return;
    const confirmed = window.confirm(
      `Restore version ${version.version}? This will create a new latest version; it will not delete newer versions.`
    );
    if (!confirmed) return;

    setRestoringVersionId(version.id);
    try {
      await documentAPI.restoreVersion(version.id);
      toast.success(`Version ${version.version} restored as a new latest version.`);
      setVersionHistoryDocument(null);
      setSelectedDocument(null);
      await loadDocuments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to restore this version.");
    } finally {
      setRestoringVersionId(null);
    }
  };

  const handleUnsupportedStar = () => {
    toast.info("Favorites are not supported by the connected backend yet.");
  };

  const changeTab = (tab: DocumentTab) => {
    setActiveTab(tab);
    setSelectedDocument(null);
    setFilters(initialFilters);
  };

  const isSharedWithMe = activeTab === "shared";

  return (
    <div className="space-y-7 p-5 md:p-8">
      {selectedDocument ? (
        <div className="space-y-5">
          <DocumentDetails
            document={documents.find((document) => document.id === selectedDocument.id) ?? selectedDocument}
            onBack={() => setSelectedDocument(null)}
            onEdit={openNewVersionModal}
            onDownload={handleDownload}
            onToggleStar={handleUnsupportedStar}
            readOnly={isSharedWithMe}
          />
          {isSharedWithMe ? (
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 px-4 py-3 text-sm text-cyan-300">
              <FolderOpen size={16} className="mr-2 inline" />
              The backend does not currently provide document sharing or a Shared With Me endpoint.
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openNewVersionModal(selectedDocument)}
                className="flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-300 transition hover:bg-violet-500/20"
              >
                <FileText size={16} /> Upload New Version
              </button>
              <button
                type="button"
                onClick={() => void openVersionHistory(selectedDocument)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10"
              >
                <History size={16} /> Version History
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {activeTab === "mine" && (
            <DocumentHeader
              totalDocuments={documents.length}
              researchPapers={researchPapers}
              sharedDocuments={0}
              storageUsed={storageUsed}
              storageLimit={10}
              onUpload={() => setShowUploadModal(true)}
            />
          )}

          <div className="flex flex-wrap gap-3 border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => changeTab("mine")}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${activeTab === "mine" ? "border border-violet-400/20 bg-violet-500/10 text-violet-300" : "border border-transparent text-gray-400 hover:bg-white/5 hover:text-white"}`}
            >
              <FileText size={17} /> My Documents
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs">{documents.length}</span>
            </button>
            <button
              type="button"
              onClick={() => changeTab("shared")}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${activeTab === "shared" ? "border border-cyan-400/20 bg-cyan-500/10 text-cyan-300" : "border border-transparent text-gray-400 hover:bg-white/5 hover:text-white"}`}
            >
              <Users size={17} /> Shared With Me
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs">Not available</span>
            </button>
          </div>

          {activeTab === "mine" && <DocumentFilters filters={filters} onFiltersChange={setFilters} />}

          {loading || loadingProjects ? (
            <div className="py-16 text-center text-sm text-gray-400">Loading your documents...</div>
          ) : isSharedWithMe ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-14 text-center">
              <FolderOpen className="mx-auto mb-3 text-gray-500" size={34} />
              <p className="text-base font-medium text-gray-200">Document sharing is not available yet</p>
              <p className="mt-2 text-sm text-gray-400">The connected backend currently supports project documents, downloads, versions and deletion, but not sharing.</p>
            </div>
          ) : (
            <DocumentGrid
              documents={filteredDocuments}
              view={filters.view}
              isSharedWithMe={false}
              onView={(document) => setSelectedDocument(document as UiDocument)}
              onEdit={openNewVersionModal}
              onDelete={handleDelete}
              onDownload={handleDownload}
              onToggleStar={handleUnsupportedStar}
              onUpload={() => setShowUploadModal(true)}
            />
          )}
        </>
      )}

      <AnimatePresence>
        {showUploadModal && (
          <UploadDocumentModal
            onClose={() => setShowUploadModal(false)}
            onUpload={handleUpload}
            projects={projectNames}
          />
        )}
        {editingDocument && (
          <UploadDocumentModal
            initialDocument={editingDocument}
            onClose={() => setEditingDocument(null)}
            onUpload={handleUpload}
            projects={projectNames}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {versionHistoryDocument && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !restoringVersionId) setVersionHistoryDocument(null);
            }}
          >
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#151521] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                <div>
                  <div className="flex items-center gap-2 text-lg font-semibold text-white">
                    <History size={19} className="text-violet-300" /> Version History
                  </div>
                  <p className="mt-1 text-sm text-gray-400">{versionHistoryDocument.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setVersionHistoryDocument(null)}
                  disabled={Boolean(restoringVersionId)}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  aria-label="Close version history"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="max-h-[65vh] space-y-3 overflow-y-auto p-6">
                {loadingVersions ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-400">
                    <Loader2 size={18} className="animate-spin" /> Loading version history...
                  </div>
                ) : versions.length === 0 ? (
                  <div className="py-10 text-center text-sm text-gray-400">No version history is available for this document.</div>
                ) : (
                  versions.map((version) => {
                    const isLatest = version.version === Math.max(...versions.map((item) => item.version));
                    const isRestoring = restoringVersionId === version.id;
                    return (
                      <div key={version.id} className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-white">Version {version.version}</span>
                            {isLatest && <span className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">Latest</span>}
                          </div>
                          <p className="mt-1 truncate text-sm text-gray-300">{version.name}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            {new Date(version.uploadedAt).toLocaleString()} · {formatFileSize(version.size)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDownloadVersion(version)}
                            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-200 transition hover:bg-white/10"
                          >
                            <Download size={15} /> Download
                          </button>
                          {!isLatest && (
                            <button
                              type="button"
                              onClick={() => void handleRestoreVersion(version)}
                              disabled={Boolean(restoringVersionId)}
                              className="flex items-center gap-2 rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-sm text-violet-300 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isRestoring ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                              Restore
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="flex justify-end border-t border-white/10 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setVersionHistoryDocument(null)}
                  disabled={Boolean(restoringVersionId)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Documents;
