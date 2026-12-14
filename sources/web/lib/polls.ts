// lib/polls.ts
import { app, db } from "@/lib/firebaseClient";
import { getFunctions, httpsCallable } from "firebase/functions";
import {
  doc,
  getDoc,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

export type PollOption = {
  id: string;
  label: string;
  votes: number;
  userIds?: string[];
};

export type PollDoc = {
  question: string;
  options: PollOption[];
};

export function subscribePoll(
  pollId: string,
  cb: (poll: PollDoc | null) => void,
): Unsubscribe {
  const ref = doc(db, "polls", pollId);

  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) {
      cb(null);
      return;
    }
    const v = snap.data() as any;
    cb({
      question: (v.question as string) ?? "",
      options: ((v.options as any[]) ?? []).map((o) => ({
        id: (o.id as string) ?? "",
        label: (o.label as string) ?? "",
        votes: typeof o.votes === "number" ? o.votes : 0,
        userIds: Array.isArray(o.userIds) ? (o.userIds as string[]) : [],
      })),
    });
  });
}

export async function getMyVote(
  pollId: string,
  uid: string,
): Promise<string | null> {
  const ref = doc(db, "polls", pollId, "votes", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const v = snap.data() as any;
  return typeof v.optionId === "string" ? v.optionId : null;
}

const submitVote = (pollId: string, optionId: string | null) =>
  httpsCallable(getFunctions(app, "europe-west1"), "submitPollVote")({ pollId, optionId });

export async function voteOnPoll(pollId: string, optionId: string): Promise<void> {
  await submitVote(pollId, optionId);
}

export async function clearVoteOnPoll(pollId: string): Promise<void> {
  await submitVote(pollId, null);
}
