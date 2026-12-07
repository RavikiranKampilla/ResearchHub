
import { useState } from "react";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import AuthLayout from "../../components/auth/AuthLayout";

interface ForgotPasswordProps {
  onNavigate: (page: string) => void;
}

function ForgotPassword({ onNavigate }: ForgotPasswordProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // Demo UI only. A backend must send the actual reset email.
    setSubmitted(true);
  };

  return (
    <AuthLayout
      title={submitted ? "Check your inbox" : "Forgot your password?"}
      subtitle={
        submitted
          ? "If an account exists for this email, password reset instructions will be sent."
          : "It happens. Enter your registered email address and we'll help you get back into your account."
      }
    >
      {!submitted ? (
        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <div className="flex items-center gap-3 rounded-xl border border-violet-400/15 bg-violet-500/[0.06] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
              <ShieldCheck size={20} className="text-violet-300" />
            </div>

            <p className="text-xs leading-5 text-gray-400">
              We'll guide you through securely recovering access to your
              ResearchHub account.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Registered email address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-3.5 pl-12 pr-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/60"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-indigo-500"
          >
            Send reset instructions
            <ArrowRight
              size={17}
              className="transition group-hover:translate-x-1"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("Login")}
            className="flex w-full items-center justify-center gap-2 py-2 text-sm text-gray-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to sign in
          </button>
        </motion.form>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10">
            <CheckCircle2 size={32} className="text-emerald-400" />
          </div>

          <h3 className="mt-6 text-lg font-semibold text-white">
            Instructions requested
          </h3>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            If an account exists for{" "}
            <span className="font-medium text-white">{email}</span>, you'll
            receive instructions to reset your password.
          </p>

          <button
            type="button"
            onClick={() => onNavigate("Login")}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-indigo-500"
          >
            Return to sign in
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setError("");
            }}
            className="mt-4 text-xs text-gray-500 transition hover:text-violet-300"
          >
            Try another email address
          </button>
        </motion.div>
      )}
    </AuthLayout>
  );
}

export default ForgotPassword;
