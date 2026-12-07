import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react";
import { motion } from "framer-motion";
import AuthLayout from "../../components/auth/AuthLayout";

export default function ResetPassword({ onNavigate, onResetPassword, initialEmail = "" }) {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Password must be between 8 and 72 bytes.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    try {
      setLoading(true);
      await onResetPassword(email.trim(), otp, password);
      setSuccess(true);
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Unable to reset the password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={success ? "Password updated" : "Create a new password"} subtitle={success ? "Your password was reset successfully." : "Enter the one-time code and choose a new password."}>
      {success ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10">
            <CheckCircle2 size={32} className="text-emerald-400" />
          </div>
          <h3 className="mt-6 text-lg font-semibold text-white">Password changed</h3>
          <p className="mt-3 text-sm leading-6 text-gray-400">Sign in with your new password to continue.</p>
          <button type="button" onClick={() => onNavigate("Login")} className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white">
            Continue to sign in <ArrowRight size={17} />
          </button>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="reset-email" className="mb-2 block text-sm font-medium text-gray-300">Email address</label>
            <input id="reset-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="w-full rounded-xl border border-white/[0.08] bg-[#151621] px-4 py-3.5 text-sm text-white outline-none focus:border-violet-500/60" />
          </div>
          <div>
            <label htmlFor="reset-otp" className="mb-2 block text-sm font-medium text-gray-300">6-digit reset code</label>
            <input id="reset-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} required className="w-full rounded-xl border border-white/[0.08] bg-[#151621] px-4 py-3.5 text-center text-lg tracking-[0.5em] text-white outline-none focus:border-violet-500/60" />
          </div>
          <div>
            <label htmlFor="new-password" className="mb-2 block text-sm font-medium text-gray-300">New password</label>
            <div className="relative">
              <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input id="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-3.5 pl-12 pr-4 text-sm text-white outline-none focus:border-violet-500/60" />
            </div>
          </div>
          <div>
            <label htmlFor="confirm-new-password" className="mb-2 block text-sm font-medium text-gray-300">Confirm new password</label>
            <input id="confirm-new-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} autoComplete="new-password" className="w-full rounded-xl border border-white/[0.08] bg-[#151621] px-4 py-3.5 text-sm text-white outline-none focus:border-violet-500/60" />
          </div>
          {error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</p>}
          <button type="submit" disabled={loading || otp.length !== 6} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50">
            {loading ? "Updating password..." : "Reset password"}
            {!loading && <ArrowRight size={17} />}
          </button>
          <button type="button" onClick={() => onNavigate("Forgot Password")} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-gray-500 hover:text-white">
            <ArrowLeft size={16} /> Request another code
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
