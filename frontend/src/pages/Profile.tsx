import { useEffect, useState } from "react";
import { toast } from "sonner";

import ProfileHeader from "../components/profile/ProfileHeader";
import ProfileStats from "../components/profile/ProfileStats";
import ProfileAbout from "../components/profile/ProfileAbout";
import ProfilePublications, {
  type ResearchPublication,
} from "../components/profile/ProfilePublications";
import ProfileExperience, {
  type ResearchExperience,
} from "../components/profile/ProfileExperience";
import ProfileEditModal, {
  type ProfileFormData,
} from "../components/profile/ProfileEditModal";
import AddPublicationModal, {
  type PublicationFormData,
} from "../components/profile/AddPublicationModal";

import { profileAPI, type ProfileData } from "../services/api";

interface ProfileProps {
  onProfileChange?: (data: ProfileData) => void;
}

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

const emptyProfile: ProfileFormData = {
  name: "",
  role: "",
  institution: "",
  location: "",
  email: "",
  bio: "",
  education: "",
  researchInterests: [],
  expertise: [],
};

const defaultAvatar =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=faces";

const initialExperiences: ResearchExperience[] = [];

function getAvatarUrl(avatarUrl?: string | null): string {
  if (!avatarUrl) return defaultAvatar;

  if (
    avatarUrl.startsWith("http://") ||
    avatarUrl.startsWith("https://")
  ) {
    return avatarUrl;
  }

  return `${API_ORIGIN}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
}

function mapProfile(data: ProfileData): ProfileFormData {
  return {
    name: data.name || "",
    role: data.academicRole || "",
    institution: data.institution || "",
    location: data.location || "",
    email: data.email || "",
    bio: data.bio || "",
    education: data.education || "",
    researchInterests: data.researchInterests || [],
    expertise: data.expertise || [],
  };
}

function mapPublications(
  publications: any[] | undefined
): ResearchPublication[] {
  return (Array.isArray(publications) ? publications : []).map(
    (publication, index) => ({
      id: String(publication.id ?? publication._id ?? index),
      title: publication.title ?? "",
      journal: publication.journal ?? "",
      year: Number(publication.year ?? 0),
      type: publication.type ?? "Journal Article",
      doi: publication.doi ?? "",
      citations: Number(publication.citations ?? 0),
      link: publication.link ?? "",
    })
  );
}

function Profile({ onProfileChange }: ProfileProps) {
  const [profile, setProfile] =
    useState<ProfileFormData>(emptyProfile);

  const [publications, setPublications] =
    useState<ResearchPublication[]>([]);

  const [experiences] =
    useState<ResearchExperience[]>(initialExperiences);

  const [avatar, setAvatar] = useState(defaultAvatar);
  const [hasCustomAvatar, setHasCustomAvatar] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showPublicationModal, setShowPublicationModal] =
    useState(false);
  const [showAvatarInput, setShowAvatarInput] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const loadProfile = async () => {
    try {
      setIsLoading(true);

      const data = await profileAPI.get();

      setProfile(mapProfile(data));
      setPublications(mapPublications(data.publications));
      setAvatar(getAvatarUrl(data.avatarUrl));
      setHasCustomAvatar(Boolean(data.avatarUrl));
      onProfileChange?.(data);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load your profile."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
    // Load the profile once when this page mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalCitations = publications.reduce(
    (total, publication) => total + publication.citations,
    0
  );

  const handleSaveProfile = async (data: ProfileFormData) => {
    try {
      setIsSaving(true);

      const updated = await profileAPI.update({
        name: data.name,
        institution: data.institution,
        academicRole: data.role,
        location: data.location,
        bio: data.bio,
        education: data.education,
        researchInterests: data.researchInterests,
        expertise: data.expertise,
      });

      setProfile(mapProfile(updated));
      setPublications(mapPublications(updated.publications));
      setAvatar(getAvatarUrl(updated.avatarUrl));
      setHasCustomAvatar(Boolean(updated.avatarUrl));
      onProfileChange?.(updated);
      setShowEditModal(false);

      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddPublication = async (
    data: PublicationFormData
  ) => {
    try {
      const updated = await profileAPI.addPublication(data);

      setPublications(mapPublications(updated.publications));
      onProfileChange?.(updated);
      setShowPublicationModal(false);

      toast.success("Publication added successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to add publication."
      );
    }
  };

  const handleDeletePublication = async (
    id: string | number
  ) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this publication?"
    );

    if (!confirmed) return;

    try {
      const updated = await profileAPI.deletePublication(
        String(id)
      );

      setPublications(mapPublications(updated.publications));
      onProfileChange?.(updated);

      toast.success("Publication deleted successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete publication."
      );
    }
  };

  const handleAvatarChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please select a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      setIsUploadingAvatar(true);

      const updated = await profileAPI.uploadAvatar(file);

      setAvatar(getAvatarUrl(updated.avatarUrl));
      setHasCustomAvatar(Boolean(updated.avatarUrl));
      setProfile(mapProfile(updated));
      onProfileChange?.(updated);
      setShowAvatarInput(false);

      toast.success("Profile picture updated successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to upload profile picture."
      );
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    const confirmed = window.confirm(
      "Remove your profile picture and use the default avatar?"
    );
    if (!confirmed) return;

    try {
      setIsUploadingAvatar(true);
      const updated = await profileAPI.deleteAvatar();
      setAvatar(defaultAvatar);
      setHasCustomAvatar(false);
      setProfile(mapProfile(updated));
      onProfileChange?.(updated);
      setShowAvatarInput(false);
      toast.success("Profile picture removed successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to remove profile picture."
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500" />
          <p className="text-sm text-gray-400">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 p-5 md:p-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet-300">
          Research community
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Manage your academic identity, expertise, and research contributions.
        </p>
      </div>

      <ProfileHeader
        name={profile.name}
        role={profile.role}
        institution={profile.institution}
        location={profile.location}
        email={profile.email}
        avatar={avatar}
        onEdit={() => setShowEditModal(true)}
        onChangeAvatar={() => setShowAvatarInput(true)}
      />

      {showAvatarInput && (
        <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.06] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-white">
                Change profile picture
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Choose an image from your device. Maximum size: 5 MB.
              </p>
            </div>

            <div className="flex gap-2">
              <label
                className={`rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 ${
                  isUploadingAvatar
                    ? "pointer-events-none opacity-50"
                    : "cursor-pointer"
                }`}
              >
                {isUploadingAvatar ? "Uploading..." : "Choose Image"}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={isUploadingAvatar}
                  onChange={handleAvatarChange}
                />
              </label>

              {hasCustomAvatar && (
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="rounded-lg border border-red-500/30 px-4 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                >
                  Remove Picture
                </button>
              )}

              <button
                type="button"
                disabled={isUploadingAvatar}
                onClick={() => setShowAvatarInput(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-gray-300 hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <ProfileStats
        projects={8}
        publications={publications.length}
        citations={totalCitations}
        collaborators={12}
      />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <ProfileAbout
          bio={profile.bio}
          education={profile.education}
          researchInterests={profile.researchInterests}
          expertise={profile.expertise}
        />

        <ProfileExperience experiences={experiences} />
      </div>

      <ProfilePublications
        publications={publications}
        onAddPublication={() => setShowPublicationModal(true)}
        onDeletePublication={handleDeletePublication}
      />

      {showEditModal && (
        <ProfileEditModal
          initialData={profile}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveProfile}
          isSaving={isSaving}
        />
      )}

      {showPublicationModal && (
        <AddPublicationModal
          onClose={() => setShowPublicationModal(false)}
          onSave={handleAddPublication}
        />
      )}
    </div>
  );
}

export default Profile;
