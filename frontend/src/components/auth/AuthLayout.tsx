
import { motion } from "framer-motion";
import {
  FlaskConical,
  Sparkles,
  ShieldCheck,
  Users,
  BrainCircuit,
} from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-dvh overflow-x-hidden bg-[#09090f] text-white lg:h-dvh lg:min-h-0 lg:overflow-hidden">

      {/* BACKGROUND GLOWS */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />

      {/* LEFT BRAND PANEL */}
      <div className="relative hidden h-full w-1/2 flex-col justify-between overflow-hidden border-r border-white/[0.06] bg-[#0e0f18] p-10 xl:p-12 lg:flex">

        <div className="absolute -right-20 top-1/4 h-80 w-80 rounded-full bg-violet-600/10 blur-[100px]" />

        {/* BRAND */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-700 shadow-lg shadow-violet-900/40">
            <FlaskConical size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Research<span className="text-violet-400">Hub</span>
            </h1>
            <p className="text-[9px] tracking-[2px] text-gray-500">
              RESEARCH WORKSPACE
            </p>
          </div>
        </div>

        {/* BRAND CONTENT */}
        <div className="relative max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-2">
              <Sparkles size={14} className="text-violet-300" />
              <span className="text-xs text-violet-200">
                Your research journey starts here
              </span>
            </div>

            <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
              Research together.
              <span className="block bg-gradient-to-r from-violet-400 to-cyan-300 bg-clip-text text-transparent">
                Discover more.
              </span>
            </h2>

            <p className="mt-5 max-w-md text-sm leading-7 text-gray-400">
              Bring researchers, ideas, academic resources, and intelligent
              research tools together in one collaborative workspace.
            </p>
          </motion.div>

          {/* FEATURE CARDS */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
              <BrainCircuit size={21} className="text-violet-300" />
              <p className="mt-3 text-xs font-semibold text-white">
                AI Research
              </p>
              <p className="mt-1 text-[10px] leading-5 text-gray-500">
                Intelligent assistance
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
              <Users size={21} className="text-cyan-300" />
              <p className="mt-3 text-xs font-semibold text-white">
                Collaboration
              </p>
              <p className="mt-1 text-[10px] leading-5 text-gray-500">
                Work as a team
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
              <ShieldCheck size={21} className="text-emerald-300" />
              <p className="mt-3 text-xs font-semibold text-white">
                Secure Access
              </p>
              <p className="mt-1 text-[10px] leading-5 text-gray-500">
                Protected accounts
              </p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-gray-600">
          © 2026 ResearchHub. Research without boundaries.
        </p>
      </div>

      {/* RIGHT AUTHENTICATION PANEL */}
      <div className="relative flex min-h-dvh w-full items-stretch justify-center px-5 py-6 lg:h-full lg:min-h-0 lg:w-1/2 lg:overflow-y-auto lg:px-10 lg:py-4 xl:px-12">

        <div className="my-auto w-full max-w-md">

          {/* MOBILE BRAND */}
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-700">
              <FlaskConical size={21} />
            </div>

            <h1 className="text-xl font-bold">
              Research<span className="text-violet-400">Hub</span>
            </h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                Welcome to ResearchHub
              </p>

              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
                {title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                {subtitle}
              </p>
            </div>

            {children}

            <p className="mt-4 text-center text-[10px] text-gray-600">
              Secure academic collaboration starts here.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
