import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { authAPI, type RegisterData } from "../services/api";
import {
  auth as firebaseAuth,
  signInWithGoogle,
  signInWithGitHub,
} from "../firebase/firebase";
import { signOut } from "firebase/auth";

export type UserRole = "Researcher" | "Team Leader" | "Professor" | "Admin";
export type LoginProvider = "password" | "google" | "github";
export type PublicUserRole = Exclude<UserRole, "Admin">;
export type Permission =
  | "createProject"
  | "manageTasks"
  | "inviteMembers"
  | "manageTeamRoles"
  | "deleteAnyProject"
  | "viewAllProjects";

export interface User {
  id: string;
  name: string;
  email: string;
  institution: string;
  role: UserRole;
}

export interface GitHubAccount {
  name: string;
  email: string;
}

interface SocialCredentials {
  idToken: string;
  githubAccessToken?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  pendingLoginEmail: string | null;
  pendingLoginProvider: LoginProvider | null;
  pendingGitHubAccount: GitHubAccount | null;
  pendingSocialRoleSelection: boolean;
  pendingSocialRoleEmail: string | null;
  pendingSocialRoleProvider: "google" | "github" | null;
  hasRole: (...roles: UserRole[]) => boolean;
  can: (permission: Permission) => boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithGitHub: () => Promise<void>;
  completeSocialRegistration: (role: PublicUserRole) => Promise<void>;
  cancelSocialRegistration: () => Promise<void>;
  confirmGitHubLogin: () => Promise<void>;
  cancelGitHubLogin: () => Promise<void>;
  verifyLoginOtp: (email: string, otp: string) => Promise<void>;
  resendLoginOtp: (email: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  sendRegistrationOtp: (data: RegisterData) => Promise<void>;
  verifyRegistrationOtp: (email: string, otp: string) => Promise<void>;
  logout: () => void;
  resetPassword: (password: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const roleMap: Record<string, UserRole> = {
  researcher: "Researcher",
  teamleader: "Team Leader",
  professor: "Professor",
  admin: "Admin",
};

function mapUser(raw: any): User {
  return {
    id: raw.id || raw._id,
    name: raw.name,
    email: raw.email,
    institution: raw.institution || "",
    role: roleMap[String(raw.role || "researcher").replace(/[_ -]/g, "").toLowerCase()] || "Researcher",
  };
}

function hasPermissionForRole(role: UserRole | undefined, permission: Permission): boolean {
  if (!role) return false;
  switch (permission) {
    case "createProject": return true;
    case "manageTasks":
    case "inviteMembers": return role === "Team Leader" || role === "Professor" || role === "Admin";
    case "manageTeamRoles":
    case "deleteAnyProject":
    case "viewAllProjects": return role === "Admin";
    default: return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingLoginEmail, setPendingLoginEmail] = useState<string | null>(null);
  const [pendingLoginProvider, setPendingLoginProvider] = useState<LoginProvider | null>(null);
  const [pendingSocialRoleSelection, setPendingSocialRoleSelection] = useState(false);
  const [pendingSocialRoleEmail, setPendingSocialRoleEmail] = useState<string | null>(null);
  const [pendingSocialRoleProvider, setPendingSocialRoleProvider] = useState<"google" | "github" | null>(null);
  const [pendingSocialCredentials, setPendingSocialCredentials] = useState<SocialCredentials | null>(null);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      if (!sessionStorage.getItem("researchhub_token")) {
        if (active) setIsLoading(false);
        return;
      }
      try {
        const current = await authAPI.getCurrentUser();
        if (active) setUser(mapUser(current));
      } catch {
        authAPI.logout();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void restore();
    return () => { active = false; };
  }, []);

  const clearSocialRoleSelection = () => {
    setPendingSocialRoleSelection(false);
    setPendingSocialRoleEmail(null);
    setPendingSocialRoleProvider(null);
    setPendingSocialCredentials(null);
  };

  const hasRole = (...roles: UserRole[]) => Boolean(user && roles.includes(user.role));
  const can = (permission: Permission) => hasPermissionForRole(user?.role, permission);

  const login = async (email: string, password: string) => {
    authAPI.logout();
    setUser(null);
    const result = await authAPI.login({ email, password });
    setPendingLoginEmail(result.email ?? null);
    setPendingLoginProvider("password");
  };

  const loginWithFirebase = async (provider: "google" | "github"): Promise<void> => {
    authAPI.logout();
    setUser(null);
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
    clearSocialRoleSelection();
    const result = provider === "google" ? await signInWithGoogle() : await signInWithGitHub();
    const credentials: SocialCredentials = {
      idToken: result.idToken,
      ...(provider === "github" && result.githubAccessToken ? { githubAccessToken: result.githubAccessToken } : {}),
    };
    const response = await authAPI.firebaseLogin(credentials);

    if (response.requiresRoleSelection) {
      setPendingSocialCredentials(credentials);
      setPendingSocialRoleSelection(true);
      setPendingSocialRoleEmail(response.email || null);
      setPendingSocialRoleProvider(provider);
      return;
    }
    if (!response.requiresOtp || !response.email) {
      throw new Error(response.message || "Unable to start social sign-in verification.");
    }
    setPendingLoginEmail(response.email);
    setPendingLoginProvider(provider);
  };

  const loginWithGoogle = async () => loginWithFirebase("google");
  const loginWithGitHub = async () => loginWithFirebase("github");

  const completeSocialRegistration = async (role: PublicUserRole) => {
    if (!pendingSocialCredentials) throw new Error("Your social sign-up session has expired. Please sign in again.");
    const response = await authAPI.firebaseLogin({ ...pendingSocialCredentials, role });
    if (!response.requiresOtp || !response.email) throw new Error(response.message || "Unable to complete social registration.");
    const provider = pendingSocialRoleProvider;
    clearSocialRoleSelection();
    setPendingLoginEmail(response.email);
    setPendingLoginProvider(provider || "google");
  };

  const cancelSocialRegistration = async () => {
    clearSocialRoleSelection();
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
    await signOut(firebaseAuth);
  };

  const confirmGitHubLogin = async () => {
    if (!pendingLoginEmail) throw new Error("Please sign in with GitHub first.");
  };
  const cancelGitHubLogin = async () => {
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
    await signOut(firebaseAuth);
  };

  const verifyLoginOtp = async (email: string, otp: string) => {
    const result = await authAPI.verifyLoginOtp(email, otp);
    setUser(mapUser(result));
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
    clearSocialRoleSelection();
  };
  const resendLoginOtp = async (email: string) => { await authAPI.resendLoginOtp(email); };
  const register = async (data: RegisterData) => {
    const result = await authAPI.register(data);
    setUser(mapUser(result));
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
  };
  const logout = () => {
    authAPI.logout();
    void signOut(firebaseAuth);
    setUser(null);
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
    clearSocialRoleSelection();
  };

  const value: AuthContextType = {
    user, isAuthenticated: Boolean(user), isLoading,
    pendingLoginEmail, pendingLoginProvider, pendingGitHubAccount: null,
    pendingSocialRoleSelection, pendingSocialRoleEmail, pendingSocialRoleProvider,
    hasRole, can, login, loginWithGoogle, loginWithGitHub,
    completeSocialRegistration, cancelSocialRegistration,
    confirmGitHubLogin, cancelGitHubLogin, verifyLoginOtp, resendLoginOtp,
    register,
    sendRegistrationOtp: async () => { throw new Error("Registration OTP is not enabled."); },
    verifyRegistrationOtp: async () => { throw new Error("Registration OTP is not enabled."); },
    logout,
    resetPassword: () => { throw new Error("Password reset is not implemented by the connected backend yet."); },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
