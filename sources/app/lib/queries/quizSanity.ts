// lib/quizSanity.ts

import sanityClient from "@/lib/sanity";

export type QuizQuestion = {
    id: string;
    question: string;
    answers: string[];
    correctIndex: number;
    explanation?: string | null;
};

type QuestionSanity = {
    question: string;
    answers: string[];
    correctIndex: number;
    explanation?: string | null;
};

type DailyQuizSanity = {
    _id: string;
    date: string; // YYYY-MM-DD
    title?: string;
    questions: QuestionSanity[];
};

export type DailyQuiz = {
    title: string | null;
    questions: QuizQuestion[];
};

export async function fetchQuizForDate(dateStr: string): Promise<DailyQuiz | null> {
    const query = `*[_type == "dailyQuiz" && date == $date][0]{
    _id,
    date,
    title,
    questions[]{
      question,
      answers,
      correctIndex,
      explanation
    }
  }`;

    const doc = await sanityClient.fetch<DailyQuizSanity | null>(query, { date: dateStr });

    if (!doc || !doc.questions || doc.questions.length === 0) return null;

    return {
        title: doc.title ?? null,
        questions: doc.questions.map((q, index) => ({
            id: `${doc._id}-${index}`,
            question: q.question,
            answers: q.answers,
            correctIndex: q.correctIndex,
            explanation: q.explanation ?? null,
        })),
    };
}
