
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    X,
    FolderPlus,
    Sparkles,
    CalendarDays,
    Users,
    FileText,
} from "lucide-react";

const defaultForm = {
    name: "",
    description: "",
    category: "Artificial Intelligence",
    status: "Planning",
    startDate: "",
    deadline: "",
    owner: "You",
    members: [],
};

// Get a readable name from either a string or member object.
function getMemberLabel(member) {
    if (typeof member === "string") {
        return member;
    }

    if (!member || typeof member !== "object") {
        return "Team Member";
    }

    if (typeof member.user === "string") {
        return member.user;
    }

    if (member.user && typeof member.user === "object") {
        return (
            member.user.name ||
            member.user.fullName ||
            member.user.email ||
            "Team Member"
        );
    }

    return (
        member.name ||
        member.fullName ||
        member.email ||
        "Team Member"
    );
}

function CreateProjectModal({
    onClose,
    onCreate,
    initialProject,
}) {
    const [form, setForm] = useState(defaultForm);
    const [memberInput, setMemberInput] = useState("");
    const [error, setError] = useState("");

    // Load existing project details when editing.
    useEffect(() => {
        if (initialProject) {
            setForm({
                name: initialProject.name || "",
                description: initialProject.description || "",
                category: initialProject.category || "Artificial Intelligence",
                status: initialProject.status || "Planning",
                startDate: initialProject.startDate
                    ? String(initialProject.startDate).slice(0, 10)
                    : "",
                deadline: initialProject.deadline
                    ? String(initialProject.deadline).slice(0, 10)
                    : "",
                owner: initialProject.owner || "You",
                members: Array.isArray(initialProject.members)
                    ? initialProject.members
                    : [],
            });
        } else {
            setForm(defaultForm);
        }

        setMemberInput("");
        setError("");
    }, [initialProject]);

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    // Add a team member.
    const addMember = () => {
        const member = memberInput.trim();

        if (!member) return;

        const alreadyExists = form.members.some(
            (existing) =>
                getMemberLabel(existing).toLowerCase() ===
                member.toLowerCase()
        );

        if (!alreadyExists) {
            setForm((previous) => ({
                ...previous,
                members: [...previous.members, member],
            }));
        }

        setMemberInput("");
    };

    // Remove a team member without changing other members.
    const removeMember = (indexToRemove) => {
        setForm((previous) => ({
            ...previous,
            members: previous.members.filter(
                (_, index) => index !== indexToRemove
            ),
        }));
    };

    // Submit create or edit form.
    const handleSubmit = (event) => {
        event.preventDefault();

        if (!form.name.trim() || !form.description.trim()) {
            setError("Please enter a project name and description.");
            return;
        }

        if (
            form.startDate &&
            form.deadline &&
            form.deadline < form.startDate
        ) {
            setError("The deadline cannot be earlier than the start date.");
            return;
        }

        setError("");

        onCreate({
            ...form,
            name: form.name.trim(),
            description: form.description.trim(),
        });

        onClose();
    };

    return (
        <AnimatePresence>
            <motion.div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, y: 25, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.97 }}
                    transition={{ duration: 0.25 }}
                    onClick={(event) => event.stopPropagation()}
                    className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#11121d] shadow-2xl shadow-black/50"
                >
                    {/* Header */}
                    <div className="relative overflow-hidden border-b border-white/10 px-6 py-6">
                        <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet-600/20 blur-3xl" />

                        <div className="relative flex items-start justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/15 text-violet-300">
                                    <FolderPlus size={23} />
                                </div>

                                <div>
                                    <h2 className="text-xl font-bold text-white">
                                        {initialProject
                                            ? "Edit Project"
                                            : "Create New Project"}
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-400">
                                        {initialProject
                                            ? "Update your research project details."
                                            : "Set up your next research collaboration."}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Form */}
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6 p-6"
                    >
                        {/* Project name */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-300">
                                Project Name <span className="text-rose-400">*</span>
                            </label>

                            <input
                                type="text"
                                value={form.name}
                                onChange={(event) =>
                                    updateField("name", event.target.value)
                                }
                                placeholder="e.g. AI-Powered Medical Diagnosis"
                                className="w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10"
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-300">
                                Project Description <span className="text-rose-400">*</span>
                            </label>

                            <textarea
                                rows={3}
                                value={form.description}
                                onChange={(event) =>
                                    updateField("description", event.target.value)
                                }
                                placeholder="Describe the research problem and what this project aims to achieve..."
                                className="w-full resize-none rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10"
                            />
                        </div>

                        {/* Category and status */}
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-300">
                                    Research Domain
                                </label>

                                <select
                                    value={form.category}
                                    onChange={(event) =>
                                        updateField("category", event.target.value)
                                    }
                                    className="w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-gray-200 outline-none focus:border-violet-500/60"
                                >
                                    <option>Artificial Intelligence</option>
                                    <option>Machine Learning</option>
                                    <option>Data Science</option>
                                    <option>Healthcare</option>
                                    <option>Cybersecurity</option>
                                    <option>Cloud Computing</option>
                                    <option>Robotics</option>
                                    <option>Other</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-300">
                                    Project Status
                                </label>

                                <select
                                    value={form.status}
                                    onChange={(event) =>
                                        updateField("status", event.target.value)
                                    }
                                    className="w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-gray-200 outline-none focus:border-violet-500/60"
                                >
                                    <option>Planning</option>
                                    <option>In Progress</option>
                                    <option>On Hold</option>
                                    <option>Completed</option>
                                </select>
                            </div>
                        </div>

                        {/* Dates */}
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                                    <CalendarDays size={15} className="text-violet-400" />
                                    Start Date
                                </label>

                                <input
                                    type="date"
                                    value={form.startDate}
                                    onChange={(event) =>
                                        updateField("startDate", event.target.value)
                                    }
                                    className="w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-gray-300 outline-none focus:border-violet-500/60"
                                />
                            </div>

                            <div>
                                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                                    <CalendarDays size={15} className="text-cyan-400" />
                                    Target Deadline
                                </label>

                                <input
                                    type="date"
                                    value={form.deadline}
                                    min={form.startDate || undefined}
                                    onChange={(event) =>
                                        updateField("deadline", event.target.value)
                                    }
                                    className="w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-gray-300 outline-none focus:border-violet-500/60"
                                />
                            </div>
                        </div>

                        {/* Team members */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                                <Users size={16} className="text-violet-400" />
                                Team Members
                            </label>

                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={memberInput}
                                    onChange={(event) =>
                                        setMemberInput(event.target.value)
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            addMember();
                                        }
                                    }}
                                    placeholder="Enter a member name or email"
                                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500/60"
                                />

                                <button
                                    type="button"
                                    onClick={addMember}
                                    className="rounded-xl border border-violet-400/20 bg-violet-500/15 px-5 text-sm font-medium text-violet-300 transition hover:bg-violet-500/25"
                                >
                                    Add
                                </button>
                            </div>

                            {form.members.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {form.members.map((member, index) => (
                                        <span
                                            key={
                                                member?._id ||
                                                member?.user?._id ||
                                                index
                                            }
                                            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300"
                                        >
                                            {getMemberLabel(member)}

                                            <button
                                                type="button"
                                                onClick={() => removeMember(index)}
                                                className="text-gray-500 transition hover:text-rose-400"
                                            >
                                                <X size={13} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Information */}
                        <div className="flex gap-3 rounded-xl border border-violet-400/15 bg-violet-500/5 p-4">
                            <FileText size={19} className="mt-0.5 shrink-0 text-violet-400" />

                            <p className="text-xs leading-5 text-gray-400">
                                You can add research objectives, documents, tasks,
                                milestones, and collaboration settings after creating
                                your project.
                            </p>
                        </div>

                        {/* Error */}
                        {error && (
                            <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                {error}
                            </p>
                        )}

                        {/* Actions */}
                        <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110"
                            >
                                <Sparkles size={16} />
                                {initialProject ? "Save Changes" : "Create Project"}
                            </button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

export default CreateProjectModal;
