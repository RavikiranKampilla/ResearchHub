
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB08TsJvCuFIg5RCHKNVJHkuor78YDTa6I",
  authDomain: "researchhub-13956.firebaseapp.com",
  projectId: "researchhub-13956",
  storageBucket: "researchhub-13956.firebasestorage.app",
  messagingSenderId: "749410419214",
  appId: "1:749410419214:web:28f09f63733baf21bd325f",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();

export const githubProvider = new GithubAuthProvider();
githubProvider.addScope("user:email");

interface SocialLoginResult {
  idToken: string;
  githubAccessToken?: string;
  user: import("firebase/auth").User;
}

export const signInWithGoogle = async (): Promise<SocialLoginResult> => {
  const result = await signInWithPopup(auth, googleProvider);

  return {
    idToken: await result.user.getIdToken(),
    githubAccessToken: undefined,
    user: result.user,
  };
};

export const signInWithGitHub = async (): Promise<SocialLoginResult> => {
  const result = await signInWithPopup(auth, githubProvider);

  const credential =
    GithubAuthProvider.credentialFromResult(result);

  return {
    idToken: await result.user.getIdToken(),
    githubAccessToken: credential?.accessToken,
    user: result.user,
  };
};

export default app;
