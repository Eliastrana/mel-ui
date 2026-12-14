import { db } from "@/lib/firebaseClient";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";

type SeenNewsPayload = {
  slug: string;
  title: string;
  excerpt?: string | null;
};

export async function markNewsSeen(
  uid: string,
  { slug, title, excerpt = null }: SeenNewsPayload,
) {
  const trimmedSlug = slug.trim();
  if (!uid || !trimmedSlug) return;

  await setDoc(
    doc(db, "users", uid, "seenNews", trimmedSlug),
    {
      slug: trimmedSlug,
      title: title.trim() || "Nyhet",
      excerpt: excerpt?.trim() || null,
      seenAt: serverTimestamp(),
    },
    { merge: true },
  );
}
