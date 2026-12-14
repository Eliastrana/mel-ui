// components/profile/Achievements.tsx
"use client";

type AchievementsProps = {
  commentCount: number;
  reactionCount: number;
};

// terskler – endre hvis du vil
const COMMENT_THRESHOLD = 10;
const REACTION_THRESHOLD = 10;

export default function Achievements({
  commentCount,
  reactionCount,
}: AchievementsProps) {
  const commentProgress = Math.min(1, commentCount / COMMENT_THRESHOLD);
  const reactionProgress = Math.min(1, reactionCount / REACTION_THRESHOLD);

  const hasCommentBadge = commentProgress >= 1;
  const hasReactionBadge = reactionProgress >= 1;

  return (
    <section className="mb-8 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <h2 className="mb-3 text-lg font-semibold">Dine badges</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Badge 1 – kommentarer */}
        <div className="flex flex-col gap-2 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900/40">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900/90 text-xl text-white dark:bg-neutral-100 dark:text-neutral-900">
              {hasCommentBadge ? "✨" : "📝"}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium">
                {hasCommentBadge ? "Pratmaker" : "På vei mot Pratmaker"}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {commentCount}/{COMMENT_THRESHOLD} kommentarer
              </p>
              {hasCommentBadge && (
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  Låst opp: egen spesial-reaksjon 🎉
                </p>
              )}
            </div>
          </div>

          {/* Progressbar */}
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-neutral-900 transition-all dark:bg-neutral-100"
              style={{ width: `${commentProgress * 100}%` }}
            />
          </div>
        </div>

        {/* Badge 2 – reaksjoner */}
        <div className="flex flex-col gap-2 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900/40">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900/90 text-xl text-white dark:bg-neutral-100 dark:text-neutral-900">
              {hasReactionBadge ? "🔥" : "😎"}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium">
                {hasReactionBadge
                  ? "Reaksjonsmester"
                  : "På vei mot Reaksjonsmester"}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {reactionCount}/{REACTION_THRESHOLD} reaksjoner
              </p>
              {hasReactionBadge && (
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  Låst opp: ekstra spesial-reaksjon 🎨
                </p>
              )}
            </div>
          </div>

          {/* Progressbar */}
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-neutral-900 transition-all dark:bg-neutral-100"
              style={{ width: `${reactionProgress * 100}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
