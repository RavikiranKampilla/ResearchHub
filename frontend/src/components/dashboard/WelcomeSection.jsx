import { Plus } from "lucide-react";

export default function WelcomeSection({ name, onCreateProject }) {
  return (
    <section className="mb-7">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[1.6px] text-[#6478e8]">
            Your workspace
          </p>
          <h1 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#26354d] md:text-[34px]">
            Welcome back, {name || "Researcher"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#718098]">
            Here's an overview of your research workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateProject}
          className="flex shrink-0 items-center gap-2 self-start rounded-lg bg-[#6578e8] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5368d2] md:self-auto"
        >
          <Plus size={17} />
          New project
        </button>
      </div>
    </section>
  );
}
