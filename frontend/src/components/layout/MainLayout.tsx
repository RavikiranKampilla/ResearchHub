import { useEffect, useState, type ReactNode } from "react";
import { X, LogOut } from "lucide-react";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import type { SharedProfile } from "../../App";

interface MainLayoutProps {
  children: ReactNode;
  activePage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
  profile: SharedProfile;
}

export default function MainLayout({
  children,
  activePage,
  onNavigate,
  onLogout,
  profile,
}: MainLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  const handleNavigate = (page: string) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const renderSidebar = () => (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-hidden">
        <Sidebar
          activePage={activePage}
          onNavigate={handleNavigate}
          profile={profile}
        />
      </div>

      <div className="shrink-0 border-t border-white/[0.08] bg-[#0e0f18] p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:border-red-500/50 hover:bg-red-500/20 hover:text-red-300"
        >
          <LogOut size={18} className="text-red-400" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full overflow-x-clip bg-[#09090f] text-white">
      <aside className="sticky top-0 hidden h-dvh w-[280px] shrink-0 flex-col overflow-hidden border-r border-white/[0.08] bg-[#0e0f18] xl:w-[310px] lg:flex">
        {renderSidebar()}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-label="Main navigation">
          <button
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <aside className="relative flex h-full w-[min(300px,88vw)] max-w-[88vw] flex-col overflow-hidden border-r border-white/10 bg-[#0e0f18] shadow-2xl">
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="absolute right-4 top-5 z-10 rounded-lg bg-white/[0.06] p-2 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="ambient-glow flex min-h-dvh min-w-0 flex-1 flex-col">
        <Topbar
          activePage={activePage}
          onMenuClick={() => setMobileMenuOpen(true)}
          onNavigate={handleNavigate}
          profile={profile}
        />
        <main className="min-w-0 w-full flex-1 overflow-x-clip">{children}</main>
      </div>
    </div>
  );
}
