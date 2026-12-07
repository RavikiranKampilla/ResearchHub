
import {
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import { auth } from "../firebase/firebase";

const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account",
});

const githubProvider = new GithubAuthProvider();

githubProvider.addScope("user:email");

export const firebaseAuth = {
  // GOOGLE LOGIN
  signInWithGoogle: async (): Promise<string> => {
    const result = await signInWithPopup(auth, googleProvider);

    return await result.user.getIdToken();
  },

  // GITHUB LOGIN
  signInWithGitHub: async (): Promise<{
    idToken: string;
    githubAccessToken: string;
    name: string;
    email: string;
  }> => {
    const result = await signInWithPopup(auth, githubProvider);

    // Get Firebase ID token
    const idToken = await result.user.getIdToken();

    // Get GitHub OAuth credential
    const credential =
      GithubAuthProvider.credentialFromResult(result);

    const githubAccessToken = credential?.accessToken;

    if (!githubAccessToken) {
      throw new Error(
        "Unable to retrieve GitHub access token. Please try again."
      );
    }

    // Get GitHub account information
    const name =
      result.user.displayName || "GitHub User";

    const email = result.user.email || "";

    if (!email) {
      throw new Error(
        "Unable to retrieve your GitHub email. Please check your GitHub email settings."
      );
    }

    return {
      idToken,
      githubAccessToken,
      name,
      email,
    };
  },

  // LOGOUT FROM FIREBASE
  signOut: async (): Promise<void> => {
    await signOut(auth);
  },
};
