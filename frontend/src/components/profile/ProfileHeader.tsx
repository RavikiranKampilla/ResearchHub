
import { motion } from "framer-motion";
import {
  Camera,
  MapPin,
  GraduationCap,
  BriefcaseBusiness,
  Mail,
  Pencil,
  Sparkles,
} from "lucide-react";

interface ProfileHeaderProps {
  name: string;
  role: string;
  institution: string;
  location: string;
  email: string;
  avatar: string;
  onEdit: () => void;
  onChangeAvatar: () => void;
}

function ProfileHeader({
  name,
  role,
  institution,
  location,
  email,
  avatar,
  onEdit,
  onChangeAvatar,
}: ProfileHeaderProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-3xl border border-white/[0.07] bg-[#151621]"
    >
      <div className="relative h-36 overflow-hidden bg-gradient-to-r from-violet-950 via-indigo-900 to-[#151621] md:h-44">
        <div className="absolute -right-10 -top-32 h-72 w-72 rounded-full bg-violet-500/20 blur-[80px]" />
        <div className="absolute bottom-[-100px] left-1/3 h-56 w-56 rounded-full bg-cyan-500/15 blur-[70px]" />

        <div className="absolute right-5 top-5 flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1.5 backdrop-blur-md">
          <Sparkles size={13} className="text-violet-300" />
          <span className="text-[10px] font-medium text-violet-100">
            RESEARCHER PROFILE
          </span>
        </div>
      </div>

      <div className="relative px-5 pb-6 md:px-8">
        <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <div className="group relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-4 border-[#151621] bg-[#252637] shadow-xl">
              <img
                src={avatar}
                alt={`${name} profile`}
                className="h-full w-full object-cover"
              />

              <button
                type="button"
                onClick={onChangeAvatar}
                title="Change profile picture"
                className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
              >
                <Camera size={22} />
              </button>
            </div>

            <div className="min-w-0 pb-1">
              <h1 className="text-xl font-bold text-white md:text-2xl">
                {name}
              </h1>

              <p className="mt-1 text-sm text-violet-300">{role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEdit}
            className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
          >
            <Pencil size={14} />
            Edit Profile
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/[0.06] pt-5">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <GraduationCap size={15} className="text-violet-300" />
            <span>{institution}</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <MapPin size={14} className="text-cyan-300" />
            <span>{location}</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Mail size={14} className="text-fuchsia-300" />
            <span>{email}</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <BriefcaseBusiness size={14} className="text-amber-300" />
            <span>
              {institution
                ? "Research Community Member"
                : "Researcher"}
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export default ProfileHeader;
