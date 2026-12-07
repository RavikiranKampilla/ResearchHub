
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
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
} from "lucide-react";
import { toast } from "sonner";
import { authAPI, profileAPI } from "../services/api";
import type { ProfileData } from "../services/api";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

const inputClass =
  "w-full rounded-xl border border-white/[0.09] bg-[#10111b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10";

const labelClass = "mb-2 block text-sm font-medium text-gray-300";

const getAvatarUrl = (avatarUrl: string | null | undefined) => {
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

export default function Settings() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [changingPassword, setChangingPassword] = useState(false);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    let active = true;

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

    return () => {
      active = false;
    };
  }, []);

  const updatePasswordField = (
    field: keyof typeof passwords,
    value: string
  ) => {
    setPasswords((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleChangePassword = async (
    event: FormEvent<HTMLFormElement>
  ) => {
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
      await authAPI.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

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

  const passwordInput = (
    field: "currentPassword" | "newPassword" | "confirmPassword",
    label: string,
    visible: boolean,
    toggle: () => void,
    placeholder: string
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
          minLength={field === "currentPassword" ? undefined : 8}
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
            Manage your account details and security preferences.
          </p>
        </motion.div>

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
                <h2 className="font-semibold">Account information</h2>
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
                      Use at least 8 characters. Choose a password you do not
                      use for other accounts.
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

        <p className="mt-6 text-center text-xs text-gray-500">
          Your account security matters. Never share your password with anyone.
        </p>
      </div>
    </div>
  );
}
