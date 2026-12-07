import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import Teams from "./pages/Teams";
import Messages from "./pages/Messages";
import Documents from "./pages/Documents";
import Datasets from "./pages/Datasets";
import References from "./pages/References";
import Analytics from "./pages/Analytics";
import AIAssistant from "./pages/AIAssistant";
import ContributionTracking from "./pages/ContributionTracking";
import Calendar from "./pages/Calendar";
import Activity from "./pages/Activity";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import UserManagement from "./pages/admin/UserManagement";
import ProjectManagement from "./pages/admin/ProjectManagement";
import TeamManagement from "./pages/admin/TeamManagement";
import DocumentManagement from "./pages/admin/DocumentManagement";
import PlatformActivities from "./pages/admin/PlatformActivities";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import {
  AuthProvider,
  useAuth,
  type UserRole,
  type PublicUserRole,
} from "./context/AuthContext.tsx";
import { profileAPI, type ProfileData, type RegisterData } from "./services/api";

export interface SharedProfile {
  name: string;
  academicRole: string;
  role: UserRole;
  avatarUrl: string | null;
}

const PAGE_ACCESS: Record<string, UserRole[]> = {
  Analytics: ["Team Leader", "Professor", "Admin"],
  "User Management": ["Admin"],
  "Project Management": ["Admin"],
  "Team Management": ["Admin"],
  "Document Management": ["Admin"],
  "Platform Activities": ["Admin"],
};

function AppContent() {
  const {
    isAuthenticated, isLoading, user, hasRole,
    login, loginWithGoogle, loginWithGitHub,
    pendingLoginEmail, pendingLoginProvider, pendingGitHubAccount,
    pendingSocialRoleSelection, pendingSocialRoleEmail,
    completeSocialRegistration, cancelSocialRegistration,
    confirmGitHubLogin, cancelGitHubLogin, verifyLoginOtp, resendLoginOtp,
    register: useRegister, logout, resetPassword,
  } = useAuth();

  const [authPage, setAuthPage] = useState("Login");
  const [activePage, setActivePage] = useState(() => sessionStorage.getItem("activePage") || "Overview");
  const [sharedProfile, setSharedProfile] = useState<SharedProfile>({
    name: "Researcher", academicRole: "Research Member", role: "Researcher", avatarUrl: null,
  });

  const canOpenPage = (page: string) => {
    const allowedRoles = PAGE_ACCESS[page];
    return !allowedRoles || hasRole(...allowedRoles);
  };

  const handleNavigate = (page: string) => {
    setActivePage(canOpenPage(page) ? page : "Overview");
  };

  useEffect(() => {
    if (isAuthenticated && !canOpenPage(activePage)) setActivePage("Overview");
  }, [isAuthenticated, user?.role, activePage]);

  useEffect(() => {
    if (isAuthenticated) sessionStorage.setItem("activePage", activePage);
    else sessionStorage.removeItem("activePage");
  }, [activePage, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSharedProfile({ name: "Researcher", academicRole: "Research Member", role: "Researcher", avatarUrl: null });
      return;
    }
    let active = true;
    profileAPI.get().then((data: ProfileData) => {
      if (!active) return;
      setSharedProfile({
        name: data.name || user?.name || "Researcher",
        academicRole: data.academicRole || "Research Member",
        role: user?.role || "Researcher",
        avatarUrl: data.avatarUrl || null,
      });
    }).catch((error) => {
      console.error("Failed to load shared profile:", error);
      if (active) setSharedProfile((previous) => ({
        ...previous,
        name: user?.name || previous.name,
        role: user?.role || "Researcher",
      }));
    });
    return () => { active = false; };
  }, [isAuthenticated, user?.role, user?.name]);

  const handleLogin = async (email: string, password: string) => login(email, password);
  const handleGoogleLogin = async () => loginWithGoogle();
  const handleGitHubLogin = async () => loginWithGitHub();
  const handleConfirmGitHubLogin = async () => confirmGitHubLogin();
  const handleCancelGitHubLogin = async () => cancelGitHubLogin();
  const handleCompleteSocialRegistration = async (role: PublicUserRole) => completeSocialRegistration(role);
  const handleCancelSocialRegistration = async () => cancelSocialRegistration();

  const handleVerifyLoginOtp = async (email: string, otp: string) => {
    await verifyLoginOtp(email, otp);
    setActivePage("Overview");
  };
  const handleResendLoginOtp = async (email: string) => resendLoginOtp(email);
  const handleRegister = async (data: RegisterData) => {
    await useRegister(data);
    setActivePage("Overview");
  };
  const handleLogout = () => {
    logout();
    setAuthPage("Login");
    setActivePage("Overview");
    setSharedProfile({ name: "Researcher", academicRole: "Research Member", role: "Researcher", avatarUrl: null });
    sessionStorage.removeItem("activePage");
  };

  const renderAuthPage = () => {
    switch (authPage) {
      case "Register":
        return <Register onRegister={handleRegister} onNavigate={setAuthPage} />;
      case "Forgot Password":
        return <ForgotPassword onNavigate={setAuthPage} />;
      case "Reset Password":
        return <ResetPassword onNavigate={setAuthPage} onResetPassword={resetPassword} />;
      default:
        return (
          <Login
            onLogin={handleLogin}
            onGoogleLogin={handleGoogleLogin}
            onGitHubLogin={handleGitHubLogin}
            onConfirmGitHubLogin={handleConfirmGitHubLogin}
            onCancelGitHubLogin={handleCancelGitHubLogin}
            pendingGitHubAccount={pendingGitHubAccount}
            onVerifyOtp={handleVerifyLoginOtp}
            onResendOtp={handleResendLoginOtp}
            pendingLoginEmail={pendingLoginEmail}
            pendingLoginProvider={pendingLoginProvider}
            pendingSocialRoleSelection={pendingSocialRoleSelection}
            pendingSocialRoleEmail={pendingSocialRoleEmail}
            onCompleteSocialRegistration={handleCompleteSocialRegistration}
            onCancelSocialRegistration={handleCancelSocialRegistration}
            onNavigate={setAuthPage}
          />
        );
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case "Overview": return <Dashboard onNavigate={handleNavigate} role={sharedProfile.role} />;
      case "My Projects": return <Projects onNavigate={handleNavigate} />;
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
      case "User Management": return <UserManagement />;
      case "Project Management": return <ProjectManagement />;
      case "Team Management": return <TeamManagement />;
      case "Document Management": return <DocumentManagement />;
      case "Platform Activities": return <PlatformActivities />;
      case "My Profile":
        return <Profile onProfileChange={(data) => setSharedProfile((previous) => ({
          ...previous,
          name: data.name || "Researcher",
          academicRole: data.academicRole || "Research Member",
          avatarUrl: data.avatarUrl || null,
        }))} />;
      case "Settings": return <Settings />;
      default:
        return <div className="p-8 md:p-12"><h1 className="text-3xl font-bold text-white">{activePage}</h1><p className="mt-3 text-gray-500">This module will be implemented in the upcoming development phase.</p></div>;
    }
  };

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#09090f]"><div className="flex flex-col items-center gap-4"><div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500" /><p className="text-sm text-gray-400">Loading ResearchHub...</p></div></div>;
  }

  if (!isAuthenticated) {
    return <><Toaster theme="dark" position="top-right" richColors closeButton />{renderAuthPage()}</>;
  }

  return (
    <MainLayout activePage={activePage} onNavigate={handleNavigate} onLogout={handleLogout} profile={sharedProfile}>
      <Toaster theme="dark" position="top-right" richColors closeButton />
      {renderPage()}
    </MainLayout>
  );
}

function App() {
  return <AuthProvider><AppContent /></AuthProvider>;
}

export default App;
