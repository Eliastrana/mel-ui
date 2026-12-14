// components/Leaderboard.tsx
"use client";

import { useEffect, useState } from "react";
import {
  getWeeklyLeaderboard,
  getDailyLeaderboard,
  type WeeklyUserScore,
} from "@/lib/quizResults";
import ScoreboardList from "@/components/quiz/ScoreboardList";

type LeaderboardProps = {
  weekDates: string[];
  todayStr: string; // YYYY-MM-DD (Oslo)
};

type Mode = "today" | "week";

export default function Leaderboard({ weekDates, todayStr }: LeaderboardProps) {
  const [mode, setMode] = useState<Mode>("week");

  const [scores, setScores] = useState<WeeklyUserScore[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        const data =
            mode === "today"
                ? await getDailyLeaderboard(todayStr, 20)
                : await getWeeklyLeaderboard(weekDates, 20);

        if (!cancelled) setScores(data);
      } catch (err) {
        console.error("Error fetching leaderboard:", err);
        if (!cancelled) setScores([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [mode, weekDates, todayStr]);

  return (
      <section>
        <div className="flex md:items-center flex-col md:flex-row justify-between gap-3">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {mode === "today" ? "Toppliste – i dag" : "Toppliste – denne uka"}
          </h2>

          <div className="flex gap-2">
            <button
                type="button"
                onClick={() => setMode("today")}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    mode === "today"
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 text-gray-800 dark:bg-neutral-800 dark:text-gray-200"
                }`}
            >
              I dag
            </button>
            <button
                type="button"
                onClick={() => setMode("week")}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    mode === "week"
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 text-gray-800 dark:bg-neutral-800 dark:text-gray-200"
                }`}
            >
              Denne uka
            </button>
          </div>
        </div>
        <ScoreboardList
          title=""
          loading={loading}
          emptyText="Ingen resultater ennå."
          entries={scores}
          getMeta={(score) => `${score.totalCorrect} / ${score.totalQuestions} riktige`}
        />
      </section>
  );
}
