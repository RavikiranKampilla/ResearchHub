import { Menu, X } from "lucide-react";
import { useState } from "react";

export default function PublicHeader({ onNavigate }) {
  const [open, setOpen] = useState(false);

  const go = (path) => {
    setOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
        <button type="button" onClick={() => go("/")} className="text-left">
          <span className="block font-heading text-xl font-extrabold tracking-tight text-[#233c75]">ResearchHub</span>
        </button>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Public navigation">
          <a href="/#home" onClick={(event) => { event.preventDefault(); go("/#home"); }} className="text-sm font-medium text-slate-600 hover:text-[#233c75]">Home</a>
          <a href="/#features" onClick={(event) => { event.preventDefault(); go("/#features"); }} className="text-sm font-medium text-slate-600 hover:text-[#233c75]">Features</a>
          <a href="/#about" onClick={(event) => { event.preventDefault(); go("/#about"); }} className="text-sm font-medium text-slate-600 hover:text-[#233c75]">About</a>
          <a href="/#contact" onClick={(event) => { event.preventDefault(); go("/#contact"); }} className="text-sm font-medium text-slate-600 hover:text-[#233c75]">Contact</a>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <button type="button" onClick={() => go("/login")} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#233c75] hover:bg-slate-100">Sign In</button>
          <button type="button" onClick={() => go("/register")} className="rounded-lg bg-[#6478e8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#5269d4]">Get Started</button>
        </div>
        <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-lg p-2 text-slate-700 md:hidden" aria-label="Toggle navigation">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-white px-5 py-4 md:hidden">
          <nav className="grid gap-3" aria-label="Mobile public navigation">
            <button type="button" onClick={() => go("/#home")} className="text-left text-sm font-medium text-slate-700">Home</button>
            <button type="button" onClick={() => go("/#features")} className="text-left text-sm font-medium text-slate-700">Features</button>
            <button type="button" onClick={() => go("/#about")} className="text-left text-sm font-medium text-slate-700">About</button>
            <button type="button" onClick={() => go("/#contact")} className="text-left text-sm font-medium text-slate-700">Contact</button>
            <button type="button" onClick={() => go("/login")} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#233c75]">Sign In</button>
            <button type="button" onClick={() => go("/register")} className="rounded-lg bg-[#6478e8] px-4 py-2.5 text-sm font-semibold text-white">Get Started</button>
          </nav>
        </div>
      )}
    </header>
  );
}
