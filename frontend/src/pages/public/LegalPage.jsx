import { ArrowLeft, ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import PublicHeader from "../../components/public/PublicHeader";
import PublicFooter from "../../components/public/PublicFooter";

const policies = {
  terms: {
    title: "Terms and Conditions",
    updated: "December 14, 2026",
    intro: "These Terms and Conditions explain the rules for using ResearchHub. By creating an account or using the platform, you agree to these terms.",
    sections: [
      ["acceptance", "Acceptance of terms", "Using ResearchHub means that you accept these terms. If you do not agree, do not create an account or use the platform."],
      ["accounts", "Eligibility and user accounts", "You must provide accurate account information and keep your sign-in credentials secure. You are responsible for activity performed through your account."],
      ["responsibilities", "User responsibilities", "Use the platform lawfully and provide only information you are authorized to share. Respect other users, project permissions and applicable institutional policies."],
      ["collaboration", "Research projects and collaboration", "Project creators and collaborators control their project content and access. Users should respect team roles and permissions."],
      ["content", "User-generated content", "You retain rights to content you upload, subject to permissions you grant to collaborators and the operation of the service. Do not upload content you do not have permission to use."],
      ["ip", "Intellectual property", "ResearchHub and its interface remain the property of their respective owners. Academic outputs and uploaded work belong to their creators or applicable rights holders."],
      ["acceptable-use", "Acceptable use", "Do not misuse the service, attempt unauthorized access, distribute harmful material, interfere with systems or use the platform for unlawful activities."],
      ["termination", "Suspension and termination", "Access may be suspended or terminated for security reasons, policy violations or where required by law or platform administration."],
      ["third-party", "Third-party services", "ResearchHub may integrate Firebase, Google, GitHub, MongoDB services and research or AI providers. Those services are governed by their own terms."],
      ["liability", "Limitation of liability", "The platform is provided as available. To the extent permitted by law, ResearchHub is not liable for indirect losses or for reliance on user-generated content."],
      ["changes", "Changes to terms", "These terms may be updated as the platform changes. The updated date above identifies the latest published version."],
      ["contact", "Contact", "Use the contact options made available by your ResearchHub deployment administrator for questions about these terms."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    updated: "December 14, 2026",
    intro: "This policy explains what information ResearchHub handles and how it is used. The project uses MongoDB and Firebase as part of its authentication and data architecture.",
    sections: [
      ["information", "Personal information collected", "We may process account information such as your name, email address, institution, selected role and profile details that you choose to provide."],
      ["authentication", "Authentication information", "Email/password, Google and GitHub sign-in are handled through Firebase and Google or GitHub identity services. Session information and verification records may be retained for security."],
      ["projects", "Projects, documents and datasets", "Project names, descriptions, tasks, uploaded documents, document versions, datasets and related research activity are stored for workspace functionality."],
      ["messages", "Messages and collaboration", "Messages, discussions, comments, notifications and contribution activity may be stored so authorized project members can view and manage collaboration."],
      ["use", "How information is used", "Information is used to authenticate users, provide workspace features, enforce permissions, send required verification or notification messages and maintain platform operations."],
      ["storage", "Storage and infrastructure", "Application data is stored in MongoDB. Firebase is used for authentication and email verification. Uploaded profile and project files are handled by the project backend."],
      ["providers", "Email and authentication providers", "Firebase authentication and configured email delivery services process sign-in and verification information. Google and GitHub may process authentication when those options are selected."],
      ["ai", "AI and research integrations", "When AI features are used, submitted prompts or relevant selected content may be sent to the configured AI provider for processing. Research search features may query external publication services such as Crossref."],
      ["sharing", "Data sharing", "Data may be shared with collaborators according to project permissions and with service providers that operate the platform. We do not represent that information is never shared."],
      ["retention", "Retention", "Account and project data is retained while needed to provide the service or as required for operational, security or administrative purposes."],
      ["deletion", "Data deletion requests", "Users may request account or data deletion through the available account settings or platform administrator. Some records may need to remain for legal or security requirements."],
      ["rights", "User rights and contact", "Depending on your location, you may request access, correction or deletion of personal information. Contact the deployment administrator for privacy requests."],
      ["security", "Security practices", "The project uses authentication checks, protected API routes and role or token validation. No internet system can guarantee absolute security."],
    ],
  },
  cookies: {
    title: "Cookie Policy",
    updated: "December 14, 2026",
    intro: "This policy explains the browser storage used by ResearchHub and how you can manage it.",
    sections: [
      ["cookies", "What cookies are", "Cookies and similar browser storage are small values kept by a website to remember information or operate its features."],
      ["why", "Why storage is used", "ResearchHub uses essential browser storage for authentication state, consent preferences and core application behavior."],
      ["essential", "Essential cookies and storage", "Essential authentication and security storage is needed to maintain sign-in state and protect workspace routes. It remains available for core functionality."],
      ["authentication", "Authentication and session storage", "The application may keep an authentication token in session or local browser storage and clear it during logout or session invalidation."],
      ["analytics", "Analytics cookies", "This project does not currently add analytics cookies or analytics tracking. If analytics are enabled later, this policy and consent choices should be updated."],
      ["third-party", "Third-party storage", "Firebase or social authentication providers may set or manage cookies or browser state according to their own authentication behavior."],
      ["manage", "Managing cookies", "You can clear site data in your browser. This may sign you out or reset saved preferences. Blocking required storage may prevent authentication or workspace access."],
      ["preferences", "Managing browser storage", "ResearchHub currently uses essential browser storage for sign-in and core features. You can manage or clear site storage in your browser settings; doing so may sign you out."],
      ["updates", "Policy updates", "This policy may be updated when storage practices change. The consent banner may return when renewed consent is required."],
    ],
  },
};

export default function LegalPage({ type, onNavigate }) {
  const policy = policies[type];
  const [active, setActive] = useState(policy.sections[0][0]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [policy]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-20% 0px -65%", threshold: [0.1, 0.5] });
    policy.sections.forEach(([id]) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [policy]);

  return (
    <div className="min-h-screen bg-[#f7f8fb] text-slate-900">
      <PublicHeader onNavigate={onNavigate} />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
        <button type="button" onClick={() => onNavigate("/")} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#5269d4]"><ArrowLeft size={16} /> Back to Home</button>
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,760px)] lg:justify-center">
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">On this page</p>
            <nav className="mt-4 space-y-1">
              {policy.sections.map(([id, title], index) => (
                <a key={id} href={`#${id}`} onClick={(event) => { event.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={`block rounded-lg px-3 py-2 text-sm leading-5 ${active === id ? "bg-indigo-50 font-semibold text-[#5269d4]" : "text-slate-600 hover:bg-slate-50"}`}>{index + 1}. {title}</a>
              ))}
            </nav>
          </aside>
          <article className="rounded-2xl border border-slate-200 bg-white px-6 py-8 sm:px-10 sm:py-10">
            <p className="text-sm font-medium text-slate-500">Last updated: {policy.updated}</p>
            <h1 className="mt-3 font-heading text-3xl font-extrabold text-[#233c75] sm:text-4xl">{policy.title}</h1>
            <p className="mt-5 text-base leading-8 text-slate-600">{policy.intro}</p>
            <div className="mt-8 space-y-9">
              {policy.sections.map(([id, title, text], index) => (
                <section key={id} id={id} className="scroll-mt-28">
                  <h2 className="font-heading text-xl font-bold text-slate-900">{index + 1}. {title}</h2>
                  <p className="mt-3 text-base leading-8 text-slate-600">{text}</p>
                </section>
              ))}
            </div>
          </article>
        </div>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#233c75] text-white shadow-lg" aria-label="Back to top"><ArrowUp size={18} /></button>
      </main>
      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
