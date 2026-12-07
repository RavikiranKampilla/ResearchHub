import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCustomToken,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  reload,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  updatePassword,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(firebaseConfig).every(Boolean);
let app = null;
if (firebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
}
export const auth = app ? getAuth(app) : null;
export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();
githubProvider.addScope("user:email");

const requireAuth = () => {
  if (!auth) throw new Error("Firebase sign-in is not configured in frontend/.env.");
  return auth;
};

export const signInWithGoogle = async () => {
  const result = await signInWithPopup(requireAuth(), googleProvider);
  return { idToken: await result.user.getIdToken(), user: result.user };
};

export const signInWithGitHub = async () => {
  const result = await signInWithPopup(requireAuth(), githubProvider);
  const credential = GithubAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error("GitHub did not return an access token. Please try again.");
  }
  return {
    idToken: await result.user.getIdToken(),
    githubAccessToken: credential.accessToken,
    user: result.user,
  };
};

export const registerWithEmail = (email, password) =>
  createUserWithEmailAndPassword(requireAuth(), email, password);

export const loginWithEmail = (email, password) =>
  signInWithEmailAndPassword(requireAuth(), email, password);

export const loginWithLegacyCustomToken = (token) =>
  signInWithCustomToken(requireAuth(), token);

export const sendVerificationEmail = (user) => sendEmailVerification(user);

export const refreshFirebaseUser = (user) => reload(user);

export const sendPasswordReset = (email) =>
  sendPasswordResetEmail(requireAuth(), email);

export const checkPasswordResetCode = (code) =>
  verifyPasswordResetCode(requireAuth(), code);

export const applyPasswordReset = (code, password) =>
  confirmPasswordReset(requireAuth(), code, password);

export const reauthenticateFirebaseUser = async (password) => {
  const currentUser = requireAuth().currentUser;
  if (!currentUser) throw new Error("Please sign in again before changing your security settings.");

  const providerId = currentUser.providerData.find((provider) =>
    ["password", "google.com", "github.com"].includes(provider.providerId)
  )?.providerId || (password && currentUser.email ? "password" : "");

  if (providerId === "password") {
    if (!currentUser.email || !password) throw new Error("Enter your current password to continue.");
    const credential = EmailAuthProvider.credential(currentUser.email, password);
    await reauthenticateWithCredential(currentUser, credential);
  } else if (providerId === "google.com") {
    await reauthenticateWithPopup(currentUser, googleProvider);
  } else if (providerId === "github.com") {
    await reauthenticateWithPopup(currentUser, githubProvider);
  } else {
    throw new Error("This sign-in provider does not support account re-authentication.");
  }

  return currentUser.getIdToken(true);
};

export const updateFirebasePassword = async (password) => {
  const currentUser = requireAuth().currentUser;
  if (!currentUser) throw new Error("Please sign in again before changing your password.");
  await updatePassword(currentUser, password);
};

export const getFirebaseAuthErrorMessage = (error) => {
  const code = typeof error === "object" && error && "code" in error
    ? String(error.code)
    : "";
  const messages = {
    "auth/invalid-email": "Enter a valid email address.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/user-not-found": "The email or password is incorrect.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/email-already-in-use": "An account already exists with this email address.",
    "auth/weak-password": "Choose a stronger password with at least 8 characters.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/expired-action-code": "This password reset link has expired. Request a new one.",
    "auth/invalid-action-code": "This password reset link is invalid or has already been used.",
    "auth/requires-recent-login": "Please sign in again before changing your password.",
  };
  return messages[code] || (error instanceof Error ? error.message : "Firebase authentication failed. Please try again.");
};

export default app;
