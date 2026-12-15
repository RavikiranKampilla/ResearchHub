const API_BASE_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const TOKEN_KEY = "researchhub_token";
const REFRESH_ENDPOINT = "/auth/refresh";

const getToken = () =>
    sessionStorage.getItem(TOKEN_KEY) ||
    localStorage.getItem(TOKEN_KEY);

const saveToken = (token) => {
    sessionStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_KEY, token);
};

const clearToken = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
};

let refreshPromise = null;

const parseResponse = async (response) => {
    const responseText = await response.text();

    if (!responseText) return {};

    try {
        return JSON.parse(responseText);
    } catch {
        return responseText;
    }
};

const getErrorMessage = (data, fallback) => {
    return typeof data === "string"
        ? data
        : data?.message || fallback;
};

// Refresh only once when multiple API requests receive 401 together.
const refreshAccessToken = async () => {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            const response = await fetch(
                `${API_BASE_URL}${REFRESH_ENDPOINT}`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = await parseResponse(response);

            if (!response.ok || !data?.token) {
                clearToken();
                throw new Error(
                    data?.message || "Your session has expired. Please sign in again."
                );
            }

            saveToken(data.token);
            return data.token;
        })().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
};

const shouldSkipRefresh = (endpoint) => {
    return [
        "/auth/refresh",
        "/auth/logout",
        "/auth/login/verify-otp",
        "/auth/login/resend-otp",
        "/auth/firebase",
        "/auth/register",
        "/auth/migrate-legacy-login"
    ].some(path => endpoint.includes(path));
};

const createUnauthorizedError = (message) => {
    window.dispatchEvent(
        new CustomEvent("researchhub:unauthorized", {
            detail: message
        })
    );

    return new Error(message);
};

// Shared request handler for JSON and normal API requests.
export async function apiRequest(endpoint, options = {}, retry = true) {
    const token = getToken();
    const headers = new Headers(options.headers || {});

    if (
        !(options.body instanceof FormData) &&
        !headers.has("Content-Type")
    ) {
        headers.set("Content-Type", "application/json");
    }

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            ...options,
            headers,
            credentials: "include"
        }
    );

    const data = await parseResponse(response);

    if (!response.ok) {
        if (
            response.status === 401 &&
            retry &&
            token &&
            !shouldSkipRefresh(endpoint)
        ) {
            try {
                const newToken = await refreshAccessToken();

                const retryHeaders = new Headers(options.headers || {});
                if (
                    !(options.body instanceof FormData) &&
                    !retryHeaders.has("Content-Type")
                ) {
                    retryHeaders.set("Content-Type", "application/json");
                }

                retryHeaders.set("Authorization", `Bearer ${newToken}`);

                return apiRequest(
                    endpoint,
                    {
                        ...options,
                        headers: retryHeaders
                    },
                    false
                );
            } catch (refreshError) {
                clearToken();

                throw createUnauthorizedError(
                    refreshError.message ||
                    "Your session has expired. Please sign in again."
                );
            }
        }

        const message = getErrorMessage(
            data,
            "Something went wrong. Please try again."
        );

        const error = new Error(String(message));
        error.status = response.status;

        if (response.status === 401 && token) {
            clearToken();
            throw createUnauthorizedError(message);
        }

        throw error;
    }

    return data;
}

// Shared handler for file uploads.
async function uploadRequest(endpoint, formData, method = "POST", retry = true) {
    const headers = new Headers();
    const token = getToken();

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            method,
            headers,
            body: formData,
            credentials: "include"
        }
    );

    const data = await parseResponse(response);

    if (!response.ok) {
        if (response.status === 401 && retry && token) {
            try {
                const newToken = await refreshAccessToken();

                const retryHeaders = new Headers();
                retryHeaders.set("Authorization", `Bearer ${newToken}`);

                return uploadRequest(endpoint, formData, method, false);
            } catch (error) {
                clearToken();
                throw createUnauthorizedError(error.message);
            }
        }

        const message = getErrorMessage(
            data,
            "File operation failed."
        );

        if (response.status === 401 && token) {
            clearToken();
            throw createUnauthorizedError(message);
        }

        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return data;
}

// Shared handler for file downloads.
async function downloadRequest(endpoint, retry = true) {
    const headers = new Headers();
    const token = getToken();

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            headers,
            credentials: "include"
        }
    );

    if (!response.ok) {
        let message = "File download failed.";

        try {
            const data = await response.json();
            message = data.message || message;
        } catch {
            // Ignore non-JSON error responses.
        }

        if (response.status === 401 && retry && token) {
            try {
                await refreshAccessToken();
                return downloadRequest(endpoint, false);
            } catch (error) {
                clearToken();
                throw createUnauthorizedError(error.message);
            }
        }

        if (response.status === 401 && token) {
            clearToken();
            throw createUnauthorizedError(message);
        }

        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return response.blob();
}

const idOf = (value) =>
    String(value?._id ?? value?.id ?? value ?? "");

const unwrapOne = (value, key) =>
    value?.[key] ?? value;

const unwrapList = (value, ...keys) => {
    if (Array.isArray(value)) return value;

    for (const key of keys) {
        if (Array.isArray(value?.[key])) {
            return value[key];
        }
    }

    return [];
};

export const authAPI = {
    register: (data) =>
        apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify(data)
        }),

    migrateLegacyPasswordLogin: (data) =>
        apiRequest("/auth/migrate-legacy-login", {
            method: "POST",
            body: JSON.stringify(data)
        }),

    verifyLoginOtp: async (challengeToken, otp) => {
        const response = await apiRequest("/auth/login/verify-otp", {
            method: "POST",
            body: JSON.stringify({ challengeToken, otp })
        });

        if (response?.token) {
            saveToken(response.token);
        }

        return response;
    },

    resendLoginOtp: (challengeToken) =>
        apiRequest("/auth/login/resend-otp", {
            method: "POST",
            body: JSON.stringify({ challengeToken })
        }),

    getCurrentUser: async () => {
        const response = await apiRequest("/auth/me");
        const user = response?.user ?? response;

        return {
            ...user,
            id: idOf(user),
            token: getToken(),
            institution: user?.institution ?? "",
            role: user?.role ?? "researcher",
            message: "Session restored"
        };
    },

    logout: async () => {
        try {
            await apiRequest("/auth/logout", {
                method: "POST"
            }, false);
        } finally {
            clearToken();
        }
    },

    firebaseLogin: async (credentials) => {
        const response = await apiRequest("/auth/firebase", {
            method: "POST",
            body: JSON.stringify(credentials)
        });

        if (response?.token) {
            saveToken(response.token);
        }

        return response;
    },

    refreshSession: async () => {
        const token = await refreshAccessToken();
        return { token };
    },

    getSessions: () =>
        apiRequest("/auth/sessions"),

    revokeSession: (sessionId) =>
        apiRequest(`/auth/sessions/${encodeURIComponent(sessionId)}`, {
            method: "DELETE"
        }),

    revokeOtherSessions: () =>
        apiRequest("/auth/sessions/revoke-others", {
            method: "POST"
        }),

    getTwoFactorStatus: () =>
        apiRequest("/auth/security/2fa"),

    beginTwoFactorSetup: (idToken) =>
        apiRequest("/auth/security/2fa/setup", {
            method: "POST",
            body: JSON.stringify({ idToken })
        }),

    confirmTwoFactorSetup: async (otp) => {
        const response = await apiRequest("/auth/security/2fa/setup/verify", {
            method: "POST",
            body: JSON.stringify({ otp })
        });

        if (response?.token) {
            saveToken(response.token);
        }

        return response;
    },

    disableTwoFactor: async (idToken) => {
        const response = await apiRequest("/auth/security/2fa/disable", {
            method: "POST",
            body: JSON.stringify({ idToken })
        });

        if (response?.token) {
            saveToken(response.token);
        }

        return response;
    },

    deleteAccount: (idToken, password) =>
        apiRequest("/auth/account", {
            method: "DELETE",
            body: JSON.stringify({ idToken, password })
        }),

    changePassword: (data) =>
        apiRequest("/auth/change-password", {
            method: "PUT",
            body: JSON.stringify(data)
        })
};

export const adminAPI = {
    getDashboard: () =>
        apiRequest("/admin/dashboard"),

    getUsers: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/admin/users${suffix}`);
    },

    updateUserRole: (userId, role) =>
        apiRequest(`/admin/users/${encodeURIComponent(userId)}/role`, {
            method: "PUT",
            body: JSON.stringify({ role })
        }),

    updateUserStatus: (userId, isActive) =>
        apiRequest(`/admin/users/${encodeURIComponent(userId)}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive })
        }),

    getProjects: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/admin/projects${suffix}`);
    },

    deleteProject: (projectId) =>
        apiRequest(`/admin/projects/${encodeURIComponent(projectId)}`, {
            method: "DELETE"
        }),

    getTeams: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/admin/teams${suffix}`);
    },

    getInvitations: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/admin/invitations${suffix}`);
    },

    getDocuments: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/admin/documents${suffix}`);
    },

    deleteDocument: (fileId) =>
        apiRequest(`/admin/documents/${encodeURIComponent(fileId)}`, {
            method: "DELETE"
        }),

    getActivities: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/admin/activities${suffix}`);
    }
};

export const activityAPI = {
    getRecent: (params = {}) => {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                query.set(key, String(value));
            }
        });

        const suffix = query.toString() ? `?${query.toString()}` : "";
        return apiRequest(`/activity${suffix}`);
    }
};

// Convert backend project statuses to frontend display values.
const statusToFrontend = {
    planning: "Planning",
    active: "In Progress",
    completed: "Completed",
    onHold: "On Hold"
};

// Convert frontend project statuses to backend enum values.
const statusToBackend = {
    Planning: "planning",
    "In Progress": "active",
    Completed: "completed",
    "On Hold": "onHold"
};

const normalizeProject = (project) => ({
    ...project,
    id: idOf(project),
    name: project?.title || project?.name || "Untitled Project",
    title: project?.title || project?.name || "Untitled Project",
    category: project?.researchDomain || project?.category || "Research",
    researchDomain: project?.researchDomain || project?.category || "Research",
    status: statusToFrontend[project?.status] || project?.status || "Planning"
});

const projectPayload = (project) => ({
    ...project,
    title: project.title || project.name,
    researchDomain: project.researchDomain || project.category,
    status: statusToBackend[project.status] || project.status
});

export const projectAPI = {
    getAll: async () => {
        const result = await apiRequest("/projects");
        return unwrapList(result, "projects").map(normalizeProject);
    },

    getSummary: () =>
        apiRequest("/projects/summary"),

    create: async (project) => {
        const result = await apiRequest("/projects", {
            method: "POST",
            body: JSON.stringify(projectPayload(project))
        });

        return normalizeProject(unwrapOne(result, "project"));
    },

    update: async (id, project) => {
        const result = await apiRequest(`/projects/${id}`, {
            method: "PUT",
            body: JSON.stringify(projectPayload(project))
        });

        return normalizeProject(unwrapOne(result, "project"));
    },

    delete: (id) =>
        apiRequest(`/projects/${id}`, {
            method: "DELETE"
        })
};

export const milestoneAPI = {
    getAll: (projectId) =>
        apiRequest(`/projects/${encodeURIComponent(projectId)}/milestones`),

    create: (projectId, data) =>
        apiRequest(`/projects/${encodeURIComponent(projectId)}/milestones`, {
            method: "POST",
            body: JSON.stringify(data)
        }),

    update: (projectId, milestoneId, data) =>
        apiRequest(
            `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}`,
            {
                method: "PUT",
                body: JSON.stringify(data)
            }
        ),

    delete: (projectId, milestoneId) =>
        apiRequest(
            `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}`,
            {
                method: "DELETE"
            }
        )
};

export const taskAPI = {
    getAll: async (projectId) =>
        unwrapList(
            await apiRequest(
                projectId
                    ? `/tasks/project/${encodeURIComponent(projectId)}`
                    : "/tasks"
            ),
            "tasks"
        ).map(t => ({
            ...t,
            id: idOf(t)
        })),

    create: async (task, projectId) => {
        const id = projectId || task.project;

        if (!id) {
            throw new Error("A project is required to create a task.");
        }

        const payload = {
            ...task,
            deadline: task.deadline || task.dueDate || undefined
        };

        const result = await apiRequest(`/tasks/project/${id}`, {
            method: "POST",
            body: JSON.stringify(payload)
        });

        const t = unwrapOne(result, "task");
        return { ...t, id: idOf(t) };
    },

    update: async (id, task) => {
        const result = await apiRequest(`/tasks/${id}`, {
            method: "PUT",
            body: JSON.stringify(task)
        });

        const t = unwrapOne(result, "task");
        return { ...t, id: idOf(t) };
    },

    updateStatus: async (id, status) => {
        const result = await apiRequest(`/tasks/${id}`, {
            method: "PUT",
            body: JSON.stringify({ status })
        });

        const t = unwrapOne(result, "task");
        return { ...t, id: idOf(t) };
    },

    delete: (id) =>
        apiRequest(`/tasks/${id}`, {
            method: "DELETE"
        }),

    addComment: (id, message) =>
        apiRequest(`/tasks/${id}/comments`, {
            method: "POST",
            body: JSON.stringify({ message })
        })
};

export const teamAPI = {
    getAll: async () => {
        const projects = await projectAPI.getAll();

        return projects.map(p => ({
            ...p,
            id: idOf(p),
            name: p.title || p.name || "Untitled project",
            category: p.researchDomain || p.category || "Research",
            members: Array.isArray(p.members)
                ? p.members.map((m, index) => {
                    const user =
                        m?.user && typeof m.user === "object"
                            ? m.user
                            : m;

                    return {
                        id: idOf(user) || index,
                        userId: idOf(user),
                        name: user?.name || "Project member",
                        email: user?.email || "",
                        role: m?.role || user?.role || "researcher",
                        expertise: (user?.expertise || []).join?.(", ") || ""
                    };
                })
                : []
        }));
    },

    create: async (team) => {
        const p = await projectAPI.create({
            title: team.title || team.name,
            description: team.description || "",
            researchDomain: team.researchDomain || team.category || "",
            status: team.status || "planning",
            visibility: "private"
        });

        return {
            ...p,
            id: idOf(p),
            name: p.title || team.name || "Untitled project",
            category: p.researchDomain || team.category || "Research"
        };
    },

    update: async (id, team) => {
        const p = await projectAPI.update(id, {
            title: team.title || team.name,
            description: team.description,
            researchDomain: team.researchDomain || team.category,
            status: team.status
        });

        return {
            ...p,
            id: idOf(p),
            name: p.title || team.name || "Untitled project"
        };
    },

    delete: (id) =>
        projectAPI.delete(id),

    addMember: (projectId, member) =>
        apiRequest(`/teams/${projectId}/invite`, {
            method: "POST",
            body: JSON.stringify({
                email: member.email,
                role: member.role || "researcher"
            })
        }),

    updateMemberRole: (projectId, userId, role) =>
        apiRequest(`/teams/${projectId}/members/${userId}/role`, {
            method: "PUT",
            body: JSON.stringify({ role })
        }),

    removeMember: (projectId, userId) =>
        apiRequest(`/teams/${projectId}/members/${userId}`, {
            method: "DELETE"
        }),

    getMembers: async (projectId) =>
        unwrapList(
            await apiRequest(`/teams/${projectId}/members`),
            "members"
        ),

    getPendingInvitations: async (projectId) =>
        unwrapList(
            await apiRequest(`/teams/${projectId}/invitations`),
            "invitations"
        ),

    acceptInvitation: (invitationId) =>
        apiRequest(`/teams/invitations/${invitationId}/accept`, {
            method: "POST",
            body: JSON.stringify({})
        }),

    rejectInvitation: (invitationId) =>
        apiRequest(`/teams/invitations/${invitationId}/reject`, {
            method: "POST",
            body: JSON.stringify({})
        })
};

export const documentAPI = {
    getAll: async (projectId) =>
        unwrapList(
            await apiRequest(`/documents/project/${projectId}`),
            "files",
            "documents"
        ).map(f => ({
            ...f,
            id: idOf(f),
            name: f.name || f.originalFileName || "Untitled file"
        })),

    getVersions: async (fileId) => {
        const result = await apiRequest(`/documents/${fileId}/versions`);

        return {
            ...result,
            versions: unwrapList(result, "versions").map(v => ({
                ...v,
                id: idOf(v),
                name: v.name || v.originalFileName || "Document"
            }))
        };
    },

    upload: async (document, file, projectId, existingDocumentId) => {
        const form = new FormData();

        form.append("file", file);

        ["title", "description", "author", "email", "category"].forEach(field => {
            if (document[field]) {
                form.append(field, document[field]);
            }
        });

        if (existingDocumentId) {
            form.append("logicalDocumentId", existingDocumentId);
        }

        const result = await uploadRequest(
            `/documents/project/${projectId}`,
            form
        );

        const uploaded = result?.file ?? result?.document ?? result;

        return {
            ...result,
            file: {
                ...uploaded,
                id: idOf(uploaded),
                name: uploaded?.name || file.name
            }
        };
    },

    restoreVersion: (fileId) =>
        apiRequest(`/documents/${fileId}/restore`, {
            method: "POST",
            body: JSON.stringify({})
        }),

    download: (id) =>
        downloadRequest(`/documents/${id}/download`),

    delete: (id) =>
        apiRequest(`/documents/${id}`, {
            method: "DELETE"
        })
};

export const datasetAPI = {
    getAll: async (projectId) =>
        unwrapList(
            await apiRequest(`/datasets/project/${projectId}`),
            "datasets",
            "files"
        ).map(f => ({
            ...f,
            id: idOf(f),
            name: f.name || f.originalFileName || "Untitled dataset"
        })),

    upload: async (dataset, file, projectId) => {
        const form = new FormData();

        form.append("file", file);

        if (dataset.description) {
            form.append("description", dataset.description);
        }

        return uploadRequest(`/datasets/project/${projectId}`, form);
    },

    download: (id) =>
        downloadRequest(`/datasets/${id}/download`),

    delete: (id) =>
        apiRequest(`/datasets/${id}`, {
            method: "DELETE"
        })
};

export const referenceAPI = {
    getAll: async (projectId) =>
        unwrapList(
            await apiRequest(`/references/project/${projectId}`),
            "references"
        ).map(r => ({
            ...r,
            id: idOf(r)
        })),

    create: async (reference, projectId) => {
        const result = await apiRequest(
            `/references/project/${projectId}`,
            {
                method: "POST",
                body: JSON.stringify(reference)
            }
        );

        const r = unwrapOne(result, "reference");
        return { ...r, id: idOf(r) };
    },

    update: async (id, reference) => {
        const result = await apiRequest(`/references/${id}`, {
            method: "PUT",
            body: JSON.stringify(reference)
        });

        const r = unwrapOne(result, "reference");
        return { ...r, id: idOf(r) };
    },

    delete: (id) =>
        apiRequest(`/references/${id}`, {
            method: "DELETE"
        })
};

export const messageAPI = {
    getContacts: async () =>
        unwrapList(
            await apiRequest("/messages/contacts"),
            "contacts"
        ),

    getConversation: async (userId) =>
        unwrapList(
            await apiRequest(`/messages/conversations/${userId}`),
            "messages"
        ),

    sendMessage: async (receiverId, content) => {
        const result = await apiRequest("/messages", {
            method: "POST",
            body: JSON.stringify({ receiverId, content })
        });

        const message = unwrapOne(result, "message");
        return { ...message, id: idOf(message) };
    },

    getUnreadMessages: async () =>
        unwrapList(
            await apiRequest("/messages/unread"),
            "messages"
        ),

    markAsRead: async (messageId) => {
        const result = await apiRequest(`/messages/${messageId}/read`, {
            method: "PATCH"
        });

        const message = unwrapOne(result, "message");
        return { ...message, id: idOf(message) };
    }
};

export const notificationAPI = {
    getAll: async () =>
        unwrapList(
            await apiRequest("/notifications"),
            "notifications"
        ).map(n => ({
            ...n,
            id: idOf(n),
            read: Boolean(n.read ?? n.isRead),
            description: n.description || n.message || ""
        })),

    getUnread: async () =>
        (await notificationAPI.getAll()).filter(n => !n.read),

    getUnreadCount: async () =>
        (await notificationAPI.getUnread()).length,

    markAsRead: (id) =>
        apiRequest(`/notifications/${id}/read`, {
            method: "PUT"
        }),

    markAllAsRead: () =>
        apiRequest("/notifications/read-all", {
            method: "PUT"
        }),

    delete: (id) =>
        apiRequest(`/notifications/${id}`, {
            method: "DELETE"
        })
};

export const discussionAPI = {
    getAll: async (projectId) =>
        unwrapList(
            await apiRequest(`/discussions/project/${projectId}`),
            "discussions"
        ),

    create: (projectId, message, parentDiscussion = null) =>
        apiRequest(`/discussions/project/${projectId}`, {
            method: "POST",
            body: JSON.stringify({ message, parentDiscussion })
        }),

    toggleLike: (id) =>
        apiRequest(`/discussions/${id}/like`, {
            method: "POST"
        }),

    delete: (id) =>
        apiRequest(`/discussions/${id}`, {
            method: "DELETE"
        })
};

export const analyticsAPI = {
    getAll: () =>
        apiRequest("/analytics")
};

export const aiAPI = {
    sendMessage: async (request) => {
        const messages = request.messages?.map(m => ({
            role: m.role === "assistant" ? "model" : m.role,
            text: m.text ?? m.content ?? ""
        })) ?? (
            request.message
                ? [{ role: "user", text: request.message }]
                : []
        );

        const result = await apiRequest("/ai/chat", {
            method: "POST",
            body: JSON.stringify({ messages })
        });

        return {
            ...result,
            reply: result?.reply ?? result?.response ?? ""
        };
    },

    getConversations: () =>
        apiRequest("/ai/conversations"),

    getConversation: (id) =>
        apiRequest(`/ai/conversations/${id}`),

    deleteConversation: (id) =>
        apiRequest(`/ai/conversations/${id}`, {
            method: "DELETE"
        }),

    analyzePaper: (id, question) =>
        apiRequest(`/ai/analyze/${encodeURIComponent(id)}`, {
            method: "POST",
            body: JSON.stringify({ question })
        })
};

const mapProfile = (payload) => {
    const user = payload?.user ?? payload?.profile ?? payload;

    return {
        id: idOf(user),
        name: user?.name ?? "",
        email: user?.email ?? "",
        institution: user?.institution ?? "",
        academicRole: user?.academicRole ?? user?.role ?? "researcher",
        location: user?.location ?? "",
        bio: user?.bio ?? "",
        education: user?.education ?? "",
        researchInterests: Array.isArray(user?.researchInterests)
            ? user.researchInterests
            : [],
        expertise: Array.isArray(user?.expertise)
            ? user.expertise
            : [],
        avatarUrl: user?.avatarUrl ?? user?.profileImage ?? null,
        publications: Array.isArray(user?.publications)
            ? user.publications.map(p => ({
                ...p,
                id: idOf(p),
                journal: p.journal || "",
                year: Number(p.year || 0),
                type: p.type || "",
                doi: p.doi || "",
                citations: Number(p.citations || 0)
            }))
            : []
    };
};

export const profileAPI = {
    get: async () =>
        mapProfile(await apiRequest("/auth/me")),

    update: async (profile) =>
        mapProfile(
            await apiRequest("/auth/profile", {
                method: "PUT",
                body: JSON.stringify(profile)
            })
        ),

    uploadAvatar: async (file) => {
        const form = new FormData();
        form.append("avatar", file);

        return mapProfile(
            await uploadRequest("/auth/profile/avatar", form)
        );
    },

    deleteAvatar: async () =>
        mapProfile(
            await apiRequest("/auth/profile/avatar", {
                method: "DELETE"
            })
        ),

    addPublication: async (publication) =>
        mapProfile(
            await apiRequest("/auth/profile/publications", {
                method: "POST",
                body: JSON.stringify(publication)
            })
        ),

    deletePublication: async (id) =>
        mapProfile(
            await apiRequest(`/auth/profile/publications/${id}`, {
                method: "DELETE"
            })
        )
};

export const contributionAPI = {
    getProject: (projectId) =>
        apiRequest(`/contributions/project/${encodeURIComponent(projectId)}`)
};