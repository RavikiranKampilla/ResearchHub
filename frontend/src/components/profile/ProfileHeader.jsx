import { motion } from "framer-motion";
import { BriefcaseBusiness, GraduationCap, Mail, MapPin, Pencil } from "lucide-react";

function getInitials(name) {
  const words = (name || "Researcher").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "R";
}

export default function ProfileHeader({ name, role, institution, location, email, onEdit }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div aria-hidden="true" className="h-1.5 bg-gradient-to-r from-[#6478e8] via-[#8292f0] to-cyan-500" />

      <div className="px-5 py-5 sm:px-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="profile-initials-mark grid h-20 w-20 shrink-0 place-items-center rounded-full border-4 border-indigo-50 bg-[#6478e8] text-xl font-bold tracking-wide text-white shadow-sm sm:h-24 sm:w-24">
              {getInitials(name)}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Researcher profile
              </p>
              <h1 className="mt-1 break-words text-xl font-bold text-slate-900 sm:text-2xl">
                {name || "Researcher"}
              </h1>
              <p className="mt-1 text-sm font-medium text-[#6478e8]">
                {role || "Researcher"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:self-center"
          >
            <Pencil size={14} />
            Edit profile
          </button>
        </div>

        {(institution || location || email) && (
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
            {institution && (
              <span className="inline-flex items-center gap-2">
                <GraduationCap size={15} className="text-[#6478e8]" />
                {institution}
              </span>
            )}
            {location && (
              <span className="inline-flex items-center gap-2">
                <MapPin size={14} className="text-cyan-600" />
                {location}
              </span>
            )}
            {email && (
              <span className="inline-flex items-center gap-2">
                <Mail size={14} className="text-slate-400" />
                {email}
              </span>
            )}
            <span className="inline-flex items-center gap-2">
              <BriefcaseBusiness size={14} className="text-amber-500" />
              {institution ? "Research community member" : "Researcher"}
            </span>
          </div>
        )}
      </div>
    </motion.section>
  );
}
