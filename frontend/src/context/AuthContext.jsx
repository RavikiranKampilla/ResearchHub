import { createContext, useContext, useEffect, useState } from "react";
import { signOut as firebaseSignOut } from "firebase/auth";
import {
  auth,
  getFirebaseAuthErrorMessage,
  loginWithEmail,
  loginWithLegacyCustomToken,
  refreshFirebaseUser,
  registerWithEmail,
  sendPasswordReset,
  sendVerificationEmail,
  signInWithGitHub,
  signInWithGoogle,
  applyPasswordReset,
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

const getErrorCode = (error) =>
  typeof error === "object" && error && "code" in error ? String(error.code) : "";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(
    sessionStorage.getItem("researchhub_token") || localStorage.getItem("researchhub_token"),
  ));
  const [sessionError, setSessionError] = useState("");
  const [pendingLoginEmail, setPendingLoginEmail] = useState(null);
  const [pendingLoginProvider, setPendingLoginProvider] = useState(null);
  const [pendingEmailVerification, setPendingEmailVerification] = useState(false);
  const [pendingRegistrationEmail, setPendingRegistrationEmail] = useState(null);
  const [pendingRegistrationData, setPendingRegistrationData] = useState(null);
  const [pendingChallengeToken, setPendingChallengeToken] = useState(null);
  const [pendingSocialAuth, setPendingSocialAuth] = useState(null);

  const clearLoginState = () => {
    setPendingLoginEmail(null);
    setPendingLoginProvider(null);
    setPendingEmailVerification(false);
    setPendingChallengeToken(null);
  };

  useEffect(() => {
    let active = true;
    const storedToken = sessionStorage.getItem("researchhub_token")
      || localStorage.getItem("researchhub_token");

    if (!storedToken) {
      return undefined;
    }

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

  useEffect(() => {
    const expireSession = (message = "") => {
      authAPI.logout();
      setUser(null);
      clearLoginState();
      setSessionError(message || "Your session has expired. Please sign in again.");
    };

    const handleUnauthorized = (event) => expireSession(
      typeof event.detail === "string" && event.detail
        ? event.detail
        : "Your session has expired. Please sign in again.",
    );

    const handleStorage = (event) => {
      if (event.key === "researchhub_token" && !event.newValue) expireSession("");
    };

    const storedToken = sessionStorage.getItem("researchhub_token") || localStorage.getItem("researchhub_token");
    let expiryTimer;
    if (storedToken) {
      try {
        const payload = JSON.parse(atob(storedToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (payload.exp) {
          const remaining = payload.exp * 1000 - Date.now();
          if (remaining <= 0) expireSession();
          else expiryTimer = window.setTimeout(() => expireSession(), remaining);
        }
      } catch {
        expireSession("Your saved session is invalid. Please sign in again.");
      }
    }

    window.addEventListener("researchhub:unauthorized", handleUnauthorized);
    window.addEventListener("storage", handleStorage);
    return () => {
      if (expiryTimer) window.clearTimeout(expiryTimer);
      window.removeEventListener("researchhub:unauthorized", handleUnauthorized);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const finishFirebaseLogin = async (firebaseUser, provider, githubAccessToken, role) => {
    const response = await authAPI.firebaseLogin({
      idToken: await firebaseUser.getIdToken(),
      ...(githubAccessToken ? { githubAccessToken } : {}),
      ...(role ? { role } : {}),
    });

    if (response.requiresEmailVerification) {
      setPendingEmailVerification(true);
      setPendingLoginEmail(response.email || firebaseUser.email || null);
      setPendingLoginProvider(provider);
      return response;
    }
    if (response.requiresRoleSelection) {
      setPendingSocialAuth({
        idToken: await firebaseUser.getIdToken(),
        ...(githubAccessToken ? { githubAccessToken } : {}),
        provider,
        email: response.email || "",
      });
      return response;
    }
    if (response.requiresOtp) {
      if (!response.challengeToken || !response.email) {
        throw new Error(response.message || "Unable to start two-factor verification.");
      }
      setPendingChallengeToken(response.challengeToken);
      setPendingLoginEmail(response.email);
      setPendingLoginProvider(provider);
      return response;
    }
    if (!response.token || !response.user) {
      throw new Error(response.message || "Unable to complete sign-in.");
    }
    setUser(normalizeUser(response.user));
    setSessionError("");
    clearLoginState();
    setPendingRegistrationEmail(null);
    setPendingRegistrationData(null);
    setPendingSocialAuth(null);
    return response;
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    sessionError,
    pendingLoginEmail,
    pendingLoginProvider,
    pendingEmailVerification,
    pendingRegistrationEmail,
    pendingGitHubAccount: null,
    pendingSocialRoleSelection: Boolean(pendingSocialAuth),
    pendingSocialRoleEmail: pendingSocialAuth?.email || null,
    pendingSocialRoleProvider: pendingSocialAuth?.provider || null,
    hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    can: () => Boolean(user),
    updateUser: (updates) => setUser((current) => current ? { ...current, ...updates } : current),
    login: async (email, password) => {
      authAPI.logout();
      setUser(null);
      clearLoginState();
      let firebaseUser;
      try {
        firebaseUser = (await loginWithEmail(email, password)).user;
      } catch (error) {
        if (!["auth/user-not-found", "auth/invalid-credential"].includes(getErrorCode(error))) {
          throw new Error(getFirebaseAuthErrorMessage(error), { cause: error });
        }
        try {
          const { customToken } = await authAPI.migrateLegacyPasswordLogin({ email, password });
          firebaseUser = (await loginWithLegacyCustomToken(customToken)).user;
        } catch (migrationError) {
          throw new Error(getFirebaseAuthErrorMessage(migrationError), { cause: migrationError });
        }
      }
      if (!firebaseUser.emailVerified) {
        setPendingLoginEmail(firebaseUser.email);
        setPendingLoginProvider("password");
        setPendingEmailVerification(true);
        return;
      }
      try {
        await finishFirebaseLogin(firebaseUser, "password");
      } catch (error) {
        throw new Error(getFirebaseAuthErrorMessage(error), { cause: error });
      }
    },
    loginWithGoogle: async () => {
      authAPI.logout();
      setUser(null);
      clearLoginState();
      setPendingSocialAuth(null);
      const { user: firebaseUser } = await signInWithGoogle();
      await finishFirebaseLogin(firebaseUser, "google");
    },
    loginWithGitHub: async () => {
      authAPI.logout();
      setUser(null);
      clearLoginState();
      setPendingSocialAuth(null);
      const { user: firebaseUser, githubAccessToken } = await signInWithGitHub();
      await finishFirebaseLogin(firebaseUser, "github", githubAccessToken);
    },
    completeSocialRegistration: async (role, consent) => {
      if (!pendingSocialAuth) throw new Error("Your social sign-up has expired. Please start again.");
      const response = await authAPI.firebaseLogin({
        idToken: pendingSocialAuth.idToken,
        githubAccessToken: pendingSocialAuth.githubAccessToken,
        role,
        ...(consent || {}),
      });
      if (response.requiresOtp) {
        setPendingSocialAuth(null);
        setPendingChallengeToken(response.challengeToken);
        setPendingLoginEmail(response.email);
        setPendingLoginProvider(pendingSocialAuth.provider);
        return;
      }
      if (!response.token || !response.user) {
        throw new Error(response.message || "Unable to complete registration.");
      }
      setUser(normalizeUser(response.user));
      setPendingSocialAuth(null);
    },
    cancelSocialRegistration: async () => {
      setPendingSocialAuth(null);
      if (auth) await firebaseSignOut(auth);
    },
    confirmGitHubLogin: async () => {},
    cancelGitHubLogin: async () => {
      if (auth) await firebaseSignOut(auth);
      clearLoginState();
    },
    verifyLoginOtp: async (_email, otp) => {
      if (!pendingChallengeToken) throw new Error("Your verification challenge has expired. Please sign in again.");
      const result = await authAPI.verifyLoginOtp(pendingChallengeToken, otp);
      if (!result.token || !result.user) throw new Error("The server did not issue an authentication token.");
      setUser(normalizeUser(result.user));
      clearLoginState();
      setPendingSocialAuth(null);
    },
    resendLoginOtp: async () => {
      if (!pendingChallengeToken) throw new Error("Your verification challenge has expired. Please sign in again.");
      const result = await authAPI.resendLoginOtp(pendingChallengeToken);
      if (!result.challengeToken) throw new Error("Unable to resend the verification code.");
      setPendingChallengeToken(result.challengeToken);
    },
    resendEmailVerification: async () => {
      const firebaseUser = auth?.currentUser;
      if (!firebaseUser || firebaseUser.emailVerified) throw new Error("There is no pending email verification.");
      await sendVerificationEmail(firebaseUser);
    },
    completeEmailVerification: async () => {
      const firebaseUser = auth?.currentUser;
      if (!firebaseUser) throw new Error("Your verification session has expired. Please sign in again.");
      await refreshFirebaseUser(firebaseUser);
      if (!firebaseUser.emailVerified) throw new Error("Verify your email using the link we sent, then try again.");
      if (pendingRegistrationData) {
        await authAPI.register({
          ...pendingRegistrationData,
          idToken: await firebaseUser.getIdToken(true),
        });
      }
      setPendingEmailVerification(false);
      setPendingRegistrationEmail(null);
      setPendingRegistrationData(null);
      await finishFirebaseLogin(firebaseUser, pendingLoginProvider || "password");
    },
    cancelEmailVerification: async () => {
      clearLoginState();
      setPendingRegistrationEmail(null);
      setPendingRegistrationData(null);
      if (auth) await firebaseSignOut(auth);
    },
    register: async (data) => {
      authAPI.logout();
      const credential = await registerWithEmail(data.email.trim(), data.password);
      const registrationData = {
        name: data.name.trim(),
        email: data.email.trim(),
        institution: data.institution.trim(),
        role: data.role,
        termsAccepted: data.termsAccepted,
        privacyAccepted: data.privacyAccepted,
        policyVersion: data.policyVersion,
      };
      setPendingRegistrationData(registrationData);
      setPendingRegistrationEmail(credential.user.email);
      setPendingLoginEmail(credential.user.email);
      setPendingLoginProvider("password");
      setPendingEmailVerification(true);
      await sendVerificationEmail(credential.user);
      await authAPI.register({
        ...registrationData,
        idToken: await credential.user.getIdToken(),
      });
    },
    forgotPassword: async (email) => sendPasswordReset(email.trim()),
    resetPassword: async (code, password) => applyPasswordReset(code, password),
    logout: async () => {
      authAPI.logout();
      setUser(null);
      setPendingRegistrationData(null);
      setPendingRegistrationEmail(null);
      setPendingSocialAuth(null);
      clearLoginState();
      if (auth) await firebaseSignOut(auth);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
