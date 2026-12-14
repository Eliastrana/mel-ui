import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebaseClient";

/** The advent quiz, the same one as in the app: the same questions, attempts and ranking (Cloud Functions). */
export const QUIZ_START = "2026-12-15";
export const QUIZ_END = "2026-12-24";

export type QuizQuestion = { question: string; answers: string[]; correct: number; explanation?: string | null };
export type QuizStatus = { start: string; end: string; today: string; date: string | null; preview: boolean; questions: QuizQuestion[] | null; problem: string | null; chosen: number[]; score: number; done: boolean };
export type RankRow = { rank: number; name: string; photo: string | null; score: number; me: boolean };
export type Ranking = { players: number; top: RankRow[]; me: RankRow | null };

const call = <T,>(name: string, data: object = {}) =>
  httpsCallable<object, T>(getFunctions(app, "europe-west1"), name)(data).then((r) => r.data);

export const quizStatus = () => call<QuizStatus>("quizStatus");
export const quizRanking = () => call<{ date: string; day: Ranking; total: Ranking }>("quizRanking");

/**
 * Saves a round behind the player's back: it starts the attempt and then sends the answers in order.
 * `add` never makes anyone wait; `finish` resolves when everything is saved, and can be called again if it failed.
 */
export function quizSaver(chosen: number[]) {
  const answers = [...chosen];
  let sent = answers.length;
  let started = false;
  let running: Promise<void> | null = null;
  const run = async () => {
    if (!started) {
      await call("quizStart");
      started = true;
    }
    while (sent < answers.length) {
      await call("quizAnswer", { index: sent, choice: answers[sent] });
      sent++;
    }
  };
  const flush = () => (running ??= run().finally(() => { running = null; }));
  const behind = () => { flush().catch(() => {}); };
  return {
    begin: behind,
    add(choice: number) { answers.push(choice); behind(); },
    async finish() { do { await flush(); } while (sent < answers.length); },
  };
}
export type QuizSaver = ReturnType<typeof quizSaver>;
