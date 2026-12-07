import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithPopup,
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

export default app;
