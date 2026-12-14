// lib/quizResults.ts
import { db, auth } from "@/lib/firebaseClient";
import {
    doc,
    getDoc,
    setDoc,
    collection,
    query,
    where,
    getDocs,
    serverTimestamp,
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

export type WeeklyScore = {
    totalCorrect: number;
    totalQuestions: number;
};

export type WeeklyUserScore = {
    userId: string;
    totalCorrect: number;
    totalQuestions: number;
};

export async function getDailyQuizResult(userId: string, date: string): Promise<DailyQuizResult | null> {
    const ref = doc(db, COLLECTION_NAME, resultDocId(userId, date));
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const v: any = snap.data();
    return {
        userId: v.userId as string,
        date: v.date as string,
        totalQuestions: v.totalQuestions as number,
        correctCount: v.correctCount as number,
        createdAt: v.createdAt?.toDate?.() ?? undefined,
    };
}

export async function saveDailyQuizResult(params: {
    date: string;
    totalQuestions: number;
    correctCount: number;
}): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error("Du må være innlogget for å ta quizen.");

    const { date, totalQuestions, correctCount } = params;
    const ref = doc(db, COLLECTION_NAME, resultDocId(user.uid, date));

    const existing = await getDoc(ref);
    if (existing.exists()) throw new Error("Du har allerede tatt dagens quiz.");

    await setDoc(ref, {
        userId: user.uid,
        date,
        totalQuestions,
        correctCount,
        createdAt: serverTimestamp(),
    });
}

// Firestore "in" har maks 10 items → chunk
function chunk<T>(arr: T[], size: number) {
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
}

export async function getWeeklyTotal(userId: string, datesInWeek: string[]): Promise<WeeklyScore> {
    if (datesInWeek.length === 0) return { totalCorrect: 0, totalQuestions: 0 };

    let correct = 0;
    let total = 0;

    for (const part of chunk(datesInWeek, 10)) {
        const qSnap = await getDocs(
            query(
                collection(db, COLLECTION_NAME),
                where("userId", "==", userId),
                where("date", "in", part),
            ),
        );

        qSnap.forEach((docSnap) => {
            const v: any = docSnap.data();
            correct += (v.correctCount as number) ?? 0;
            total += (v.totalQuestions as number) ?? 0;
        });
    }

    return { totalCorrect: correct, totalQuestions: total };
}

export async function getWeeklyLeaderboard(datesInWeek: string[], limit = 20): Promise<WeeklyUserScore[]> {
    if (datesInWeek.length === 0) return [];

    const perUser = new Map<string, { correct: number; total: number }>();

    for (const part of chunk(datesInWeek, 10)) {
        const qSnap = await getDocs(
            query(collection(db, COLLECTION_NAME), where("date", "in", part)),
        );

        qSnap.forEach((docSnap) => {
            const v: any = docSnap.data();
            const uid = v.userId as string;
            const correct = (v.correctCount as number) ?? 0;
            const total = (v.totalQuestions as number) ?? 0;
            const prev = perUser.get(uid) ?? { correct: 0, total: 0 };
            perUser.set(uid, { correct: prev.correct + correct, total: prev.total + total });
        });
    }

    const arr: WeeklyUserScore[] = Array.from(perUser.entries()).map(([userId, v]) => ({
        userId,
        totalCorrect: v.correct,
        totalQuestions: v.total,
    }));

    arr.sort((a, b) => b.totalCorrect - a.totalCorrect || b.totalQuestions - a.totalQuestions);
    return arr.slice(0, limit);
}

export async function getDailyLeaderboard(date: string, limit = 20): Promise<WeeklyUserScore[]> {
    const qSnap = await getDocs(
        query(collection(db, COLLECTION_NAME), where("date", "==", date)),
    );

    const arr: WeeklyUserScore[] = [];
    qSnap.forEach((docSnap) => {
        const v: any = docSnap.data();
        arr.push({
            userId: v.userId as string,
            totalCorrect: (v.correctCount as number) ?? 0,
            totalQuestions: (v.totalQuestions as number) ?? 0,
        });
    });

    arr.sort((a, b) => b.totalCorrect - a.totalCorrect || b.totalQuestions - a.totalQuestions);
    return arr.slice(0, limit);
}
