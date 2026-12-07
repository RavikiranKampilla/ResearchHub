
import { useState } from "react";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { motion } from "framer-motion";
import AuthLayout from "../../components/auth/AuthLayout";

interface ResetPasswordProps {
  onNavigate: (page: string) => void;
  onResetPassword: (password: string) => void;
}

function ResetPassword({
  onNavigate,
  onResetPassword,
}: ResetPasswordProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    onResetPassword(password);
    setSuccess(true);
  };

  return (
    <AuthLayout
      title={success ? "Password updated" : "Create a new password"}
      subtitle={
        success
          ? "Your password reset request has been submitted."
          : "Choose a strong password to secure your ResearchHub account."
      }
    >
      {success ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10">
            <CheckCircle2 size={32} className="text-emerald-400" />
          </div>

          <h3 className="mt-6 text-lg font-semibold text-white">
            Reset request completed
          </h3>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            You can now return to the sign-in page.
          </p>

          <button
            type="button"
            onClick={() => onNavigate("Login")}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-indigo-500"
          >
            Continue to sign in
            <ArrowRight size={17} />
          </button>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              New password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-3.5 pl-12 pr-12 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/60"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <p className="mt-2 text-[11px] text-gray-600">
              Use at least 8 characters.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Confirm new password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-white/[0.08] bg-[#151621] py-3.5 pl-12 pr-12 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/60"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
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
            Reset password
            <ArrowRight
              size={17}
              className="transition group-hover:translate-x-1"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("Login")}
            className="w-full py-2 text-sm text-gray-500 transition hover:text-white"
          >
            Back to sign in
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export default ResetPassword;
