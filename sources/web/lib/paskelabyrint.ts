import { auth, db } from "@/lib/firebaseClient";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";

export type PaskelabyrintQuestion = {
  id: string;
  prompt: string;
  options: [string, string, string];
  correctIndex: number;
};

export type Paskelabyrint = {
  id: string;
  title: string;
  slug: string;
  description: string;
  date: string;
  pathLength: number;
  questions: PaskelabyrintQuestion[];
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
  isMock?: boolean;
};

export type PaskelabyrintResult = {
  userId: string;
  labyrinthId: string;
  labyrinthTitle: string;
  labyrinthDate: string;
  completedSteps: number;
  totalSteps: number;
  timeRemaining: number;
  finished: boolean;
  score: number;
  attempts: number;
  createdAt?: Date;
  updatedAt?: Date;
};

export type PaskelabyrintLeaderboardEntry = {
  userId: string;
  finishedCount: number;
  totalRuns: number;
  totalCompletedSteps: number;
  totalSteps: number;
  totalTimeRemaining: number;
  totalScore: number;
  totalAttempts: number;
};

type CreatePaskelabyrintInput = {
  title: string;
  description: string;
  date: string;
  pathLength: number;
  questions: Array<{
    prompt: string;
    options: string[];
    correctIndex: number;
  }>;
};

const LABYRINTHS_COLLECTION = "paskelabyrints";
const RESULTS_COLLECTION = "paskelabyrintResults";

export function getOsloDateString(date: Date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Oslo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function isValidDateString(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function timestampToDateString(value: unknown) {
  const date = (value as { toDate?: () => Date } | undefined)?.toDate?.();
  return date instanceof Date ? getOsloDateString(date) : null;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeQuestion(
  question: CreatePaskelabyrintInput["questions"][number],
  index: number,
): PaskelabyrintQuestion {
  const prompt = question.prompt.trim();
  const options = question.options.map((option) => option.trim()).slice(0, 3);

  if (!prompt) {
    throw new Error(`Sporsmal ${index + 1} mangler tekst.`);
  }

  if (options.length !== 3 || options.some((option) => !option)) {
    throw new Error(`Sporsmal ${index + 1} ma ha tre svaralternativer.`);
  }

  if (question.correctIndex < 0 || question.correctIndex > 2) {
    throw new Error(`Sporsmal ${index + 1} mangler riktig svar.`);
  }

  return {
    id: `q-${index + 1}`,
    prompt,
    options: [options[0], options[1], options[2]],
    correctIndex: question.correctIndex,
  };
}

function normalizeQuestion(raw: unknown, index: number): PaskelabyrintQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const prompt = typeof value.prompt === "string" ? value.prompt.trim() : "";
  const rawOptions = Array.isArray(value.options) ? value.options : [];
  const options = rawOptions
    .map((option) => (typeof option === "string" ? option.trim() : ""))
    .filter(Boolean);
  const correctIndex =
    typeof value.correctIndex === "number" ? value.correctIndex : Number.NaN;

  if (!prompt || options.length < 3 || Number.isNaN(correctIndex)) {
    return null;
  }

  return {
    id:
      typeof value.id === "string" && value.id.trim()
        ? value.id
        : `q-${index + 1}`,
    prompt,
    options: [options[0], options[1], options[2]],
    correctIndex: Math.max(0, Math.min(2, correctIndex)),
  };
}

function normalizeLabyrinth(
  id: string,
  raw: Record<string, unknown>,
  isMock: boolean,
): Paskelabyrint | null {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";
  const date =
    typeof raw.date === "string" && isValidDateString(raw.date)
      ? raw.date
      : getOsloDateString();
  const pathLength =
    typeof raw.pathLength === "number" ? Math.max(3, Math.floor(raw.pathLength)) : 8;
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const questions = rawQuestions
    .map((question, index) => normalizeQuestion(question, index))
    .filter((question): question is PaskelabyrintQuestion => Boolean(question));

  if (!title || questions.length < 3) {
    return null;
  }

  const createdAtValue = raw.createdAt as { toDate?: () => Date } | undefined;
  const updatedAtValue = raw.updatedAt as { toDate?: () => Date } | undefined;

  return {
    id,
    title,
    slug:
      typeof raw.slug === "string" && raw.slug.trim() ? raw.slug : slugify(title),
    description,
    date,
    pathLength,
    questions,
    createdBy: typeof raw.createdBy === "string" ? raw.createdBy : undefined,
    createdAt: createdAtValue?.toDate?.(),
    updatedAt: updatedAtValue?.toDate?.(),
    isMock,
  };
}

function calculateScore(params: {
  completedSteps: number;
  totalSteps: number;
  timeRemaining: number;
  finished: boolean;
}) {
  const finishBonus = params.finished ? 100000 : 0;
  return (
    finishBonus +
    params.completedSteps * 1000 +
    Math.max(0, params.timeRemaining) +
    Math.max(0, params.totalSteps - params.completedSteps)
  );
}

function isBetterResult(
  nextResult: Pick<
    PaskelabyrintResult,
    "finished" | "completedSteps" | "timeRemaining" | "score" | "attempts"
  >,
  existingResult?: Partial<PaskelabyrintResult> | null,
) {
  if (!existingResult) return true;
  const existingFinished = Boolean(existingResult.finished);
  const existingCompleted = existingResult.completedSteps ?? 0;
  const existingTime = existingResult.timeRemaining ?? 0;
  const existingScore = existingResult.score ?? 0;
  const existingAttempts = existingResult.attempts ?? Number.MAX_SAFE_INTEGER;

  if (nextResult.finished !== existingFinished) {
    return nextResult.finished;
  }

  if (nextResult.completedSteps !== existingCompleted) {
    return nextResult.completedSteps > existingCompleted;
  }

  if (nextResult.timeRemaining !== existingTime) {
    return nextResult.timeRemaining > existingTime;
  }

  if (nextResult.score !== existingScore) {
    return nextResult.score > existingScore;
  }

  return nextResult.attempts < existingAttempts;
}

function normalizeResult(
  value: Record<string, unknown>,
): PaskelabyrintResult | null {
  const labyrinthDate =
    typeof value.labyrinthDate === "string" && isValidDateString(value.labyrinthDate)
      ? value.labyrinthDate
      : timestampToDateString(value.createdAt);

  if (!labyrinthDate) {
    return null;
  }

  return {
    userId: value.userId as string,
    labyrinthId: value.labyrinthId as string,
    labyrinthTitle: value.labyrinthTitle as string,
    labyrinthDate,
    completedSteps: (value.completedSteps as number) ?? 0,
    totalSteps: (value.totalSteps as number) ?? 0,
    timeRemaining: (value.timeRemaining as number) ?? 0,
    finished: Boolean(value.finished),
    score: (value.score as number) ?? 0,
    attempts: (value.attempts as number) ?? 0,
    createdAt: (value.createdAt as { toDate?: () => Date } | undefined)?.toDate?.(),
    updatedAt: (value.updatedAt as { toDate?: () => Date } | undefined)?.toDate?.(),
  };
}

function sortSingleResults(a: PaskelabyrintResult, b: PaskelabyrintResult) {
  if (a.finished !== b.finished) {
    return Number(b.finished) - Number(a.finished);
  }

  if (a.completedSteps !== b.completedSteps) {
    return b.completedSteps - a.completedSteps;
  }

  if (a.timeRemaining !== b.timeRemaining) {
    return b.timeRemaining - a.timeRemaining;
  }

  if (a.score !== b.score) {
    return b.score - a.score;
  }

  return a.attempts - b.attempts;
}

function sortAggregatedResults(
  a: PaskelabyrintLeaderboardEntry,
  b: PaskelabyrintLeaderboardEntry,
) {
  if (a.finishedCount !== b.finishedCount) {
    return b.finishedCount - a.finishedCount;
  }

  if (a.totalScore !== b.totalScore) {
    return b.totalScore - a.totalScore;
  }

  if (a.totalTimeRemaining !== b.totalTimeRemaining) {
    return b.totalTimeRemaining - a.totalTimeRemaining;
  }

  if (a.totalCompletedSteps !== b.totalCompletedSteps) {
    return b.totalCompletedSteps - a.totalCompletedSteps;
  }

  return a.totalAttempts - b.totalAttempts;
}

function aggregateResults(
  results: PaskelabyrintResult[],
): PaskelabyrintLeaderboardEntry[] {
  const perUser = new Map<string, PaskelabyrintLeaderboardEntry>();

  results.forEach((result) => {
    const current = perUser.get(result.userId) ?? {
      userId: result.userId,
      finishedCount: 0,
      totalRuns: 0,
      totalCompletedSteps: 0,
      totalSteps: 0,
      totalTimeRemaining: 0,
      totalScore: 0,
      totalAttempts: 0,
    };

    current.finishedCount += result.finished ? 1 : 0;
    current.totalRuns += 1;
    current.totalCompletedSteps += result.completedSteps;
    current.totalSteps += result.totalSteps;
    current.totalTimeRemaining += result.timeRemaining;
    current.totalScore += result.score;
    current.totalAttempts += result.attempts;

    perUser.set(result.userId, current);
  });

  return Array.from(perUser.values()).sort(sortAggregatedResults);
}

export const MOCK_PASKELABYRINTER: Paskelabyrint[] = [
  {
    id: "mock-mat-og-drikke",
    slug: "mat-og-drikke",
    title: "Mat og drikke",
    description:
        "En labyrint med spørsmål om råvarer, retter, drikke, matkultur og kjente smaker fra ulike deler av verden.",
    date: getOsloDateString(),
    pathLength: 8,
    isMock: true,
    questions: [
      {
        id: "m1",
        prompt: "Hvilken ost brukes oftest på pizza margherita sammen med tomat og basilikum?",
        options: ["Mozzarella", "Brie", "Jarlsberg"],
        correctIndex: 0,
      },
      {
        id: "m2",
        prompt: "Hva er hovedingrediensen i guacamole?",
        options: ["Avokado", "Erter", "Spinat"],
        correctIndex: 0,
      },
      {
        id: "m3",
        prompt: "Hvilket land forbindes sterkest med retten paella?",
        options: ["Italia", "Spania", "Portugal"],
        correctIndex: 1,
      },
      {
        id: "m4",
        prompt: "Hva slags drikk er kombucha?",
        options: ["En fermentert tedrikk", "En krydret kaffedrikk", "En type juice"],
        correctIndex: 0,
      },
      {
        id: "m5",
        prompt: "Hvilket krydder gir den karakteristiske gule fargen i mange curryretter?",
        options: ["Kardemomme", "Kanel", "Gurkemeie"],
        correctIndex: 2,
      },
      {
        id: "m6",
        prompt: "Hva er hummus hovedsakelig laget av?",
        options: ["Kikerter", "Linser", "Hvite bønner"],
        correctIndex: 0,
      },
      {
        id: "m7",
        prompt: "Hvilken drikk lages tradisjonelt av druer?",
        options: ["Sider", "Vin", "Mjød"],
        correctIndex: 1,
      },
      {
        id: "m8",
        prompt: "Hva kalles japanske nudler som ofte serveres i kraft?",
        options: ["Gnocchi", "Ramen", "Risotto"],
        correctIndex: 1,
      },
      {
        id: "m9",
        prompt: "Hvilken type kjøtt brukes vanligvis i en klassisk wienerschnitzel?",
        options: ["Kylling", "Lam", "Kalv"],
        correctIndex: 2,
      },
      {
        id: "m10",
        prompt: "Hva er tiramisu en type av?",
        options: ["Dessert", "Suppe", "Brød"],
        correctIndex: 0,
      },
      {
        id: "m11",
        prompt: "Hvilket land er kjent som opprinnelsesland for fetaost?",
        options: ["Hellas", "Tyrkia", "Frankrike"],
        correctIndex: 0,
      },
      {
        id: "m12",
        prompt: "Hva slags matvare er quinoa?",
        options: ["En ost", "Et frø", "En fisk"],
        correctIndex: 1,
      },
      {
        id: "m13",
        prompt: "Hvilken saus er vanlig i klassisk eggs benedict?",
        options: ["Hollandaise", "Pesto", "Aioli"],
        correctIndex: 0,
      },
      {
        id: "m14",
        prompt: "Hva er den viktigste råvaren i tofu?",
        options: ["Ris", "Soyabønner", "Havre"],
        correctIndex: 1,
      },
      {
        id: "m15",
        prompt: "Hvilken dessert er kjent for det karamelliserte sukkerlaget på toppen?",
        options: ["Panna cotta", "Crème brûlée", "Mousse"],
        correctIndex: 1,
      },
      {
        id: "m16",
        prompt: "Hva slags drikk er espresso?",
        options: ["Te", "Mineralvann", "Kaffe"],
        correctIndex: 2,
      },
      {
        id: "m17",
        prompt: "Hvilken frukt brukes tradisjonelt i en mojito?",
        options: ["Lime", "Appelsin", "Ananas"],
        correctIndex: 0,
      },
      {
        id: "m18",
        prompt: "Hva er sashimi?",
        options: ["Grillet ris", "Rå fisk i skiver", "En type nudelsuppe"],
        correctIndex: 1,
      },
      {
        id: "m19",
        prompt: "Hvilket mel brukes vanligvis til å lage polenta?",
        options: ["Maismel", "Hvetemel", "Rugmel"],
        correctIndex: 0,
      },
      {
        id: "m20",
        prompt: "Hvilken norsk ost er kjent som brunost?",
        options: ["Gouda", "Mysost", "Cheddar"],
        correctIndex: 1,
      },
    ],
  },
];


export async function listPaskelabyrinter(): Promise<Paskelabyrint[]> {
  const labyrinths = new Map<string, Paskelabyrint>();
  const today = getOsloDateString();

  MOCK_PASKELABYRINTER.forEach((labyrinth) => {
    labyrinths.set(labyrinth.id, labyrinth);
  });

  try {
    const snap = await getDocs(query(collection(db, LABYRINTHS_COLLECTION)));

    snap.forEach((docSnap) => {
      const normalized = normalizeLabyrinth(
        docSnap.id,
        docSnap.data() as Record<string, unknown>,
        false,
      );

      if (normalized) {
        labyrinths.set(normalized.id, normalized);
      }
    });
  } catch (error) {
    console.error("Klarte ikke laste paskelabyrinter:", error);
  }

  return Array.from(labyrinths.values()).sort((a, b) => {
    const aIsToday = a.date === today;
    const bIsToday = b.date === today;

    if (aIsToday !== bIsToday) {
      return aIsToday ? -1 : 1;
    }

    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }

    if (a.isMock !== b.isMock) {
      return a.isMock ? 1 : -1;
    }

    return a.title.localeCompare(b.title, "nb");
  });
}

export async function createPaskelabyrint(
  input: CreatePaskelabyrintInput,
): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du ma vaere logget inn for a opprette en labyrint.");
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const date = input.date.trim();
  const pathLength = Math.max(3, Math.floor(input.pathLength));
  const questions = input.questions.map((question, index) =>
    sanitizeQuestion(question, index),
  );

  if (!title) {
    throw new Error("Labyrinten ma ha en tittel.");
  }

  if (questions.length < 3) {
    throw new Error("Legg inn minst tre sporsmal.");
  }

  if (!isValidDateString(date)) {
    throw new Error("Labyrinten må ha en gyldig dato.");
  }

  const docRef = await addDoc(collection(db, LABYRINTHS_COLLECTION), {
    title,
    slug: slugify(title),
    description,
    date,
    pathLength,
    questions,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getPaskelabyrintResult(
  userId: string,
  labyrinthId: string,
): Promise<PaskelabyrintResult | null> {
  const ref = doc(db, RESULTS_COLLECTION, `${labyrinthId}_${userId}`);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    return null;
  }

  const value = snap.data();

  return {
    userId: value.userId as string,
    labyrinthId: value.labyrinthId as string,
    labyrinthTitle: value.labyrinthTitle as string,
    labyrinthDate:
      typeof value.labyrinthDate === "string" && isValidDateString(value.labyrinthDate)
        ? value.labyrinthDate
        : timestampToDateString(value.createdAt) ?? getOsloDateString(),
    completedSteps: (value.completedSteps as number) ?? 0,
    totalSteps: (value.totalSteps as number) ?? 0,
    timeRemaining: (value.timeRemaining as number) ?? 0,
    finished: Boolean(value.finished),
    score: (value.score as number) ?? 0,
    attempts: (value.attempts as number) ?? 0,
    createdAt: value.createdAt?.toDate?.(),
    updatedAt: value.updatedAt?.toDate?.(),
  };
}

export async function savePaskelabyrintResult(params: {
  labyrinthId: string;
  labyrinthTitle: string;
  labyrinthDate: string;
  completedSteps: number;
  totalSteps: number;
  timeRemaining: number;
  finished: boolean;
  attempts: number;
}): Promise<void> {
  const user = auth.currentUser;

  if (!user) {
    return;
  }

  const ref = doc(
    db,
    RESULTS_COLLECTION,
    `${params.labyrinthId}_${user.uid}`,
  );

  const score = calculateScore(params);
  const existingSnap = await getDoc(ref);
  const existing = existingSnap.exists()
    ? (existingSnap.data() as Partial<PaskelabyrintResult>)
    : null;

  if (
    !isBetterResult(
      {
        finished: params.finished,
        completedSteps: params.completedSteps,
        timeRemaining: params.timeRemaining,
        score,
        attempts: params.attempts,
      },
      existing,
    )
  ) {
    return;
  }

  await setDoc(
    ref,
    {
      userId: user.uid,
      labyrinthId: params.labyrinthId,
      labyrinthTitle: params.labyrinthTitle,
      labyrinthDate: params.labyrinthDate,
      completedSteps: params.completedSteps,
      totalSteps: params.totalSteps,
      timeRemaining: params.timeRemaining,
      finished: params.finished,
      score,
      attempts: params.attempts,
      createdAt: existing?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function getPaskelabyrintLeaderboard(
  labyrinthId: string,
  limit: number = 20,
): Promise<PaskelabyrintResult[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, RESULTS_COLLECTION),
        where("labyrinthId", "==", labyrinthId),
      ),
    );

    const results: PaskelabyrintResult[] = [];

    snap.forEach((docSnap) => {
      const normalized = normalizeResult(docSnap.data() as Record<string, unknown>);

      if (normalized) {
        results.push(normalized);
      }
    });

    results.sort(sortSingleResults);

    return results.slice(0, limit);
  } catch (error) {
    console.error("Klarte ikke laste scoreboard:", error);
    return [];
  }
}

export async function getPaskelabyrintDateLeaderboard(
  labyrinthDate: string,
  limit: number = 20,
): Promise<PaskelabyrintLeaderboardEntry[]> {
  try {
    // Read all results here so older documents without `labyrinthDate`
    // still participate via the createdAt fallback in normalizeResult.
    const snap = await getDocs(query(collection(db, RESULTS_COLLECTION)));

    const results: PaskelabyrintResult[] = [];

    snap.forEach((docSnap) => {
      const normalized = normalizeResult(docSnap.data() as Record<string, unknown>);

      if (normalized && normalized.labyrinthDate === labyrinthDate) {
        results.push(normalized);
      }
    });

    return aggregateResults(results).slice(0, limit);
  } catch (error) {
    console.error("Klarte ikke laste dagsleaderboard:", error);
    return [];
  }
}

export async function getPaskelabyrintAllTimeLeaderboard(
  limit: number = 20,
): Promise<PaskelabyrintLeaderboardEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, RESULTS_COLLECTION)));
    const results: PaskelabyrintResult[] = [];

    snap.forEach((docSnap) => {
      const normalized = normalizeResult(docSnap.data() as Record<string, unknown>);

      if (normalized) {
        results.push(normalized);
      }
    });

    return aggregateResults(results).slice(0, limit);
  } catch (error) {
    console.error("Klarte ikke laste totalleaderboard:", error);
    return [];
  }
}
