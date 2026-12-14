
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    Building2,
    UserRound,
    ShieldCheck,
    Loader2,
    CheckCircle2,
    Sun,
    Moon,
    Trash2,
    Monitor,
    RefreshCw,
    LogOut,
    Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { authAPI, profileAPI } from "../services/api.js";
import {
    reauthenticateFirebaseUser,
    updateFirebasePassword,
} from "../firebase/firebase.js";
import { auth } from "../firebase/firebase.js";
import { signOut } from "firebase/auth";

const API_ORIGIN = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const inputClass =
    "w-full rounded-xl border border-white/[0.09] bg-[#10111b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10";

const labelClass = "mb-2 block text-sm font-medium text-gray-300";

const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return null;

    if (
        avatarUrl.startsWith("http://") ||
        avatarUrl.startsWith("https://") ||
        avatarUrl.startsWith("data:")
    ) {
        return avatarUrl;
    }

    return `${API_ORIGIN}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
};

const formatDate = (date) => {
    if (!date) return "Not available";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "Not available";

    return parsed.toLocaleString();
};

const getDeviceIcon = (userAgent = "") => {
    return /mobile|android|iphone|ipad/i.test(userAgent)
        ? Smartphone
        : Monitor;
};

const getDeviceDescription = (userAgent = "") => {
    if (!userAgent) return "Unknown browser";

    if (/edg/i.test(userAgent)) return "Microsoft Edge";
    if (/chrome/i.test(userAgent)) return "Google Chrome";
    if (/firefox/i.test(userAgent)) return "Mozilla Firefox";
    if (/safari/i.test(userAgent)) return "Safari";

    return "Other browser";
};

export default function Settings() {
    const [profile, setProfile] = useState(null);
    const [loadingProfile, setLoadingProfile] = useState(true);

    const [changingPassword, setChangingPassword] = useState(false);

    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [emailVerified, setEmailVerified] = useState(false);
    const [setupPending, setSetupPending] = useState(false);
    const [twoFactorOtp, setTwoFactorOtp] = useState("");
    const [setupResendCountdown, setSetupResendCountdown] = useState(0);
    const [reauthPassword, setReauthPassword] = useState("");
    const [changingTwoFactor, setChangingTwoFactor] = useState(false);

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [theme, setTheme] = useState(() =>
        localStorage.getItem("researchhub_theme") === "dark"
            ? "dark"
            : "light"
    );

    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deletePassword, setDeletePassword] = useState("");
    const [deleteConfirmation, setDeleteConfirmation] = useState("");
    const [deletingAccount, setDeletingAccount] = useState(false);

    // Session management state
    const [sessions, setSessions] = useState([]);
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [refreshingSessions, setRefreshingSessions] = useState(false);
    const [revokingSessionId, setRevokingSessionId] = useState(null);
    const [revokingOthers, setRevokingOthers] = useState(false);

    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const loadSessions = async (showLoader = false) => {
        if (showLoader) {
            setRefreshingSessions(true);
        }

        try {
            const response = await authAPI.getSessions();
            setSessions(Array.isArray(response.sessions) ? response.sessions : []);
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to load active sessions."
            );
        } finally {
            setLoadingSessions(false);
            setRefreshingSessions(false);
        }
    };

    useEffect(() => {
        let active = true;

        authAPI.getTwoFactorStatus()
            .then((status) => {
                if (!active) return;

                setTwoFactorEnabled(Boolean(status.enabled));
                setEmailVerified(Boolean(status.emailVerified));
            })
            .catch((error) => {
                if (active) {
                    toast.error(
                        error instanceof Error
                            ? error.message
                            : "Unable to load two-factor settings."
                    );
                }
            });

        const loadAccount = async () => {
            try {
                const data = await profileAPI.get();

                if (active) {
                    setProfile(data);
                }
            } catch {
                try {
                    const user = await authAPI.getCurrentUser();

                    if (!active) return;

                    setProfile({
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        institution: user.institution,
                        academicRole: user.role,
                        location: "",
                        bio: "",
                        education: "",
                        researchInterests: [],
                        expertise: [],
                        avatarUrl: null,
                        publications: [],
                    });
                } catch {
                    if (active) {
                        toast.error("Unable to load account information.");
                    }
                }
            } finally {
                if (active) {
                    setLoadingProfile(false);
                }
            }
        };

        loadAccount();
        loadSessions();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!setupPending || setupResendCountdown <= 0) {
            return undefined;
        }

        const timer = window.setTimeout(
            () => setSetupResendCountdown((value) => Math.max(0, value - 1)),
            1000
        );

        return () => window.clearTimeout(timer);
    }, [setupPending, setupResendCountdown]);

    const changeTheme = (nextTheme) => {
        setTheme(nextTheme);
        localStorage.setItem("researchhub_theme", nextTheme);
        document.documentElement.dataset.theme = nextTheme;

        toast.success(
            `${nextTheme === "dark" ? "Dark" : "Light"} theme enabled.`
        );
    };

    const handleRevokeSession = async (session) => {
        if (session.current) {
            toast.error(
                "Use the Sign out button to end your current session."
            );
            return;
        }

        if (!window.confirm(
            `Sign out ${session.deviceName || "this device"}?`
        )) {
            return;
        }

        setRevokingSessionId(session.id);

        try {
            await authAPI.revokeSession(session.id);

            setSessions((current) =>
                current.filter((item) => item.id !== session.id)
            );

            toast.success("Device session revoked successfully.");
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to revoke this session."
            );
        } finally {
            setRevokingSessionId(null);
        }
    };

    const handleRevokeOtherSessions = async () => {
        const otherSessions = sessions.filter((session) => !session.current);

        if (otherSessions.length === 0) {
            toast.info("There are no other active sessions.");
            return;
        }

        if (!window.confirm(
            `Sign out from ${otherSessions.length} other device(s)?`
        )) {
            return;
        }

        setRevokingOthers(true);

        try {
            const response = await authAPI.revokeOtherSessions();

            setSessions((current) =>
                current.filter((session) => session.current)
            );

            toast.success(
                response.message ||
                `${response.revokedCount || 0} other sessions revoked.`
            );
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to revoke other sessions."
            );
        } finally {
            setRevokingOthers(false);
        }
    };

    const handleDeleteAccount = async (event) => {
        event.preventDefault();

        if (deleteConfirmation !== "DELETE") {
            toast.error("Type DELETE to confirm account deletion.");
            return;
        }

        setDeletingAccount(true);

        try {
            const idToken = await reauthenticateFirebaseUser(deletePassword);

            await authAPI.deleteAccount(idToken, deletePassword);
            await authAPI.logout();

            if (auth) await signOut(auth);

            toast.success("Your account has been deleted.");
            window.location.assign("/login");
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to delete your account."
            );
        } finally {
            setDeletingAccount(false);
        }
    };

    const updatePasswordField = (field, value) => {
        setPasswords((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const handleChangePassword = async (event) => {
        event.preventDefault();

        if (passwords.newPassword.length < 8) {
            toast.error("New password must contain at least 8 characters.");
            return;
        }

        if (passwords.newPassword !== passwords.confirmPassword) {
            toast.error("New password and confirmation do not match.");
            return;
        }

        if (passwords.currentPassword === passwords.newPassword) {
            toast.error(
                "New password must be different from your current password."
            );
            return;
        }

        setChangingPassword(true);

        try {
            await reauthenticateFirebaseUser(passwords.currentPassword);
            await updateFirebasePassword(passwords.newPassword);

            toast.success("Password changed successfully.");

            setPasswords({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });

            setShowCurrent(false);
            setShowNew(false);
            setShowConfirm(false);
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to change password. Please try again."
            );
        } finally {
            setChangingPassword(false);
        }
    };

    const handleBeginTwoFactorSetup = async () => {
        if (!emailVerified) {
            toast.error(
                "Verify your email address before enabling two-factor authentication."
            );
            return;
        }

        setChangingTwoFactor(true);

        try {
            const idToken = await reauthenticateFirebaseUser(reauthPassword);

            await authAPI.beginTwoFactorSetup(idToken);

            setSetupPending(true);
            setSetupResendCountdown(60);
            setTwoFactorOtp("");

            toast.success(
                "A setup code was sent to your verified email address."
            );
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to start two-factor setup."
            );
        } finally {
            setChangingTwoFactor(false);
        }
    };

    const handleConfirmTwoFactorSetup = async (event) => {
        event.preventDefault();

        if (!/^\d{6}$/.test(twoFactorOtp)) {
            toast.error("Enter the complete 6-digit setup code.");
            return;
        }

        setChangingTwoFactor(true);

        try {
            await authAPI.confirmTwoFactorSetup(twoFactorOtp);

            setTwoFactorEnabled(true);
            setSetupPending(false);
            setTwoFactorOtp("");
            setReauthPassword("");

            toast.success("Two-factor authentication is enabled.");
            await loadSessions();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to verify the setup code."
            );
        } finally {
            setChangingTwoFactor(false);
        }
    };

    const handleDisableTwoFactor = async () => {
        if (!window.confirm(
            "Disable email two-factor authentication for this account?"
        )) {
            return;
        }

        setChangingTwoFactor(true);

        try {
            const idToken = await reauthenticateFirebaseUser(reauthPassword);

            await authAPI.disableTwoFactor(idToken);

            setTwoFactorEnabled(false);
            setReauthPassword("");

            toast.success("Two-factor authentication is disabled.");
            await loadSessions();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to disable two-factor authentication."
            );
        } finally {
            setChangingTwoFactor(false);
        }
    };

    const passwordInput = (
        field,
        label,
        visible,
        toggle,
        placeholder
    ) => (
        <div>
            <label className={labelClass}>{label}</label>

            <div className="relative">
                <input
                    type={visible ? "text" : "password"}
                    value={passwords[field]}
                    onChange={(event) =>
                        updatePasswordField(field, event.target.value)
                    }
                    className={`${inputClass} pr-12`}
                    placeholder={placeholder}
                    autoComplete={
                        field === "currentPassword"
                            ? "current-password"
                            : "new-password"
                    }
                    required
                    minLength={
                        field === "currentPassword" ? undefined : 8
                    }
                />

                <button
                    type="button"
                    onClick={toggle}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition hover:bg-white/[0.06] hover:text-white"
                    aria-label={
                        visible
                            ? `Hide ${label.toLowerCase()}`
                            : `Show ${label.toLowerCase()}`
                    }
                >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </div>
        </div>
    );

    const avatarUrl = getAvatarUrl(profile?.avatarUrl);

    return (
        <div className="min-h-full bg-[#151621] px-4 py-6 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mb-8"
                >
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-violet-400">
                        Preferences
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Settings
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        Manage your profile and workspace preferences.
                    </p>
                </motion.div>

                {/* Appearance */}
                <motion.section
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#1b1c29] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                >
                    <div className="flex items-center gap-3">
                        {theme === "dark"
                            ? <Moon size={20} className="text-violet-300" />
                            : <Sun size={20} className="text-amber-300" />}

                        <div>
                            <h2 className="font-semibold">Appearance</h2>
                            <p className="mt-0.5 text-xs text-gray-400">
                                Choose how ResearchHub looks.
                            </p>
                        </div>
                    </div>

                    <div className="flex rounded-xl border border-white/[0.09] p-1">
                        <button
                            type="button"
                            onClick={() => changeTheme("light")}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
                                theme === "light"
                                    ? "bg-violet-600 text-white"
                                    : "text-gray-400"
                            }`}
                        >
                            <Sun size={16} />
                            Light
                        </button>

                        <button
                            type="button"
                            onClick={() => changeTheme("dark")}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
                                theme === "dark"
                                    ? "bg-violet-600 text-white"
                                    : "text-gray-400"
                            }`}
                        >
                            <Moon size={16} />
                            Dark
                        </button>
                    </div>
                </motion.section>

                {/* Account information and password */}
                <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
                    <motion.section
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.05 }}
                        className="h-fit rounded-2xl border border-white/[0.07] bg-[#1b1c29] p-5 sm:p-6"
                    >
                        <div className="mb-6 flex items-center gap-3">
                            <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-300">
                                <UserRound size={20} />
                            </div>

                            <div>
                                <h2 className="font-semibold">
                                    Account information
                                </h2>
                                <p className="mt-0.5 text-xs text-gray-400">
                                    Your registered account details
                                </p>
                            </div>
                        </div>

                        {loadingProfile ? (
                            <div className="flex items-center gap-2 py-8 text-sm text-gray-400">
                                <Loader2 size={17} className="animate-spin" />
                                Loading account details...
                            </div>
                        ) : profile ? (
                            <div className="space-y-5">
                                <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
                                    {avatarUrl ? (
                                        <img
                                            src={avatarUrl}
                                            alt={`${profile.name || "User"} profile`}
                                            className="h-11 w-11 rounded-full border border-white/10 object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-base font-bold">
                                            {profile.name?.trim()?.charAt(0)?.toUpperCase() || "U"}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-white">
                                            {profile.name || "ResearchHub user"}
                                        </p>
                                        <p className="truncate text-xs text-gray-400">
                                            {profile.academicRole || "Member"}
                                        </p>
                                    </div>

                                    <CheckCircle2
                                        size={17}
                                        className="ml-auto shrink-0 text-emerald-400"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Full name</label>
                                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#10111b] px-4 py-3 text-sm text-gray-300">
                                        <UserRound size={16} className="text-gray-500" />
                                        <span>{profile.name || "Not provided"}</span>
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>Email address</label>
                                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#10111b] px-4 py-3 text-sm text-gray-300">
                                        <Mail size={16} className="shrink-0 text-gray-500" />
                                        <span className="break-all">
                                            {profile.email || "Not provided"}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-xs text-gray-500">
                                        Email changes require a separate verification process.
                                    </p>
                                </div>

                                <div>
                                    <label className={labelClass}>Institution</label>
                                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#10111b] px-4 py-3 text-sm text-gray-300">
                                        <Building2 size={16} className="text-gray-500" />
                                        <span>{profile.institution || "Not provided"}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4 text-sm text-gray-400">
                                Account information is currently unavailable.
                            </p>
                        )}
                    </motion.section>

                    <motion.section
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.1 }}
                        className="rounded-2xl border border-white/[0.07] bg-[#1b1c29] p-5 sm:p-6"
                    >
                        <div className="mb-6 flex items-center gap-3">
                            <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-300">
                                <LockKeyhole size={20} />
                            </div>

                            <div>
                                <h2 className="font-semibold">Change password</h2>
                                <p className="mt-0.5 text-xs text-gray-400">
                                    Keep your ResearchHub account secure
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleChangePassword} className="space-y-5">
                            {passwordInput(
                                "currentPassword",
                                "Current password",
                                showCurrent,
                                () => setShowCurrent((value) => !value),
                                "Enter your current password"
                            )}

                            {passwordInput(
                                "newPassword",
                                "New password",
                                showNew,
                                () => setShowNew((value) => !value),
                                "Enter a new password (minimum 8 characters)"
                            )}

                            {passwordInput(
                                "confirmPassword",
                                "Confirm new password",
                                showConfirm,
                                () => setShowConfirm((value) => !value),
                                "Re-enter your new password"
                            )}

                            <div className="rounded-xl border border-violet-400/10 bg-violet-500/[0.06] p-3.5">
                                <div className="flex gap-2.5">
                                    <ShieldCheck
                                        size={17}
                                        className="mt-0.5 shrink-0 text-violet-300"
                                    />

                                    <div>
                                        <p className="text-xs font-medium text-violet-200">
                                            Password requirements
                                        </p>
                                        <p className="mt-1 text-xs leading-relaxed text-gray-400">
                                            Use at least 8 characters. Choose a password you do not use for other accounts.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={changingPassword}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                                {changingPassword ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Updating password...
                                    </>
                                ) : (
                                    <>
                                        <LockKeyhole size={16} />
                                        Update password
                                    </>
                                )}
                            </button>
                        </form>
                    </motion.section>
                </div>

                {/* Sessions and devices */}
                <motion.section
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 rounded-2xl border border-white/[0.07] bg-[#1b1c29] p-5 sm:p-6"
                >
                    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-300">
                                <Monitor size={20} />
                            </div>

                            <div>
                                <h2 className="font-semibold">Sessions & Devices</h2>
                                <p className="mt-0.5 text-xs text-gray-400">
                                    Manage devices currently signed in to your account.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => loadSessions(true)}
                                disabled={refreshingSessions || loadingSessions}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/[0.05] disabled:opacity-50"
                            >
                                <RefreshCw
                                    size={15}
                                    className={refreshingSessions ? "animate-spin" : ""}
                                />
                                Refresh
                            </button>

                            <button
                                type="button"
                                onClick={handleRevokeOtherSessions}
                                disabled={
                                    revokingOthers ||
                                    sessions.filter((session) => !session.current).length === 0
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/20 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {revokingOthers ? (
                                    <Loader2 size={15} className="animate-spin" />
                                ) : (
                                    <LogOut size={15} />
                                )}
                                Sign out other devices
                            </button>
                        </div>
                    </div>

                    {loadingSessions ? (
                        <div className="flex items-center gap-2 py-8 text-sm text-gray-400">
                            <Loader2 size={17} className="animate-spin" />
                            Loading active sessions...
                        </div>
                    ) : sessions.length === 0 ? (
                        <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-6 text-center">
                            <Monitor size={28} className="mx-auto mb-3 text-gray-500" />
                            <p className="text-sm font-medium text-gray-300">
                                No active sessions found
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                Refresh the list to check your signed-in devices.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {sessions.map((session) => {
                                const DeviceIcon = getDeviceIcon(session.userAgent);

                                return (
                                    <div
                                        key={session.id}
                                        className="flex flex-col gap-4 rounded-xl border border-white/[0.07] bg-[#10111b] p-4 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div className="rounded-xl bg-white/[0.06] p-3 text-gray-300">
                                                <DeviceIcon size={21} />
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="break-words text-sm font-medium text-white">
                                                        {session.deviceName || "Unknown device"}
                                                    </p>

                                                    {session.current && (
                                                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                                                            Current device
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="mt-1 text-xs text-gray-400">
                                                    {getDeviceDescription(session.userAgent)}
                                                </p>

                                                <div className="mt-2 space-y-1 text-xs text-gray-500">
                                                    <p>
                                                        IP address: {session.ipAddress || "Unavailable"}
                                                    </p>
                                                    <p>
                                                        Last active: {formatDate(session.lastUsedAt)}
                                                    </p>
                                                    <p>
                                                        Signed in: {formatDate(session.createdAt)}
                                                    </p>
                                                    <p>
                                                        Expires: {formatDate(session.expiresAt)}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {!session.current && (
                                            <button
                                                type="button"
                                                onClick={() => handleRevokeSession(session)}
                                                disabled={revokingSessionId === session.id}
                                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-400/20 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10 disabled:opacity-50"
                                            >
                                                {revokingSessionId === session.id ? (
                                                    <Loader2 size={14} className="animate-spin" />
                                                ) : (
                                                    <LogOut size={14} />
                                                )}
                                                Sign out
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </motion.section>

                {/* Two-factor authentication */}
                <motion.section
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 rounded-2xl border border-white/[0.07] bg-[#1b1c29] p-5 sm:p-6"
                >
                    <div className="mb-5 flex items-center gap-3">
                        <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-300">
                            <ShieldCheck size={20} />
                        </div>

                        <div>
                            <h2 className="font-semibold">Two-factor authentication</h2>
                            <p className="mt-0.5 text-xs text-gray-400">
                                Add an email verification code to each sign-in.
                            </p>
                        </div>

                        <span
                            className={`ml-auto rounded-full px-3 py-1 text-xs font-medium ${
                                twoFactorEnabled
                                    ? "bg-emerald-500/10 text-emerald-300"
                                    : "bg-white/[0.06] text-gray-400"
                            }`}
                        >
                            {twoFactorEnabled ? "Enabled" : "Disabled"}
                        </span>
                    </div>

                    {!emailVerified && (
                        <p className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-200">
                            Verify your email before enabling two-factor authentication.
                        </p>
                    )}

                    <div className="mb-4 max-w-md">
                        <label className={labelClass}>
                            Confirm your current password
                        </label>

                        <input
                            type="password"
                            value={reauthPassword}
                            onChange={(event) =>
                                setReauthPassword(event.target.value)
                            }
                            autoComplete="current-password"
                            className={inputClass}
                            placeholder="Enter your current password"
                        />

                        <p className="mt-2 text-xs leading-relaxed text-gray-500">
                            Google/GitHub users will be asked to re-authenticate with their provider.
                        </p>
                    </div>

                    {setupPending ? (
                        <form
                            onSubmit={handleConfirmTwoFactorSetup}
                            className="flex max-w-xl flex-col gap-3 sm:flex-row"
                        >
                            <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                value={twoFactorOtp}
                                onChange={(event) =>
                                    setTwoFactorOtp(
                                        event.target.value.replace(/\D/g, "").slice(0, 6)
                                    )
                                }
                                className={`${inputClass} sm:max-w-xs`}
                                placeholder="6-digit email code"
                                aria-label="Two-factor setup code"
                            />

                            <button
                                type="submit"
                                disabled={changingTwoFactor || twoFactorOtp.length !== 6}
                                className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                            >
                                {changingTwoFactor ? "Verifying..." : "Confirm and enable"}
                            </button>

                            <button
                                type="button"
                                onClick={handleBeginTwoFactorSetup}
                                disabled={changingTwoFactor || setupResendCountdown > 0}
                                className="rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 disabled:opacity-50"
                            >
                                {setupResendCountdown > 0
                                    ? `Resend in ${setupResendCountdown}s`
                                    : "Resend code"}
                            </button>

                            <button
                                type="button"
                                onClick={() => setSetupPending(false)}
                                className="rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300"
                            >
                                Cancel
                            </button>
                        </form>
                    ) : twoFactorEnabled ? (
                        <button
                            type="button"
                            onClick={handleDisableTwoFactor}
                            disabled={changingTwoFactor}
                            className="rounded-xl border border-rose-400/20 px-5 py-3 text-sm font-semibold text-rose-300 disabled:opacity-50"
                        >
                            {changingTwoFactor
                                ? "Updating..."
                                : "Disable two-factor authentication"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleBeginTwoFactorSetup}
                            disabled={changingTwoFactor || !emailVerified}
                            className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            {changingTwoFactor
                                ? "Sending code..."
                                : "Set up two-factor authentication"}
                        </button>
                    )}
                </motion.section>

                {/* Delete account */}
                <motion.section
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="account-delete-section mt-6 rounded-2xl border border-rose-300 bg-[#1b1c29] p-5 sm:p-6"
                >
                    <div className="flex items-start gap-3">
                        <div className="account-delete-icon rounded-xl bg-rose-100 p-2.5 text-rose-800">
                            <Trash2 size={20} />
                        </div>

                        <div>
                            <h2 className="account-delete-title font-semibold text-rose-800">
                                Delete account
                            </h2>

                            <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-400">
                                Permanently delete your account and user-owned data.
                                Shared projects will not be deleted; transfer or remove
                                ownership before continuing.
                            </p>

                            <button
                                type="button"
                                onClick={() => setShowDeleteDialog(true)}
                                className="account-delete-button mt-4 rounded-xl border border-rose-700 bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-rose-800 hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                            >
                                Delete my account
                            </button>
                        </div>
                    </div>
                </motion.section>

                {showDeleteDialog && (
                    <div
                        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-account-title"
                    >
                        <form
                            onSubmit={handleDeleteAccount}
                            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1b1c29] p-5 text-white shadow-2xl sm:p-6"
                        >
                            <h2
                                id="delete-account-title"
                                className="account-delete-title text-lg font-semibold text-rose-800"
                            >
                                Delete your account?
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-gray-400">
                                This action cannot be undone. Your profile and user-owned data will be removed.
                            </p>

                            <label className="mt-5 block text-sm font-medium text-gray-300">
                                Type DELETE to confirm
                            </label>

                            <input
                                type="text"
                                value={deleteConfirmation}
                                onChange={(event) =>
                                    setDeleteConfirmation(event.target.value)
                                }
                                className={`${inputClass} mt-2`}
                                placeholder="DELETE"
                            />

                            <label className="mt-4 block text-sm font-medium text-gray-300">
                                Current password
                            </label>

                            <input
                                type="password"
                                value={deletePassword}
                                onChange={(event) =>
                                    setDeletePassword(event.target.value)
                                }
                                className={`${inputClass} mt-2`}
                                placeholder="Required for password sign-in; blank for Google/GitHub"
                                autoComplete="current-password"
                            />

                            <div className="mt-5 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDeleteDialog(false);
                                        setDeleteConfirmation("");
                                        setDeletePassword("");
                                    }}
                                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        deletingAccount ||
                                        deleteConfirmation !== "DELETE"
                                    }
                                    className="account-delete-button rounded-lg border border-rose-700 bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-rose-800 hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:opacity-50"
                                >
                                    {deletingAccount
                                        ? "Deleting..."
                                        : "Delete account"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                <p className="mt-6 text-center text-xs text-gray-500">
                    Your account security matters. Never share your password with anyone.
                </p>
            </div>
        </div>
    );
}
