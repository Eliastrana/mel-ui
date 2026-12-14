// components/ski/SkiJumpGame.tsx
"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  subscribeMySnowmanScore,
  subscribeTopSnowmanScores,
  saveSnowmanScore,
  type SnowmanScoreDoc,
} from "@/lib/snowmanGame";

//
// 🔊 LYD-FILER – bytt ut disse med dine egne paths
//
const BGM_AUDIO_SRC = "/snowmanmusic/bakgrunnsmusikk.mp3";
const HIT_AUDIO_SRC = "/snowmanmusic/hit.wav";
const MISS_AUDIO_SRC = "/snowmanmusic/error.mp3";
const POPUP_AUDIO_SRC = "/snowmanmusic/pop.mp3";

type Phase = "idle" | "playing" | "finished";

type Snowman = {
  id: number;
  x: number; // 0–100 viewport %
  y: number; // 0–100 viewport %
};

const GAME_DURATION_MS = 45_000; // 45 sek per runde

// Basisfart (tidlig i spillet)
const BASE_SNOWMAN_LIFETIME_MS = 900; // lever så lenge i starten
const BASE_SPAWN_DELAY_MS = 250; // pause mellom snømenn i starten

// Minste verdier (mot slutten av spillet)
const MIN_SNOWMAN_LIFETIME_MS = 400; // snømenn forsvinner mye raskere
const MIN_SPAWN_DELAY_MS = 80; // nye snømenn popper nesten med en gang

export default function SkiJumpGame() {
  const { user, signInWithGoogle } = useAuth();

  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");

  const [snowman, setSnowman] = useState<Snowman | null>(null);

  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);

  const [misses, setMisses] = useState(0);
  const [bestLocal, setBestLocal] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION_MS);

  const [myScore, setMyScore] = useState<SnowmanScoreDoc | null>(null);
  const [topScores, setTopScores] = useState<SnowmanScoreDoc[]>([]);
  const [saving, setSaving] = useState(false);

  const snowmanTimerRef = useRef<number | null>(null);
  const gameTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  // når runden startet – brukes for å justere fart
  const gameStartTimeRef = useRef<number | null>(null);

  // Hvilken snømann er "gjeldene" (for å hindre dobbel-bom)
  const activeSnowmanIdRef = useRef<number | null>(null);

  // (evt.) modal state – ikke brukt aktivt nå
  const [statsOpen, setStatsOpen] = useState(false);

  // 🔊 Audio refs
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const hitSoundRef = useRef<HTMLAudioElement | null>(null);
  const missSoundRef = useRef<HTMLAudioElement | null>(null);
  const popupSoundRef = useRef<HTMLAudioElement | null>(null);

  // phase/score refs for timeouts
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  // Lukk statsmodal når man begynner å spille
  useEffect(() => {
    if (phase === "playing") {
      setStatsOpen(false);
    }
  }, [phase]);

  // 🔊 Initialiser lyd (kun i browser)
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (BGM_AUDIO_SRC) {
      const bgm = new Audio(BGM_AUDIO_SRC);
      bgm.loop = true;
      bgm.volume = 0.4;
      bgmRef.current = bgm;
    }
    if (HIT_AUDIO_SRC) {
      const hit = new Audio(HIT_AUDIO_SRC);
      hit.volume = 0.7;
      hitSoundRef.current = hit;
    }
    if (MISS_AUDIO_SRC) {
      const miss = new Audio(MISS_AUDIO_SRC);
      miss.volume = 0.6;
      missSoundRef.current = miss;
    }
    if (POPUP_AUDIO_SRC) {
      const popup = new Audio(POPUP_AUDIO_SRC);
      popup.volume = 0.4;
      popupSoundRef.current = popup;
    }

    return () => {
      // Stopp all lyd ved unmount
      [bgmRef, hitSoundRef, missSoundRef, popupSoundRef].forEach((ref) => {
        if (ref.current) {
          ref.current.pause();
          ref.current = null;
        }
      });
    };
  }, []);

  const playSound = (audio: HTMLAudioElement | null) => {
    if (!audio) return;
    try {
      audio.currentTime = 0;
      void audio.play();
    } catch {
      // ignorer evt. autoplay-feil
    }
  };

  const playBgm = () => {
    if (!bgmRef.current) return;
    try {
      bgmRef.current.currentTime = 0;
      void bgmRef.current.play();
    } catch {
      // ignorer
    }
  };

  const stopBgm = () => {
    if (!bgmRef.current) return;
    bgmRef.current.pause();
    bgmRef.current.currentTime = 0;
  };

  // Firestore: min score
  useEffect(() => {
    if (!user) {
      setMyScore(null);
      return;
    }
    const unsub = subscribeMySnowmanScore(user.uid, setMyScore);
    return () => unsub();
  }, [user]);

  // Firestore: global toppliste
  useEffect(() => {
    const unsub = subscribeTopSnowmanScores(10, setTopScores);
    return () => unsub();
  }, []);

  const clearAllTimers = () => {
    if (snowmanTimerRef.current != null) {
      window.clearTimeout(snowmanTimerRef.current);
      snowmanTimerRef.current = null;
    }
    if (gameTimerRef.current != null) {
      window.clearTimeout(gameTimerRef.current);
      gameTimerRef.current = null;
    }
    if (countdownIntervalRef.current != null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
      stopBgm();
    };
  }, []);

  // Hvor langt i spillet vi har kommet (0–1)
  const getGameProgress = () => {
    if (!gameStartTimeRef.current) return 0;
    const elapsed = Date.now() - gameStartTimeRef.current;
    return Math.min(1, Math.max(0, elapsed / GAME_DURATION_MS));
  };

  // Dynamisk lifetime & spawn-delay basert på progress
  const getCurrentTimings = () => {
    const p = getGameProgress(); // 0 i starten, 1 på slutten

    const lifetime =
      BASE_SNOWMAN_LIFETIME_MS -
      (BASE_SNOWMAN_LIFETIME_MS - MIN_SNOWMAN_LIFETIME_MS) * p;

    const delay =
      BASE_SPAWN_DELAY_MS - (BASE_SPAWN_DELAY_MS - MIN_SPAWN_DELAY_MS) * p;

    return {
      lifetime: Math.max(MIN_SNOWMAN_LIFETIME_MS, lifetime),
      delay: Math.max(MIN_SPAWN_DELAY_MS, delay),
    };
  };

  const spawnSnowman = () => {
    const x = 15 + Math.random() * 70;
    const y = 25 + Math.random() * 55;
    const s: Snowman = {
      id: Date.now(),
      x,
      y,
    };

    activeSnowmanIdRef.current = s.id;
    setSnowman(s);

    // 🔊 lyd når snømannen popper opp
    playSound(popupSoundRef.current);

    return s;
  };

  const finishGame = async () => {
    setPhase("finished");
    phaseRef.current = "finished";
    setSnowman(null);
    activeSnowmanIdRef.current = null;
    setTimeLeft(0);
    clearAllTimers();
    stopBgm();

    const finalScore = scoreRef.current;

    setBestLocal((prev) =>
      prev == null ? finalScore : Math.max(prev, finalScore),
    );

    if (user && finalScore > 0) {
      setSaving(true);
      try {
        const displayName =
          user.displayName ?? myScore?.displayName ?? "Ukjent spiller";
        const photoURL = user.photoURL ?? myScore?.photoURL ?? null;
        await saveSnowmanScore(user.uid, finalScore, {
          displayName,
          photoURL,
        });
      } catch (e) {
        console.error("Kunne ikke lagre snømann-score", e);
      } finally {
        setSaving(false);
      }
    }
  };

  const startGame = () => {
    clearAllTimers();
    setScore(0);
    scoreRef.current = 0;
    setMisses(0);
    setSnowman(null);
    activeSnowmanIdRef.current = null;
    setTimeLeft(GAME_DURATION_MS);
    gameStartTimeRef.current = Date.now();

    setPhase("playing");
    phaseRef.current = "playing";

    playBgm();

    gameTimerRef.current = window.setTimeout(() => {
      finishGame();
    }, GAME_DURATION_MS);

    countdownIntervalRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 100;
        return next > 0 ? next : 0;
      });
    }, 100);

    // 🔹 Kickstart snømann-loopen
    scheduleNextSnowman(0);
  };

  const scheduleNextSnowman = (overrideDelay?: number) => {
    if (snowmanTimerRef.current != null) {
      window.clearTimeout(snowmanTimerRef.current);
    }

    const { delay } = getCurrentTimings();
    const actualDelay = overrideDelay ?? delay;

    snowmanTimerRef.current = window.setTimeout(() => {
      if (phaseRef.current !== "playing") return;

      const { lifetime } = getCurrentTimings();
      const s = spawnSnowman();
      const thisId = s.id;

      // Lifetime–timer: når denne går ut → én bom og så ny snømann
      const lifetimeTimer = window.setTimeout(() => {
        if (phaseRef.current !== "playing") return;

        // Hvis spilleren allerede har klikket (activeSnowmanIdRef != thisId), gjør ingenting
        if (activeSnowmanIdRef.current !== thisId) {
          return;
        }

        // Denne snømannen er nå "brukt"
        activeSnowmanIdRef.current = null;

        // Fjern snømannen hvis det fortsatt er den som vises
        setSnowman((current) => {
          if (!current || current.id !== thisId) return current;
          return null;
        });

        // 🔊 Miss-lyd + én bom
        playSound(missSoundRef.current);
        setMisses((m) => m + 1);

        // Planlegg neste snømann etter en liten pause
        if (phaseRef.current === "playing") {
          scheduleNextSnowman();
        }
      }, lifetime);

      // Vi vil kunne avbryte lifetimeTimer neste gang vi trenger det
      snowmanTimerRef.current = lifetimeTimer;
    }, actualDelay);
  };

  const handleSnowmanClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (phaseRef.current !== "playing" || !snowman) return;

    const currentId = snowman.id;

    // Hvis lifetime allerede har timet ut, ikke gi poeng
    if (activeSnowmanIdRef.current !== currentId) {
      return;
    }

    // Marker denne snømannen som "håndtert"
    activeSnowmanIdRef.current = null;

    // Fjern snømannen umiddelbart
    setSnowman(null);

    // 🔊 Treff-lyd
    playSound(hitSoundRef.current);

    // Poeng!
    setScore((s) => s + 1);

    // Avbryt eventuell timer for denne snømannen
    if (snowmanTimerRef.current != null) {
      window.clearTimeout(snowmanTimerRef.current);
      snowmanTimerRef.current = null;
    }

    // Planlegg neste snømann med ny dynamisk timing
    if (phaseRef.current === "playing") {
      scheduleNextSnowman();
    }
  };

  const handleBoardClick = () => {
    if (phaseRef.current === "idle" || phaseRef.current === "finished") {
      startGame();
    }
  };

  const prettyTime = (ms: number) => {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    return seconds.toString().padStart(2, "0");
  };

  const accuracy =
    score + misses > 0 ? Math.round((score / (score + misses)) * 100) : 0;

  const infoText =
    phase === "idle"
      ? "Trykk på brettet eller knappen for å starte."
      : phase === "playing"
        ? "Klikk på snømennene før de forsvinner!"
        : "Runden er over – prøv igjen for å slå rekorden.";

  const buttonLabel =
    phase === "playing"
      ? "Spiller…"
      : phase === "finished"
        ? "Spill igjen"
        : "Start";

  const bestScore = myScore?.bestScore ?? null;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-sky-100 via-sky-50 to-white dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 flex flex-col items-center px-4 py-6">
      <div className="w-full max-w-md flex flex-col gap-4 mt-12">
        {/* HUD */}
        <div className="flex justify-between items-center text-xs text-sky-800 dark:text-sky-100">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 min-w-[46px] items-center justify-center rounded-full bg-sky-900 text-sky-50 text-[11px] font-semibold dark:bg-sky-200 dark:text-sky-900">
              {prettyTime(timeLeft)}s
            </span>
            <span className="text-[11px]">
              {phase === "playing" ? "Tid igjen" : "45 sekunder per runde"}
            </span>
          </div>
          <div className="flex gap-3">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wide text-sky-600 dark:text-sky-300">
                Treff
              </div>
              <div className="text-sm font-semibold">{score}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wide text-sky-600 dark:text-sky-300">
                Bom
              </div>
              <div className="text-sm font-semibold">{misses}</div>
            </div>
          </div>
        </div>

        {/* Spillbrett */}
        <div
          className="relative aspect-[9/16] w-full overflow-hidden rounded-3xl bg-gradient-to-br from-sky-300 via-sky-200 to-sky-100 shadow-xl border border-sky-200 cursor-pointer dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 dark:border-slate-700"
          onClick={handleBoardClick}
        >
          {/* Bakgrunn */}
          <div className="absolute inset-0 bg-gradient-to-b from-sky-200 via-sky-100 to-white dark:from-slate-800 dark:via-slate-900 dark:to-slate-950" />

          {/* Fjell */}
          <div className="absolute w-64 h-40 rounded-full bg-white/40 blur-3xl left-[8%] top-[2%]" />
          <div className="absolute w-72 h-48 rounded-full bg-white/30 blur-3xl left-[55%] top-[-5%]" />

          {/* Snø-bunn */}
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-white/95 dark:bg-slate-100 shadow-[0_-10px_30px_rgba(148,163,184,0.35)]" />

          {/* Trær */}
          {[10, 25, 45, 65, 85].map((x, i) => (
            <div
              key={x}
              className="absolute bottom-20 w-2 bg-emerald-800 rounded-full"
              style={{
                left: `${x}%`,
                height: 18 + (i % 3) * 6,
              }}
            />
          ))}

          {/* Bakke-kuler */}
          <div className="absolute bottom-[22%] left-[-20%] w-[80%] h-40 rounded-[100%] bg-white/70 blur-2xl" />
          <div className="absolute bottom-[18%] right-[-25%] w-[90%] h-44 rounded-[100%] bg-white/60 blur-2xl" />

          {/* Snømann */}
          {snowman && phase === "playing" && (
            <button
              type="button"
              aria-label="Treff snømannen"
              onClick={handleSnowmanClick}
              className="absolute z-20 flex items-center justify-center text-7xl drop-shadow-sm transition-transform active:scale-90"
              style={{
                left: `${snowman.x}%`,
                top: `${snowman.y}%`,
                transform: "translate(-50%, -50%)",
              }}
            >
              ⛄️
            </button>
          )}

          {/* Info */}
          <div className="absolute inset-x-4 top-4 text-center text-[11px] text-sky-900/75 dark:text-sky-100/80">
            {infoText}
          </div>

          {/* Hint nederst */}
          <div className="absolute bottom-4 inset-x-4 text-center text-[10px] text-sky-900/70 dark:text-sky-100/70">
            Klikk direkte på snømennene – brettet starter/stopper runden.
          </div>

          {/* Ferdig-overlay */}
          {phase === "finished" && (
            <div className="absolute inset-0 flex items-center justify-center bg-sky-900/5 backdrop-blur-[1px]">
              <div className="rounded-2xl bg-white/90 px-4 py-3 shadow-lg max-w-xs text-center text-xs text-sky-900 dark:bg-slate-900/90 dark:text-sky-50">
                <div className="text-[11px] font-semibold mb-1">
                  Runden er ferdig!
                </div>
                <div className="flex justify-center gap-4 mb-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-sky-600 dark:text-sky-300">
                      Treff
                    </div>
                    <div className="text-base font-bold">{score}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wide text-sky-600 dark:text-sky-300">
                      Bom
                    </div>
                    <div className="text-base font-bold">{misses}</div>
                  </div>
                </div>
                <div>
                  Treffprosent:{" "}
                  <span className="font-semibold">{accuracy}%</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Login/info under brett */}
        <div className="flex items-center justify-between text-xs text-sky-950/80 dark:text-sky-100/80">
          <div className="text-right">
            {user ? (
              <>
                <div className="text-[10px]">Innlogget som</div>
                <div className="font-semibold text-[11px]">
                  {user.displayName ?? "Ukjent bruker"}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="rounded-full bg-sky-900 px-3 py-1 text-[11px] font-medium text-sky-50 shadow-sm hover:bg-sky-950"
              >
                Logg inn for å lagre score
              </button>
            )}
          </div>
        </div>

        {/* Start-knapp */}
        <button
          type="button"
          onClick={startGame}
          disabled={phase === "playing"}
          className="w-full rounded-full bg-sky-900 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-sky-950 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed transition-all dark:bg-sky-200 dark:text-sky-900 dark:hover:bg-sky-100"
        >
          {buttonLabel}
        </button>

        {/* Mine poeng – desktop */}
        <div className="mt-2 rounded-2xl border border-sky-100 bg-white/70 p-3 text-xs text-sky-950 dark:border-slate-700 dark:bg-slate-900/80 dark:text-sky-50 hidden md:block">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-semibold">Dine poeng</span>
            {saving && <span className="text-[10px] opacity-70">Lagrer…</span>}
          </div>
          {user ? (
            <div className="flex flex-wrap gap-4">
              <div>
                <div className="text-[11px] text-sky-700/80 dark:text-sky-200/80">
                  Siste registrerte runde
                </div>
                <div className="text-base font-semibold">
                  {myScore?.lastScore ?? "Ingen registrert ennå"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-sky-700/80 dark:text-sky-200/80">
                  Din rekord
                </div>
                <div className="text-base font-semibold">
                  {bestScore != null ? bestScore : "—"}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[11px]">
              Logg inn for å lagre score og komme på topplista.
            </p>
          )}
        </div>

        {/* Global toppliste – desktop */}
        <div className="mt-1 rounded-2xl border border-sky-100 bg-white/70 p-3 text-xs text-sky-950 dark:border-slate-700 dark:bg-slate-900/80 dark:text-sky-50">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold">Toppliste</span>
            {topScores.length > 0 && (
              <span className="text-[10px] text-sky-700/70 dark:text-sky-300/70">
                Beste runder (flest treff)
              </span>
            )}
          </div>
          {topScores.length === 0 ? (
            <p className="text-[11px] text-sky-800/70 dark:text-sky-200/70">
              Ingen registrerte runder ennå. Blir du første på lista?
            </p>
          ) : (
            <ol className="space-y-1">
              {topScores.map((row, idx) => {
                const name = row.displayName || "Ukjent spiller";
                const parts = name.trim().split(/\s+/);
                const initials = (
                  (parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? "")
                ).toUpperCase();

                return (
                  <li
                    key={`${name}-${idx}-${row.bestScore}`}
                    className="flex items-center gap-2 rounded-xl px-2 py-1"
                  >
                    <span className="w-5 text-[11px] font-semibold text-sky-700 dark:text-sky-200">
                      #{idx + 1}
                    </span>
                    <div className="h-6 w-6 flex-shrink-0 overflow-hidden rounded-full bg-sky-100 text-[10px] font-semibold text-sky-900 dark:bg-slate-700 dark:text-sky-50">
                      {row.photoURL ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.photoURL}
                          alt={name}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          {initials}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 truncate text-[11px]">
                      <div className="truncate font-medium">{name}</div>
                    </div>
                    <div className="text-right text-[11px] font-semibold">
                      {row.bestScore}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
