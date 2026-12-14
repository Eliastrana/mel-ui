import { ME } from "../data";

const user = { uid: ME.uid, displayName: ME.name, email: ME.email, photoURL: null, emailVerified: true, providerData: [{ providerId: "google.com" }], getIdToken: async () => "demo", getIdTokenResult: async () => ({ claims: { admin: true } }) };
const listeners = new Set<(u: unknown) => void>();
export const auth: any = { currentUser: user, onAuthStateChanged: (cb: any) => onAuthStateChanged(auth, cb), authStateReady: async () => {}, signOut: async () => signOut() };

/** Flipped by the "Signed in" switch in the toolbar. */
export function setSignedIn(on: boolean) {
  auth.currentUser = on ? user : null;
  listeners.forEach((l) => l(auth.currentUser));
}
export function onAuthStateChanged(_: unknown, cb: (u: any) => void) {
  listeners.add(cb);
  queueMicrotask(() => cb(auth.currentUser));
  return () => void listeners.delete(cb);
}
export const getAuth = () => auth;
export const initializeAuth = () => auth;
export const getReactNativePersistence = () => ({});
export const browserLocalPersistence = {};
export const setPersistence = async () => {};
export const signOut = async () => setSignedIn(false);
const signIn = async () => (setSignedIn(true), { user });
export const signInWithPopup = signIn, signInWithEmailAndPassword = signIn, createUserWithEmailAndPassword = signIn, signInWithCredential = signIn;
export const sendPasswordResetEmail = async () => {};
export const updateProfile = async () => {};
export class GoogleAuthProvider {
  static credential() { return {}; }
}
export class OAuthProvider {
  credential() { return {}; }
  addScope() {}
}
