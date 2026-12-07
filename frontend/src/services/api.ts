const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

const getToken = () => sessionStorage.getItem("researchhub_token");

async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  const responseText = await response.text();
  let data: any = {};
  try { data = responseText ? JSON.parse(responseText) : {}; }
  catch { data = responseText; }

  if (!response.ok) {
    const message = typeof data === "string" ? data : data?.message || "Something went wrong. Please try again.";
    throw new Error(String(message));
  }
  return data as T;
}

async function uploadRequest<T>(endpoint: string, formData: FormData, method: "POST" | "PUT" = "POST"): Promise<T> {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}${endpoint}`, { method, headers, body: formData });
  const text = await response.text();
  let data: any = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = text; }
  if (!response.ok) throw new Error(String(typeof data === "string" ? data : data?.message || "File operation failed."));
  return data as T;
}

async function downloadRequest(endpoint: string): Promise<Blob> {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}${endpoint}`, { headers });
  if (!response.ok) {
    let message = "File download failed.";
    try { const data = await response.json(); message = data.message || message; } catch { /* ignore */ }
    throw new Error(message);
  }
  return response.blob();
}

const idOf = (value: any): string => String(value?._id ?? value?.id ?? value ?? "");
const unwrapOne = (value: any, key: string) => value?.[key] ?? value;
const unwrapList = (value: any, ...keys: string[]): any[] => {
  if (Array.isArray(value)) return value;
  for (const key of keys) if (Array.isArray(value?.[key])) return value[key];
  return [];
};
const notifyWorkspaceChanged = () => window.dispatchEvent(new Event("researchhub:data-changed"));

// ================= AUTH TYPES & API =================
export interface AuthResponse {
  token: string | null;
  id: string;
  name: string;
  email: string;
  institution: string;
  role: string;
  message: string;
}
export interface LoginOtpResponse {
  email?: string;
  message?: string;
  requiresOtp?: boolean;
  requiresRoleSelection?: boolean;
  requiresEmailVerification?: boolean;
  challengeToken?: string;
  provider?: "google" | "github";
  token?: string | null;
  user?: any;
}
export interface RegisterData { name: string; email: string; institution: string; password: string; role: string; }
export interface LoginData { email: string; password: string; }
export interface ChangePasswordData { currentPassword: string; newPassword: string; }
export interface FirebaseLoginData {
  idToken: string;
  githubAccessToken?: string;
  role?: "researcher" | "teamLeader" | "professor" | "Researcher" | "Team Leader" | "Professor";
}

export const authAPI = {
  register: async (data: RegisterData & { idToken: string }): Promise<{ message: string; emailVerified: boolean }> => {
    return apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        idToken: data.idToken,
        name: data.name,
        email: data.email,
        institution: data.institution,
        role: data.role,
      }),
    });
  },
  migrateLegacyPasswordLogin: (data: LoginData) =>
    apiRequest<{ customToken: string }>("/auth/migrate-legacy-login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  verifyLoginOtp: async (challengeToken: string, otp: string): Promise<AuthResponse> => {
    const response = await apiRequest<any>("/auth/login/verify-otp", { method: "POST", body: JSON.stringify({ challengeToken, otp }) });
    const user = response?.user ?? response;
    if (response?.token) sessionStorage.setItem("researchhub_token", response.token);
    return { ...user, id: idOf(user), token: response?.token ?? null, message: response?.message ?? "Logged in" };
  },
  resendLoginOtp: (challengeToken: string): Promise<{ message: string; challengeToken: string }> =>
    apiRequest("/auth/login/resend-otp", { method: "POST", body: JSON.stringify({ challengeToken }) }),
  getCurrentUser: async (): Promise<AuthResponse> => {
    const response = await apiRequest<any>("/auth/me");
    const user = response?.user ?? response;
    return { ...user, id: idOf(user), token: getToken(), institution: user?.institution ?? "", role: user?.role ?? "researcher", message: "Session restored" };
  },
  logout: () => sessionStorage.removeItem("researchhub_token"),
  firebaseLogin: async (data: FirebaseLoginData): Promise<LoginOtpResponse> => {
    const response = await apiRequest<LoginOtpResponse>("/auth/firebase", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (response.token) sessionStorage.setItem("researchhub_token", response.token);
    return response;
  },
  getTwoFactorStatus: () => apiRequest<{ enabled: boolean; emailVerified: boolean }>("/auth/security/2fa"),
  beginTwoFactorSetup: (idToken: string) =>
    apiRequest<{ message: string }>("/auth/security/2fa/setup", { method: "POST", body: JSON.stringify({ idToken }) }),
  confirmTwoFactorSetup: async (otp: string) => {
    const response = await apiRequest<{ enabled: boolean; token: string; message: string }>("/auth/security/2fa/setup/verify", {
      method: "POST",
      body: JSON.stringify({ otp }),
    });
    if (response.token) sessionStorage.setItem("researchhub_token", response.token);
    return response;
  },
  disableTwoFactor: async (idToken: string) => {
    const response = await apiRequest<{ enabled: boolean; token: string; message: string }>("/auth/security/2fa/disable", {
      method: "POST",
      body: JSON.stringify({ idToken }),
    });
    if (response.token) sessionStorage.setItem("researchhub_token", response.token);
    return response;
  },
  changePassword: (data: ChangePasswordData) => apiRequest<void>("/auth/change-password", { method: "PUT", body: JSON.stringify(data) }),
};


// ================= ADMIN USER MANAGEMENT API =================
export interface AdminUser {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: "researcher" | "teamLeader" | "professor" | "admin";
  institution?: string;
  department?: string;
  isActive: boolean;
  isEmailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUsersResponse {
  success: boolean;
  users: AdminUser[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface AdminProject {
  _id: string;
  id?: string;
  title: string;
  description?: string;
  researchDomain?: string;
  problemStatement?: string;
  objectives?: string[];
  topics?: string[];
  owner?: { _id?: string; id?: string; name?: string; email?: string; role?: string } | string | null;
  members?: Array<{ user?: { _id?: string; id?: string; name?: string; email?: string; role?: string } | string; role?: string; joinedAt?: string }>;
  status?: "planning" | "active" | "completed" | "onHold" | string;
  visibility?: "private" | "public" | string;
  startDate?: string;
  deadline?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminProjectsResponse {
  success: boolean;
  projects: AdminProject[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const adminAPI = {
  getUsers: (params: { page?: number; limit?: number; search?: string; role?: string; status?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value));
      }
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<AdminUsersResponse>(`/admin/users${suffix}`);
  },
  updateUserRole: (userId: string, role: AdminUser["role"]) =>
    apiRequest<{ success: boolean; message: string; user: AdminUser }>(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    }),
  updateUserStatus: (userId: string, isActive: boolean) =>
    apiRequest<{ success: boolean; message: string; user: AdminUser }>(`/admin/users/${encodeURIComponent(userId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  getProjects: (params: { page?: number; limit?: number; search?: string; status?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value));
      }
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<AdminProjectsResponse>(`/admin/projects${suffix}`);
  },
  deleteProject: (projectId: string) =>
    apiRequest<{ success: boolean; message: string }>(`/admin/projects/${encodeURIComponent(projectId)}`, {
      method: "DELETE",
    }),
  getTeams: (params: { page?: number; limit?: number; search?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value));
      }
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<{
      success: boolean;
      teams: Array<{
        projectId: string;
        projectTitle: string;
        owner: any;
        members: any[];
        totalMembers: number;
        status?: string;
        updatedAt?: string;
      }>;
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/admin/teams${suffix}`);
  },
  getInvitations: (params: { page?: number; limit?: number; status?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value));
      }
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<{
      success: boolean;
      invitations: Array<{
        _id: string;
        email: string;
        role: string;
        status: string;
        expiresAt?: string;
        createdAt?: string;
        project?: any;
        invitedBy?: any;
      }>;
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/admin/invitations${suffix}`);
  },
  getDocuments: (params: { page?: number; limit?: number; search?: string; projectId?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<{
      success: boolean;
      documents: Array<{
        id: string; logicalDocumentId: string; name: string; size: number; contentType?: string;
        projectId?: string; projectTitle?: string; uploadedBy?: { id?: string; name?: string; email?: string } | null;
        description?: string; version: number; uploadedAt?: string;
      }>;
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/admin/documents${suffix}`);
  },
  deleteDocument: (fileId: string) =>
    apiRequest<{ success: boolean; message: string }>(`/admin/documents/${encodeURIComponent(fileId)}`, { method: "DELETE" }),
  getActivities: (params: { page?: number; limit?: number; action?: string } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<{
      success: boolean;
      activities: Array<{
        _id: string; actor?: { _id?: string; name?: string; email?: string; role?: string } | null;
        action: string; targetType: string; targetId?: string; details?: Record<string, unknown>; createdAt?: string;
      }>;
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/admin/activities${suffix}`);
  },
};



// ================= RECENT ACTIVITY =================
export interface RecentActivityItem {
  id: string;
  type: string;
  action: string;
  actor?: { id?: string; name?: string; email?: string; role?: string } | null;
  target?: string;
  targetType?: string;
  targetId?: string;
  projectId?: string;
  projectTitle?: string;
  createdAt: string;
}
export interface RecentActivityResponse {
  success: boolean;
  activities: RecentActivityItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
}
export const activityAPI = {
  getRecent: (params: { page?: number; limit?: number } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) query.set(key, String(value));
    });
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<RecentActivityResponse>(`/activity${suffix}`);
  },
};

// ================= PROJECTS =================
// The Mongo Project model uses title/researchDomain/objectives/topics and project membership.
export interface ProjectData {
  title?: string;
  name?: string;
  description?: string;
  researchDomain?: string;
  category?: string;
  problemStatement?: string;
  objectives?: string[];
  topics?: string[];
  owner?: string;
  members?: any[];
  status?: "planning" | "active" | "completed" | "onHold" | string;
  visibility?: "private" | "public" | string;
  startDate?: string;
  deadline?: string;
  progress?: number;
  tasksCompleted?: number;
  totalTasks?: number;
  [key: string]: any;
}
export interface ProjectResponse extends ProjectData {
  id: string;
  _id?: string;
  userId?: string;
  owner?: any;
  createdAt?: string;
  updatedAt?: string;
}
const normalizeProject = (project: any): ProjectResponse => ({
  ...project,
  id: idOf(project),
  name: project?.title || project?.name || "Untitled Project",
  title: project?.title || project?.name || "Untitled Project",
  category: project?.researchDomain || project?.category || "Research",
  researchDomain: project?.researchDomain || project?.category || "Research",
});

const projectPayload = (project: ProjectData) => ({
  ...project,
  title: project.title || project.name,
  researchDomain: project.researchDomain || project.category,
});

export const projectAPI = {
  getAll: async (): Promise<ProjectResponse[]> => {
    const result = await apiRequest<any>("/projects");
    return unwrapList(result, "projects").map(normalizeProject);
  },
  getSummary: () => apiRequest<{
    totalProjects: number;
    activeProjects: number;
    totalTeams: number;
    totalTasks: number;
    pendingTasks: number;
  }>("/projects/summary"),
  create: async (project: ProjectData): Promise<ProjectResponse> => {
    const result = await apiRequest<any>("/projects", {
      method: "POST",
      body: JSON.stringify(projectPayload(project)),
    });
    notifyWorkspaceChanged();
    return normalizeProject(unwrapOne(result, "project"));
  },
  update: async (id: string, project: ProjectData): Promise<ProjectResponse> => {
    const result = await apiRequest<any>(`/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(projectPayload(project)),
    });
    notifyWorkspaceChanged();
    return normalizeProject(unwrapOne(result, "project"));
  },
  delete: async (id: string) => {
    await apiRequest<void>(`/projects/${id}`, { method: "DELETE" });
    notifyWorkspaceChanged();
  },
};

// ================= MILESTONES =================
export type MilestoneStatus = "planned" | "inProgress" | "completed" | "blocked";

export interface Milestone {
  _id: string;
  title: string;
  description?: string;
  dueDate?: string | null;
  status: MilestoneStatus;
  order?: number;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MilestoneData {
  title: string;
  description?: string;
  dueDate?: string | null;
  status?: MilestoneStatus;
}

export interface MilestoneResponse {
  success: boolean;
  milestones: Milestone[];
  stats: {
    totalMilestones: number;
    completedMilestones: number;
    milestoneProgress: number;
    totalTasks: number;
    completedTasks: number;
    taskProgress: number;
  };
  permissions: { canManage: boolean };
}

export const milestoneAPI = {
  getAll: (projectId: string) =>
    apiRequest<MilestoneResponse>(`/projects/${encodeURIComponent(projectId)}/milestones`),
  create: (projectId: string, data: MilestoneData) =>
    apiRequest<any>(`/projects/${encodeURIComponent(projectId)}/milestones`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (projectId: string, milestoneId: string, data: MilestoneData) =>
    apiRequest<any>(`/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  delete: (projectId: string, milestoneId: string) =>
    apiRequest<any>(`/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}`, {
      method: "DELETE",
    }),
};

// ================= TASKS =================
export interface TaskData {
  title?: string;
  description?: string;
  project?: string;
  assignedTo?: string[];
  assignee?: string;
  deadline?: string;
  dueDate?: string;
  priority?: "low" | "medium" | "high" | "urgent" | string;
  status?: "todo" | "inProgress" | "review" | "completed" | string;
  createdAt?: string;
  comments?: any[] | number;
  attachments?: number;
  [key: string]: any;
}
export interface TaskResponse extends TaskData { id: string; _id?: string; createdBy?: any; completedAt?: string | null; }
export const taskAPI = {
  getAll: async (projectId: string): Promise<TaskResponse[]> => unwrapList(await apiRequest<any>(`/tasks/project/${projectId}`), "tasks").map((t) => ({ ...t, id: idOf(t) })),
  getAccessible: async (): Promise<TaskResponse[]> => unwrapList(await apiRequest<any>("/tasks"), "tasks").map((t) => ({ ...t, id: idOf(t) })),
  create: async (task: TaskData, projectId?: string): Promise<TaskResponse> => {
    const id = projectId || task.project;
    if (!id) throw new Error("A project is required to create a task.");
    const payload = { ...task, deadline: task.deadline || task.dueDate || undefined };
    const result = await apiRequest<any>(`/tasks/project/${id}`, { method: "POST", body: JSON.stringify(payload) });
    const t = unwrapOne(result, "task"); notifyWorkspaceChanged(); return { ...t, id: idOf(t) };
  },
  update: async (id: string, task: TaskData): Promise<TaskResponse> => {
    const result = await apiRequest<any>(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(task) });
    const t = unwrapOne(result, "task"); notifyWorkspaceChanged(); return { ...t, id: idOf(t) };
  },
  updateStatus: async (id: string, status: string): Promise<TaskResponse> => {
    const result = await apiRequest<any>(`/tasks/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
    const t = unwrapOne(result, "task"); notifyWorkspaceChanged(); return { ...t, id: idOf(t) };
  },
  delete: async (id: string) => {
    await apiRequest<void>(`/tasks/${id}`, { method: "DELETE" });
    notifyWorkspaceChanged();
  },
  addComment: (id: string, message: string) => apiRequest<any>(`/tasks/${id}/comments`, { method: "POST", body: JSON.stringify({ message }) }),
};

// ================= TEAMS (PROJECT MEMBERSHIP) =================
export interface TeamMemberData { id: string | number; _id?: string; userId?: string; name: string; email: string; role: string; expertise?: string; }
export interface TeamMemberInput { name?: string; email: string; role: string; expertise?: string; }
export interface TeamData {
  name?: string; title?: string; description?: string; category?: string; researchDomain?: string;
  leader?: string; leaderRole?: string; members?: TeamMemberData[]; projectCount?: number; progress?: number;
  status?: string; createdAt?: string; [key: string]: any;
}
export interface TeamResponse extends TeamData { id: string; _id?: string; userId?: string; }
export const teamAPI = {
  getAll: async (): Promise<TeamResponse[]> => {
    const projects = await projectAPI.getAll();
    return projects.map((p) => ({
      ...p, id: idOf(p), name: p.title || p.name || "Untitled project",
      category: p.researchDomain || p.category || "Research",
      members: Array.isArray(p.members) ? p.members.map((m: any, index: number) => {
        const user = m?.user && typeof m.user === "object" ? m.user : m;
        return { id: idOf(user) || index, userId: idOf(user), name: user?.name || "Project member", email: user?.email || "", role: m?.role || user?.role || "researcher", expertise: (user?.expertise || []).join?.(", ") || "" };
      }) : [],
    }));
  },
  create: async (team: TeamData): Promise<TeamResponse> => {
    const p = await projectAPI.create({ title: team.title || team.name, description: team.description || "", researchDomain: team.researchDomain || team.category || "", status: team.status || "planning", visibility: "private" });
    return { ...p, id: idOf(p), name: p.title || team.name || "Untitled project", category: p.researchDomain || team.category || "Research" };
  },
  update: async (id: string, team: TeamData): Promise<TeamResponse> => {
    const p = await projectAPI.update(id, { title: team.title || team.name, description: team.description, researchDomain: team.researchDomain || team.category, status: team.status });
    return { ...p, id: idOf(p), name: p.title || team.name || "Untitled project" };
  },
  delete: (id: string) => projectAPI.delete(id),
  addMember: (projectId: string, member: TeamMemberInput) => apiRequest<any>(`/teams/${projectId}/invite`, { method: "POST", body: JSON.stringify({ email: member.email, role: member.role || "researcher" }) }),
  updateMemberRole: (projectId: string, userId: string, role: string) => apiRequest<any>(`/teams/${projectId}/members/${userId}/role`, { method: "PUT", body: JSON.stringify({ role }) }),
  removeMember: (projectId: string, userId: string | number) => apiRequest<any>(`/teams/${projectId}/members/${userId}`, { method: "DELETE" }),
  getMembers: async (projectId: string) => unwrapList(await apiRequest<any>(`/teams/${projectId}/members`), "members"),
  getPendingInvitations: async (projectId: string) => unwrapList(await apiRequest<any>(`/teams/${projectId}/invitations`), "invitations"),
  acceptInvitation: (invitationId: string) => apiRequest<any>(`/teams/invitations/${invitationId}/accept`, { method: "POST", body: JSON.stringify({}) }),
  rejectInvitation: (invitationId: string) => apiRequest<any>(`/teams/invitations/${invitationId}/reject`, { method: "POST", body: JSON.stringify({}) }),
};

// ================= DOCUMENTS (GRIDFS) =================
export interface DocumentData {
  title?: string; name?: string; description?: string; author?: string; email?: string;
  category?: string; project?: string; uploadedBy?: string; [key: string]: any;
}
export interface DocumentResponse {
  id: string; _id?: string; logicalDocumentId: string; name: string; size: number; contentType: string;
  uploadedBy?: any; description?: string; uploadedAt: string; version: number; isCurrent: boolean;
  projectId?: string; projectName?: string; fileType?: string; fileSize?: string; uploadDate?: string;
  originalFileName?: string; storedFileName?: string;
}
export interface DocumentVersion { id: string; _id?: string; name: string; size: number; contentType: string; version: number; uploadedAt: string; isCurrent: boolean; }
export interface DocumentVersionsResponse { versions: DocumentVersion[]; logicalDocumentId?: string; }
export interface DocumentUploadResponse { success?: boolean; message?: string; file: DocumentResponse; }
export const documentAPI = {
  getAll: async (projectId: string): Promise<DocumentResponse[]> => unwrapList(await apiRequest<any>(`/documents/project/${projectId}`), "files", "documents").map((f) => ({ ...f, id: idOf(f), name: f.name || f.originalFileName || "Untitled file" })),
  getVersions: async (fileId: string): Promise<DocumentVersionsResponse> => {
    const result = await apiRequest<any>(`/documents/${fileId}/versions`);
    return { ...result, versions: unwrapList(result, "versions").map((v: any) => ({ ...v, id: idOf(v), name: v.name || v.originalFileName || "Document" })) };
  },
  upload: async (document: DocumentData, file: File, projectId: string, existingDocumentId?: string): Promise<DocumentUploadResponse> => {
    const form = new FormData();
    form.append("file", file);
    if (document.description) form.append("description", document.description);
    if (existingDocumentId) form.append("logicalDocumentId", existingDocumentId);
    const result = await uploadRequest<any>(`/documents/project/${projectId}`, form);
    const uploaded = result?.file ?? result?.document ?? result;
    return { ...result, file: { ...uploaded, id: idOf(uploaded), name: uploaded?.name || file.name } };
  },
  restoreVersion: (fileId: string) => apiRequest<any>(`/documents/${fileId}/restore`, { method: "POST", body: JSON.stringify({}) }),
  download: (id: string) => downloadRequest(`/documents/${id}/download`),
  delete: (id: string) => apiRequest<void>(`/documents/${id}`, { method: "DELETE" }),
};

// ================= DATASETS (GRIDFS) =================
export interface DatasetData { name?: string; description?: string; category?: string; fileType?: string; fileSize?: string; records?: number; columns?: number; author?: string; uploadDate?: string; project?: string; access?: string; [key: string]: any; }
export interface DatasetResponse { id: string; _id?: string; name: string; size: number; contentType: string; uploadedBy?: any; description?: string; uploadedAt: string; projectId?: string; }
export const datasetAPI = {
  getAll: async (projectId: string): Promise<DatasetResponse[]> => unwrapList(await apiRequest<any>(`/datasets/project/${projectId}`), "datasets", "files").map((f) => ({ ...f, id: idOf(f), name: f.name || f.originalFileName || "Untitled dataset" })),
  upload: async (dataset: DatasetData, file: File, projectId: string): Promise<any> => {
    const form = new FormData(); form.append("file", file);
    if (dataset.description) form.append("description", dataset.description);
    return uploadRequest<any>(`/datasets/project/${projectId}`, form);
  },
  download: (id: string) => downloadRequest(`/datasets/${id}/download`),
  delete: (id: string) => apiRequest<void>(`/datasets/${id}`, { method: "DELETE" }),
};

// ================= REFERENCES =================
export interface ReferenceData {
  title: string; authors: string[]; publication?: string; publicationYear?: number; doi?: string; url?: string;
  referenceType?: string; notes?: string;
  // Legacy UI-only fields are optional and are not stored by the current Mongo model.
  year?: number; type?: string; volume?: string; issue?: string; pages?: string; abstract?: string; keywords?: string[];
}
export interface ReferenceResponse extends ReferenceData { id: string; _id?: string; project?: string; addedBy?: any; createdAt?: string; updatedAt?: string; citationCount?: number; isStarred?: boolean; addedDate?: string; }
export const referenceAPI = {
  getAll: async (projectId: string): Promise<ReferenceResponse[]> => unwrapList(await apiRequest<any>(`/references/project/${projectId}`), "references").map((r) => ({ ...r, id: idOf(r) })),
  create: async (reference: ReferenceData, projectId: string): Promise<ReferenceResponse> => {
    const result = await apiRequest<any>(`/references/project/${projectId}`, { method: "POST", body: JSON.stringify(reference) });
    const r = unwrapOne(result, "reference"); return { ...r, id: idOf(r) };
  },
  update: async (id: string, reference: Partial<ReferenceData>): Promise<ReferenceResponse> => {
    const result = await apiRequest<any>(`/references/${id}`, { method: "PUT", body: JSON.stringify(reference) });
    const r = unwrapOne(result, "reference"); return { ...r, id: idOf(r) };
  },
  delete: (id: string) => apiRequest<void>(`/references/${id}`, { method: "DELETE" }),
};

// ================= MESSAGES =================
export interface MessageContact { id: string; name: string; email: string; role: string; institution: string; }
export interface MessageData { id: string; senderId: string; senderName: string; receiverId: string; receiverName: string; content: string; sentAt: string; read: boolean; }
export const messageAPI = {
  getContacts: async (): Promise<MessageContact[]> =>
    unwrapList(await apiRequest<any>("/messages/contacts"), "contacts"),
  getConversation: async (userId: string): Promise<MessageData[]> =>
    unwrapList(await apiRequest<any>(`/messages/conversations/${userId}`), "messages"),
  sendMessage: async (receiverId: string, content: string): Promise<MessageData> => {
    const result = await apiRequest<any>("/messages", {
      method: "POST",
      body: JSON.stringify({ receiverId, content }),
    });
    const message = unwrapOne(result, "message");
    return { ...message, id: idOf(message) };
  },
  getUnreadMessages: async (): Promise<MessageData[]> =>
    unwrapList(await apiRequest<any>("/messages/unread"), "messages"),
  markAsRead: async (messageId: string): Promise<MessageData> => {
    const result = await apiRequest<any>(`/messages/${messageId}/read`, { method: "PATCH" });
    const message = unwrapOne(result, "message");
    return { ...message, id: idOf(message) };
  },
};

// ================= NOTIFICATIONS =================
export interface NotificationData {
  id: string; _id?: string; userId?: string; title: string; description?: string; message?: string;
  type: string; read: boolean; isRead?: boolean; createdAt: string; invitation?: string | { id?: string; _id?: string; status?: string; project?: any } | null;
  [key: string]: any;
}
export const notificationAPI = {
  getAll: async (): Promise<NotificationData[]> => unwrapList(await apiRequest<any>("/notifications"), "notifications").map((n) => ({ ...n, id: idOf(n), read: Boolean(n.read ?? n.isRead), description: n.description || n.message || "" })),
  getUnread: async (): Promise<NotificationData[]> => (await notificationAPI.getAll()).filter((n) => !n.read),
  getUnreadCount: async (): Promise<number> => (await notificationAPI.getUnread()).length,
  markAsRead: (id: string) => apiRequest<any>(`/notifications/${id}/read`, { method: "PUT" }),
  markAllAsRead: () => apiRequest<any>("/notifications/read-all", { method: "PUT" }),
};

// ================= ANALYTICS =================
export interface AnalyticsChartItem { label: string; value: number; }
export interface AnalyticsResponse {
  overview: { totalProjects: number; totalTasks: number; completedTasks: number; pendingTasks: number; overdueTasks: number; totalTeams: number; totalCollaborators: number; totalDocuments: number; totalDocumentVersions: number; totalDatasets: number; totalReferences: number; };
  projects: { averageProgress: number; statusDistribution: AnalyticsChartItem[]; categoryDistribution: AnalyticsChartItem[]; };
  tasks: { statusDistribution: AnalyticsChartItem[]; priorityDistribution: AnalyticsChartItem[]; completionTrend: AnalyticsChartItem[]; };
  teams: { totalMembers: number; roleDistribution: AnalyticsChartItem[]; categoryDistribution: AnalyticsChartItem[]; statusDistribution: AnalyticsChartItem[]; };
  documents: { totalDocuments: number; totalVersions: number; fileTypeDistribution: AnalyticsChartItem[]; };
  datasets: { totalDatasets: number; fileTypeDistribution: AnalyticsChartItem[]; };
  references: { totalReferences: number; typeDistribution: AnalyticsChartItem[]; publicationYearDistribution: AnalyticsChartItem[]; };
}
export const analyticsAPI = { getAll: () => apiRequest<AnalyticsResponse>("/analytics") };

// ================= AI ASSISTANT =================
export interface AIChatMessage { role: "user" | "model" | "assistant"; text?: string; content?: string; }
export interface AIChatRequest { conversationId?: string; message?: string; messages?: AIChatMessage[]; selectedAction?: string; documentId?: string; }
export interface AIChatResponse { conversationId?: string; reply: string; selectedAction?: string; timestamp?: string; }
export interface AIConversationSummary { id: string; title: string; selectedAction: string; createdAt: string; updatedAt: string; }
export interface AIConversation { id: string; userId: string; title: string; selectedAction: string; messages: { role: "user" | "assistant" | "model"; content: string; timestamp: string; }[]; createdAt: string; updatedAt: string; }
export const aiAPI = {
  sendMessage: async (request: AIChatRequest): Promise<AIChatResponse> => {
    const messages = request.messages?.map((m) => ({ role: m.role === "assistant" ? "model" : m.role, text: m.text ?? m.content ?? "" }))
      ?? (request.message ? [{ role: "user" as const, text: request.message }] : []);
    const result = await apiRequest<any>("/ai/chat", { method: "POST", body: JSON.stringify({ messages }) });
    return { ...result, reply: result?.reply ?? result?.response ?? "" };
  },
  getConversations: () => apiRequest<AIConversationSummary[]>("/ai/conversations"),
  getConversation: (id: string) => apiRequest<AIConversation>(`/ai/conversations/${id}`),
  deleteConversation: (id: string) => apiRequest<void>(`/ai/conversations/${id}`, { method: "DELETE" }),
};

// ================= PROFILE =================
export interface ProfilePublication { id: string; title: string; journal: string; year: number; type: string; doi: string; citations: number; }
export interface ProfilePublicationInput { title: string; journal: string; year: number; type: string; doi: string; citations: number; }
export interface ProfileData {
  id: string; name: string; email: string; institution: string; academicRole: string; location: string; bio: string;
  education: string; researchInterests: string[]; expertise: string[]; avatarUrl: string | null; publications: ProfilePublication[];
}
export interface ProfileUpdateData { name: string; institution: string; academicRole: string; location: string; bio: string; education: string; researchInterests: string[]; expertise: string[]; }
const mapProfile = (payload: any): ProfileData => {
  const user = payload?.user ?? payload?.profile ?? payload;
  return {
    id: idOf(user), name: user?.name ?? "", email: user?.email ?? "", institution: user?.institution ?? "",
    academicRole: user?.academicRole ?? user?.role ?? "researcher", location: user?.location ?? "", bio: user?.bio ?? "",
    education: user?.education ?? "", researchInterests: Array.isArray(user?.researchInterests) ? user.researchInterests : [],
    expertise: Array.isArray(user?.expertise) ? user.expertise : [], avatarUrl: user?.avatarUrl ?? user?.profileImage ?? null,
    publications: Array.isArray(user?.publications) ? user.publications.map((p: any) => ({ ...p, id: idOf(p), journal: p.journal || "", year: Number(p.year || 0), type: p.type || "", doi: p.doi || "", citations: Number(p.citations || 0) })) : [],
  };
};
export const profileAPI = {
  get: async (): Promise<ProfileData> => mapProfile(await apiRequest<any>("/auth/me")),
  update: async (profile: ProfileUpdateData): Promise<ProfileData> => mapProfile(await apiRequest<any>("/auth/profile", { method: "PUT", body: JSON.stringify(profile) })),
  uploadAvatar: async (file: File): Promise<ProfileData> => {
    const form = new FormData(); form.append("avatar", file);
    return mapProfile(await uploadRequest<any>("/auth/profile/avatar", form));
  },
  deleteAvatar: async (): Promise<ProfileData> => mapProfile(await apiRequest<any>("/auth/profile/avatar", { method: "DELETE" })),
  addPublication: async (publication: ProfilePublicationInput): Promise<ProfileData> => mapProfile(await apiRequest<any>("/auth/profile/publications", { method: "POST", body: JSON.stringify(publication) })),
  deletePublication: async (id: string): Promise<ProfileData> => mapProfile(await apiRequest<any>(`/auth/profile/publications/${id}`, { method: "DELETE" })),
};


// ================= CONTRIBUTION TRACKING =================
export interface ProjectContributionMember {
  userId: string;
  name: string;
  email: string;
  role: string;
  tasksCreated: number;
  tasksAssigned: number;
  assignedTasksCompleted: number;
  assignedTasksPending: number;
  taskComments: number;
  documentsUploaded: number;
  documentVersionsUploaded: number;
  datasetsUploaded: number;
  referencesAdded: number;
  milestonesCreated: number;
  contributionScore: number;
  taskCompletionRate: number;
}

export interface ProjectContributionTotals {
  tasksCreated: number;
  tasksAssigned: number;
  assignedTasksCompleted: number;
  assignedTasksPending: number;
  taskComments: number;
  documentsUploaded: number;
  documentVersionsUploaded: number;
  datasetsUploaded: number;
  referencesAdded: number;
  milestonesCreated: number;
}

export interface ProjectContributionResponse {
  success: boolean;
  project: { id: string; title: string };
  totals: ProjectContributionTotals;
  members: ProjectContributionMember[];
  definitions?: {
    assignedTasksCompleted?: string;
    documentsUploaded?: string;
    documentVersionsUploaded?: string;
    contributionScore?: string;
  };
}

export const contributionAPI = {
  getProject: (projectId: string) =>
    apiRequest<ProjectContributionResponse>(
      `/contributions/project/${encodeURIComponent(projectId)}`
    ),
};
