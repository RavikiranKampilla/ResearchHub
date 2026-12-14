export default function PublicFooter({ onNavigate }) {
  const go = (path) => onNavigate(path);

  return (
    <footer id="contact" className="border-t border-slate-200 bg-[#eef2f8]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-heading text-lg font-extrabold text-[#233c75]">ResearchHub</p>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">A connected workspace for research projects, teams and academic collaboration.</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm text-slate-600 md:grid-cols-3" aria-label="Footer navigation">
          <button type="button" onClick={() => go("/terms")} className="text-left hover:text-[#233c75]">Terms &amp; Conditions</button>
          <button type="button" onClick={() => go("/privacy")} className="text-left hover:text-[#233c75]">Privacy Policy</button>
          <button type="button" onClick={() => go("/cookies")} className="text-left hover:text-[#233c75]">Cookie Policy</button>
        </nav>
      </div>
      <div className="border-t border-slate-200 px-5 py-5 text-center text-xs text-slate-500">© {new Date().getFullYear()} ResearchHub</div>
    </footer>
  );
}
