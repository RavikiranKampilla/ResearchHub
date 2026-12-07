
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Save, UserRound } from "lucide-react";

export interface ProfileFormData {
  name: string;
  role: string;
  institution: string;
  location: string;
  email: string;
  bio: string;
  education: string;
  researchInterests: string[];
  expertise: string[];
}

interface ProfileEditModalProps {
  initialData: ProfileFormData;
  onClose: () => void;
  onSave: (data: ProfileFormData) => void;
  isSaving?: boolean;
}

function ProfileEditModal({
  initialData,
  onClose,
  onSave,
  isSaving = false,
}: ProfileEditModalProps) {
  const [formData, setFormData] = useState<ProfileFormData>({
    ...initialData,
    researchInterests: [...initialData.researchInterests],
    expertise: [...initialData.expertise],
  });

  const [interestsInput, setInterestsInput] = useState(
    initialData.researchInterests.join(", ")
  );

  const [expertiseInput, setExpertiseInput] = useState(
    initialData.expertise.join(", ")
  );

  const [error, setError] = useState("");

  const handleChange = (
    field: keyof ProfileFormData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!formData.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    const researchInterests = interestsInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const expertise = expertiseInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    onSave({
      ...formData,
      name: formData.name.trim(),
      role: formData.role.trim(),
      institution: formData.institution.trim(),
      location: formData.location.trim(),
      bio: formData.bio.trim(),
      education: formData.education.trim(),
      researchInterests: [...new Set(researchInterests)],
      expertise: [...new Set(expertise)],
    });
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0e0f18] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/50";

  const labelClass =
    "mb-2 block text-xs font-medium text-gray-300";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151621] shadow-2xl shadow-black/50"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-[#151621] px-5 py-4 md:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                <UserRound size={19} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Edit Researcher Profile
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Update your academic information.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              aria-label="Close modal"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5 md:p-6">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                required
                value={formData.name}
                onChange={(event) =>
                  handleChange("name", event.target.value)
                }
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Research Role</label>
                <input
                  value={formData.role}
                  onChange={(event) =>
                    handleChange("role", event.target.value)
                  }
                  placeholder="e.g. Research Scholar"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Institution</label>
                <input
                  value={formData.institution}
                  onChange={(event) =>
                    handleChange("institution", event.target.value)
                  }
                  placeholder="University or organization"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  readOnly
                  className={`${inputClass} cursor-not-allowed opacity-60`}
                />
                <p className="mt-1 text-[10px] text-gray-600">
                  Email changes require account verification.
                </p>
              </div>
              <div>
                <label className={labelClass}>Location</label>
                <input
                  value={formData.location}
                  onChange={(event) =>
                    handleChange("location", event.target.value)
                  }
                  placeholder="City, Country"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>About / Biography</label>
              <textarea
                rows={4}
                value={formData.bio}
                onChange={(event) =>
                  handleChange("bio", event.target.value)
                }
                placeholder="Write about your academic background and research..."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className={labelClass}>Education</label>
              <input
                value={formData.education}
                onChange={(event) =>
                  handleChange("education", event.target.value)
                }
                placeholder="e.g. B.Tech in Computer Science"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Research Interests</label>
              <textarea
                rows={2}
                value={interestsInput}
                onChange={(event) =>
                  setInterestsInput(event.target.value)
                }
                placeholder="Machine Learning, Data Engineering, AI"
                className={`${inputClass} resize-y`}
              />
              <p className="mt-1.5 text-[10px] text-gray-600">
                Separate multiple interests with commas.
              </p>
            </div>

            <div>
              <label className={labelClass}>Areas of Expertise</label>
              <textarea
                rows={2}
                value={expertiseInput}
                onChange={(event) =>
                  setExpertiseInput(event.target.value)
                }
                placeholder="Python, Java, Apache Spark, SQL"
                className={`${inputClass} resize-y`}
              />
              <p className="mt-1.5 text-[10px] text-gray-600">
                Separate multiple skills with commas.
              </p>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-xl border border-white/10 px-5 py-2.5 text-xs font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={14} />
                {isSaving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default ProfileEditModal;
