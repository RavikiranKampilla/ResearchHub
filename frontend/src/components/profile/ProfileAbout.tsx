
import { motion } from "framer-motion";
import {
  UserRound,
  BrainCircuit,
  GraduationCap,
  Code2,
  Sparkles,
} from "lucide-react";

interface ProfileAboutProps {
  bio: string;
  researchInterests: string[];
  expertise: string[];
  education: string;
}

function ProfileAbout({
  bio,
  researchInterests,
  expertise,
  education,
}: ProfileAboutProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 md:p-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
          <UserRound size={19} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-white">
            About Researcher
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Academic background and professional interests
          </p>
        </div>
      </div>

      <div className="mt-6">
        <p className="text-sm leading-7 text-gray-400">
          {bio || "No researcher biography has been added yet."}
        </p>
      </div>

      <div className="mt-7 border-t border-white/[0.06] pt-6">
        <div className="flex items-center gap-2">
          <GraduationCap size={17} className="text-cyan-300" />
          <h3 className="text-sm font-semibold text-white">
            Education
          </h3>
        </div>

        <p className="mt-3 text-sm text-gray-400">
          {education || "Education details not added yet."}
        </p>
      </div>

      <div className="mt-7 border-t border-white/[0.06] pt-6">
        <div className="flex items-center gap-2">
          <BrainCircuit size={17} className="text-violet-300" />
          <h3 className="text-sm font-semibold text-white">
            Research Interests
          </h3>
        </div>

        {researchInterests.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {researchInterests.map((interest) => (
              <span
                key={interest}
                className="rounded-full border border-violet-400/15 bg-violet-500/[0.08] px-3 py-2 text-xs text-violet-200"
              >
                {interest}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-gray-500">
            No research interests added yet.
          </p>
        )}
      </div>

      <div className="mt-7 border-t border-white/[0.06] pt-6">
        <div className="flex items-center gap-2">
          <Code2 size={17} className="text-cyan-300" />
          <h3 className="text-sm font-semibold text-white">
            Areas of Expertise
          </h3>
        </div>

        {expertise.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {expertise.map((skill) => (
              <span
                key={skill}
                className="rounded-lg border border-cyan-400/10 bg-cyan-500/[0.06] px-3 py-2 text-xs text-cyan-200"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-gray-500">
            No expertise details added yet.
          </p>
        )}
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-violet-500/10 bg-violet-500/[0.05] p-4">
        <Sparkles size={17} className="mt-0.5 shrink-0 text-violet-300" />
        <p className="text-xs leading-6 text-gray-400">
          Highlighting your research interests and expertise helps other
          researchers discover your profile and identify collaboration
          opportunities.
        </p>
      </div>
    </motion.section>
  );
}

export default ProfileAbout;
