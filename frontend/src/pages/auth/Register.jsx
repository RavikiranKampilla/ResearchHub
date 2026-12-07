import { useEffect, useState } from "react";
import { Building2, GraduationCap, LockKeyhole, Mail, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";

export default function Register({
  onRegister,
  onNavigate,
  pendingRegistrationEmail,
  onVerifyRegistrationOtp,
  onResendRegistrationOtp,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("");
  const [role, setRole] = useState("Researcher");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    if (!pendingRegistrationEmail || countdown <= 0) return undefined;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [pendingRegistrationEmail, countdown]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !institution.trim()) {
      setError("Please complete all fields.");
      return;
    }
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Password must be between 8 and 72 bytes.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    try {
      setBusy(true);
      await onRegister({
        name: name.trim(),
        email: email.trim(),
        institution: institution.trim(),
        password,
        role,
      });
      setCountdown(60);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the complete 6-digit verification code.");
      return;
    }
    try {
      setBusy(true);
      await onVerifyRegistrationOtp(pendingRegistrationEmail, otp);
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Unable to verify your email.");
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    setError("");
    try {
      setBusy(true);
      await onResendRegistrationOtp(pendingRegistrationEmail);
      setCountdown(60);
      setOtp("");
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "Unable to resend the code.");
    } finally {
      setBusy(false);
    }
  };

  if (pendingRegistrationEmail) {
    return (
      <AuthLayout title="Verify your email" subtitle="Confirm your email address to activate your ResearchHub account.">
        <form onSubmit={verifyOtp} className="space-y-5">
          <div className="text-center">
            <ShieldCheck size={30} className="mx-auto text-violet-400" />
            <p className="mt-3 text-sm text-gray-400">Enter the 6-digit code sent to</p>
            <p className="mt-1 break-all text-sm font-medium text-violet-300">{pendingRegistrationEmail}</p>
          </div>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            aria-label="Email verification code"
            className="w-full rounded-xl border border-white/[0.08] bg-[#151621] px-4 py-4 text-center text-2xl font-semibold tracking-[0.6em] text-white outline-none focus:border-violet-500/60"
          />
          {error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
          <button type="submit" disabled={busy || otp.length !== 6} className="w-full rounded-xl bg-violet-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Verifying..." : "Verify email and create account"}
          </button>
          <button type="button" onClick={resendOtp} disabled={busy || countdown > 0} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-violet-300 disabled:text-gray-600">
            <RefreshCw size={15} />
            {countdown > 0 ? `Resend code in ${countdown}s` : "Resend verification code"}
          </button>
          <button type="button" onClick={() => onNavigate("Login")} className="w-full py-2 text-sm text-gray-400 hover:text-white">
            Back to sign in
          </button>
        </form>
      </AuthLayout>
    );
  }

  const fields = [
    { label: "Full name", value: name, set: setName, icon: UserRound, type: "text", placeholder: "Enter your full name" },
    { label: "Email address", value: email, set: setEmail, icon: Mail, type: "email", placeholder: "you@university.edu" },
    { label: "Institution / Organization", value: institution, set: setInstitution, icon: Building2, type: "text", placeholder: "Your institution" },
  ];

  return (
    <AuthLayout wide title="Create your account" subtitle="Join your research community.">
      <form onSubmit={submit} className="auth-register-form grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 sm:col-span-2">{error}</p>}
        {fields.map((field) => (
          <div key={field.label} className="min-w-0">
            <label className="mb-1.5 block text-xs font-medium text-gray-300">{field.label}</label>
            <div className="relative">
              <field.icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input required type={field.type} value={field.value} onChange={(event) => field.set(event.target.value)} placeholder={field.placeholder} className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 pl-11 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/60" />
            </div>
          </div>
        ))}
        <div className="min-w-0">
          <label className="mb-1.5 block text-xs font-medium text-gray-300">Research role</label>
          <div className="relative">
            <GraduationCap size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <select value={role} onChange={(event) => setRole(event.target.value)} className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 pl-11 pr-3 text-sm text-white">
              <option>Researcher</option><option>Team Leader</option><option>Professor</option>
            </select>
          </div>
        </div>
        <div className="min-w-0">
          <label className="mb-1.5 block text-xs font-medium text-gray-300">Password</label>
          <div className="relative">
            <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 pl-11 pr-3 text-sm text-white" />
          </div>
        </div>
        <div className="min-w-0">
          <label className="mb-1.5 block text-xs font-medium text-gray-300">Confirm password</label>
          <input required type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Re-enter password" className="w-full rounded-xl border border-white/[0.08] bg-[#151621] px-3 py-2.5 text-sm text-white" />
        </div>
        <button disabled={busy} className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60 sm:col-span-2">
          {busy ? "Sending verification code..." : "Continue with email"}
        </button>
        <p className="text-center text-sm text-gray-400 sm:col-span-2">
          Already have an account?{" "}
          <button type="button" onClick={() => onNavigate("Login")} className="font-medium text-violet-400 hover:text-violet-300">Sign in</button>
        </p>
      </form>
    </AuthLayout>
  );
}
