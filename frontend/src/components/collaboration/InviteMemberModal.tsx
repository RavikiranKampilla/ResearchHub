import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, UserPlus, Mail, ShieldCheck, Sparkles } from "lucide-react";

export interface InviteFormData { email: string; role: "researcher" | "teamLeader" | "professor"; }
interface InviteMemberModalProps { onClose: () => void; onInvite: (member: InviteFormData) => Promise<void> | void; teamName?: string; }
const inputClass = "w-full rounded-xl border border-white/10 bg-[#191a27] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/10";
function InviteMemberModal({ onClose, onInvite, teamName }: InviteMemberModalProps) {
  const [email, setEmail] = useState(""); const [role, setRole] = useState<InviteFormData["role"]>("researcher"); const [error, setError] = useState(""); const [sending, setSending] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) { setError("Please enter a valid email address."); return; }
    setSending(true); setError("");
    try { await onInvite({ email: normalized, role }); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to send invitation."); }
    finally { setSending(false); }
  };
  return <AnimatePresence><motion.div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}><motion.div initial={{opacity:0,y:25,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:20,scale:.97}} onClick={e=>e.stopPropagation()} className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#11121d] shadow-2xl shadow-black/50">
    <div className="relative overflow-hidden border-b border-white/10 px-6 py-6"><div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-cyan-500/15 blur-3xl"/><div className="relative flex items-start justify-between"><div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-300"><UserPlus size={23}/></div><div><h2 className="text-xl font-bold text-white">Invite Researcher</h2><p className="mt-1 text-sm text-gray-400">Invite an existing ResearchHub account.</p></div></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"><X size={20}/></button></div></div>
    <form onSubmit={submit} className="space-y-5 p-6">{teamName && <div className="rounded-xl border border-violet-400/15 bg-violet-500/5 px-4 py-3"><p className="text-xs text-gray-500">Inviting to team</p><p className="mt-1 text-sm font-semibold text-violet-300">{teamName}</p></div>}
      <div><label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300"><Mail size={15} className="text-cyan-400"/>Email Address <span className="text-rose-400">*</span></label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="researcher@example.com" className={inputClass}/></div>
      <div><label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300"><ShieldCheck size={15} className="text-violet-400"/>Team Role</label><select value={role} onChange={e=>setRole(e.target.value as InviteFormData["role"])} className={inputClass}><option value="researcher">Researcher</option><option value="teamLeader">Team Leader</option><option value="professor">Professor</option></select></div>
      <div className="flex gap-3 rounded-xl border border-cyan-400/15 bg-cyan-500/5 p-4"><Sparkles size={18} className="mt-0.5 shrink-0 text-cyan-400"/><p className="text-xs leading-5 text-gray-400">The email must belong to an existing ResearchHub account. The researcher will receive an in-app invitation and must accept it before appearing as a member.</p></div>
      {error && <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5">Cancel</button><button disabled={sending} type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:brightness-110 disabled:opacity-60"><UserPlus size={16}/>{sending ? "Sending..." : "Send Invitation"}</button></div>
    </form></motion.div></motion.div></AnimatePresence>;
}
export default InviteMemberModal;
