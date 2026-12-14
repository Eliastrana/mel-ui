// lib/commentReports.ts
import { db } from "@/lib/firebaseClient";
import { addDoc, collection, Timestamp } from "firebase/firestore";

export type ReportCategory =
    | "spam"
    | "harassment"
    | "hate"
    | "nudity"
    | "violence"
    | "misinformation"
    | "other";

export async function reportComment(input: {
    occurrenceId: string;
    commentId: string;
    commentText?: string | null;

    reportedUserId: string;
    reportedDisplayName?: string | null;

    reporterUserId: string;
    reporterDisplayName?: string | null;

    category: ReportCategory;
    message: string;
}) {
    return addDoc(collection(db, "commentReports"), {
        occurrenceId: input.occurrenceId,
        commentId: input.commentId,
        reportedUserId: input.reportedUserId,
        reportedDisplayName: input.reportedDisplayName ?? null,
        reporterUserId: input.reporterUserId,
        reporterDisplayName: input.reporterDisplayName ?? null,
        category: input.category,
        message: input.message,
        commentText: input.commentText ?? null,
        createdAt: Timestamp.now(),
        status: "open",
    });
}
