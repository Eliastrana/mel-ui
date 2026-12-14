// components/ski/SnowmanGameAd.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Tag from "@/components/ui/Tag";
import Button from "@/design-system/ui/Button";

type QuizQuestion = { question: string };
type TodayQuizResponse = { title: string | null; questions: QuizQuestion[] };

function osloDateString(d = new Date()) {
  // "sv-SE" => YYYY-MM-DD
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Oslo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}



export default function QuizAd() {
  const todayStr = useMemo(() => osloDateString(), []);
  const [loading, setLoading] = useState(true);
  const [quizTitle, setQuizTitle] = useState<string | null>(null);
  const [firstQuestion, setFirstQuestion] = useState<string | null>(null);

  const todayLabel = useMemo(() => {
    return new Intl.DateTimeFormat("nb-NO", {
      timeZone: "Europe/Oslo",
      weekday: "long",
      day: "numeric",
      month: "long",
      // year: "numeric", // slå på hvis du vil ha år også
    }).format(new Date());
  }, []);


  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);

        const res = await fetch(`/api/quiz?date=${todayStr}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to fetch quiz");

        const data = (await res.json()) as TodayQuizResponse;

        const title = data.title ?? "Dagens quiz";
        const q1 = data.questions?.[0]?.question ?? null;

        if (!cancelled) {
          setQuizTitle(title);
          setFirstQuestion(q1);
        }
      } catch {
        if (!cancelled) {
          setQuizTitle("Dagens quiz");
          setFirstQuestion(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [todayStr]);

  return (
      <section className="mx-auto">
        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
            {/* Left */}
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex items-center gap-2">
                <Tag>Dagens quiz</Tag>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{todayLabel}</span>
              </div>

              <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-50 md:text-2xl">
                {loading ? "Laster…" : quizTitle ?? "Dagens quiz"}
              </h2>

              <p className="mt-2 max-w-2xl text-sm text-neutral-700 dark:text-neutral-300">
                Én sjanse per dag. Poengene dine summeres til ukes-score og toppliste.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
              <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-800">
                Ny quiz hver dag!
              </span>
                <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-800">
                Ukespoeng og toppliste
              </span>
                <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-800">
                10 spørsmål
              </span>
              </div>

              <div className="mt-5">

                <Button href="/quiz" variant="primary" size="md" className="mr-3 mb-3">
                  Ta dagens quiz
                </Button>

              </div>
            </div>

            {/* Right */}
            <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950/40">
              <div className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Første spørsmål
              </div>

              {loading ? (
                  <div className="space-y-2">
                    <div className="h-4 w-11/12 rounded bg-neutral-200 dark:bg-neutral-800" />
                    <div className="h-4 w-9/12 rounded bg-neutral-200 dark:bg-neutral-800" />
                  </div>
              ) : firstQuestion ? (
                  <p className="text-sm font-medium text-neutral-900 dark:text-neutral-50">
                    {firstQuestion}
                  </p>
              ) : (
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">
                    Ingen quiz publisert for i dag (enda).
                  </p>
              )}

              <div className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                Åpne quizen for å svare og se ukens toppliste.
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
