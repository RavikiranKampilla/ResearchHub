import { useEffect, useState } from "react";
import { Building2, GraduationCap, LockKeyhole, Mail, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";

export default function Register({
  onRegister,
  onNavigate,
  pendingRegistrationEmail,
  pendingEmailVerification,
  onResendVerification,
  onConfirmVerification,
  onCancelVerification,
  onGoogleLogin,
  onGitHubLogin,
  pendingSocialRoleSelection,
  pendingSocialRoleEmail,
  onCompleteSocialRegistration,
  onCancelSocialRegistration,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("");
  const [role, setRole] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [socialRole, setSocialRole] = useState("");
  const [socialLoading, setSocialLoading] = useState(null);
  const [socialError, setSocialError] = useState("");

  useEffect(() => {
    if (!pendingRegistrationEmail || !pendingEmailVerification || countdown <= 0) return undefined;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [pendingRegistrationEmail, pendingEmailVerification, countdown]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !institution.trim()) {
      setError("Please complete all fields.");
      return;
    }

    if (!role) {
      setError("Please select your research role.");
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

    if (!termsAccepted || !privacyAccepted) {
      setError("Please accept the Terms and Conditions and Privacy Policy.");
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
        termsAccepted,
        privacyAccepted,
        policyVersion: "2026-12-14",
      });
      setCountdown(60);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const confirmVerification = async () => {
    setError("");

    try {
      setBusy(true);
      await onConfirmVerification();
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
      await onResendVerification();
      setCountdown(60);
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "Unable to resend the code.");
    } finally {
      setBusy(false);
    }
  };

  const handleSocialSignup = async (provider) => {
    setError("");
    setSocialError("");

    try {
      setSocialLoading(provider);
      if (provider === "google") await onGoogleLogin();
      else await onGitHubLogin();
    } catch (socialSubmitError) {
      setSocialError(socialSubmitError instanceof Error ? socialSubmitError.message : "Unable to continue with social sign-up.");
    } finally {
      setSocialLoading(null);
    }
  };

  const completeSocialSignup = async () => {
    setError("");
    setSocialError("");

    if (!socialRole) {
      setSocialError("Please select your research role.");
      return;
    }

    if (!termsAccepted || !privacyAccepted) {
      setSocialError("Please accept the Terms and Conditions and Privacy Policy.");
      return;
    }

    try {
      setBusy(true);
      await onCompleteSocialRegistration(socialRole, {
        termsAccepted,
        privacyAccepted,
        policyVersion: "2026-12-14",
      });
    } catch (socialSubmitError) {
      setSocialError(socialSubmitError instanceof Error ? socialSubmitError.message : "Unable to complete social sign-up.");
    } finally {
      setBusy(false);
    }
  };

  if (pendingSocialRoleSelection) {
    return (
      <AuthLayout title="Complete your account" subtitle="Choose your role and review the required policies." wide>
        <div className="space-y-3">
          <p className="break-all rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-xs text-violet-300">{pendingSocialRoleEmail}</p>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-300">Research role</label>
            <div className="relative">
              <GraduationCap size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <select required value={socialRole} onChange={(event) => setSocialRole(event.target.value)} className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 pl-11 pr-3 text-sm text-white">
                <option value="">Select a role</option>
                <option>Researcher</option>
                <option>Team Leader</option>
                <option>Professor</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="flex items-start gap-3 text-xs leading-5 text-gray-300">
              <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-violet-600" />
              <span>I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-violet-300 underline">Terms and Conditions</a>.</span>
            </label>
            <label className="flex items-start gap-3 text-xs leading-5 text-gray-300">
              <input type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-violet-600" />
              <span>I have read the <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-violet-300 underline">Privacy Policy</a>.</span>
            </label>
          </div>
          {socialError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{socialError}</p>}
          <button type="button" onClick={completeSocialSignup} disabled={busy} className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Creating account..." : "Create account"}
          </button>
          <button type="button" onClick={onCancelSocialRegistration} disabled={busy} className="w-full py-2 text-sm text-gray-400 hover:text-white">Cancel and return to sign in</button>
        </div>

        <div className="mt-5 border-t border-white/[0.07] pt-4 text-center">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-medium text-gray-400 transition hover:text-violet-300">
            <span aria-hidden="true">←</span>
            Back to Home
          </a>
        </div>
      </AuthLayout>
    );
  }

  if (pendingRegistrationEmail && pendingEmailVerification) {
    return (
      <AuthLayout title="Verify your email" subtitle="Confirm your email address to activate your ResearchHub account.">
        <div className="space-y-5">
          <div className="text-center">
            <ShieldCheck size={30} className="mx-auto text-violet-400" />
            <p className="mt-3 text-sm text-gray-400">A verification link was sent to</p>
            <p className="mt-1 break-all text-sm font-medium text-violet-300">{pendingRegistrationEmail}</p>
            <p className="mt-3 text-xs leading-5 text-gray-500">Open the link in your email, then return here and confirm.</p>
          </div>
          {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
          <button type="button" onClick={confirmVerification} disabled={busy} className="w-full rounded-xl bg-violet-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Checking verification..." : "I've verified my email"}
          </button>
          <button type="button" onClick={resendOtp} disabled={busy || countdown > 0} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-violet-300 disabled:text-gray-600">
            <RefreshCw size={15} />
            {countdown > 0 ? `Resend link in ${countdown}s` : "Resend verification link"}
          </button>
          <button type="button" onClick={onCancelVerification} className="w-full py-2 text-sm text-gray-400 hover:text-white">
            Cancel and return to sign in
          </button>
        </div>

        <div className="mt-5 border-t border-white/[0.07] pt-4 text-center">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-medium text-gray-400 transition hover:text-violet-300">
            <span aria-hidden="true">←</span>
            Back to Home
          </a>
        </div>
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
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => handleSocialSignup("google")} disabled={socialLoading !== null || busy} className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 text-xs font-medium text-gray-200 disabled:opacity-50">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm font-bold text-[#4285F4]">G</span>
          {socialLoading === "google" ? "Connecting..." : "Continue with Google"}
        </button>
        <button type="button" onClick={() => handleSocialSignup("github")} disabled={socialLoading !== null || busy} className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 text-xs font-medium text-gray-200 disabled:opacity-50">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current text-white"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.1.99 2.02 1.53.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.03.75 2.08V22c0 .29.2.63.76.52A11.1 11.1 0 0 0 12 .9Z"/></svg>
          {socialLoading === "github" ? "Connecting..." : "Continue with GitHub"}
        </button>
      </div>
      {socialError && <p role="alert" className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{socialError}</p>}
      <div className="mb-3 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/[0.08]" />
        <span className="text-[10px] uppercase tracking-wider text-gray-500">Or continue with email</span>
        <div className="h-px flex-1 bg-white/[0.08]" />
      </div>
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
              <option value="">Select a role</option>
              <option>Researcher</option>
              <option>Team Leader</option>
              <option>Professor</option>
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
        <div className="space-y-2 sm:col-span-2">
          <label className="flex items-start gap-3 text-xs leading-5 text-gray-300">
            <input type="checkbox" required checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-violet-600" />
            <span>I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-violet-300 underline">Terms and Conditions</a>.</span>
          </label>
          <label className="flex items-start gap-3 text-xs leading-5 text-gray-300">
            <input type="checkbox" required checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-violet-600" />
            <span>I have read the <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-violet-300 underline">Privacy Policy</a>.</span>
          </label>
        </div>
        <button disabled={busy} className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60 sm:col-span-2">
          {busy ? "Creating account..." : "Continue with email"}
        </button>
        <p className="text-center text-sm text-gray-400 sm:col-span-2">
          Already have an account?{" "}
          <button type="button" onClick={() => onNavigate("Login")} className="font-medium text-violet-400 hover:text-violet-300">Sign in</button>
        </p>
      </form>

      <div className="mt-5 border-t border-white/[0.07] pt-4 text-center">
        <a href="/" className="inline-flex items-center gap-2 text-sm font-medium text-gray-400 transition hover:text-violet-300">
          <span aria-hidden="true">←</span>
          Back to Home
        </a>
      </div>
    </AuthLayout>
  );
}