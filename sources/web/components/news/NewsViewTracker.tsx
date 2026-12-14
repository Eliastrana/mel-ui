"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { markNewsSeen } from "@/lib/newsViews";

type Props = {
  slug: string;
  title: string;
  excerpt?: string | null;
};

export default function NewsViewTracker({ slug, title, excerpt = null }: Props) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const key = `seen-news:${user.uid}:${slug}`;
    if (sessionStorage.getItem(key)) return;

    void markNewsSeen(user.uid, { slug, title, excerpt })
      .then(() => {
        sessionStorage.setItem(key, "1");
      })
      .catch((error) => {
        console.error("Kunne ikke lagre sett nyhet:", error);
      });
  }, [excerpt, slug, title, user]);

  return null;
}
