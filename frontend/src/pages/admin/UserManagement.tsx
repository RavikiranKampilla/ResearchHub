import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { adminAPI, type AdminUser } from "../../services/api";
import { useAuth } from "../../context/AuthContext.tsx";
import "./UserManagement.css";

const ROLE_LABELS: Record<AdminUser["role"], string> = {
  researcher: "Researcher",
  teamLeader: "Team Leader",
  professor: "Professor",
  admin: "Admin",
};

const ROLE_OPTIONS: AdminUser["role"][] = [
  "researcher",
  "teamLeader",
  "professor",
  "admin",
];

export default function UserManagement() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getUsers({
        page,
        limit: 20,
        search,
        role: roleFilter,
        status: statusFilter,
      });

      setUsers(response.users || []);
      setTotal(response.pagination?.total || 0);
      setPages(Math.max(1, response.pagination?.pages || 1));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (
    target: AdminUser,
    role: AdminUser["role"]
  ) => {
    if (target.role === role) return;

    const targetId = target._id || target.id || "";
    const currentUserId = user?.id;

    if (targetId === currentUserId && role !== "admin") {
      toast.error("You cannot remove your own Admin role.");
      return;
    }

    setUpdatingId(targetId);
    try {
      await adminAPI.updateUserRole(targetId, role);
      toast.success(
        `${target.name}'s role updated to ${ROLE_LABELS[role]}.`
      );
      await loadUsers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update role."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = async (target: AdminUser) => {
    const targetId = target._id || target.id || "";

    if (targetId === user?.id) {
      toast.error("You cannot deactivate your own account.");
      return;
    }

    const nextStatus = !target.isActive;
    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${target.name}'s account?`
    );

    if (!confirmed) return;

    setUpdatingId(targetId);
    try {
      await adminAPI.updateUserStatus(targetId, nextStatus);
      toast.success(
        `Account ${nextStatus ? "activated" : "deactivated"}.`
      );
      await loadUsers();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update account status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const submitSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="admin-user-management min-h-full bg-[#09090f] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-violet-300">
              <ShieldCheck size={17} />
              Admin Console
            </div>
            <h1 className="text-2xl font-bold md:text-3xl">
              User Management
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              View platform accounts, manage roles and control account access.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-gray-200 hover:bg-white/[0.08] disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#12131d] p-4">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-sm">Registered users</span>
              <Users size={18} className="text-violet-300" />
            </div>
            <p className="mt-2 text-3xl font-semibold">{total}</p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#12131d] p-4">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-sm">Users on this page</span>
              <UserCheck size={18} className="text-emerald-300" />
            </div>
            <p className="mt-2 text-3xl font-semibold">{users.length}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#12131d] p-4 lg:flex-row">
          <div className="flex min-w-0 flex-1 gap-2">
            <div className="admin-user-search relative min-w-0 flex-1">
              <Search
                size={18}
                aria-hidden="true"
                className="admin-user-search-icon pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submitSearch();
                }}
                placeholder="Search name, email or institution"
                aria-label="Search users by name, email or institution"
                className="admin-user-search-input w-full rounded-xl border border-white/10 bg-[#0b0c14] py-3 pr-4 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500/60"
              />
            </div>

            <button
              type="button"
              onClick={submitSearch}
              className="shrink-0 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-500"
            >
              Search
            </button>
          </div>

          <select
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(event) => {
              setPage(1);
              setRoleFilter(event.target.value);
            }}
            className="admin-user-select rounded-xl border border-white/10 bg-[#0b0c14] px-3 py-3 text-sm text-gray-100 outline-none focus:border-violet-500/60"
          >
            <option value="">All roles</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter users by account status"
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            className="admin-user-select rounded-xl border border-white/10 bg-[#0b0c14] px-3 py-3 text-sm text-gray-100 outline-none focus:border-violet-500/60"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12131d]">
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-400">
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-400">
              No users found for these filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-white/[0.035] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">User</th>
                    <th className="px-5 py-4 font-semibold">Institution</th>
                    <th className="px-5 py-4 font-semibold">Role</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Joined</th>
                    <th className="px-5 py-4 font-semibold">Account access</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.06]">
                  {users.map((item) => {
                    const id = item._id || item.id || "";
                    const isSelf = id === user?.id;

                    return (
                      <tr key={id} className="hover:bg-white/[0.025]">
                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-100">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {item.email}
                          </p>
                          {isSelf && (
                            <span className="mt-1 inline-block text-[10px] text-violet-300">
                              Your account
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-gray-400">
                          {item.institution || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <select
                            aria-label={`Change ${item.name}'s role`}
                            value={item.role}
                            disabled={
                              updatingId === id ||
                              (isSelf && item.role === "admin")
                            }
                            onChange={(event) =>
                              void handleRoleChange(
                                item,
                                event.target.value as AdminUser["role"]
                              )
                            }
                            className="admin-user-select rounded-lg border border-white/10 bg-[#0b0c14] px-2.5 py-2 text-xs text-gray-100 outline-none focus:border-violet-500/60 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {ROLE_OPTIONS.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs ${
                              item.isActive
                                ? "bg-emerald-500/10 text-emerald-300"
                                : "bg-red-500/10 text-red-300"
                            }`}
                          >
                            {item.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs text-gray-400">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleDateString()
                            : "—"}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            disabled={updatingId === id || isSelf}
                            onClick={() => void handleStatusChange(item)}
                            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                              item.isActive
                                ? "bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                            }`}
                          >
                            {item.isActive ? (
                              <UserX size={14} />
                            ) : (
                              <UserCheck size={14} />
                            )}
                            {item.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-4 text-xs text-gray-400">
            <span>
              {total} total users · Page {page} of {pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => value - 1)}
                className="rounded-lg border border-white/10 px-3 py-2 hover:bg-white/[0.05] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pages || loading}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-lg border border-white/10 px-3 py-2 hover:bg-white/[0.05] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
