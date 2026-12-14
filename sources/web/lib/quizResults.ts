// lib/quizResults.ts
import { db, auth } from "@/lib/firebaseClient";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";

export type DailyQuizResult = {
  userId: string;
  date: string; // YYYY-MM-DD
  totalQuestions: number;
  correctCount: number;
  createdAt?: Date;
};

const COLLECTION_NAME = "quizResults";

function resultDocId(userId: string, date: string) {
  return `${userId}_${date}`;
}

export async function getDailyQuizResult(
  userId: string,
  date: string,
): Promise<DailyQuizResult | null> {
  const ref = doc(db, COLLECTION_NAME, resultDocId(userId, date));
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const v = snap.data();
  return {
    userId: v.userId as string,
    date: v.date as string,
    totalQuestions: v.totalQuestions as number,
    correctCount: v.correctCount as number,
    createdAt: v.createdAt?.toDate?.() ?? undefined,
  };
}

export async function submitDailyQuiz(date: string, answers: number[]) {
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch("/api/quiz", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ date, answers }),
  });
  if (!response.ok) throw new Error("Kunne ikke rette quizen. Prøv igjen.");
  return await response.json() as { correctCount: number; totalQuestions: number };
}

// lib/quizResults.ts

export type WeeklyScore = {
  totalCorrect: number;
  totalQuestions: number;
};

export async function getWeeklyTotal(
  userId: string,
  datesInWeek: string[],
): Promise<WeeklyScore> {
  if (datesInWeek.length === 0) {
    return { totalCorrect: 0, totalQuestions: 0 };
  }

  const q = query(
    collection(db, COLLECTION_NAME),
    where("userId", "==", userId),
    where("date", "in", datesInWeek),
  );

  const snap = await getDocs(q);
  let correct = 0;
  let total = 0;
  snap.forEach((docSnap) => {
    const v = docSnap.data();
    correct += (v.correctCount as number) ?? 0;
    total += (v.totalQuestions as number) ?? 0;
  });

  return { totalCorrect: correct, totalQuestions: total };
}

// lib/quizResults.ts (legg til nederst)

// Score per bruker for en uke
export type WeeklyUserScore = {
  userId: string;
  totalCorrect: number;
  totalQuestions: number;
};

export async function getWeeklyLeaderboard(
  datesInWeek: string[],
  limit: number = 20,
): Promise<WeeklyUserScore[]> {
  if (datesInWeek.length === 0) return [];

  const qSnap = await getDocs(
    query(collection(db, COLLECTION_NAME), where("date", "in", datesInWeek)),
  );

  const perUser = new Map<string, { correct: number; total: number }>();

  qSnap.forEach((docSnap) => {
    const v = docSnap.data();
    const uid = v.userId as string;
    const correct = (v.correctCount as number) ?? 0;
    const total = (v.totalQuestions as number) ?? 0;

    const prev = perUser.get(uid) ?? { correct: 0, total: 0 };
    perUser.set(uid, {
      correct: prev.correct + correct,
      total: prev.total + total,
    });
  });

  const arr: WeeklyUserScore[] = Array.from(perUser.entries()).map(
    ([userId, v]) => ({
      userId,
      totalCorrect: v.correct,
      totalQuestions: v.total,
    }),
  );

  arr.sort(
    (a, b) =>
      b.totalCorrect - a.totalCorrect || b.totalQuestions - a.totalQuestions,
  );

  return arr.slice(0, limit);
}

// lib/quizResults.ts
export async function getDailyLeaderboard(
    date: string,
    limit: number = 20
): Promise<WeeklyUserScore[]> {
  const qSnap = await getDocs(
      query(collection(db, COLLECTION_NAME), where("date", "==", date))
  );

  const perUser = new Map<string, { correct: number; total: number }>();

  qSnap.forEach((docSnap) => {
    const v = docSnap.data();
    const uid = v.userId as string;
    const correct = (v.correctCount as number) ?? 0;
    const total = (v.totalQuestions as number) ?? 0;

    perUser.set(uid, { correct, total });
  });

  const arr: WeeklyUserScore[] = Array.from(perUser.entries()).map(([userId, v]) => ({
    userId,
    totalCorrect: v.correct,
    totalQuestions: v.total,
  }));

  arr.sort(
      (a, b) =>
          b.totalCorrect - a.totalCorrect || b.totalQuestions - a.totalQuestions
  );

  return arr.slice(0, limit);
}

