import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { signOut as firebaseSignOut } from "firebase/auth";
import {
  auth,
  signInWithGitHub,
  signInWithGoogle,
} from "../firebase/firebase.js";
import { authAPI } from "../services/api.js";

const AuthContext = createContext(undefined);
const roleLabels = {
  researcher: "Researcher",
  teamleader: "Team Leader",
  professor: "Professor",
  admin: "Admin",
};

const normalizeUser = (user) => {
  if (!user || typeof user !== "object") {
    throw new Error("The authentication service returned an invalid user.");
  }
  const normalizedRole = roleLabels[String(user.role || "").replace(/\s/g, "").toLowerCase()];
  return { ...user, role: normalizedRole || "Researcher" };
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(
    sessionStorage.getItem("researchhub_token") || localStorage.getItem("researchhub_token"),
  ));
  const [sessionError, setSessionError] = useState("");
  const [pendingLoginEmail, setPendingLoginEmail] = useState(null);
  const [pendingLoginProvider, setPendingLoginProvider] = useState(null);
  const [pendingRegistrationEmail, setPendingRegistrationEmail] = useState(null);
  const [pendingSocialAuth, setPendingSocialAuth] = useState(null);

  useEffect(() => {
    let active = true;
    const storedToken = sessionStorage.getItem("researchhub_token")
      || localStorage.getItem("researchhub_token");

    if (!storedToken) return undefined;

    authAPI.getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(normalizeUser(currentUser));
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          authAPI.logout();
        } else {
          setSessionError("Unable to verify your saved session. Check the backend connection and try again.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    sessionError,
    pendingLoginEmail,
    pendingLoginProvider,
    pendingRegistrationEmail,
    pendingGitHubAccount: null,
    pendingSocialRoleSelection: Boolean(pendingSocialAuth),
    pendingSocialRoleEmail: pendingSocialAuth?.email || null,
    pendingSocialRoleProvider: pendingSocialAuth?.provider || null,
    hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    can: () => Boolean(user),
    updateUser: (updates) => setUser((current) => current ? { ...current, ...updates } : current),
    login: async (email, password) => {
      const result = await authAPI.login({ email, password });
      setPendingLoginEmail(result.email || email);
      setPendingLoginProvider("email");
      setSessionError("");
      return result;
    },
    verifyLoginOtp: async (email, otp) => {
      const result = await authAPI.verifyLoginOtp(email, otp);
      if (!result.token) throw new Error("The server did not issue an authentication token.");
      setUser(normalizeUser(result.user));
      setPendingLoginEmail(null);
      setPendingLoginProvider(null);
      return result;
    },
    resendLoginOtp: authAPI.resendLoginOtp,
    register: async (data) => {
      const result = await authAPI.register(data);
      setPendingRegistrationEmail(result.email || data.email);
      return result;
    },
    verifyRegistrationOtp: async (email, otp) => {
      const result = await authAPI.verifyRegistrationOtp(email, otp);
      if (!result.token) throw new Error("The server did not issue an authentication token.");
      setUser(normalizeUser(result.user));
      setPendingRegistrationEmail(null);
      return result;
    },
    resendRegistrationOtp: authAPI.resendRegistrationOtp,
    forgotPassword: authAPI.forgotPassword,
    resetPassword: authAPI.resetPassword,
    loginWithGoogle: async () => {
      const { idToken } = await signInWithGoogle();
      const result = await authAPI.firebaseLogin({ idToken });
      if (result.requiresRoleSelection) {
        setPendingSocialAuth({ idToken, provider: "google", email: result.email || "" });
        return result;
      }
      if (!result.token) throw new Error("The server did not issue an authentication token.");
      setUser(normalizeUser(result.user));
      setPendingSocialAuth(null);
      return result;
    },
    loginWithGitHub: async () => {
      const { idToken, githubAccessToken } = await signInWithGitHub();
      const result = await authAPI.firebaseLogin({
        idToken,
        githubAccessToken,
      });
      if (result.requiresRoleSelection) {
        setPendingSocialAuth({
          idToken,
          githubAccessToken,
          provider: "github",
          email: result.email || "",
        });
        return result;
      }
      if (!result.token) throw new Error("The server did not issue an authentication token.");
      setUser(normalizeUser(result.user));
      setPendingSocialAuth(null);
      return result;
    },
    completeSocialRegistration: async (role) => {
      if (!pendingSocialAuth) {
        throw new Error("Your social sign-up has expired. Please start again.");
      }
      const result = await authAPI.firebaseLogin({
        idToken: pendingSocialAuth.idToken,
        githubAccessToken: pendingSocialAuth.githubAccessToken,
        role,
      });
      if (!result.token) throw new Error("The server did not issue an authentication token.");
      setUser(normalizeUser(result.user));
      setPendingSocialAuth(null);
      return result;
    },
    cancelSocialRegistration: async () => {
      setPendingSocialAuth(null);
      if (auth) await firebaseSignOut(auth);
    },
    confirmGitHubLogin: async () => {},
    cancelGitHubLogin: async () => {},
    sendRegistrationOtp: authAPI.resendRegistrationOtp,
    logout: async () => {
      authAPI.logout();
      setUser(null);
      setPendingLoginEmail(null);
      setPendingLoginProvider(null);
      setPendingRegistrationEmail(null);
      setPendingSocialAuth(null);
      if (auth) await firebaseSignOut(auth);
    },
  }), [
    user,
    isLoading,
    sessionError,
    pendingLoginEmail,
    pendingLoginProvider,
    pendingRegistrationEmail,
    pendingSocialAuth,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Context providers and hooks are intentionally co-located in this module.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
