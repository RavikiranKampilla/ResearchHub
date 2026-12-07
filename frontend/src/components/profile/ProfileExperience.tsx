
import { motion } from "framer-motion";
import {
  BriefcaseBusiness,
  CalendarDays,
  MapPin,
  GraduationCap,
} from "lucide-react";

export interface ResearchExperience {
  id: number;
  designation: string;
  organization: string;
  duration: string;
  location: string;
  description: string;
  type: string;
}

interface ProfileExperienceProps {
  experiences: ResearchExperience[];
}

function ProfileExperience({ experiences }: ProfileExperienceProps) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
          <BriefcaseBusiness size={19} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-white">
            Experience & Qualifications
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Academic, professional and research experience
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {experiences.length > 0 ? (
          experiences.map((experience, index) => (
            <motion.div
              key={experience.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08 }}
              className="relative flex gap-4"
            >
              <div className="flex flex-col items-center">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
                  {experience.type === "Education" ? (
                    <GraduationCap size={19} />
                  ) : (
                    <BriefcaseBusiness size={18} />
                  )}
                </div>

                {index !== experiences.length - 1 && (
                  <div className="mt-2 min-h-10 w-px flex-1 bg-white/10" />
                )}
              </div>

              <div className="min-w-0 flex-1 pb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">
                    {experience.designation}
                  </h3>

                  <span className="rounded-full border border-amber-400/15 bg-amber-500/[0.08] px-2 py-1 text-[9px] font-medium text-amber-200">
                    {experience.type}
                  </span>
                </div>

                <p className="mt-1 text-sm text-violet-300">
                  {experience.organization}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                    <CalendarDays size={13} />
                    {experience.duration}
                  </span>

                  {experience.location && (
                    <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                      <MapPin size={13} />
                      {experience.location}
                    </span>
                  )}
                </div>

                {experience.description && (
                  <p className="mt-3 text-xs leading-6 text-gray-400">
                    {experience.description}
                  </p>
                )}
              </div>
            </motion.div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 px-5 py-10 text-center">
            <BriefcaseBusiness
              size={25}
              className="mx-auto text-gray-600"
            />
            <p className="mt-3 text-sm font-medium text-gray-300">
              No experience added yet
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Add your academic and professional background to your profile.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default ProfileExperience;
