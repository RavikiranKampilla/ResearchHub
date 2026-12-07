import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Users, FolderKanban, Sparkles } from "lucide-react";
import type { Team } from "./TeamCard";

export interface TeamFormData {
  name: string;
  description: string;
  category: string;
  status: string;
}

interface CreateTeamModalProps {
  onClose: () => void;
  onCreate: (team: TeamFormData) => Promise<void> | void;
  availableMembers?: never[];
  initialTeam?: Team | null;
}

const inputClass = "w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10";
const defaultForm: TeamFormData = { name: "", description: "", category: "Artificial Intelligence", status: "Planning" };

function CreateTeamModal({ onClose, onCreate, initialTeam }: CreateTeamModalProps) {
  const [form, setForm] = useState<TeamFormData>(defaultForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialTeam) setForm({ name: initialTeam.name, description: initialTeam.description, category: initialTeam.category, status: initialTeam.status });
    else setForm(defaultForm);
  }, [initialTeam]);

  const update = (field: keyof TeamFormData, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.name.trim() || !form.description.trim() || !form.category.trim()) {
      setError("Please complete the team name, description and research domain.");
      return;
    }
    setSaving(true); setError("");
    try {
      await onCreate({ ...form, name: form.name.trim(), description: form.description.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save this research team.");
    } finally { setSaving(false); }
  };

  return <AnimatePresence>
    <motion.div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 25, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#11121d] shadow-2xl shadow-black/50">
        <div className="relative overflow-hidden border-b border-white/10 px-6 py-6">
          <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet-600/20 blur-3xl" />
          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/15 text-violet-300"><Users size={23}/></div><div><h2 className="text-xl font-bold text-white">{initialTeam ? "Edit Research Project" : "Create Research Team"}</h2><p className="mt-1 text-sm text-gray-400">{initialTeam ? "Update your research workspace details." : "A research team is created as a project workspace."}</p></div></div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"><X size={20}/></button>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-6 p-6">
          <div><label className="mb-2 block text-sm font-medium text-gray-300">Team Name <span className="text-rose-400">*</span></label><input value={form.name} onChange={e => update("name", e.target.value)} placeholder="e.g. Medical AI Research Group" className={inputClass} maxLength={150}/></div>
          <div><label className="mb-2 block text-sm font-medium text-gray-300">Team Description <span className="text-rose-400">*</span></label><textarea rows={3} value={form.description} onChange={e => update("description", e.target.value)} placeholder="Describe the research focus and collaboration goals..." className={`${inputClass} resize-none`} maxLength={3000}/></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300"><FolderKanban size={15} className="text-violet-400"/>Research Domain</label><select value={form.category} onChange={e => update("category", e.target.value)} className={inputClass}><option>Artificial Intelligence</option><option>Machine Learning</option><option>Data Science</option><option>Healthcare</option><option>Cybersecurity</option><option>Cloud Computing</option><option>Robotics</option><option>Other</option></select></div>
            <div><label className="mb-2 block text-sm font-medium text-gray-300">Project Status</label><select value={form.status} onChange={e => update("status", e.target.value)} className={inputClass}><option>Planning</option><option>Active</option><option>On Hold</option><option>Completed</option></select></div>
          </div>
          <div className="flex gap-3 rounded-xl border border-violet-400/15 bg-violet-500/5 p-4"><Sparkles size={18} className="mt-0.5 shrink-0 text-violet-400"/><p className="text-xs leading-5 text-gray-400">The signed-in account becomes the project owner automatically. You can invite registered researchers after creating the team.</p></div>
          {error && <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5">Cancel</button><button disabled={saving} type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:brightness-110 disabled:opacity-60"><Sparkles size={16}/>{saving ? "Saving..." : initialTeam ? "Save Changes" : "Create Team"}</button></div>
        </form>
      </motion.div>
    </motion.div>
  </AnimatePresence>;
}
export default CreateTeamModal;
