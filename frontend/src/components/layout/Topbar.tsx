import { useEffect, useState } from "react";
import {
  Search,
  Bell,
  Command,
  ChevronRight,
  Menu,
  X,
  CheckCheck,
  Clock,
  Sparkles,
  FileText,
  MessageSquare,
  Users,
  FolderKanban,
  CircleCheck,
  Check,
  XCircle,
  Loader2,
  UserRound,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";

import {
  notificationAPI,
  teamAPI,
  type NotificationData,
} from "../../services/api";

interface TopbarProps {
  activePage: string;
  profile: {
    name: string;
    academicRole: string;
    role: string;
    avatarUrl: string | null;
  };
  onMenuClick?: () => void;
  onNavigate?: (page: string) => void;
}

interface PopulatedReference {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  status?: string;
  role?: string;
  expiresAt?: string;
}

interface AppNotification extends Omit<NotificationData, "description"> {
  _id?: string;
  isRead?: boolean;
  read?: boolean;
  description?: string;
  message?: string;
  invitation?: string | PopulatedReference | null;
  project?: string | PopulatedReference | null;
  sender?: string | PopulatedReference | null;
  type: string;
}

function getNotificationIcon(type: string) {
  switch (type?.toLowerCase()) {
    case "task":
    case "task_assigned":
    case "task_status":
      return <Clock size={17} />;
    case "message":
      return <MessageSquare size={17} />;
    case "team":
    case "team_added":
    case "team_invitation":
      return <Users size={17} />;
    case "project":
    case "project_added":
      return <FolderKanban size={17} />;
    case "document":
    case "document_shared":
      return <FileText size={17} />;
    case "success":
      return <CircleCheck size={17} />;
    default:
      return <Sparkles size={17} />;
  }
}

function getTimeAgo(date: string) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (Number.isNaN(seconds)) return "";
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return new Date(date).toLocaleDateString();
}

const API_ORIGIN = "http://localhost:5000";

function getAvatarUrl(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  if (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://")) {
    return avatarUrl;
  }
  return `${API_ORIGIN}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RA";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function normalizeNotifications(response: any): AppNotification[] {
  const raw = Array.isArray(response)
    ? response
    : Array.isArray(response?.notifications)
      ? response.notifications
      : Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.notifications)
          ? response.data.notifications
          : Array.isArray(response?.results)
            ? response.results
            : [];

  return raw.map((item: any) => ({
    ...item,
    id: String(item?._id ?? item?.id ?? ""),
    read: Boolean(item?.isRead ?? item?.read ?? false),
    description: item?.message ?? item?.description ?? "",
  }));
}

function getReferenceId(value: string | PopulatedReference | null | undefined) {
  if (!value) return "";
  return typeof value === "string" ? value : String(value._id ?? value.id ?? "");
}

function getProjectTitle(notification: AppNotification) {
  if (notification.project && typeof notification.project !== "string") {
    return notification.project.title || "the project";
  }
  return "the project";
}

export default function Topbar({
  activePage,
  onMenuClick,
  onNavigate,
  profile,
}: TopbarProps) {
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState(false);
  const [processingInvitation, setProcessingInvitation] = useState<string | null>(null);

  const profileName = profile.name || "Researcher";
  const profileRole = profile.role || "Researcher";
  const profileAvatar = getAvatarUrl(profile.avatarUrl);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  const fetchNotifications = async () => {
    try {
      setLoadingNotifications(true);
      const response = await notificationAPI.getAll();
      setNotifications(normalizeNotifications(response));
      setNotificationError(false);
    } catch (error) {
      console.error("Failed to load notifications:", error);
      setNotifications([]);
      setNotificationError(true);
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const markNotificationRead = async (notification: AppNotification) => {
    if (notification.read) return;
    const notificationId = notification.id || notification._id || "";
    if (!notificationId) return;

    try {
      await notificationAPI.markAsRead(notificationId);
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId ? { ...item, read: true, isRead: true } : item
        )
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleNotificationClick = async (notification: AppNotification) => {
    await markNotificationRead(notification);

    const notificationType = notification.type?.toLowerCase();

    if (notificationType === "team_invitation") {
      // Opening the notification takes the user to Teams. Acceptance is explicit
      // through the Accept button below.
      onNavigate?.("Teams");
      setShowNotifications(false);
      return;
    }

    if (notificationType === "message") {
      onNavigate?.("Messages");
      setShowNotifications(false);
    }
  };

  const handleInvitationAction = async (
    event: React.MouseEvent,
    notification: AppNotification,
    action: "accept" | "reject"
  ) => {
    event.stopPropagation();

    const invitationId = getReferenceId(notification.invitation);
    if (!invitationId) {
      toast.error("Invitation details are missing. Please refresh notifications.");
      return;
    }

    try {
      setProcessingInvitation(notification.id);
      if (action === "accept") {
        await teamAPI.acceptInvitation(invitationId);
        toast.success(`You joined ${getProjectTitle(notification)}!`);
      } else {
        await teamAPI.rejectInvitation(invitationId);
        toast.success("Invitation rejected.");
      }

      await markNotificationRead(notification);
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, read: true, isRead: true, invitation: item.invitation }
            : item
        )
      );

      if (action === "accept") {
        onNavigate?.("Teams");
      }
      await fetchNotifications();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to process invitation.";
      toast.error(message);
    } finally {
      setProcessingInvitation(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications((previous) =>
        previous.map((item) => ({ ...item, read: true, isRead: true }))
      );
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      toast.error("Unable to mark notifications as read.");
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0c0d15]/95 px-3 backdrop-blur-xl sm:h-[76px] sm:gap-3 sm:px-5 md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button onClick={onMenuClick} className="lg:hidden text-gray-400 hover:text-white p-2">
          <Menu size={21} />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs">
          <span className="text-gray-500">Workspace</span>
          <ChevronRight size={13} className="text-gray-600" />
          <span className="text-gray-200 font-medium">{activePage}</span>
        </div>
        <span className="max-w-[112px] truncate text-xs font-semibold text-white sm:hidden">{activePage}</span>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3 md:gap-5">
        <div className="relative">
          <div className="hidden md:flex items-center gap-2 w-[260px] bg-[#171824] border border-white/[0.07] rounded-xl px-3 py-2.5 focus-within:border-violet-500/50 transition">
            <Search size={16} className="text-gray-500 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search anything..."
              className="bg-transparent outline-none border-none text-xs text-white placeholder:text-gray-600 w-full"
            />
            <div className="flex items-center gap-1 text-gray-500 shrink-0">
              <Command size={12} />
              <span className="text-[10px]">K</span>
            </div>
          </div>
          <button onClick={() => setShowSearch(!showSearch)} className="rounded-lg p-2 text-gray-400 hover:bg-white/[0.05] hover:text-white md:hidden">
            <Search size={19} />
          </button>
          {showSearch && (
            <div className="absolute right-0 top-12 w-[min(290px,85vw)] bg-[#191a28] border border-white/10 rounded-xl p-3 shadow-2xl md:hidden">
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects, tasks..."
                className="w-full bg-[#10111b] rounded-lg p-3 text-xs outline-none border border-white/10 focus:border-violet-500"
              />
              <button onClick={() => setShowSearch(false)} className="text-[10px] text-gray-500 mt-3">
                Close search
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => onNavigate?.("AI Assistant")}
          className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 hover:bg-violet-500/20 transition text-xs font-medium"
        >
          <Sparkles size={15} />
          <span className="hidden xl:inline">Ask AI</span>
        </button>

        <div className="relative">
          <button
            onClick={() => {
              const nextState = !showNotifications;
              setShowNotifications(nextState);
              if (nextState) fetchNotifications();
            }}
            className={`relative p-2.5 rounded-xl transition ${
              showNotifications
                ? "bg-violet-500/15 text-violet-300"
                : "text-gray-400 hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center border-2 border-[#0c0d15]">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-14 w-[min(390px,90vw)] bg-[#171824] border border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-white/[0.06]">
                <div>
                  <h3 className="text-sm font-semibold text-white">Notifications</h3>
                  <p className="text-[10px] text-gray-500 mt-1">
                    {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
                  </p>
                </div>
                <button onClick={() => setShowNotifications(false)} className="text-gray-500 hover:text-white">
                  <X size={17} />
                </button>
              </div>

              <div className="max-h-[420px] overflow-y-auto divide-y divide-white/[0.05]">
                {loadingNotifications && notifications.length === 0 && (
                  <p className="p-6 text-center text-xs text-gray-500">Loading notifications...</p>
                )}

                {notificationError && notifications.length === 0 && (
                  <div className="p-6 text-center">
                    <p className="text-xs text-red-400">Unable to load notifications.</p>
                    <button onClick={fetchNotifications} className="text-xs text-violet-300 mt-2 hover:text-violet-200">
                      Try again
                    </button>
                  </div>
                )}

                {!loadingNotifications && !notificationError && notifications.length === 0 && (
                  <div className="p-8 text-center">
                    <Bell size={24} className="mx-auto text-gray-600 mb-3" />
                    <p className="text-xs text-gray-400">No notifications yet</p>
                    <p className="text-[10px] text-gray-600 mt-1">Updates will appear here.</p>
                  </div>
                )}

                {notifications.map((notification) => {
                  const isInvitation = notification.type?.toLowerCase() === "team_invitation";
                  const invitationId = getReferenceId(notification.invitation);
                  const invitationStatus =
                    notification.invitation && typeof notification.invitation !== "string"
                      ? notification.invitation.status
                      : undefined;
                  const canRespond = isInvitation && Boolean(invitationId) && (!invitationStatus || invitationStatus === "pending");
                  const busy = processingInvitation === notification.id;

                  return (
                    <div
                      key={notification.id}
                      className={`p-4 transition hover:bg-white/[0.04] ${
                        notification.read ? "" : "bg-violet-500/[0.04]"
                      }`}
                    >
                      <button
                        onClick={() => handleNotificationClick(notification)}
                        className="w-full text-left flex gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-300 shrink-0">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-gray-200">{notification.title}</p>
                            {!notification.read && <span className="w-2 h-2 rounded-full bg-violet-400 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-gray-500 mt-1">
                            {notification.description || notification.message}
                          </p>
                          <p className="text-[10px] text-gray-600 mt-2">{getTimeAgo(notification.createdAt)}</p>
                        </div>
                      </button>

                      {canRespond && (
                        <div className="ml-12 mt-3 flex gap-2">
                          <button
                            disabled={busy}
                            onClick={(event) => handleInvitationAction(event, notification, "accept")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3 py-2 text-[11px] font-medium text-white"
                          >
                            {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                            Accept
                          </button>
                          <button
                            disabled={busy}
                            onClick={(event) => handleInvitationAction(event, notification, "reject")}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-50 px-3 py-2 text-[11px] font-medium text-gray-300"
                          >
                            <XCircle size={13} />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="w-full flex items-center justify-center gap-2 p-3 text-xs text-violet-300 hover:bg-white/[0.03] transition border-t border-white/[0.06]"
                >
                  <CheckCheck size={14} />
                  Mark all as read
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.("My Profile")}
          title="Open profile"
          aria-label={`Open ${profileName}'s profile`}
          className="group flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] p-1.5 shadow-lg sm:gap-3 sm:rounded-2xl sm:py-2 sm:pl-2 sm:pr-3 shadow-black/10 transition-all duration-200 hover:border-violet-400/40 hover:bg-violet-500/[0.09] hover:shadow-violet-950/30 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
        >
          <div className="rounded-full bg-gradient-to-br from-violet-400 via-fuchsia-500 to-indigo-500 p-[2px] shadow-md shadow-violet-950/40 transition-transform duration-200 group-hover:scale-105">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full sm:h-10 sm:w-10 border-2 border-[#11121c] bg-gradient-to-br from-violet-500 to-indigo-700 text-sm font-bold tracking-wide text-white">
              {profileAvatar ? (
                <img
                  src={profileAvatar}
                  alt={`${profileName} profile`}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                getInitials(profileName)
              )}
            </div>
          </div>
          <div className="hidden min-w-0 text-left sm:block">
            <p className="max-w-[150px] truncate text-[13px] font-semibold leading-5 text-gray-100 transition-colors group-hover:text-white">
              {profileName}
            </p>
            <span className="mt-0.5 inline-flex items-center rounded-full border border-violet-400/20 bg-violet-400/10 px-2 py-0.5 text-[10px] font-medium tracking-wide text-violet-200">
              {profileRole}
            </span>
          </div>
          <ChevronDown size={15} className="hidden text-gray-500 transition group-hover:translate-y-0.5 group-hover:text-violet-300 sm:block" />
          <UserRound size={18} className="text-gray-400 sm:hidden" />
        </button>
      </div>
    </header>
  );
}
