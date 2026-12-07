import { motion } from "framer-motion";

function AuthLayout({ children, title, subtitle, wide = false }) {
  return (
    <div className="auth-page flex min-h-dvh flex-col overflow-x-hidden lg:h-dvh lg:flex-row lg:overflow-hidden">
      <aside className="auth-brand-panel hidden flex-col justify-between px-10 py-10 lg:flex lg:w-[40%] xl:px-14">
        <div className="flex items-center gap-3">
          <div className="auth-monogram flex h-10 w-10 items-center justify-center rounded-xl bg-[#6478e8] text-base font-bold text-white">
            R
          </div>
          <p className="text-lg font-bold tracking-tight text-slate-800">
            Research<span className="text-[#6478e8]">Hub</span>
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-md"
        >
          <p className="text-sm font-semibold text-[#5269d4]">
            Your research workspace
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-slate-800 xl:text-5xl">
            Good research starts with a great team.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
            Keep your projects, papers, and collaborators organized in one
            place.
          </p>
        </motion.div>

        <p className="text-xs text-slate-500">
          ResearchHub · Research collaboration workspace
        </p>
      </aside>

      <main className="auth-form-area flex min-h-dvh w-full flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:px-8">
        <div className={`auth-shell w-full ${wide ? "max-w-xl" : "max-w-md"}`}>
          <div className="mb-4 flex items-center justify-center gap-3 lg:hidden">
            <div className="auth-monogram flex h-10 w-10 items-center justify-center rounded-xl bg-[#6478e8] text-base font-bold text-white shadow-sm shadow-indigo-200">
              R
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-800">
                Research<span className="text-[#6478e8]">Hub</span>
              </p>
              <p className="text-[10px] text-slate-500">Research collaboration workspace</p>
            </div>
          </div>

          <section className="auth-form-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-3">
                <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                  {title}
                </h2>
                <p className="mt-1.5 text-sm leading-5 text-gray-500">
                  {subtitle}
                </p>
              </div>
              {children}
            </motion.div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
