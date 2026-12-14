"use client";

import { useEffect, useMemo, useState } from "react";
import ScoreboardList from "@/components/quiz/ScoreboardList";
import {
  getOsloDateString,
  getPaskelabyrintAllTimeLeaderboard,
  getPaskelabyrintDateLeaderboard,
  type PaskelabyrintLeaderboardEntry,
} from "@/lib/paskelabyrint";

type LabyrinthScoreboardProps = {
  labyrinthDate: string;
  refreshKey?: number;
};

type Mode = "date" | "all";

function formatNorwegianDate(dateStr: string) {
  const date = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat("nb-NO", {
    timeZone: "Europe/Oslo",
    day: "2-digit",
    month: "long",
  }).format(date);
}

export default function LabyrinthScoreboard({
  labyrinthDate,
  refreshKey = 0,
}: LabyrinthScoreboardProps) {
  const [mode, setMode] = useState<Mode>("date");
  const [scores, setScores] = useState<PaskelabyrintLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const isToday = useMemo(
    () => labyrinthDate === getOsloDateString(),
    [labyrinthDate],
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const results =
        mode === "date"
          ? await getPaskelabyrintDateLeaderboard(labyrinthDate, 20)
          : await getPaskelabyrintAllTimeLeaderboard(20);

      if (!cancelled) {
        setScores(results);
        setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [labyrinthDate, mode, refreshKey]);

  return (
    <section>
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <h2 className="text-xl font-semibold text-gray-900">
          {mode === "date"
            ? isToday
              ? "Toppliste – i dag"
              : `Toppliste – ${formatNorwegianDate(labyrinthDate)}`
            : "Toppliste – alle dager"}
        </h2>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("date")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              mode === "date" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-800"
            }`}
          >
            {isToday ? "I dag" : "Denne dagen"}
          </button>
          <button
            type="button"
            onClick={() => setMode("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              mode === "all" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-800"
            }`}
          >
            Alle dager
          </button>
        </div>
      </div>

      <ScoreboardList
        title=""
        loading={loading}
        emptyText="Ingen løp er registrert ennå."
        entries={scores}
        getMeta={(entry) =>
          `${entry.finishedCount} fullført, ${entry.totalCompletedSteps}/${entry.totalSteps} steg, ${entry.totalTimeRemaining}s igjen totalt`
        }
      />
    </section>
  );
}
