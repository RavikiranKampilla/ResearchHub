import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  FileText,
  MessageCircle,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { notificationAPI, teamAPI } from "../services/api.js";

function notificationIcon(type) {
  switch (String(type || "").toLowerCase()) {
    case "team_invitation":
    case "team_added":
      return Users;
    case "task_assigned":
    case "task_status":
    case "deadline":
      return Clock3;
    case "discussion":
    case "reply":
    case "message":
      return MessageCircle;
    case "document":
    case "document_shared":
      return FileText;
    default:
      return Bell;
  }
}

function getInvitationId(invitation) {
  if (!invitation) return "";
  return typeof invitation === "string"
    ? invitation
    : String(invitation._id || invitation.id || "");
}

function isPendingInvitation(item) {
  if (String(item.type || "").toLowerCase() !== "team_invitation") return false;
  const invitation = item.invitation;
  if (!invitation || typeof invitation === "string" || invitation.status !== "pending") {
    return false;
  }
  if (!invitation.expiresAt) return true;
  const expiresAt = new Date(invitation.expiresAt).getTime();
  return !Number.isFinite(expiresAt) || expiresAt > Date.now();
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const unreadCount = notifications.filter((item) => !item.read).length;
  const visibleNotifications = useMemo(
    () => notifications.filter((item) => (
      filter === "unread" ? !item.read : filter === "read" ? item.read : true
    )),
    [filter, notifications],
  );

  const loadNotifications = async () => {
    try {
      setNotifications(await notificationAPI.getAll());
      setError("");
    } catch (loadError) {
      const message = loadError instanceof Error
        ? loadError.message
        : "Unable to load notifications.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const refreshNotifications = () => {
    setLoading(true);
    void loadNotifications();
  };

  useEffect(() => {
    // Load external data on mount; state updates occur when the request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNotifications();
  }, []);

  const markAsRead = async (item) => {
    if (item.read) return;
    try {
      setActionLoading(item.id);
      await notificationAPI.markAsRead(item.id);
      setNotifications((current) => current.map((notification) => (
        notification.id === item.id
          ? { ...notification, read: true, isRead: true }
          : notification
      )));
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Unable to mark this notification as read.");
    } finally {
      setActionLoading("");
    }
  };

  const markAllAsRead = async () => {
    try {
      setActionLoading("all");
      await notificationAPI.markAllAsRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true, isRead: true })));
      toast.success("All notifications marked as read.");
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Unable to mark notifications as read.");
    } finally {
      setActionLoading("");
    }
  };

  const deleteNotification = async (item) => {
    try {
      setActionLoading(item.id);
      await notificationAPI.delete(item.id);
      setNotifications((current) => current.filter((notification) => notification.id !== item.id));
      toast.success("Notification deleted.");
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Unable to delete this notification.");
    } finally {
      setActionLoading("");
    }
  };

  const respondToInvitation = async (item, action) => {
    const invitationId = getInvitationId(item.invitation);
    if (!invitationId) {
      toast.error("Invitation details are unavailable. Refresh notifications and try again.");
      return;
    }
    try {
      setActionLoading(invitationId);
      if (action === "accept") {
        await teamAPI.acceptInvitation(invitationId);
      } else {
        await teamAPI.rejectInvitation(invitationId);
      }
      await notificationAPI.markAsRead(item.id);
      setNotifications((current) => current.map((notification) => (
        notification.id === item.id
          ? {
              ...notification,
              read: true,
              isRead: true,
              invitation: { ...item.invitation, status: action === "accept" ? "accepted" : "rejected" },
            }
          : notification
      )));
      toast.success(action === "accept" ? "Invitation accepted." : "Invitation declined.");
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Unable to respond to this invitation.");
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.6px] text-[#6478e8]">
            Workspace updates
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Important updates about your projects, tasks, and collaborators.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-2 text-xs font-semibold text-[#5269d4]">
            <Bell size={15}/>
            {unreadCount} unread
          </span>
          <button
            type="button"
            onClick={refreshNotifications}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""}/>
            Refresh
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={refreshNotifications} className="font-semibold underline underline-offset-2">
            Try again
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent notifications</h2>
            <p className="mt-1 text-xs text-slate-500">Review updates and respond to invitations.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-1" aria-label="Filter notifications">
              {["all", "unread", "read"].map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                    filter === value
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                disabled={Boolean(actionLoading)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#6478e8] transition hover:bg-indigo-50 disabled:opacity-50"
              >
                <CheckCheck size={15}/>
                Mark all read
              </button>
            )}
          </div>
        </div>

        {loading && notifications.length === 0 ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
            <RefreshCw size={17} className="animate-spin text-[#6478e8]"/>
            Loading notifications...
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-[#6478e8]">
              <Bell size={25}/>
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-800">
              {filter === "all" ? "You’re all caught up" : `No ${filter} notifications`}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              New project activity, messages, and invitations will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleNotifications.map((item) => {
              const Icon = notificationIcon(item.type);
              const pendingInvitation = isPendingInvitation(item);
              const invitationId = getInvitationId(item.invitation);
              const busy = actionLoading === item.id || actionLoading === invitationId || actionLoading === "all";
              return (
                <article
                  key={item.id}
                  className={`flex gap-3 p-4 transition sm:gap-4 sm:px-6 ${
                    item.read ? "bg-white" : "bg-indigo-50/40"
                  }`}
                >
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-[#6478e8]">
                    <Icon size={18}/>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.title || "Research workspace update"}
                      </h3>
                      {!item.read && <span className="h-2 w-2 rounded-full bg-[#6478e8]" aria-label="Unread"/>}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {item.description || item.message || "There’s a new update in your workspace."}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      {item.sender?.name && <span>From {item.sender.name}</span>}
                      {formatTime(item.createdAt) && <time dateTime={item.createdAt}>{formatTime(item.createdAt)}</time>}
                      {item.type === "team_invitation" && item.invitation && typeof item.invitation !== "string" && (
                        <span className="capitalize">Invitation {item.invitation.status}</span>
                      )}
                    </div>
                    {pendingInvitation && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void respondToInvitation(item, "accept")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6478e8] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5368d2] disabled:opacity-50"
                        >
                          <Check size={14}/>
                          Accept invitation
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void respondToInvitation(item, "reject")}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    {!item.read && (
                      <button
                        type="button"
                        aria-label="Mark notification as read"
                        title="Mark as read"
                        disabled={busy}
                        onClick={() => void markAsRead(item)}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-[#6478e8] disabled:opacity-50"
                      >
                        <CheckCheck size={16}/>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Delete notification"
                      title="Delete"
                      disabled={busy}
                      onClick={() => void deleteNotification(item)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      <Trash2 size={16}/>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
