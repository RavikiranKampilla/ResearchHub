import { useState } from "react";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import AuthLayout from "../../components/auth/AuthLayout";

export default function ForgotPassword({ onNavigate, onForgotPassword, onContinue }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [requested, setRequested] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      setLoading(true);
      await onForgotPassword(email.trim());
      setRequested(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to request a reset code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Password recovery" subtitle="Recover access to your ResearchHub account.">
      {requested ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-violet-400/15 bg-violet-500/[0.06] p-4">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-violet-300" />
            <p className="text-xs leading-5 text-gray-300">
              If an active account uses that address, a reset code will arrive shortly. Check your inbox and spam folder.
            </p>
          </div>
          <button type="button" onClick={() => onContinue(email.trim())} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white">
            Enter reset code <ArrowRight size={17} />
          </button>
          <button type="button" onClick={() => onNavigate("Login")} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-gray-400 hover:text-white">
            <ArrowLeft size={16} /> Back to sign in
          </button>
        </motion.div>
      ) : (
        <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center gap-3 rounded-xl border border-violet-400/15 bg-violet-500/[0.06] p-4">
            <ShieldCheck size={20} className="shrink-0 text-violet-300" />
            <p className="text-xs leading-5 text-gray-400">We will send a one-time reset code if the address belongs to an active account.</p>
          </div>
          <div>
            <label htmlFor="recovery-email" className="mb-2 block text-sm font-medium text-gray-300">Registered email address</label>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input id="recovery-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@university.edu" className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-3.5 pl-12 pr-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/60" required />
            </div>
          </div>
          {error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</p>}
          <button type="submit" disabled={loading} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white disabled:opacity-60">
            {loading ? "Sending request..." : "Send reset code"}
            {!loading && <ArrowRight size={17} />}
          </button>
          <button type="button" onClick={() => onNavigate("Login")} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-gray-400 hover:text-white">
            <ArrowLeft size={16} /> Back to sign in
          </button>
        </motion.form>
      )}
    </AuthLayout>
  );
}
