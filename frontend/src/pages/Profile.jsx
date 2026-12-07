import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import ProfileHeader from "../components/profile/ProfileHeader";
import ProfileStats from "../components/profile/ProfileStats";
import ProfileAbout from "../components/profile/ProfileAbout";
import ProfilePublications from "../components/profile/ProfilePublications";
import ProfileExperience from "../components/profile/ProfileExperience";
import ProfileEditModal from "../components/profile/ProfileEditModal";
import AddPublicationModal from "../components/profile/AddPublicationModal";
import { profileAPI, projectAPI } from "../services/api.js";
const emptyProfile = {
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
const initialExperiences = [];
function mapProfile(data) {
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
function mapPublications(publications) {
    return (Array.isArray(publications) ? publications : []).map((publication, index) => ({
        id: String(publication.id ?? publication._id ?? index),
        title: publication.title ?? "",
        journal: publication.journal ?? "",
        year: Number(publication.year ?? 0),
        type: publication.type ?? "Journal Article",
        doi: publication.doi ?? "",
        citations: Number(publication.citations ?? 0),
        link: publication.link ?? "",
    }));
}
function Profile({ onProfileChange }) {
    const onProfileChangeRef = useRef(onProfileChange);
    const [profile, setProfile] = useState(emptyProfile);
    const [publications, setPublications] = useState([]);
    const [projectStats, setProjectStats] = useState({ projects: null, collaborators: null });
    const [experiences] = useState(initialExperiences);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPublicationModal, setShowPublicationModal] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    useEffect(() => {
        onProfileChangeRef.current = onProfileChange;
    }, [onProfileChange]);

    useEffect(() => {
        let active = true;
        const loadProfile = async () => {
            try {
                const [profileResult, projectsResult] = await Promise.allSettled([
                    profileAPI.get(),
                    projectAPI.getAll(),
                ]);
                if (!active) return;
                if (profileResult.status === "rejected") throw profileResult.reason;
                const data = profileResult.value;
                setProfile(mapProfile(data));
                setPublications(mapPublications(data.publications));
                onProfileChangeRef.current?.(data);
                if (projectsResult.status === "fulfilled") {
                    const projects = Array.isArray(projectsResult.value) ? projectsResult.value : [];
                    const currentUserId = String(data.id || data._id || "");
                    const collaborators = new Set();
                    projects.forEach((project) => {
                        const members = [
                            project.owner,
                            ...(Array.isArray(project.members) ? project.members : []),
                        ];
                        members.forEach((member) => {
                            const person = member?.user && typeof member.user === "object"
                                ? member.user
                                : member;
                            const id = String(person?._id || person?.id || "");
                            if (id && id !== currentUserId) collaborators.add(id);
                        });
                    });
                    setProjectStats({ projects: projects.length, collaborators: collaborators.size });
                } else {
                    setProjectStats({ projects: null, collaborators: null });
                    toast.error("Project and collaborator statistics could not be loaded.");
                }
            } catch (error) {
                if (active) {
                    toast.error(error instanceof Error
                        ? error.message
                        : "Unable to load your profile.");
                }
            } finally {
                if (active) setIsLoading(false);
            }
        };
        // Fetch profile information and related project statistics on entry.
        void loadProfile();
        return () => { active = false; };
    }, []);
    const totalCitations = publications.reduce((total, publication) => total + publication.citations, 0);
    const handleSaveProfile = async (data) => {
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
            onProfileChange?.(updated);
            setShowEditModal(false);
            toast.success("Profile updated successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error
                ? error.message
                : "Unable to update profile.");
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleAddPublication = async (data) => {
        try {
            const updated = await profileAPI.addPublication(data);
            setPublications(mapPublications(updated.publications));
            onProfileChange?.(updated);
            setShowPublicationModal(false);
            toast.success("Publication added successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error
                ? error.message
                : "Unable to add publication.");
        }
    };
    const handleDeletePublication = async (id) => {
        const confirmed = window.confirm("Are you sure you want to delete this publication?");
        if (!confirmed)
            return;
        try {
            const updated = await profileAPI.deletePublication(String(id));
            setPublications(mapPublications(updated.publications));
            onProfileChange?.(updated);
            toast.success("Publication deleted successfully!");
        }
        catch (error) {
            toast.error(error instanceof Error
                ? error.message
                : "Unable to delete publication.");
        }
    };
    if (isLoading) {
        return (<div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500"/>
          <p className="text-sm text-gray-400">
            Loading your profile...
          </p>
        </div>
      </div>);
    }
    return (<div className="space-y-7 p-5 md:p-8">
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

      <ProfileHeader name={profile.name} role={profile.role} institution={profile.institution} location={profile.location} email={profile.email} onEdit={() => setShowEditModal(true)}/>

      <ProfileStats projects={projectStats.projects} publications={publications.length} citations={totalCitations} collaborators={projectStats.collaborators}/>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <ProfileAbout bio={profile.bio} education={profile.education} researchInterests={profile.researchInterests} expertise={profile.expertise}/>

        <ProfileExperience experiences={experiences}/>
      </div>

      <ProfilePublications publications={publications} onAddPublication={() => setShowPublicationModal(true)} onDeletePublication={handleDeletePublication}/>

      {showEditModal && (<ProfileEditModal initialData={profile} onClose={() => setShowEditModal(false)} onSave={handleSaveProfile} isSaving={isSaving}/>)}

      {showPublicationModal && (<AddPublicationModal onClose={() => setShowPublicationModal(false)} onSave={handleAddPublication}/>)}
    </div>);
}
export default Profile;
