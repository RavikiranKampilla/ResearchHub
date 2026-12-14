import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import MainLayout from "./components/layout/MainLayout.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";
import Activity from "./pages/Activity.jsx";
import AIAssistant from "./pages/AIAssistant.jsx";
import Analytics from "./pages/Analytics.jsx";
import Calendar from "./pages/Calendar.jsx";
import ContributionTracking from "./pages/ContributionTracking.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Datasets from "./pages/Datasets.jsx";
import Discussions from "./pages/Discussions.jsx";
import Documents from "./pages/Documents.jsx";
import LiteratureReview from "./pages/LiteratureReview.jsx";
import Messages from "./pages/Messages.jsx";
import Notifications from "./pages/Notifications.jsx";
import Profile from "./pages/Profile.jsx";
import Projects from "./pages/Projects.jsx";
import References from "./pages/References.jsx";
import ResearchSearch from "./pages/ResearchSearch.jsx";
import Settings from "./pages/Settings.jsx";
import Tasks from "./pages/Tasks.jsx";
import Teams from "./pages/Teams.jsx";
import DocumentManagement from "./pages/admin/DocumentManagement.jsx";
import PlatformActivities from "./pages/admin/PlatformActivities.jsx";
import ProjectManagement from "./pages/admin/ProjectManagement.jsx";
import TeamManagement from "./pages/admin/TeamManagement.jsx";
import UserManagement from "./pages/admin/UserManagement.jsx";
import PublicLanding from "./pages/public/PublicLanding.jsx";
import LegalPage from "./pages/public/LegalPage.jsx";
import CookieConsent from "./components/public/CookieConsent.jsx";

const PAGE_ACCESS = {
  Analytics: ["Team Leader", "Professor", "Admin"],
  "Contribution Tracking": ["Team Leader", "Professor", "Admin"],
  "User Management": ["Admin"],
  "Project Management": ["Admin"],
  "Team Management": ["Admin"],
  "Document Management": ["Admin"],
  "Platform Activities": ["Admin"],
};

function PublicResearchAccess({ activePage, onNavigate, onSignIn }) {
  const selectedPage = activePage === "Literature Review"
    ? "Literature Review"
    : "Research Search";

  return (
    <main className="min-h-screen bg-[#f4f6fb] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-sm font-bold tracking-wide">ResearchHub</p>
            <p className="mt-1 text-xs text-slate-500">Research collaboration workspace</p>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
            Public research tools
          </span>
          <button type="button" onClick={onSignIn} className="rounded-lg bg-[#233c75] px-4 py-2 text-sm font-medium text-white hover:bg-[#1b315f]">
            Sign in
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-6">
        <section
          className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
          role="status"
        >
          <strong>Public research tools.</strong>{" "}
          Sign in to open protected dashboards and project data. Publication search is
          available without an account.
        </section>

        <nav className="flex flex-wrap gap-2" aria-label="Public research tools">
          {["Research Search", "Literature Review"].map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              aria-pressed={selectedPage === page}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                selectedPage === page
                  ? "bg-[#233c75] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {page}
            </button>
          ))}
        </nav>

        <div className="mt-5">
          {selectedPage === "Literature Review" ? <LiteratureReview /> : <ResearchSearch />}
        </div>
        {selectedPage === "Literature Review" && (
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Publications are retrieved from Crossref. AI review generation uses the
            protected backend and may remain unavailable until workspace authentication
            is configured.
          </p>
        )}
      </div>
    </main>
  );
}

function AppContent() {
  const {
    isAuthenticated,
    isLoading,
    user,
    hasRole,
    updateUser,
    sessionError,
    pendingLoginEmail,
    pendingLoginProvider,
    pendingEmailVerification,
    resendEmailVerification,
    completeEmailVerification,
    cancelEmailVerification,
    pendingGitHubAccount,
    pendingSocialRoleSelection,
    pendingSocialRoleEmail,
    login,
    loginWithGoogle,
    loginWithGitHub,
    verifyLoginOtp,
    resendLoginOtp,
    register,
    pendingRegistrationEmail,
    forgotPassword,
    resetPassword,
    completeSocialRegistration,
    cancelSocialRegistration,
    confirmGitHubLogin,
    cancelGitHubLogin,
    logout,
  } = useAuth();
  const [activePage, setActivePage] = useState("Overview");
  const [authPage, setAuthPage] = useState(() => (
    window.location.pathname === "/register"
      ? "Register"
      : new URLSearchParams(window.location.search).get("mode") === "resetPassword"
      ? "Reset Password"
      : "Login"
  ));
  const [publicRoute, setPublicRoute] = useState(() => `${window.location.pathname}${window.location.hash}`);
  const [publicPage, setPublicPage] = useState("Research Search");
  const [researchQuery, setResearchQuery] = useState("");
  const [resetCode] = useState(() => new URLSearchParams(window.location.search).get("oobCode") || "");
  const [createProjectOnOpen, setCreateProjectOnOpen] = useState(false);
  useEffect(() => {
    const savedTheme = localStorage.getItem("researchhub_theme");
    const theme = savedTheme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
  }, []);
  const navigatePublic = (path) => {
    const [pathname, hash = ""] = path.split("#");
    window.history.pushState({}, "", hash ? `${pathname}#${hash}` : pathname);
    setPublicRoute(`${pathname}${hash ? `#${hash}` : ""}`);
    if (pathname === "/login") setAuthPage("Login");
    if (pathname === "/register") setAuthPage("Register");
    if (hash) {
      window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }), 50);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  useEffect(() => {
    const syncRoute = () => setPublicRoute(`${window.location.pathname}${window.location.hash}`);
    const navigate = (event) => navigatePublic(event.detail);
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("researchhub:navigate", navigate);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("researchhub:navigate", navigate);
    };
  }, []);
  const canOpenPage = (page) => {
    const allowedRoles = PAGE_ACCESS[page];
    return !allowedRoles || hasRole(...allowedRoles);
  };
  const handleNavigate = (page) => {
    setActivePage(canOpenPage(page) ? page : "Overview");
    if (page !== "Research Search") setResearchQuery("");
    setCreateProjectOnOpen(false);
  };
  const handleSearchResearch = (query) => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;
    setResearchQuery(trimmedQuery);
    handleNavigate("Research Search");
  };
  const handleCreateProject = () => {
    setActivePage("My Projects");
    setCreateProjectOnOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090f]">
        <p className="text-sm text-gray-400">Loading ResearchHub...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const publicPath = publicRoute.split("#")[0].split("?")[0];
    if (publicPath === "/terms" || publicPath === "/privacy" || publicPath === "/cookies") {
      const type = publicPath.slice(1);
      return (
        <>
          <LegalPage key={publicRoute} type={type} onNavigate={navigatePublic} />
          <CookieConsent />
        </>
      );
    }

    if (publicRoute === "/" || publicRoute.startsWith("/#") || publicRoute === "") {
      return (
        <>
          <PublicLanding onNavigate={navigatePublic} />
          <CookieConsent />
        </>
      );
    }

    if (authPage === "Research Search" || authPage === "Literature Review") {
      return (
        <PublicResearchAccess
          activePage={publicPage}
          onNavigate={setPublicPage}
          onSignIn={() => setAuthPage("Login")}
        />
      );
    }

    if (authPage === "Register") {
      return (
        <Register
          onRegister={register}
          onGoogleLogin={loginWithGoogle}
          onGitHubLogin={loginWithGitHub}
          pendingSocialRoleSelection={pendingSocialRoleSelection}
          pendingSocialRoleEmail={pendingSocialRoleEmail}
          onCompleteSocialRegistration={completeSocialRegistration}
          onCancelSocialRegistration={cancelSocialRegistration}
          onNavigate={(page) => {
            setAuthPage(page);
            if (page === "Login") navigatePublic("/login");
          }}
          pendingRegistrationEmail={pendingRegistrationEmail}
          pendingEmailVerification={pendingEmailVerification}
          onResendVerification={resendEmailVerification}
          onConfirmVerification={completeEmailVerification}
          onCancelVerification={cancelEmailVerification}
        />
      );
    }

    if (authPage === "Forgot Password") {
      return (
        <ForgotPassword
          onNavigate={setAuthPage}
          onForgotPassword={forgotPassword}
        />
      );
    }

    if (authPage === "Reset Password") {
      return (
        <ResetPassword
          actionCode={resetCode}
          onNavigate={setAuthPage}
          onResetPassword={resetPassword}
        />
      );
    }

    return (
      <Login
        onLogin={login}
        onGoogleLogin={loginWithGoogle}
        onGitHubLogin={loginWithGitHub}
        onConfirmGitHubLogin={confirmGitHubLogin}
        onCancelGitHubLogin={cancelGitHubLogin}
        pendingGitHubAccount={pendingGitHubAccount}
        onVerifyOtp={verifyLoginOtp}
        onResendOtp={resendLoginOtp}
        pendingLoginEmail={pendingLoginEmail}
        pendingLoginProvider={pendingLoginProvider}
        pendingEmailVerification={pendingEmailVerification}
        onResendEmailVerification={resendEmailVerification}
        onConfirmEmailVerification={completeEmailVerification}
        onCancelEmailVerification={cancelEmailVerification}
        pendingSocialRoleSelection={pendingSocialRoleSelection}
        pendingSocialRoleEmail={pendingSocialRoleEmail}
        onCompleteSocialRegistration={completeSocialRegistration}
        onCancelSocialRegistration={cancelSocialRegistration}
        onNavigate={(page) => {
          if (page === "Research Search" || page === "Literature Review") {
            setPublicPage(page);
          }
          setAuthPage(page);
          if (page === "Register") navigatePublic("/register");
          if (page === "Login") navigatePublic("/login");
          if (page === "Forgot Password") navigatePublic("/forgot-password");
          if (page === "Reset Password") navigatePublic("/reset-password");
        }}
        sessionError={sessionError}
      />
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case "Overview": return <Dashboard onNavigate={handleNavigate} onCreateProject={handleCreateProject} role={user.role} />;
      case "My Projects": return <Projects onNavigate={handleNavigate} openCreateProject={createProjectOnOpen} onCreateProjectHandled={() => setCreateProjectOnOpen(false)} />;
      case "My Tasks": return <Tasks onNavigate={handleNavigate} />;
      case "Teams": return <Teams />;
      case "Messages": return <Messages />;
      case "Documents": return <Documents />;
      case "Datasets": return <Datasets />;
      case "References": return <References />;
      case "Analytics": return <Analytics />;
      case "Contribution Tracking": return <ContributionTracking />;
      case "Calendar": return <Calendar />;
      case "Activity": return <Activity />;
      case "AI Assistant": return <AIAssistant />;
      case "Research Search": return <ResearchSearch key={researchQuery} initialQuery={researchQuery} />;
      case "Literature Review": return <LiteratureReview />;
      case "Discussions": return <Discussions />;
      case "Notifications": return <Notifications />;
      case "User Management": return <UserManagement />;
      case "Project Management": return <ProjectManagement />;
      case "Team Management": return <TeamManagement />;
      case "Document Management": return <DocumentManagement />;
      case "Platform Activities": return <PlatformActivities />;
      case "My Profile":
        return <Profile onProfileChange={(profile) => updateUser({
          name: profile.name || user.name,
          institution: profile.institution || user.institution,
          academicRole: profile.academicRole || user.academicRole,
          avatarUrl: profile.avatarUrl || null,
        })} />;
      case "Settings": return <Settings />;
      default: return <Dashboard onNavigate={handleNavigate} onCreateProject={handleCreateProject} role={user.role} />;
    }
  };

  return (
    <MainLayout
      activePage={activePage}
      onNavigate={handleNavigate}
      onSearchResearch={handleSearchResearch}
      onLogout={async () => {
        await logout();
        navigatePublic("/");
      }}
      profile={user}
    >
      <Toaster theme="light" position="top-right" richColors closeButton />
      {renderPage()}
    </MainLayout>
  );
}

export default function App() {
  return <AuthProvider><AppContent /></AuthProvider>;
}
