import { useEffect, useState } from "react";
import { Eye, EyeOff, Mail, LockKeyhole, ArrowRight, ShieldCheck, RefreshCw, ArrowLeft, UserRound } from "lucide-react";
import { motion } from "framer-motion";
import AuthLayout from "../../components/auth/AuthLayout";

function Login({ onLogin, onGoogleLogin, onGitHubLogin, onConfirmGitHubLogin, onCancelGitHubLogin, pendingGitHubAccount, onVerifyOtp, onResendOtp, pendingLoginEmail, pendingLoginProvider, pendingEmailVerification, onResendEmailVerification, onConfirmEmailVerification, onCancelEmailVerification, pendingSocialRoleSelection, pendingSocialRoleEmail, onCompleteSocialRegistration, onCancelSocialRegistration, onNavigate, sessionError }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [socialLoading, setSocialLoading] = useState(null);
    const [githubLoading, setGithubLoading] = useState(false);
    const [otp, setOtp] = useState("");
    const [otpLoading, setOtpLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [countdown, setCountdown] = useState(60);
    const [selectedSocialRole, setSelectedSocialRole] = useState("");
    const [roleLoading, setRoleLoading] = useState(false);
    const [socialTermsAccepted, setSocialTermsAccepted] = useState(false);
    const [socialPrivacyAccepted, setSocialPrivacyAccepted] = useState(false);

    const isBusy = isSubmitting || socialLoading !== null;
    const isOtpStage = Boolean(pendingLoginEmail) && !pendingEmailVerification;
    const isGitHubConfirmationStage = Boolean(pendingGitHubAccount);

    // OTP RESEND COUNTDOWN
    useEffect(() => {
        if ((!isOtpStage && !pendingEmailVerification) || countdown <= 0) {
            return;
        }

        const timer = window.setInterval(() => {
            setCountdown((previous) => Math.max(0, previous - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [isOtpStage, pendingEmailVerification, countdown]);

    // EMAIL/PASSWORD LOGIN
    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!email.trim() || !password.trim()) {
            setError("Please enter both your email and password.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError("Please enter a valid email address.");
            return;
        }

        try {
            setIsSubmitting(true);
            await onLogin(email.trim(), password);
            setOtp("");
            setCountdown(60);
        } catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to sign in. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // GOOGLE/GITHUB LOGIN
    const handleSocialLogin = async (provider) => {
        setError("");

        try {
            setSocialLoading(provider);

            if (provider === "google") {
                await onGoogleLogin();
            } else {
                await onGitHubLogin();
            }

            // Both social providers continue to the same email OTP screen.
            setOtp("");
            setCountdown(60);
        } catch (err) {
            setError(err instanceof Error
                ? err.message
                : `Unable to sign in with ${provider}. Please try again.`);
        } finally {
            setSocialLoading(null);
        }
    };

    // CONFIRM SELECTED GITHUB ACCOUNT
    const handleConfirmGitHub = async () => {
        setError("");

        try {
            setGithubLoading(true);
            await onConfirmGitHubLogin();
            setOtp("");
            setCountdown(60);
        } catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to continue with this GitHub account.");
        } finally {
            setGithubLoading(false);
        }
    };

    // CANCEL GITHUB ACCOUNT
    const handleCancelGitHub = async () => {
        setError("");

        try {
            setGithubLoading(true);
            await onCancelGitHubLogin();
        } catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to cancel GitHub sign-in.");
        } finally {
            setGithubLoading(false);
        }
    };

    // VERIFY LOGIN OTP
    const handleVerifyOtp = async (event) => {
        event.preventDefault();
        setError("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter the complete 6-digit verification code.");
            return;
        }

        if (!pendingLoginEmail) {
            setError("Your login session has expired. Please sign in again.");
            return;
        }

        try {
            setOtpLoading(true);
            await onVerifyOtp(pendingLoginEmail, otp);
        } catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Invalid verification code. Please try again.");
        } finally {
            setOtpLoading(false);
        }
    };

    // RESEND OTP
    const handleResendOtp = async () => {
        if (!pendingLoginEmail || countdown > 0) {
            return;
        }

        setError("");

        try {
            setResendLoading(true);
            await onResendOtp(pendingLoginEmail);
            setOtp("");
            setCountdown(60);
        } catch (err) {
            setError(err instanceof Error
                ? err.message
                : "Unable to resend the verification code.");
        } finally {
            setResendLoading(false);
        }
    };

    const handleConfirmEmailVerification = async () => {
        setError("");

        try {
            setOtpLoading(true);
            await onConfirmEmailVerification();
        } catch (verificationError) {
            setError(verificationError instanceof Error ? verificationError.message : "Unable to verify your email.");
        } finally {
            setOtpLoading(false);
        }
    };

    const handleResendEmailVerification = async () => {
        if (countdown > 0) return;

        setError("");

        try {
            setResendLoading(true);
            await onResendEmailVerification();
            setCountdown(60);
        } catch (verificationError) {
            setError(verificationError instanceof Error ? verificationError.message : "Unable to resend the verification link.");
        } finally {
            setResendLoading(false);
        }
    };

    const providerLabel = pendingLoginProvider === "google"
        ? "Google"
        : pendingLoginProvider === "github"
            ? "GitHub"
            : "email and password";

    return (
        <AuthLayout
            title={
                pendingSocialRoleSelection ? "Choose your ResearchHub role" :
                pendingEmailVerification ? "Verify your email" :
                isGitHubConfirmationStage ? "Confirm your GitHub account" :
                isOtpStage ? "Verify your identity" : "Welcome back"
            }
            subtitle={
                pendingSocialRoleSelection ? "Select the role that best describes you. This will be saved to your account." :
                pendingEmailVerification ? "Verify your email address before continuing to your workspace." :
                isGitHubConfirmationStage ? "Make sure this is the GitHub account you want to use for ResearchHub." :
                isOtpStage ? "Enter the verification code sent to your registered email address." :
                "Sign in to continue to your research workspace."
            }
        >
            {/* FIRST-TIME SOCIAL REGISTRATION ROLE SELECTION */}
            {pendingSocialRoleSelection ? (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                    <div className="text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
                            <UserRound size={26} className="text-violet-300" />
                        </div>
                        <h2 className="text-lg font-semibold text-white">Complete your account setup</h2>
                        <p className="mt-2 break-all text-sm text-violet-300">{pendingSocialRoleEmail}</p>
                        <p className="mt-2 text-sm leading-6 text-gray-400">Choose your role. Your Google or GitHub account has already verified your email address.</p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {["Researcher", "Team Leader", "Professor"].map((role) => (
                            <button key={role} type="button" onClick={() => setSelectedSocialRole(role)} disabled={roleLoading} className={`w-full rounded-xl border px-3 py-3 text-left transition ${selectedSocialRole === role ? "border-violet-500 bg-violet-500/10" : "border-white/[0.09] bg-[#151621] hover:border-violet-500/40"}`}>
                                <span className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-white">{role}</span>
                                    <span className={`h-4 w-4 rounded-full border ${selectedSocialRole === role ? "border-violet-400 bg-violet-400 ring-2 ring-violet-400/20" : "border-gray-500"}`} />
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="space-y-2">
                        <label className="flex items-start gap-3 text-xs leading-5 text-gray-300">
                            <input type="checkbox" checked={socialTermsAccepted} onChange={(event) => setSocialTermsAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-violet-600" />
                            <span>I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-violet-300 underline">Terms and Conditions</a>.</span>
                        </label>
                        <label className="flex items-start gap-3 text-xs leading-5 text-gray-300">
                            <input type="checkbox" checked={socialPrivacyAccepted} onChange={(event) => setSocialPrivacyAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-violet-600" />
                            <span>I have read the <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-violet-300 underline">Privacy Policy</a>.</span>
                        </label>
                    </div>

                    {error && <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</motion.p>}

                    <button type="button" disabled={!selectedSocialRole || !socialTermsAccepted || !socialPrivacyAccepted || roleLoading} onClick={async () => {
                        setError("");
                        try {
                            setRoleLoading(true);
                            await onCompleteSocialRegistration(selectedSocialRole, {
                                termsAccepted: true,
                                privacyAccepted: true,
                                policyVersion: "2026-12-14",
                            });
                            setOtp("");
                            setCountdown(60);
                        } catch (err) {
                            setError(err instanceof Error ? err.message : "Unable to complete registration. Please try again.");
                        } finally {
                            setRoleLoading(false);
                        }
                    }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50">
                        {roleLoading ? "Creating your account..." : "Continue"}{!roleLoading && <ArrowRight size={17} />}
                    </button>

                    <button type="button" disabled={roleLoading} onClick={async () => {
                        setError("");
                        try {
                            setRoleLoading(true);
                            await onCancelSocialRegistration();
                            setSelectedSocialRole("");
                        } catch (err) {
                            setError(err instanceof Error ? err.message : "Unable to cancel sign-up.");
                        } finally {
                            setRoleLoading(false);
                        }
                    }} className="w-full rounded-xl border border-white/[0.09] bg-white/[0.02] py-3 text-sm font-medium text-gray-300 transition hover:bg-white/[0.05] disabled:opacity-50">Cancel and return to login</button>
                </motion.div>
            ) : pendingEmailVerification ? (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    <div className="flex flex-col items-center text-center">
                        <ShieldCheck size={30} className="text-violet-400" />
                        <p className="mt-4 text-sm text-gray-400">A verification link was sent to</p>
                        <p className="mt-1 break-all text-sm font-medium text-violet-300">{pendingLoginEmail}</p>
                        <p className="mt-3 text-xs leading-5 text-gray-500">Open the link in your email, then return here and confirm.</p>
                    </div>

                    {error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</p>}

                    <button type="button" onClick={handleConfirmEmailVerification} disabled={otpLoading} className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50">
                        {otpLoading ? "Checking verification..." : "I've verified my email"}
                    </button>

                    <button type="button" onClick={handleResendEmailVerification} disabled={countdown > 0 || resendLoading} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-violet-300 disabled:text-gray-600">
                        <RefreshCw size={14} className={resendLoading ? "animate-spin" : ""} />
                        {countdown > 0 ? `Resend link in ${countdown}s` : "Resend verification link"}
                    </button>

                    <button type="button" onClick={onCancelEmailVerification} className="w-full py-2 text-sm text-gray-400 hover:text-white">Cancel and return to sign in</button>
                </motion.div>
            ) : isGitHubConfirmationStage && pendingGitHubAccount ? (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    <div className="flex flex-col items-center text-center">
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
                            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7 fill-current text-white">
                                <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 2.02 1.53.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.03.75 2.08V22c0 .29.2.63.76.52A11.1 11.1 0 0 0 12 .9Z" />
                            </svg>
                        </div>

                        <h2 className="text-lg font-semibold text-white">Is this your account?</h2>
                        <p className="mt-2 text-sm text-gray-400">
                            You're about to sign in to ResearchHub using this GitHub account.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/[0.09] bg-[#151621] p-5">
                        <div className="flex items-center gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-violet-500/20 bg-violet-500/10">
                                <UserRound size={26} className="text-violet-300" />
                            </div>

                            <div className="min-w-0">
                                <p className="text-base font-semibold text-white">{pendingGitHubAccount.name}</p>
                                <p className="mt-1 break-all text-sm text-gray-400">{pendingGitHubAccount.email}</p>
                            </div>
                        </div>

                        <div className="mt-5 flex items-center gap-2 border-t border-white/[0.07] pt-4">
                            <ShieldCheck size={16} className="text-emerald-400" />
                            <span className="text-xs text-gray-400">
                                GitHub authentication completed. ResearchHub verification is still pending.
                            </span>
                        </div>
                    </div>

                    {error && <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</motion.p>}

                    <button type="button" onClick={handleConfirmGitHub} disabled={githubLoading} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60">
                        {githubLoading ? "Continuing..." : "Continue with this account"}
                        {!githubLoading && <ArrowRight size={17} />}
                    </button>

                    <button type="button" onClick={handleCancelGitHub} disabled={githubLoading} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.02] py-3.5 text-sm font-medium text-gray-300 transition hover:border-red-500/30 hover:bg-red-500/[0.06] hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50">
                        <ArrowLeft size={16} />
                        Cancel and return to login
                    </button>

                    <p className="text-center text-xs leading-5 text-gray-600">
                        To use a different GitHub account, sign out of GitHub in your browser and try again.
                    </p>
                </motion.div>
            ) : isOtpStage ? (
                /* LOGIN OTP VERIFICATION */
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    <div className="flex flex-col items-center text-center">
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10">
                            <ShieldCheck size={30} className="text-violet-400" />
                        </div>

                        <h2 className="text-lg font-semibold text-white">Two-factor authentication</h2>

                        <p className="mt-2 text-sm leading-6 text-gray-400">
                            You signed in using {providerLabel}. We've sent a 6-digit verification code to
                        </p>

                        <p className="mt-1 break-all text-sm font-medium text-violet-300">{pendingLoginEmail}</p>
                    </div>

                    <form onSubmit={handleVerifyOtp} className="space-y-5">
                        <div>
                            <label className="mb-3 block text-center text-sm font-medium text-gray-300">Enter verification code</label>
                            <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" disabled={otpLoading} className="w-full rounded-xl border border-white/[0.08] bg-[#151621] px-4 py-4 text-center text-2xl font-semibold tracking-[0.6em] text-white outline-none transition placeholder:text-gray-700 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10 disabled:opacity-60" />
                            <p className="mt-2 text-center text-xs text-gray-600">The code expires in 5 minutes.</p>
                        </div>

                        {error && <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</motion.p>}

                        <button type="submit" disabled={otpLoading || otp.length !== 6} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50">
                            {otpLoading ? "Verifying..." : "Verify and sign in"}
                            {!otpLoading && <ArrowRight size={17} />}
                        </button>
                    </form>

                    <div className="text-center">
                        <p className="text-xs text-gray-500">Didn't receive the code?</p>
                        <button type="button" onClick={handleResendOtp} disabled={countdown > 0 || resendLoading} className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-violet-400 transition hover:text-violet-300 disabled:cursor-not-allowed disabled:text-gray-600">
                            <RefreshCw size={14} className={resendLoading ? "animate-spin" : ""} />
                            {resendLoading ? "Sending..." : countdown > 0 ? `Resend code in ${countdown}s` : "Resend verification code"}
                        </button>
                    </div>

                    <div className="border-t border-white/[0.07] pt-5">
                        <p className="text-center text-xs text-gray-500">Make sure you check your spam or junk folder too.</p>
                    </div>
                </motion.div>
            ) : (
                /* NORMAL LOGIN SCREEN */
                <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button type="button" onClick={() => handleSocialLogin("google")} disabled={isBusy} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] py-3 text-xs font-medium text-gray-200 transition hover:border-violet-500/40 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm font-bold text-[#4285F4]">G</span>
                            {socialLoading === "google" ? "Connecting to Google..." : "Continue with Google"}
                        </button>

                        <button type="button" onClick={() => handleSocialLogin("github")} disabled={isBusy} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] py-3 text-xs font-medium text-gray-200 transition hover:border-violet-500/40 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm">
                            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current text-white">
                                <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 2.02 1.53.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.03.75 2.08V22c0 .29.2.63.76.52A11.1 11.1 0 0 0 12 .9Z" />
                            </svg>
                            {socialLoading === "github" ? "Connecting to GitHub..." : "Continue with GitHub"}
                        </button>
                    </div>

                    <div className="my-3 flex items-center gap-4">
                        <div className="h-px flex-1 bg-white/[0.07]" />
                        <span className="text-[10px] uppercase tracking-wider text-gray-600">Or continue with email</span>
                        <div className="h-px flex-1 bg-white/[0.07]" />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-300">Email address</label>
                            <div className="relative">
                                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@university.edu" disabled={isBusy} className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10 disabled:opacity-60" />
                            </div>
                        </div>

                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <label className="text-sm font-medium text-gray-300">Password</label>
                                <button type="button" onClick={() => onNavigate("Forgot Password")} disabled={isBusy} className="text-xs font-medium text-violet-400 transition hover:text-violet-300">Forgot password?</button>
                            </div>

                            <div className="relative">
                                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" disabled={isBusy} className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-2.5 pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10 disabled:opacity-60" />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} disabled={isBusy} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-gray-300" aria-label={showPassword ? "Hide password" : "Show password"}>
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {error && <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</motion.p>}

                        <button type="submit" disabled={isBusy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60">
                            {isSubmitting ? "Signing in..." : "Sign in"}
                            {!isSubmitting && <ArrowRight size={17} className="transition group-hover:translate-x-1" />}
                        </button>
                    </form>

                    <div className="my-3 flex items-center gap-4">
                        <div className="h-px flex-1 bg-white/[0.07]" />
                        <span className="text-[10px] uppercase tracking-wider text-gray-600">New to ResearchHub?</span>
                        <div className="h-px flex-1 bg-white/[0.07]" />
                    </div>

                    <button type="button" onClick={() => onNavigate("Register")} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.02] py-2.5 text-sm font-medium text-gray-300 transition hover:border-violet-500/40 hover:bg-violet-500/[0.06] hover:text-white">
                        Create an account
                        <ArrowRight size={16} />
                    </button>

                    {sessionError && (
                        <p role="alert" className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                            {sessionError}
                        </p>
                    )}

                    <p className="mt-2 text-center text-[10px] leading-4 text-gray-600">
                        By signing in, you agree to our Terms of Service and Privacy Policy.
                    </p>
                </>
            )}

            <div className="mt-5 border-t border-white/[0.07] pt-4 text-center">
                <a href="/" className="inline-flex items-center gap-2 text-sm font-medium text-gray-400 transition hover:text-violet-300">
                    <span aria-hidden="true">←</span>
                    Back to Home
                </a>
            </div>
        </AuthLayout>
    );
}

export default Login;