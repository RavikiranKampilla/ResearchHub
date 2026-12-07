import { useEffect, useRef, useState } from "react";
import { Search, Bell, Command, ChevronRight, Menu, X, CheckCheck, Clock, Sparkles, FileText, MessageSquare, Users, FolderKanban, CircleCheck, Check, XCircle, Loader2, UserRound, ChevronDown, Settings, LogOut } from "lucide-react";
import { toast } from "sonner";
import { notificationAPI, teamAPI, } from "../../services/api.js";
function getNotificationIcon(type) {
    switch (type?.toLowerCase()) {
        case "task":
        case "task_assigned":
        case "task_status":
            return <Clock size={17}/>;
        case "message":
            return <MessageSquare size={17}/>;
        case "team":
        case "team_added":
        case "team_invitation":
            return <Users size={17}/>;
        case "project":
        case "project_added":
            return <FolderKanban size={17}/>;
        case "document":
        case "document_shared":
            return <FileText size={17}/>;
        case "success":
            return <CircleCheck size={17}/>;
        default:
            return <Sparkles size={17}/>;
    }
}
function getTimeAgo(date) {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (Number.isNaN(seconds))
        return "";
    if (seconds < 60)
        return "Just now";
    if (seconds < 3600)
        return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400)
        return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800)
        return `${Math.floor(seconds / 86400)} days ago`;
    return new Date(date).toLocaleDateString();
}
function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0)
        return "RA";
    return parts
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
}
function normalizeNotifications(response) {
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
    return raw.map((item) => ({
        ...item,
        id: String(item?._id ?? item?.id ?? ""),
        read: Boolean(item?.isRead ?? item?.read ?? false),
        description: item?.message ?? item?.description ?? "",
    }));
}
async function requestNotifications() {
    return normalizeNotifications(await notificationAPI.getAll());
}
function getReferenceId(value) {
    if (!value)
        return "";
    return typeof value === "string" ? value : String(value._id ?? value.id ?? "");
}
function getProjectTitle(notification) {
    if (notification.project && typeof notification.project !== "string") {
        return notification.project.title || "the project";
    }
    return "the project";
}
export default function Topbar({ activePage, onMenuClick, onNavigate, onSearchResearch, onLogout, profile, }) {
    const [search, setSearch] = useState("");
    const [showNotifications, setShowNotifications] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [showAccountMenu, setShowAccountMenu] = useState(false);
    const [logoutLoading, setLogoutLoading] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [notificationError, setNotificationError] = useState(false);
    const [processingInvitation, setProcessingInvitation] = useState(null);
    const accountMenuRef = useRef(null);
    const profileName = profile.name || "Researcher";
    const profileRole = profile.role || "Researcher";
    const unreadCount = notifications.filter((notification) => !notification.read).length;
    const submitResearchSearch = (event) => {
        event.preventDefault();
        const query = search.trim();
        if (!query || !onSearchResearch) return;
        onSearchResearch(query);
        setShowSearch(false);
    };
    const fetchNotifications = async () => {
        try {
            setLoadingNotifications(true);
            setNotifications(await requestNotifications());
            setNotificationError(false);
        }
        catch (error) {
            console.error("Failed to load notifications:", error);
            setNotifications([]);
            setNotificationError(true);
        }
        finally {
            setLoadingNotifications(false);
        }
    };
    useEffect(() => {
        let active = true;
        const refreshNotifications = async () => {
            try {
                const nextNotifications = await requestNotifications();
                if (active) {
                    setNotifications(nextNotifications);
                    setNotificationError(false);
                }
            }
            catch (error) {
                if (active) {
                    console.error("Failed to load notifications:", error);
                    setNotificationError(true);
                }
            }
        };
        void refreshNotifications();
        const interval = setInterval(refreshNotifications, 30000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);
    useEffect(() => {
        if (!showAccountMenu)
            return undefined;
        const closeOnOutsideClick = (event) => {
            if (!accountMenuRef.current?.contains(event.target)) {
                setShowAccountMenu(false);
            }
        };
        const closeOnEscape = (event) => {
            if (event.key === "Escape") {
                setShowAccountMenu(false);
            }
        };
        document.addEventListener("pointerdown", closeOnOutsideClick);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsideClick);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [showAccountMenu]);
    const navigateFromAccountMenu = (page) => {
        setShowAccountMenu(false);
        onNavigate?.(page);
    };
    const handleLogout = async () => {
        if (!onLogout) {
            toast.error("Sign out is unavailable. Please refresh and try again.");
            return;
        }
        try {
            setLogoutLoading(true);
            await onLogout();
            setShowAccountMenu(false);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unable to sign out.";
            toast.error(message);
        }
        finally {
            setLogoutLoading(false);
        }
    };
    const markNotificationRead = async (notification) => {
        if (notification.read)
            return;
        const notificationId = notification.id || notification._id || "";
        if (!notificationId)
            return;
        try {
            await notificationAPI.markAsRead(notificationId);
            setNotifications((previous) => previous.map((item) => item.id === notificationId ? { ...item, read: true, isRead: true } : item));
        }
        catch (error) {
            console.error("Failed to mark notification as read:", error);
        }
    };
    const handleNotificationClick = async (notification) => {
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
    const handleInvitationAction = async (event, notification, action) => {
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
            }
            else {
                await teamAPI.rejectInvitation(invitationId);
                toast.success("Invitation rejected.");
            }
            await markNotificationRead(notification);
            setNotifications((previous) => previous.map((item) => item.id === notification.id
                ? { ...item, read: true, isRead: true, invitation: item.invitation }
                : item));
            if (action === "accept") {
                onNavigate?.("Teams");
            }
            await fetchNotifications();
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unable to process invitation.";
            toast.error(message);
        }
        finally {
            setProcessingInvitation(null);
        }
    };
    const handleMarkAllAsRead = async () => {
        try {
            await notificationAPI.markAllAsRead();
            setNotifications((previous) => previous.map((item) => ({ ...item, read: true, isRead: true })));
        }
        catch (error) {
            console.error("Failed to mark all notifications as read:", error);
            toast.error("Unable to mark notifications as read.");
        }
    };
    return (<header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:h-[76px] sm:gap-3 sm:px-5 md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button type="button" onClick={onMenuClick} aria-label="Open navigation" className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:hidden">
          <Menu size={21}/>
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs">
          <span className="text-slate-400">Workspace</span>
          <ChevronRight size={13} className="text-slate-300"/>
          <span className="font-semibold text-slate-800">{activePage}</span>
        </div>
        <span className="max-w-[112px] truncate text-xs font-semibold text-slate-800 sm:hidden">{activePage}</span>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3 md:gap-5">
        <div className="relative">
          <div className="hidden w-[260px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 transition focus-within:border-indigo-300 md:flex">
            <button type="button" onClick={submitResearchSearch} aria-label="Search research" className="shrink-0 text-slate-400">
              <Search size={16}/>
            </button>
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => {
              if (e.key === "Enter") submitResearchSearch(e);
            }} placeholder="Search research..." className="w-full border-none bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"/>
            <div className="flex shrink-0 items-center gap-1 text-slate-400">
              <Command size={12}/>
              <span className="text-[10px]">K</span>
            </div>
          </div>
          <button type="button" onClick={() => setShowSearch(!showSearch)} aria-label="Open search" className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 md:hidden">
            <Search size={19}/>
          </button>
          {showSearch && (<div className="absolute right-0 top-12 w-[min(290px,85vw)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl md:hidden">
              <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => {
                if (e.key === "Enter") submitResearchSearch(e);
              }} placeholder="Search research..." className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 outline-none focus:border-indigo-300"/>
              <button type="button" onClick={() => setShowSearch(false)} className="mt-3 text-[10px] text-slate-500">
                Close search
              </button>
            </div>)}
        </div>

        <div className="relative">
          <button type="button" aria-label="Notifications" onClick={() => {
            const nextState = !showNotifications;
            setShowNotifications(nextState);
            if (nextState)
                fetchNotifications();
        }} className={`relative p-2.5 rounded-xl transition ${showNotifications
            ? "bg-indigo-50 text-[#6478e8]"
            : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>
            <Bell size={19}/>
            {unreadCount > 0 && (<span className="absolute -top-1 -right-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[9px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>)}
          </button>

          {showNotifications && (<div className="absolute right-0 top-14 w-[min(390px,90vw)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                  <p className="mt-1 text-[10px] text-slate-500">
                    {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
                  </p>
                </div>
                <button type="button" onClick={() => setShowNotifications(false)} aria-label="Close notifications" className="text-slate-400 hover:text-slate-700">
                  <X size={17}/>
                </button>
              </div>

              <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
                {loadingNotifications && notifications.length === 0 && (<p className="p-6 text-center text-xs text-slate-500">Loading notifications...</p>)}

                {notificationError && notifications.length === 0 && (<div className="p-6 text-center">
                    <p className="text-xs text-rose-600">Unable to load notifications.</p>
                    <button type="button" onClick={fetchNotifications} className="mt-2 text-xs text-[#6478e8] hover:text-[#4f63ce]">
                      Try again
                    </button>
                  </div>)}

                {!loadingNotifications && !notificationError && notifications.length === 0 && (<div className="p-8 text-center">
                    <Bell size={24} className="mx-auto mb-3 text-slate-300"/>
                    <p className="text-xs text-slate-600">No notifications yet</p>
                    <p className="mt-1 text-[10px] text-slate-400">Updates will appear here.</p>
                  </div>)}

                {notifications.map((notification) => {
                const isInvitation = notification.type?.toLowerCase() === "team_invitation";
                const invitationId = getReferenceId(notification.invitation);
                const invitationStatus = notification.invitation && typeof notification.invitation !== "string"
                    ? notification.invitation.status
                    : undefined;
                const canRespond = isInvitation && Boolean(invitationId) && (!invitationStatus || invitationStatus === "pending");
                const busy = processingInvitation === notification.id;
                return (<div key={notification.id} className={`p-4 transition hover:bg-slate-50 ${notification.read ? "" : "bg-indigo-50/50"}`}>
                      <button type="button" onClick={() => handleNotificationClick(notification)} className="flex w-full gap-3 text-left">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#6478e8]">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-800">{notification.title}</p>
                            {!notification.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#6478e8]"/>}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {notification.description || notification.message}
                          </p>
                          <p className="mt-2 text-[10px] text-slate-400">{getTimeAgo(notification.createdAt)}</p>
                        </div>
                      </button>

                      {canRespond && (<div className="ml-12 mt-3 flex gap-2">
                          <button type="button" disabled={busy} onClick={(event) => handleInvitationAction(event, notification, "accept")} className="inline-flex items-center gap-1.5 rounded-lg bg-[#6478e8] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#5368d2] disabled:opacity-50">
                            {busy ? <Loader2 size={13} className="animate-spin"/> : <Check size={13}/>}
                            Accept
                          </button>
                          <button type="button" disabled={busy} onClick={(event) => handleInvitationAction(event, notification, "reject")} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                            <XCircle size={13}/>
                            Reject
                          </button>
                        </div>)}
                    </div>);
            })}
              </div>

              {unreadCount > 0 && (<button type="button" onClick={handleMarkAllAsRead} className="flex w-full items-center justify-center gap-2 border-t border-slate-100 p-3 text-xs text-[#6478e8] transition hover:bg-slate-50">
                  <CheckCheck size={14}/>
                  Mark all as read
                </button>)}
            </div>)}
        </div>

        <div className="relative" ref={accountMenuRef}>
          <button type="button" onClick={() => setShowAccountMenu((open) => !open)} title="Account menu" aria-label={`Open ${profileName}'s account menu`} aria-haspopup="menu" aria-expanded={showAccountMenu} className="group flex items-center gap-2 rounded-xl border border-transparent bg-white p-1.5 transition hover:border-slate-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:gap-3 sm:rounded-2xl sm:py-2 sm:pl-2 sm:pr-3">
            <div className="rounded-full bg-[#6578e8] p-[2px] transition-transform duration-200 group-hover:scale-105">
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#6578e8] text-sm font-bold tracking-wide text-white sm:h-10 sm:w-10">
                {getInitials(profileName)}
              </div>
            </div>
            <div className="hidden min-w-0 text-left sm:block">
              <p className="max-w-[150px] truncate text-[13px] font-semibold leading-5 text-slate-800">
                {profileName}
              </p>
              <span className="mt-0.5 inline-flex items-center text-[10px] font-medium text-slate-500">
                {profileRole}
              </span>
            </div>
            <ChevronDown size={15} className="hidden text-slate-400 transition group-hover:translate-y-0.5 sm:block"/>
            <UserRound size={18} className="text-slate-500 sm:hidden"/>
          </button>
          {showAccountMenu && (
            <div role="menu" aria-label="Account options" className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-800">{profileName}</p>
                <p className="mt-0.5 text-xs text-slate-500">{profileRole}</p>
              </div>
              <button type="button" role="menuitem" onClick={() => navigateFromAccountMenu("My Profile")} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                <UserRound size={16} className="text-slate-500"/>
                My profile
              </button>
              <button type="button" role="menuitem" onClick={() => navigateFromAccountMenu("Settings")} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                <Settings size={16} className="text-slate-500"/>
                Settings
              </button>
              <div className="my-1 border-t border-slate-100"/>
              <button type="button" role="menuitem" onClick={handleLogout} disabled={logoutLoading} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60">
                <LogOut size={16}/>
                {logoutLoading ? "Signing out..." : "Sign out"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>);
}
