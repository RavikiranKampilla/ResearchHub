
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../../services/api";

type Activity = {
  _id: string;
  actor?: {
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
  } | null;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  createdAt?: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  pages: number;
};

const emptyPagination: Pagination = {
  page: 1,
  limit: 30,
  total: 0,
  pages: 0,
};

const actionLabels: Record<string, string> = {
  "user.role_updated": "User role updated",
  "user.activated": "User activated",
  "user.deactivated": "User deactivated",
  "project.deleted_by_admin": "Project deleted by admin",
  "document.deleted_by_admin": "Document version deleted by admin",
};

const formatAction = (action: string) =>
  actionLabels[action] ||
  (action || "Unknown action")
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleString() : "—";

const stringifyDetails = (
  details?: Record<string, unknown>
) => {
  if (!details || Object.keys(details).length === 0) {
    return "—";
  }

  return Object.entries(details)
    .map(([key, value]) => {
      const formattedValue =
        typeof value === "object" && value !== null
          ? JSON.stringify(value)
          : String(value);

      return `${key}: ${formattedValue}`;
    })
    .join(" · ");
};

export default function PlatformActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [pagination, setPagination] =
    useState<Pagination>(emptyPagination);

  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminAPI.getActivities({
        page,
        limit: 30,
        action,
      });

      setActivities(response.activities || []);
      setPagination(response.pagination || emptyPagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load platform activities."
      );

      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, [page, action]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  const visibleActivities = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return activities;

    return activities.filter((item) =>
      [
        item.action,
        item.targetType,
        item.targetId,
        item.actor?.name,
        item.actor?.email,
        stringifyDetails(item.details),
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [activities, search]);

  return (
    <div className="min-h-full p-6 text-white md:p-8">

      {/* Header */}
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-violet-300">
            ADMIN CONSOLE
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Platform Activities
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Audit recent administrative actions across ResearchHub.
          </p>
        </div>

        <button
          onClick={() => void loadActivities()}
          disabled={loading}
          className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-50"
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {/* Statistics */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">
            Activities on this page
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {activities.length}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">
            Total matching activities
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {pagination.total}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-gray-400">
            Current page
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {pagination.pages
              ? `${pagination.page} / ${pagination.pages}`
              : "0 / 0"}
          </p>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]">

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search this page (actor, target, details)…"
          className="rounded-lg border border-white/10 bg-[#151923] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
        />

        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-white/10 bg-[#151923] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
        >
          <option value="">All activity types</option>
          <option value="user.role_updated">
            User role updated
          </option>
          <option value="user.activated">
            User activated
          </option>
          <option value="user.deactivated">
            User deactivated
          </option>
          <option value="project.deleted_by_admin">
            Project deleted
          </option>
          <option value="document.deleted_by_admin">
            Document version deleted
          </option>
        </select>

        <button
          onClick={() => {
            setSearch("");
            setAction("");
            setPage(1);
          }}
          className="rounded-lg border border-white/10 px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
        >
          Clear filters
        </button>

      </div>

      <p className="mb-3 text-xs text-gray-500">
        Search checks the currently loaded page. Activity type filtering
        is applied by the server.
      </p>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}

          <button
            onClick={() => void loadActivities()}
            className="ml-2 underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Activities Table */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">

            <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-5 py-4">Activity</th>
                <th className="px-5 py-4">Performed by</th>
                <th className="px-5 py-4">Target</th>
                <th className="px-5 py-4">Details</th>
                <th className="px-5 py-4">Date &amp; time</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">

              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-gray-400"
                  >
                    Loading activities…
                  </td>
                </tr>
              ) : visibleActivities.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-gray-400"
                  >
                    No activities found.
                  </td>
                </tr>
              ) : (
                visibleActivities.map((item) => (
                  <tr
                    key={item._id}
                    className="align-top hover:bg-white/[0.025]"
                  >

                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300">
                        {formatAction(item.action)}
                      </span>

                      <p className="mt-2 text-xs text-gray-500">
                        {item.action}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-200">
                        {item.actor?.name ||
                          "System / unavailable user"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {item.actor?.email || "—"}
                      </p>

                      {item.actor?.role && (
                        <p className="mt-1 text-xs capitalize text-gray-500">
                          {item.actor.role}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <p className="capitalize text-gray-200">
                        {item.targetType || "—"}
                      </p>

                      <p className="mt-1 max-w-[180px] break-all text-xs text-gray-500">
                        {item.targetId || "—"}
                      </p>
                    </td>

                    <td className="max-w-[360px] whitespace-normal break-words px-5 py-4 text-xs leading-5 text-gray-400">
                      {stringifyDetails(item.details)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-400">
                      {formatDate(item.createdAt)}
                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="mt-5 flex items-center justify-between text-sm text-gray-400">

        <span>
          Showing {visibleActivities.length} of {pagination.total} activities
          {search ? " on this page" : ""}
        </span>

        <div className="flex gap-2">

          <button
            disabled={page <= 1 || loading}
            onClick={() =>
              setPage((p) => Math.max(1, p - 1))
            }
            className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30"
          >
            Previous
          </button>

          <button
            disabled={page >= pagination.pages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30"
          >
            Next
          </button>

        </div>
      </div>

    </div>
  );
}
