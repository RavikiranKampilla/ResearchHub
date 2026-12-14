import { useState } from "react";

const KEY = "researchhub_cookie_consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (!saved) return true;
      const preferences = JSON.parse(saved);
      return preferences?.essential !== true;
    } catch {
      return true;
    }
  });

  const save = (value) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...value, updatedAt: new Date().toISOString() }));
    } catch {
      // Essential authentication storage remains available independently.
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside className="fixed bottom-3 left-3 right-3 z-50 mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_10px_30px_rgba(15,23,42,.16)] sm:bottom-4 sm:left-4 sm:right-4" role="dialog" aria-label="Cookie consent">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <p className="font-heading text-sm font-bold text-slate-900">Cookie and storage</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            ResearchHub uses essential browser storage to keep you signed in and operate securely.
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("researchhub:navigate", { detail: "/cookies" }))} className="ml-1 font-semibold text-[#5269d4] underline">Cookie Policy</button>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button type="button" onClick={() => save({ essential: true, accepted: true })} className="rounded-lg bg-[#6478e8] px-3 py-2 text-xs font-semibold text-white">Accept All</button>
          <button type="button" onClick={() => save({ essential: true, accepted: false })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">Reject Non-Essential</button>
        </div>
      </div>
    </aside>
  );
}
