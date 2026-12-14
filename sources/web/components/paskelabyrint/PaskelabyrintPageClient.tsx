"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import LabyrinthScoreboard from "@/components/paskelabyrint/LabyrinthScoreboard";
import {
  getOsloDateString,
  getPaskelabyrintResult,
  listPaskelabyrinter,
  savePaskelabyrintResult,
  type Paskelabyrint,
  type PaskelabyrintQuestion,
} from "@/lib/paskelabyrint";

type RunStatus = "loading" | "ready" | "playing" | "finished" | "timeout";

type ResultSummary = {
  finished: boolean;
  completedSteps: number;
  totalSteps: number;
  timeRemaining: number;
  attempts: number;
};

const ROUND_TIME_SECONDS = 80;
const LANDMARKS = [
  "Start",
  "Fjord",
  "Skog",
  "Kai",
  "Bakke",
  "By",
  "Brygge",
  "Utkikk",
  "Havn",
  "Mål",
];

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${mins}:${String(rest).padStart(2, "0")}`;
}

function formatNorwegianDate(dateStr: string) {
  const date = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat("nb-NO", {
    timeZone: "Europe/Oslo",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getSceneColumns(pathLength: number) {
  if (pathLength <= 5) return 3;
  if (pathLength <= 12) return 4;
  return 5;
}

function getPathPoints(pathLength: number) {
  const columns = getSceneColumns(pathLength);
  const rows = Math.ceil(pathLength / columns);
  const allXs =
    columns === 3
      ? [16, 50, 84]
      : columns === 4
        ? [14, 38, 62, 86]
        : [10, 30, 50, 70, 90];
  const points: Array<{ x: number; y: number; label: string }> = [];

  for (let row = 0; row < rows; row += 1) {
    const countInRow = Math.min(columns, pathLength - row * columns);
    const rowXs =
      row % 2 === 0
        ? allXs.slice(0, countInRow)
        : [...allXs].reverse().slice(0, countInRow);
    const y = rows === 1 ? 50 : 82 - row * (64 / (rows - 1));

    rowXs.forEach((x) => {
      points.push({
        x,
        y,
        label: LANDMARKS[points.length] ?? `Post ${points.length + 1}`,
      });
    });
  }

  return points.slice(0, pathLength);
}

function getPathData(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return "";

  return points.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point.x} ${point.y}`;
    }

    const previous = points[index - 1];
    let segment = path;

    if (previous.x !== point.x) {
      segment += ` H ${point.x}`;
    }

    if (previous.y !== point.y) {
      segment += ` V ${point.y}`;
    }

    return segment;
  }, "");
}

function RouteProgressDots({
  total,
  current,
  finished,
}: {
  total: number;
  current: number;
  finished: boolean;
}) {
  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: total }, (_, index) => {
        const isDone = index < current || (finished && index === total - 1);
        const isCurrent = !finished && index === Math.min(current, total - 1);

        return (
          <span
            key={index}
            className={`block h-3.5 rounded-full border transition-all ${
              isCurrent
                ? "w-8 border-cyan-600 bg-white"
                : isDone
                  ? "w-3.5 border-cyan-600 bg-cyan-500"
                  : "w-3.5 border-cyan-400/70 bg-white/50"
            }`}
          />
        );
      })}
    </div>
  );
}

function PathCharacter({ x, y }: { x: number; y: number }) {
  return (
    <div
      className="pointer-events-none absolute z-20 transition-all duration-500 ease-out"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: "translate(-50%, -92%)",
      }}
    >
      <svg width="78" height="118" viewBox="0 0 78 118" aria-hidden="true">
        <ellipse cx="39" cy="60" rx="26" ry="36" fill="#ffe47a" />
        <ellipse cx="39" cy="34" rx="21" ry="20" fill="#ffe47a" />
        <ellipse cx="39" cy="34" rx="18" ry="17" fill="#ffefad" opacity="0.75" />
        <path d="M23 37 L39 46 L55 37 L39 30 Z" fill="#ffae4f" />
        <circle cx="30" cy="31" r="3.4" fill="#2e3d61" />
        <circle cx="48" cy="31" r="3.4" fill="#2e3d61" />
        <circle cx="20" cy="47" r="4.5" fill="#ffb4b4" />
        <circle cx="58" cy="47" r="4.5" fill="#ffb4b4" />
        <path d="M21 18 Q39 0 57 18 V24 H21 Z" fill="#6f63b0" />
        <path d="M17 74 Q28 90 14 96" fill="none" stroke="#ffe47a" strokeWidth="10" strokeLinecap="round" />
        <path d="M61 74 Q50 90 64 96" fill="none" stroke="#ffe47a" strokeWidth="10" strokeLinecap="round" />
        <path d="M29 96 V112" stroke="#f8b92f" strokeWidth="7" strokeLinecap="round" />
        <path d="M49 96 V112" stroke="#f8b92f" strokeWidth="7" strokeLinecap="round" />
        <path d="M22 112 H31" stroke="#0ea5b7" strokeWidth="7" strokeLinecap="round" />
        <path d="M47 112 H56" stroke="#0ea5b7" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function PaskelabyrintPageClient() {
  const { user, loading: authLoading } = useAuth();
  const [labyrinths, setLabyrinths] = useState<Paskelabyrint[]>([]);
  const [selectedLabyrinthId, setSelectedLabyrinthId] = useState<string>("");
  const [hasResolvedEntryView, setHasResolvedEntryView] = useState(false);
  const [status, setStatus] = useState<RunStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SECONDS);
  const [stepsCompleted, setStepsCompleted] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [currentQuestion, setCurrentQuestion] =
    useState<PaskelabyrintQuestion | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "correct" | "wrong";
    message: string;
  } | null>(null);
  const [resultSummary, setResultSummary] = useState<ResultSummary | null>(null);
  const [scoreboardRefresh, setScoreboardRefresh] = useState(0);
  const [showPicker, setShowPicker] = useState(true);
  const autoOpenedTodayRef = useRef(false);

  const questionUsageRef = useRef<Record<string, number>>({});
  const transitionTimeoutRef = useRef<number | null>(null);
  const finalizedRef = useRef(false);
  const statusRef = useRef<RunStatus>("loading");
  const stepsCompletedRef = useRef(0);
  const attemptsRef = useRef(0);
  const selectedLabyrinthRef = useRef<Paskelabyrint | null>(null);

  const selectedLabyrinth = useMemo(
    () =>
      labyrinths.find((labyrinth) => labyrinth.id === selectedLabyrinthId) ?? null,
    [labyrinths, selectedLabyrinthId],
  );
  const todayStr = useMemo(() => getOsloDateString(), []);

  const resetLabyrinthState = useCallback(() => {
    if (transitionTimeoutRef.current) {
      window.clearTimeout(transitionTimeoutRef.current);
    }

    finalizedRef.current = false;
    questionUsageRef.current = {};
    setTimeLeft(ROUND_TIME_SECONDS);
    setStepsCompleted(0);
    setAttempts(0);
    setCurrentQuestion(null);
    setSelectedIndex(null);
    setFeedback(null);
    setResultSummary(null);
    setStatus("ready");
  }, []);

  const maybeShowCompletedTodayState = useCallback(
    async (labyrinth: Paskelabyrint) => {
      if (!user || labyrinth.date !== todayStr) return false;

      const existing = await getPaskelabyrintResult(user.uid, labyrinth.id);

      if (!existing?.finished) return false;

      finalizedRef.current = true;
      setTimeLeft(existing.timeRemaining);
      setStepsCompleted(existing.completedSteps);
      setAttempts(existing.attempts);
      setCurrentQuestion(null);
      setSelectedIndex(null);
      setFeedback(null);
      setResultSummary({
        finished: true,
        completedSteps: existing.completedSteps,
        totalSteps: existing.totalSteps,
        timeRemaining: existing.timeRemaining,
        attempts: existing.attempts,
      });
      setStatus("finished");
      setShowPicker(false);
      return true;
    },
    [todayStr, user],
  );

  useEffect(() => {
    statusRef.current = status;
    stepsCompletedRef.current = stepsCompleted;
    attemptsRef.current = attempts;
    selectedLabyrinthRef.current = selectedLabyrinth;
  }, [attempts, selectedLabyrinth, status, stepsCompleted]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await listPaskelabyrinter();

        if (cancelled) return;

        setLabyrinths(data);

        if (data.length > 0) {
          const todaysLabyrinth = data.find((labyrinth) => labyrinth.date === todayStr);
          setSelectedLabyrinthId((todaysLabyrinth ?? data[0]).id);
        }

        setStatus("ready");
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setLoadError("Klarte ikke å laste påskelabyrinter.");
          setStatus("ready");
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [todayStr]);

  useEffect(() => {
    if (authLoading || status === "loading" || autoOpenedTodayRef.current) {
      return;
    }

    autoOpenedTodayRef.current = true;
    let cancelled = false;

    async function resolveEntryView() {
      if (labyrinths.length === 0) {
        if (!cancelled) {
          setHasResolvedEntryView(true);
        }
        return;
      }

      const todaysLabyrinth = labyrinths.find(
        (labyrinth) => labyrinth.date === todayStr,
      );

      if (!todaysLabyrinth) {
        if (!cancelled) {
          resetLabyrinthState();
          setShowPicker(true);
          setHasResolvedEntryView(true);
        }
        return;
      }

      if (!cancelled) {
        setSelectedLabyrinthId(todaysLabyrinth.id);
      }

      const showedFinished = await maybeShowCompletedTodayState(todaysLabyrinth);

      if (cancelled) return;

      if (!showedFinished) {
        resetLabyrinthState();
        setShowPicker(true);
      }

      setHasResolvedEntryView(true);
    }

    void resolveEntryView();

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    labyrinths,
    maybeShowCompletedTodayState,
    resetLabyrinthState,
    status,
    todayStr,
  ]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        window.clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  const finalizeRun = useCallback(
    async (summary: ResultSummary) => {
      if (!selectedLabyrinth || finalizedRef.current) return;

      finalizedRef.current = true;
      setResultSummary(summary);
      setStatus(summary.finished ? "finished" : "timeout");
      setCurrentQuestion(null);
      setSelectedIndex(null);
      setFeedback(null);

      await savePaskelabyrintResult({
        labyrinthId: selectedLabyrinth.id,
        labyrinthTitle: selectedLabyrinth.title,
        labyrinthDate: selectedLabyrinth.date,
        completedSteps: summary.completedSteps,
        totalSteps: summary.totalSteps,
        timeRemaining: summary.timeRemaining,
        finished: summary.finished,
        attempts: summary.attempts,
      });

      setScoreboardRefresh((current) => current + 1);
    },
    [selectedLabyrinth],
  );

  useEffect(() => {
    if (status !== "playing" || !selectedLabyrinth) return;

    const timerId = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timerId);
          queueMicrotask(() => {
            const latestLabyrinth = selectedLabyrinthRef.current;
            if (
              statusRef.current !== "playing" ||
              !latestLabyrinth ||
              finalizedRef.current
            ) {
              return;
            }

            void finalizeRun({
              finished: false,
              completedSteps: stepsCompletedRef.current,
              totalSteps: latestLabyrinth.pathLength,
              timeRemaining: 0,
              attempts: attemptsRef.current,
            });
          });
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [finalizeRun, selectedLabyrinth, status]);

  function drawQuestion(labyrinth: Paskelabyrint, excludeId?: string) {
    const basePool = labyrinth.questions.filter(
      (question) => question.id !== excludeId,
    );
    const pool = basePool.length > 0 ? basePool : labyrinth.questions;
    const usage = questionUsageRef.current;
    const minUsage = Math.min(...pool.map((question) => usage[question.id] ?? 0));
    const candidates = pool.filter(
      (question) => (usage[question.id] ?? 0) === minUsage,
    );
    const nextQuestion =
      candidates.sort((a, b) => a.id.localeCompare(b.id, "nb"))[0] ?? pool[0];

    questionUsageRef.current = {
      ...usage,
      [nextQuestion.id]: (usage[nextQuestion.id] ?? 0) + 1,
    };

    return nextQuestion;
  }

  function startRun() {
    if (!selectedLabyrinth || !user) return;

    setShowPicker(false);
    resetLabyrinthState();
    setCurrentQuestion(drawQuestion(selectedLabyrinth));
    setStatus("playing");
  }

  async function handlePickerContinue() {
    if (!user) {
      return;
    }

    const nextLabyrinthId = selectedLabyrinthId || labyrinths[0]?.id;

    if (!nextLabyrinthId) {
      return;
    }

    const labyrinth =
      labyrinths.find((entry) => entry.id === nextLabyrinthId) ?? null;

    if (!labyrinth) {
      return;
    }

    setSelectedLabyrinthId(labyrinth.id);

    const showedFinished = await maybeShowCompletedTodayState(labyrinth);

    if (!showedFinished) {
      resetLabyrinthState();
      setShowPicker(false);
    }
  }

  function handleAnswer(index: number) {
    if (!selectedLabyrinth || !currentQuestion || status !== "playing") return;
    if (selectedIndex !== null) return;

    const isCorrect = index === currentQuestion.correctIndex;
    const nextAttempts = attempts + 1;
    const nextCompletedSteps = isCorrect
      ? stepsCompleted + 1
      : Math.max(0, stepsCompleted - 1);

    setSelectedIndex(index);
    setAttempts(nextAttempts);
    setFeedback({
      kind: isCorrect ? "correct" : "wrong",
      message: isCorrect
        ? "Riktig. Du tar ett steg videre."
        : "Feil. Du må ett steg tilbake og får et nytt spørsmål.",
    });

    if (transitionTimeoutRef.current) {
      window.clearTimeout(transitionTimeoutRef.current);
    }

    transitionTimeoutRef.current = window.setTimeout(() => {
      if (!selectedLabyrinth) return;

      if (isCorrect && nextCompletedSteps >= selectedLabyrinth.pathLength) {
        void finalizeRun({
          finished: true,
          completedSteps: nextCompletedSteps,
          totalSteps: selectedLabyrinth.pathLength,
          timeRemaining: timeLeft,
          attempts: nextAttempts,
        });
        return;
      }

      setStepsCompleted(nextCompletedSteps);
      setCurrentQuestion(drawQuestion(selectedLabyrinth, currentQuestion.id));
      setSelectedIndex(null);
      setFeedback(null);
    }, 700);
  }

  const scenePoints = useMemo(
    () => getPathPoints(selectedLabyrinth?.pathLength ?? 0),
    [selectedLabyrinth?.pathLength],
  );
  const requiresLogin = hasResolvedEntryView && !authLoading && !user;

  const routePath = useMemo(() => getPathData(scenePoints), [scenePoints]);

  const currentNodeIndex = selectedLabyrinth
    ? status === "finished"
      ? selectedLabyrinth.pathLength - 1
      : Math.min(stepsCompleted, selectedLabyrinth.pathLength - 1)
    : 0;

  const currentPoint = scenePoints[currentNodeIndex] ?? { x: 16, y: 82 };
  const displayedCompletedSteps = resultSummary?.completedSteps ?? stepsCompleted;
  const isFinishedView =
    (status === "finished" || status === "timeout") && Boolean(resultSummary);

  return (
    <main className="h-screen w-screen overflow-hidden bg-[linear-gradient(180deg,#7fdceb_0%,#64d4df_100%)]">
      {selectedLabyrinth ? (
        <section className="relative h-full w-full overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute left-[6%] top-[11%] h-28 w-72 rounded-full bg-white/75" />
            <div className="absolute right-[8%] top-[7%] h-24 w-80 rounded-full bg-[#bfeff7]/75" />
            <div className="absolute left-[4%] top-[24%] h-28 w-96 rounded-full bg-[#33bfd0]/82" />
            <div className="absolute right-[14%] top-[20%] h-28 w-80 rounded-full bg-[#43bddc]/88" />
            <div className="absolute left-[2%] bottom-[44%] h-36 w-[30rem] rounded-full bg-[#69d0da]/88" />
            <div className="absolute right-[-2%] bottom-[12%] h-40 w-[28rem] rounded-full bg-[#38bfd0]/88" />
            <div className="absolute left-[22%] bottom-[28%] h-24 w-56 rounded-full bg-[#4fb9e0]/75" />
            <div className="absolute right-[18%] bottom-[30%] h-24 w-72 rounded-full bg-[#39a9d5]/74" />
            <div className="absolute left-[12%] top-[17%] border-l-[54px] border-r-[54px] border-b-[72px] border-l-transparent border-r-transparent border-b-[#61d1df]/80" />
            <div className="absolute left-[21%] top-[24%] border-l-[46px] border-r-[46px] border-b-[60px] border-l-transparent border-r-transparent border-b-[#a8eaf0]/75" />
            <div className="absolute right-[9%] top-[26%] border-l-[48px] border-r-[48px] border-b-[66px] border-l-transparent border-r-transparent border-b-[#72d4df]/72" />
            <div className="absolute left-[18%] bottom-[20%] h-48 w-[28rem] rounded-[999px] bg-[#fff0b8]/94" />
            <div className="absolute left-[26%] bottom-[22%] border-l-[54px] border-r-[54px] border-b-[82px] border-l-transparent border-r-transparent border-b-[#fff2c7]/95" />
            <div className="absolute left-[34%] bottom-[22%] border-l-[62px] border-r-[62px] border-b-[80px] border-l-transparent border-r-transparent border-b-[#f8de72]/82" />
            <div className="absolute left-[14%] bottom-[38%] h-10 w-10 rounded-full bg-white/95 shadow-[0_0_0_16px_rgba(255,246,204,0.75)]" />
            <div className="absolute right-[22%] bottom-[35%] h-12 w-12 rounded-full bg-white/95 shadow-[0_0_0_18px_rgba(255,246,204,0.72)]" />
            <div className="absolute left-[22%] bottom-[51%] h-20 w-20 rounded-t-[1.5rem] rounded-b-md bg-[#6477bf]">
              <div className="absolute -left-6 bottom-0 h-14 w-14 rounded-t-[1rem] bg-[#6f82c8]" />
              <div className="absolute -top-7 left-4 border-l-[18px] border-r-[18px] border-b-[18px] border-l-transparent border-r-transparent border-b-[#8fa2df]" />
              <div className="absolute left-6 top-8 grid grid-cols-2 gap-2">
                <span className="h-3 w-3 bg-[#fff5c1]" />
                <span className="h-3 w-3 bg-[#fff5c1]" />
                <span className="h-3 w-3 bg-[#fff5c1]" />
                <span className="h-3 w-3 bg-[#fff5c1]" />
              </div>
            </div>
            <div className="absolute left-[15%] bottom-[17%] h-14 w-14 rounded-full border-[8px] border-[#5863b4]">
              <div className="absolute inset-1 rounded-full border-4 border-[#5863b4]" />
              <div className="absolute left-1/2 top-1/2 h-1 w-12 -translate-x-1/2 -translate-y-1/2 bg-[#5863b4]" />
              <div className="absolute left-1/2 top-1/2 h-12 w-1 -translate-x-1/2 -translate-y-1/2 bg-[#5863b4]" />
            </div>
            <div className="absolute right-[13%] bottom-[23%] h-16 w-16 rounded-full bg-[#a5e8ee]/40" />
            <div className="absolute right-[10%] bottom-[15%] border-l-[38px] border-r-[38px] border-b-[50px] border-l-transparent border-r-transparent border-b-[#7cd9e3]/80" />
            <div className="absolute right-[5%] bottom-[20%] border-l-[26px] border-r-[26px] border-b-[36px] border-l-transparent border-r-transparent border-b-[#8ce5ee]/75" />
            {/*<div className="absolute left-[62%] top-[18%] text-4xl opacity-90">🐰</div>*/}
            {/*<div className="absolute left-[71%] top-[37%] text-3xl opacity-90">⛵</div>*/}
            {/*<div className="absolute right-[29%] top-[9%] text-3xl opacity-75">⛴️</div>*/}
          </div>

          {/*<div className="absolute inset-x-4 top-4 z-10 flex items-start justify-between gap-3 md:inset-x-6">*/}
          {/*  <div className="flex flex-wrap gap-2">*/}
          {/*    <div className="rounded-full bg-[#0e2d67]/50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white/90 backdrop-blur">*/}
          {/*      {selectedLabyrinth.title}*/}
          {/*    </div>*/}
          {/*    <div className="rounded-full bg-white/88 px-4 py-2 text-sm font-semibold text-[#17325d] shadow-sm">*/}
          {/*      Steg: {displayedCompletedSteps}/{selectedLabyrinth.pathLength}*/}
          {/*    </div>*/}
          {/*    <div className="rounded-full bg-white/88 px-4 py-2 text-sm font-semibold text-[#17325d] shadow-sm">*/}
          {/*      {scenePoints[currentNodeIndex]?.label ?? "Start"}*/}
          {/*    </div>*/}
          {/*  </div>*/}

          {/*  <div className="flex flex-wrap justify-end gap-2">*/}
          {/*    <button*/}
          {/*      type="button"*/}
          {/*      onClick={() => {*/}
          {/*        setShowPicker(true);*/}
          {/*        setStatus("ready");*/}
          {/*        setCurrentQuestion(null);*/}
          {/*        setSelectedIndex(null);*/}
          {/*        setFeedback(null);*/}
          {/*        setResultSummary(null);*/}
          {/*      }}*/}
          {/*      className="rounded-full bg-white/88 px-4 py-2 text-sm font-semibold text-[#17325d] shadow-sm transition hover:bg-white"*/}
          {/*    >*/}
          {/*      Bytt labyrint*/}
          {/*    </button>*/}
          {/*  </div>*/}
          {/*</div>*/}

          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 z-[2] h-full w-full"
            aria-hidden="true"
          >
            <path
              d={routePath}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {scenePoints.map((point, index) => {
            const isCompleted = index < stepsCompleted;
            const isCurrent =
              status !== "finished" &&
              status !== "timeout" &&
              index === currentNodeIndex;
            const isGoal = index === scenePoints.length - 1;

            return (
              <div
                key={`${point.x}-${point.y}-${index}`}
                className="absolute z-[4]"
                style={{
                  left: `${point.x}%`,
                  top: `${point.y}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full border-[5px] shadow-[0_10px_24px_rgba(19,62,108,0.18)] transition-all ${
                    isCurrent
                      ? "border-white bg-[#12b3c4] text-white"
                      : isCompleted
                        ? "border-white bg-[#ffef8d] text-[#17325d]"
                        : "border-white bg-white text-[#6f7c9a]"
                  }`}
                >
                  {isGoal ? (
                    <span className="text-lg">🏁</span>
                  ) : (
                    <span className="text-xs font-black">{index + 1}</span>
                  )}
                </div>
              </div>
            );
          })}

          <PathCharacter x={currentPoint.x} y={currentPoint.y} />

          {!hasResolvedEntryView && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#241249]/30 p-4 backdrop-blur-sm">
              <div className="rounded-[1.75rem] bg-white px-6 py-5 text-center text-[#17325d] shadow-[0_25px_55px_rgba(24,56,94,0.25)]">
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#6a7d9b]">
                  Laster
                </p>
                <p className="mt-2 text-lg font-black">Finner dagens påskelabyrint…</p>
              </div>
            </div>
          )}

          {requiresLogin && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#241249]/45 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-[2rem] bg-white px-6 py-7 text-center text-[#17325d] shadow-[0_25px_55px_rgba(24,56,94,0.25)]">
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#6a7d9b]">
                  Logg inn
                </p>
                <h2 className="mt-3 text-3xl font-black leading-tight">
                  Du må være innlogget for å spille påskelabyrinten.
                </h2>
                <div className="mt-3 text-sm leading-6 text-[#597187]">
                  Logg inn først, så kan du spille dagens labyrint og få resultatet
                  ditt inn på leaderboardet.
                </div>
                <div className="mt-6 flex justify-center">
                  <Link
                    href="/login?next=%2Fpaskelabyrint"
                    className="rounded-full bg-[#fff09a] px-5 py-3 text-base font-black text-[#17325d] transition hover:bg-[#ffe96f]"
                  >
                    Gå til innlogging
                  </Link>
                </div>
              </div>
            </div>
          )}

          {hasResolvedEntryView && showPicker && !requiresLogin && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#241249]/45 p-4 backdrop-blur-sm">
              <div className="w-full max-w-2xl rounded-[2rem] bg-white px-6 py-7 text-[#17325d] shadow-[0_25px_55px_rgba(24,56,94,0.25)]">
                <div className="space-y-3 text-center">
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#6a7d9b]">
                    Velg labyrint
                  </p>
                  <h1 className="text-4xl font-black">Påskelabyrinten</h1>
                  <div className="text-sm leading-6 text-[#597187]">

                    Gjør ditt beste! Når du er ferdig, vises
                    leaderboardet for akkurat den labyrinten.
                  </div>
                </div>

                <div className="mt-6 grid gap-3">
                  {labyrinths.map((labyrinth) => {
                    const isActive = labyrinth.id === selectedLabyrinthId;

                    return (
                      <button
                        key={labyrinth.id}
                        type="button"
                        onClick={() => setSelectedLabyrinthId(labyrinth.id)}
                        className={`rounded-[1.4rem] border p-4 text-left transition ${
                          isActive
                            ? "border-[#17325d] bg-[#17325d] text-white"
                            : "border-[#d6e6ec] bg-[#f8fbfd] text-[#17325d] hover:border-[#8eb4c4]"
                        }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <h2 className="text-lg font-black">{labyrinth.title}</h2>
                              <div
                                className={`mt-1 text-sm ${
                                  isActive ? "text-white/80" : "text-[#5c7489]"
                                }`}
                              >
                                {labyrinth.description || "Ingen beskrivelse."}
                              </div>
                            </div>
                          {/*{labyrinth.isMock ? (*/}
                          {/*  <span className="rounded-full bg-[#fff09a] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-[#17325d]">*/}
                          {/*    Demo*/}
                          {/*  </span>*/}
                          {/*) : null}*/}
                        </div>
                        <div
                          className={`mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] ${
                            isActive ? "text-white/70" : "text-[#6a7d9b]"
                          }`}
                        >
                          <span>{labyrinth.pathLength} steg</span>
                          <span aria-hidden="true">•</span>
                          <span>
                            {labyrinth.date === todayStr
                              ? `I dag · ${formatNorwegianDate(labyrinth.date)}`
                              : formatNorwegianDate(labyrinth.date)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {loadError ? (
                  <p className="mt-4 text-sm text-red-700">{loadError}</p>
                ) : null}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  {/*<Link*/}
                  {/*  href="/paskelabyrint/bygg"*/}
                  {/*  className="text-sm font-semibold text-[#17325d] underline decoration-[#7ccfdf] underline-offset-4"*/}
                  {/*>*/}
                  {/*  Lag en ny labyrint*/}
                  {/*</Link>*/}

                  <button
                    type="button"
                    onClick={() => void handlePickerContinue()}
                    disabled={!selectedLabyrinthId && labyrinths.length === 0}
                    className="rounded-full bg-[#fff09a] px-5 py-3 text-base font-black text-[#17325d] transition hover:bg-[#ffe96f] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Fortsett
                  </button>
                </div>
              </div>
            </div>
          )}

          {hasResolvedEntryView && !showPicker && (
            <div
              className={`absolute inset-x-4 z-20 mx-auto max-w-[28rem] md:inset-x-auto md:left-1/2 md:w-[28rem] md:-translate-x-1/2 ${
                isFinishedView
                  ? "top-24 bottom-4 md:top-1/2 md:bottom-auto md:-translate-y-1/2"
                  : "bottom-5 md:top-1/2 md:bottom-auto md:-translate-y-1/2"
              }`}
            >
              <div
                className={`rounded-[2rem] bg-white px-6 py-7 text-center text-[#17325d] shadow-[0_25px_55px_rgba(24,56,94,0.2)] ${
                  isFinishedView
                    ? "flex h-full max-h-none flex-col overflow-hidden md:h-auto md:max-h-[calc(100vh-8rem)]"
                    : "max-h-[calc(100vh-2.5rem)] overflow-y-auto md:max-h-[calc(100vh-4rem)]"
                }`}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#d8d4e8] bg-white text-lg font-black text-[#645696]">
                    {displayedCompletedSteps}/{selectedLabyrinth.pathLength}
                  </div>
                  <div className="rounded-[1.25rem] bg-[#eef8fc] px-4 py-3 text-right shadow-sm">
                    <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-[#58869d]">
                      Tid igjen
                    </p>
                    <p className="text-3xl font-black">{formatTime(timeLeft)}</p>
                  </div>
                </div>

                {status === "ready" && (
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#6a7d9b]">
                        Klar til start
                      </p>
                      <h3 className="text-3xl font-black leading-tight">
                        Bevis at du har det som kreves for å være best
                      </h3>
                      <div className="text-sm leading-6 text-[#597187]">
                        Svar riktig for å bevege deg fremover. Svarer du feil,
                        rykker du tilbake og får et nytt spørsmål. Klarer du å nå målet før tiden renner ut?
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={startRun}
                        className="w-full rounded-full bg-[#fff09a] px-5 py-3 text-base font-black text-[#17325d] transition hover:bg-[#ffe96f]"
                    >
                      Start labyrinten
                    </button>
                  </div>
                )}

                {status === "playing" && currentQuestion && (
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#6a7d9b]">
                        Neste spørsmål
                      </p>
                      <h3 className="text-[2rem] font-black leading-tight">
                        {currentQuestion.prompt}
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((option, index) => {
                        const isSelected = selectedIndex === index;
                        const isCorrect = currentQuestion.correctIndex === index;
                        const showFeedback = selectedIndex !== null;

                        let classes =
                          "border-transparent bg-[#fff3a6] text-[#17325d] hover:bg-[#ffe96f]";

                        if (showFeedback) {
                          if (isCorrect) {
                            classes =
                              "border-emerald-300 bg-emerald-100 text-emerald-900";
                          } else if (isSelected) {
                            classes = "border-red-300 bg-red-100 text-red-900";
                          } else {
                            classes =
                              "border-transparent bg-[#f1f5f9] text-[#93a2b5]";
                          }
                        }

                        return (
                          <button
                            key={option}
                            type="button"
                            disabled={selectedIndex !== null}
                            onClick={() => handleAnswer(index)}
                            className={`w-full rounded-full border px-5 py-3 text-base font-black transition ${classes}`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>

                    {feedback ? (
                      <p
                        className={`text-sm font-semibold ${
                          feedback.kind === "correct"
                            ? "text-emerald-700"
                            : "text-red-700"
                        }`}
                      >
                        {feedback.message}
                      </p>
                    ) : null}
                  </div>
                )}

                {(status === "finished" || status === "timeout") && resultSummary && (
                  <div className="flex min-h-0 flex-col gap-5 md:flex-1">
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 text-left">
                      <div className="space-y-5 text-center">
                        <div className="space-y-3">
                          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#6a7d9b]">
                            {resultSummary.finished ? "I mål" : "Tiden ute"}
                          </p>
                          <h3 className="text-3xl font-black leading-tight">
                            {resultSummary.finished
                              ? "Du fant veien helt fram!"
                              : "Du rakk ikke siste stopp denne gangen."}
                          </h3>
                          <div className="text-sm leading-6 text-[#597187]">
                            {user
                              ? "Leaderboardet for denne labyrinten vises under."
                              : "Logg inn hvis du vil få navnet ditt på leaderboardet."}
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-[1.25rem] bg-[#eef8fc] p-4">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6a7d9b]">
                              Steg
                            </p>
                            <p className="mt-2 text-2xl font-black">
                              {resultSummary.completedSteps}/{resultSummary.totalSteps}
                            </p>
                          </div>
                          <div className="rounded-[1.25rem] bg-[#eef8fc] p-4">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6a7d9b]">
                              Tid igjen
                            </p>
                            <p className="mt-2 text-2xl font-black">
                              {resultSummary.timeRemaining}s
                            </p>
                          </div>
                          <div className="rounded-[1.25rem] bg-[#eef8fc] p-4">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6a7d9b]">
                              Forsøk
                            </p>
                            <p className="mt-2 text-2xl font-black">
                              {resultSummary.attempts}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-[1.4rem] bg-[#f7fbfd] p-3 text-left">
                          <LabyrinthScoreboard
                            labyrinthDate={selectedLabyrinth.date}
                            refreshKey={scoreboardRefresh}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 border-t border-[#e2edf2] pt-4">
                      <button
                        type="button"
                        onClick={startRun}
                        className="flex-1 rounded-full bg-[#fff09a] px-5 py-3 text-base font-black text-[#17325d] transition hover:bg-[#ffe96f]"
                      >
                        Spill igjen
                      </button>
                      {/*<button*/}
                      {/*  type="button"*/}
                      {/*  onClick={() => setShowPicker(true)}*/}
                      {/*  className="rounded-full bg-[#17325d] px-5 py-3 text-base font-black text-white transition hover:bg-[#214073]"*/}
                      {/*>*/}
                      {/*  Velg annen*/}
                      {/*</button>*/}
                    </div>
                  </div>
                )}

                {!isFinishedView && (
                  <div className="mt-6">
                    <RouteProgressDots
                      total={selectedLabyrinth.pathLength}
                      current={displayedCompletedSteps}
                      finished={status === "finished"}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="flex h-full items-center justify-center p-6">
          <div className="rounded-[2rem] bg-white p-8 text-center text-[#17325d] shadow-[0_25px_55px_rgba(24,56,94,0.2)]">
            <p className="text-sm font-semibold">Laster paskelabyrint...</p>
            {loadError ? <p className="mt-3 text-sm text-red-700">{loadError}</p> : null}
          </div>
        </section>
      )}
    </main>
  );
}
