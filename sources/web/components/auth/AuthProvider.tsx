// components/AuthProvider.tsx
"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { auth } from "@/lib/firebaseClient";
import type { User } from "firebase/auth";

import {
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut as fbSignOut,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";

import { upsertPublicUser } from "@/lib/publicUsers";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence).catch(() => {});
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);

      if (u) {
        const displayName = u.displayName ?? "Ukjent bruker";
        const photoURL = u.photoURL ?? null;
        upsertPublicUser(u.uid, { displayName, photoURL }).catch((err) => {
          console.error("[AuthProvider] Failed to upsert public user:", err);
        });
      }
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);

    const u = auth.currentUser;
    if (u) {
      const displayName = u.displayName ?? "Ukjent bruker";
      const photoURL = u.photoURL ?? null;
      upsertPublicUser(u.uid, { displayName, photoURL }).catch((err) => {
        console.error(
          "[AuthProvider] Failed to upsert public user after Google sign-in:",
          err,
        );
      });
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);

    const u = auth.currentUser;
    if (u) {
      const displayName = u.displayName ?? "Ukjent bruker";
      const photoURL = u.photoURL ?? null;
      upsertPublicUser(u.uid, { displayName, photoURL }).catch((err) => {
        console.error(
          "[AuthProvider] Failed to upsert public user after email sign-in:",
          err,
        );
      });
    }
  };

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string,
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }

    const u = auth.currentUser;
    if (u) {
      const displayName = u.displayName ?? name ?? "Ukjent bruker";
      const photoURL = u.photoURL ?? null;
      upsertPublicUser(u.uid, { displayName, photoURL }).catch((err) => {
        console.error(
          "[AuthProvider] Failed to upsert public user after sign-up:",
          err,
        );
      });
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const signOut = async () => {
    await fbSignOut(auth);
  };

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      loading,
      signInWithGoogle,
      signOut,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
    }),
    [user, loading],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within <AuthProvider>");
  return v;
}
