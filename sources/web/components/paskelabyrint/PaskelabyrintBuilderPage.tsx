"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  createPaskelabyrint,
  getOsloDateString,
  listPaskelabyrinter,
  type Paskelabyrint,
} from "@/lib/paskelabyrint";

type EditableQuestion = {
  prompt: string;
  options: [string, string, string];
  correctIndex: number;
};

const SAMPLE_QUESTIONS: EditableQuestion[] = [
  {
    prompt: "Hvilken norsk by er kjent som ishavsbyen?",
    options: ["Tromso", "Bergen", "Kristiansand"],
    correctIndex: 0,
  },
  {
    prompt: "Hvilket land grenser baade til Norge og Tyskland?",
    options: ["Danmark", "Sverige", "Finland"],
    correctIndex: 1,
  },
  {
    prompt: "Hva heter hovedstaden i Gronland?",
    options: ["Nuuk", "Torshavn", "Reykjavik"],
    correctIndex: 0,
  },
  {
    prompt: "Hvilken verdensdel ligger Peru i?",
    options: ["Sor-Amerika", "Nord-Amerika", "Afrika"],
    correctIndex: 0,
  },
  {
    prompt: "Hva er hovedstaden i Estland?",
    options: ["Vilnius", "Tallinn", "Riga"],
    correctIndex: 1,
  },
  {
    prompt: "Hvilket fjell ligger i Nepal?",
    options: ["Everest", "Kilimanjaro", "Mont Blanc"],
    correctIndex: 0,
  },
];

function emptyQuestion(): EditableQuestion {
  return {
    prompt: "",
    options: ["", "", ""],
    correctIndex: 0,
  };
}

export default function PaskelabyrintBuilderPage() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getOsloDateString());
  const [pathLength, setPathLength] = useState(8);
  const [questions, setQuestions] = useState<EditableQuestion[]>([
    emptyQuestion(),
    emptyQuestion(),
    emptyQuestion(),
  ]);
  const [existingLabyrinths, setExistingLabyrinths] = useState<Paskelabyrint[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function loadLabyrinths() {
    const labyrinths = await listPaskelabyrinter();
    setExistingLabyrinths(labyrinths);
  }

  useEffect(() => {
    void loadLabyrinths();
  }, []);

  function updateQuestionPrompt(index: number, value: string) {
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, prompt: value } : question,
      ),
    );
  }

  function updateQuestionOption(
    questionIndex: number,
    optionIndex: number,
    value: string,
  ) {
    setQuestions((current) =>
      current.map((question, currentIndex) => {
        if (currentIndex !== questionIndex) return question;

        const nextOptions = [...question.options] as [string, string, string];
        nextOptions[optionIndex] = value;

        return {
          ...question,
          options: nextOptions,
        };
      }),
    );
  }

  function setCorrectAnswer(questionIndex: number, correctIndex: number) {
    setQuestions((current) =>
      current.map((question, currentIndex) =>
        currentIndex === questionIndex ? { ...question, correctIndex } : question,
      ),
    );
  }

  function addQuestion() {
    setQuestions((current) => [...current, emptyQuestion()]);
  }

  function removeQuestion(index: number) {
    setQuestions((current) => {
      if (current.length <= 3) return current;
      return current.filter((_, questionIndex) => questionIndex !== index);
    });
  }

  function loadDemoDraft() {
    setTitle("Arktisk sprint");
    setDescription(
      "En rask testlabyrint med enkle geografioppgaver for a sjekke flyten.",
    );
    setDate(getOsloDateString());
    setPathLength(7);
    setQuestions(SAMPLE_QUESTIONS);
    setStatusMessage("Demo-utkast lagt inn i skjemaet.");
    setErrorMessage(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      await createPaskelabyrint({
        title,
        description,
        date,
        pathLength,
        questions: questions.map((question) => ({
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
        })),
      });

      setTitle("");
      setDescription("");
      setDate(getOsloDateString());
      setPathLength(8);
      setQuestions([emptyQuestion(), emptyQuestion(), emptyQuestion()]);
      setStatusMessage("Labyrinten er lagret og klar pa spillsiden.");
      await loadLabyrinths();
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "Klarte ikke lagre labyrinten.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f9f2de_0%,#f1e0be_44%,#ead4b2_100%)] px-4 py-24">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="rounded-[2rem] border border-amber-200 bg-[#fff8ea]/90 p-6 shadow-[0_20px_70px_rgba(110,73,28,0.12)] md:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="inline-flex rounded-full border border-amber-300 bg-amber-100 px-4 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-amber-900">
                Bygg ny runde
              </div>
              <h1 className="text-4xl font-black tracking-tight text-stone-900 md:text-5xl">
                Opprett dine egne paskelabyrinter.
              </h1>
              <p className="max-w-3xl text-base leading-7 text-stone-700">
                Hver labyrint trenger en tittel, en lengde og en sporsmalspool med
                tre alternativer per sporsmal. Spillsiden trekker nye sporsmal
                etter hvert som brukeren flytter seg fram eller tilbake.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={loadDemoDraft}
                className="rounded-full border border-stone-900 px-5 py-3 text-sm font-semibold text-stone-900 transition hover:bg-stone-900 hover:text-white"
              >
                Fyll med demo-data
              </button>
              <Link
                href="/paskelabyrint"
                className="rounded-full bg-stone-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
              >
                Gå til spillsiden
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form
            onSubmit={handleSubmit}
            className="rounded-[2rem] border border-amber-200 bg-[#fffdf7] p-6 shadow-[0_18px_50px_rgba(110,73,28,0.1)] md:p-8"
          >
            <div className="grid gap-6">
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_180px_200px]">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-stone-800">Tittel</span>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-amber-500"
                    placeholder="Eks. Nordlysjakten"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-stone-800">
                    Antall steg
                  </span>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={pathLength}
                    onChange={(event) => setPathLength(Number(event.target.value))}
                    className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-amber-500"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-stone-800">Dato</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-amber-500"
                  />
                </label>
              </div>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-stone-800">
                  Beskrivelse
                </span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-amber-500"
                  placeholder="Kort tekst som forklarer tema eller vanskelighetsgrad."
                />
              </label>

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-stone-900">Sporsmal</h2>
                  <p className="text-sm text-stone-600">
                    Minst tre sporsmal. Hvert sporsmal ma ha nøyaktig tre alternativer.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addQuestion}
                  className="rounded-full border border-amber-400 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
                >
                  Legg til sporsmal
                </button>
              </div>

              <div className="space-y-5">
                {questions.map((question, questionIndex) => (
                  <section
                    key={`question-${questionIndex}`}
                    className="rounded-[1.7rem] border border-amber-200 bg-[#fff8ec] p-5"
                  >
                    <div className="mb-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-stone-500">
                          Sporsmal {questionIndex + 1}
                        </p>
                        <p className="text-sm text-stone-600">
                          Ett riktig alternativ markeres under.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeQuestion(questionIndex)}
                        disabled={questions.length <= 3}
                        className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Fjern
                      </button>
                    </div>

                    <div className="grid gap-4">
                      <label className="grid gap-2">
                        <span className="text-sm font-semibold text-stone-800">
                          Sporsmalstekst
                        </span>
                        <input
                          value={question.prompt}
                          onChange={(event) =>
                            updateQuestionPrompt(questionIndex, event.target.value)
                          }
                          className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-amber-500"
                          placeholder="Eks. Hvilket hav ligger vest for Norge?"
                        />
                      </label>

                      <div className="grid gap-3">
                        {question.options.map((option, optionIndex) => (
                          <div
                            key={`option-${optionIndex}`}
                            className="grid gap-2 rounded-2xl border border-amber-100 bg-white p-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-sm font-semibold text-stone-800">
                                Alternativ {optionIndex + 1}
                              </span>
                              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
                                <input
                                  type="radio"
                                  name={`correct-${questionIndex}`}
                                  checked={question.correctIndex === optionIndex}
                                  onChange={() =>
                                    setCorrectAnswer(questionIndex, optionIndex)
                                  }
                                />
                                Riktig
                              </label>
                            </div>
                            <input
                              value={option}
                              onChange={(event) =>
                                updateQuestionOption(
                                  questionIndex,
                                  optionIndex,
                                  event.target.value,
                                )
                              }
                              className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-amber-500"
                              placeholder={`Skriv alternativ ${optionIndex + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                ))}
              </div>

              {statusMessage ? (
                <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  {statusMessage}
                </div>
              ) : null}

              {errorMessage ? (
                <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900">
                  {errorMessage}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200 pt-5">
                <p className="text-sm text-stone-600">
                  {user
                    ? "Lagres i Firebase og dukker opp automatisk pa spillsiden."
                    : "Du ma vaere logget inn for a lagre labyrinter."}
                </p>

                <button
                  type="submit"
                  disabled={!user || isSaving}
                  className="rounded-full bg-stone-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? "Lagrer..." : "Lagre paskelabyrint"}
                </button>
              </div>
            </div>
          </form>

          <aside className="rounded-[2rem] border border-amber-200 bg-[#fff8ea] p-6 shadow-[0_18px_50px_rgba(110,73,28,0.1)]">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-stone-500">
                Tilgjengelige labyrinter
              </p>
              <h2 className="text-2xl font-black text-stone-900">Oversikt</h2>
              <p className="text-sm leading-6 text-stone-600">
                Nye lagrede runder blandes med demo-rundene, slik at du alltid har
                noe a teste pa spillsiden.
              </p>
            </div>

            <div className="mt-5 space-y-3">
              {existingLabyrinths.map((labyrinth) => (
                <div
                  key={labyrinth.id}
                  className="rounded-[1.4rem] border border-amber-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-stone-900">
                        {labyrinth.title}
                      </h3>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                        {labyrinth.date}
                      </p>
                      <p className="mt-1 text-sm text-stone-600">
                        {labyrinth.description || "Ingen beskrivelse"}
                      </p>
                    </div>
                    {labyrinth.isMock ? (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-amber-900">
                        Demo
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
                    {labyrinth.pathLength} steg • {labyrinth.questions.length} sporsmal
                  </p>
                </div>
              ))}
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
