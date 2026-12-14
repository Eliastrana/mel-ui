"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Confetti, Snow } from "@/components/julequiz/Effects";
import { quizRanking, quizSaver, quizStatus, type QuizQuestion, type QuizSaver, type QuizStatus, type Ranking, type RankRow } from "@/lib/julequiz";

type Screen = "loading" | "intro" | "playing" | "results";
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("nb-NO", { timeZone: "UTC", day: "numeric", month: "long" });
const message = (e: unknown) => String((e as Error)?.message ?? "Noe gikk galt. Prøv igjen.");
const fade = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25 } };

function Symbol({ name, className = "" }: { name: string; className?: string }) {
  return <span aria-hidden className={`material-symbols-outlined select-none leading-none ${className}`}>{name}</span>;
}

function Big({ children, onClick, soft }: { children: ReactNode; onClick: () => void; soft?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`h-14 w-full rounded-full text-lg font-extrabold transition active:scale-[0.98] ${soft ? "bg-white/15 text-white hover:bg-white/25" : "bg-white text-[#0B2B29] hover:bg-white/90"}`}>
      {children}
    </button>
  );
}

export default function Julequiz() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>("loading");
  const [status, setStatus] = useState<QuizStatus | null>(null);
  const [round, setRound] = useState<{ questions: QuizQuestion[]; chosen: number[]; saver: QuizSaver } | null>(null);
  const [result, setResult] = useState<{ score: number; total: number; saver: QuizSaver } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);

  const uid = user?.uid;
  const load = useCallback(async () => {
    if (loading) return;
    if (!uid) { setStatus(null); setScreen("intro"); return; }
    setError(null);
    try {
      const next = await quizStatus();
      setStatus(next);
      setError(next.problem);
    } catch (e) {
      setError(message(e));
    }
    setScreen("intro");
  }, [uid, loading]);
  useEffect(() => { void load(); }, [load]);

  // The quiz covers the whole window, so the page behind must not scroll.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, []);

  // Everything is already here, so the first question is on screen at once.
  const start = () => {
    if (!status?.questions) return;
    const saver = quizSaver(status.chosen);
    saver.begin();
    setRound({ questions: status.questions, chosen: status.chosen, saver });
    setScreen("playing");
  };

  const close = () => router.push("/");
  const done = !!status?.done;
  const open = !!status?.date;

  return (
    <div className="fixed inset-0 z-[100] bg-gradient-to-b from-[#06201F] via-[#0E4540] to-[#146A5C] text-white">
      <Snow />
      <div className="relative mx-auto flex h-full w-full max-w-xl flex-col pb-4">
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <button type="button" onClick={close} aria-label="Lukk quizen" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20">
            <Symbol name="close" className="text-2xl" />
          </button>
          {status?.preview ? <p className="text-sm font-bold !text-[#A9E2C8]">Testrunde for admin, teller ikke</p> : null}
          <span className="w-11" />
        </div>

        {screen === "loading" ? (
          <div className="flex flex-1 items-center justify-center">
            <span role="status" aria-label="Laster" className="h-10 w-10 animate-spin rounded-full border-4 border-white/25 border-t-white" />
          </div>
        ) : screen === "intro" ? (
          <motion.div {...fade} className="flex flex-1 flex-col items-center justify-center gap-3 px-7 text-center">
            <h1 className="font-display text-6xl font-bold !text-white">Julequiz</h1>
            <p className="text-lg !text-white/85">
              {!user ? "Logg inn for å være med og havne på rankingen."
                : done ? `Du har tatt dagens quiz og fikk ${status!.score} av 10.`
                  : open ? "10 spørsmål og ett forsøk."
                    : status && status.today < status.start ? `Første quiz kommer ${day(status.start)}.`
                      : status ? "Årets julequiz er ferdig. Takk for at du var med!" : ""}
            </p>
            {error ? <p role="alert" className="!text-[#FFD0CB]">{error}</p> : null}
            <div className="mt-4 flex w-full flex-col gap-3">
              {!user ? (
                <Link href="/login?next=/julequiz" className="flex h-14 items-center justify-center rounded-full bg-white text-lg font-extrabold text-[#0B2B29]">Logg inn</Link>
              ) : open && !done && status!.questions ? <Big onClick={start}>{status!.chosen.length ? "Fortsett quizen" : "Start dagens quiz"}</Big> : null}
              {user && !status && error ? <Big soft onClick={() => void load()}>Prøv igjen</Big> : null}
              {user && status && (done || status.today >= status.start) ? <Big soft={!done} onClick={() => { setResult(null); setScreen("results"); }}>Se rankingen</Big> : null}
            </div>
          </motion.div>
        ) : screen === "playing" && round ? (
          <Play
            {...round}
            onCorrect={() => setBurst((b) => b + 1)}
            onDone={(score) => {
              setResult({ score, total: round.questions.length, saver: round.saver });
              setScreen("results");
              if (score >= 7) setTimeout(() => setBurst((b) => b + 1), 500);
            }}
          />
        ) : (
          <Results score={result ? result.score : status?.done ? status.score : null} total={result?.total ?? 10} saver={result?.saver} onClose={close} />
        )}
      </div>
      <Confetti burst={burst} />
    </div>
  );
}

function Play({ questions, chosen, saver, onCorrect, onDone }: { questions: QuizQuestion[]; chosen: number[]; saver: QuizSaver; onCorrect: () => void; onDone: (score: number) => void }) {
  const [index, setIndex] = useState(chosen.length);
  const [results, setResults] = useState<boolean[]>(() => chosen.map((c, i) => c === questions[i]?.correct));
  const [picked, setPicked] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A second click can arrive before the first one has been drawn.
  const locked = useRef(false);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const question = questions[index];
  const score = results.filter(Boolean).length;
  const answered = picked !== null;

  const choose = (choice: number) => {
    if (locked.current) return;
    locked.current = true;
    const correct = choice === question.correct;
    const total = score + (correct ? 1 : 0);
    setPicked(choice);
    setResults((x) => [...x, correct]);
    saver.add(choice);
    if (correct) onCorrect();
    timer.current = setTimeout(() => {
      if (index + 1 >= questions.length) { onDone(total); return; }
      setIndex(index + 1);
      setPicked(null);
      locked.current = false;
    }, question.explanation ? 3000 : 1100);
  };

  if (!question) return null;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 px-6 pt-2">
        <div className="flex flex-1 gap-1">
          {questions.map((_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < results.length ? (results[i] ? "bg-[#2FA36B]" : "bg-[#D9534A]") : i === index ? "bg-white" : "bg-white/20"}`} />
          ))}
        </div>
        <motion.span key={score} initial={{ scale: score ? 1.15 : 1 }} animate={{ scale: 1 }} className="flex h-8 items-center gap-1 rounded-full bg-white px-3 font-extrabold tabular-nums text-[#0B2B29]">
          <Symbol name="star" className="text-base" />{score}
        </motion.span>
      </div>

      <motion.div key={index} {...fade} className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-7">
        <p className="text-sm font-bold !text-[#A9E2C8]">Spørsmål {index + 1} av {questions.length}</p>
        <h2 className="mt-2 font-display text-3xl font-bold leading-tight !text-white sm:text-4xl">{question.question}</h2>
        <motion.div className="mt-6 flex flex-col gap-3" animate={answered && picked !== question.correct ? { x: [0, -6, 6, -3, 0] } : { x: 0 }} transition={{ duration: 0.25 }}>
          {question.answers.map((a, i) => {
            const right = answered && question.correct === i;
            const wrong = picked === i && !right;
            return (
              <button
                key={i}
                type="button"
                disabled={answered}
                aria-pressed={picked === i}
                onClick={() => choose(i)}
                className={`flex min-h-16 items-center gap-4 rounded-3xl px-4 py-3 text-left text-lg font-bold transition ${right ? "bg-[#2FA36B] text-white" : wrong ? "bg-[#D9534A] text-white" : "bg-white text-[#0B2B29] enabled:hover:scale-[1.01] enabled:active:scale-[0.99]"} ${answered && !right && !wrong ? "opacity-45" : ""}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${right || wrong ? "bg-white/25" : "bg-[#0B2B29]/10"}`}>
                  {right ? <Symbol name="check" className="text-xl" /> : wrong ? <Symbol name="close" className="text-xl" /> : "ABCDEF"[i]}
                </span>
                <span>{a}</span>
                {right ? <span className="sr-only">Riktig svar</span> : null}
              </button>
            );
          })}
        </motion.div>
        {answered && question.explanation ? <motion.p {...fade} className="mt-5 !text-white/90">{question.explanation}</motion.p> : null}
      </motion.div>
    </div>
  );
}

function Results({ score, total, saver, onClose }: { score: number | null; total: number; saver?: QuizSaver; onClose: () => void }) {
  const [tab, setTab] = useState<"day" | "total">("day");
  const [data, setData] = useState<{ date: string; day: Ranking; total: Ranking } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(0);
  // The ranking is fetched when the last answer has been saved.
  const load = useCallback(() => {
    setError(null);
    (saver?.finish() ?? Promise.resolve()).then(quizRanking).then(setData).catch((e) => setError(message(e)));
  }, [saver]);
  useEffect(load, [load]);
  // The score counts up.
  useEffect(() => {
    if (score === null || shown >= score) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 400 : 120);
    return () => clearTimeout(id);
  }, [score, shown]);

  const list = data?.[tab];
  const outside = list?.me && !list.top.some((r) => r.me) ? list.me : null;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto px-6 pb-5 pt-2">
        {score !== null ? (
          <motion.div {...fade} className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full border-[6px] border-white bg-white/10">
            <span className="font-display text-6xl font-bold leading-none">{shown}</span>
            <span className="text-sm font-bold text-white/70">av {total}</span>
          </motion.div>
        ) : null}
        <h2 className="mt-2 font-display text-3xl font-bold !text-white">
          {score === null ? "Rankingen" : score === total ? "Alle riktige!" : score >= 7 ? "Strålende!" : score >= 4 ? "Godt jobbet!" : "Prøv igjen i morgen!"}
        </h2>
        {list?.me ? <p className="font-bold !text-[#A9E2C8]">Du er nummer {list.me.rank} av {list.players} {tab === "day" ? "i dag" : "totalt"}</p> : null}

        <div className="my-3 flex shrink-0 gap-1 rounded-full bg-white/10 p-1">
          {(["day", "total"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`h-10 rounded-full px-5 font-bold ${tab === k ? "bg-white text-[#0B2B29]" : "text-white"}`}>
              {k === "day" ? (data ? day(data.date) : "I dag") : "Alle 10 dager"}
            </button>
          ))}
        </div>

        {error ? (
          <div className="w-full text-center">
            <p role="alert" className="mb-3 !text-[#FFD0CB]">{error}</p>
            <Big soft onClick={load}>Prøv igjen</Big>
          </div>
        ) : !list ? (
          <span role="status" aria-label="Laster" className="mt-4 h-8 w-8 animate-spin rounded-full border-4 border-white/25 border-t-white" />
        ) : list.top.length === 0 ? (
          <p className="!text-white/85">Ingen resultater ennå.</p>
        ) : (
          <ul className="flex w-full flex-col gap-2">
            {list.top.map((r, i) => <Line key={i} r={r} />)}
            {outside ? (<><li aria-hidden className="text-center !text-white/50">···</li><Line r={outside} /></>) : null}
          </ul>
        )}
      </div>
      <div className="px-6">
        <Big onClick={onClose}>Ferdig</Big>
      </div>
    </div>
  );
}

function Line({ r }: { r: RankRow }) {
  return (
    <li className={`flex h-14 shrink-0 items-center gap-3 rounded-2xl px-4 font-bold ${r.me ? "bg-white !text-[#0B2B29]" : "bg-white/10 !text-white"}`}>
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tabular-nums ${r.me ? "bg-[#0B2B29] text-white" : r.rank <= 3 ? "bg-white/20" : ""}`}>{r.rank}</span>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/20 font-extrabold">
        {/* eslint-disable-next-line @next/next/no-img-element -- avatars come from many hosts */}
        {r.photo ? <img src={r.photo} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : r.name.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1 truncate">{r.me ? "Deg" : r.name}</span>
      <span className="text-xl font-extrabold tabular-nums">{r.score}</span>
    </li>
  );
}
