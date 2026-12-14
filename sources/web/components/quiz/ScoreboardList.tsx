"use client";

import { useEffect, useState } from "react";
import {
  subscribePublicUsersProfiles,
  type PublicUser,
} from "@/lib/publicUsers";

type ScoreboardListProps<T extends { userId: string }> = {
  title?: string;
  loading: boolean;
  emptyText: string;
  entries: T[];
  getMeta: (entry: T) => string;
};

export default function ScoreboardList<T extends { userId: string }>({
  title,
  loading,
  emptyText,
  entries,
  getMeta,
}: ScoreboardListProps<T>) {
  const [publicUsers, setPublicUsers] = useState<Map<string, PublicUser>>(new Map());

  useEffect(() => {
    const unsubUsers = subscribePublicUsersProfiles(setPublicUsers);
    return () => unsubUsers();
  }, []);

  return (
    <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-neutral-900">
      {title ? (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </h2>
        </div>
      ) : null}

      {loading && (
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
          Laster leaderboard...
        </p>
      )}

      {!loading && entries.length === 0 && (
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{emptyText}</p>
      )}

      {!loading && entries.length > 0 && (
        <ol className="mt-4 divide-y divide-gray-100 dark:divide-gray-800">
          {entries.map((entry, index) => {
            const userProfile = publicUsers.get(entry.userId);
            const name = userProfile?.displayName ?? "Ukjent";
            const photo = userProfile?.photoURL ?? null;
            const initials = name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .toUpperCase();

            return (
              <li key={`${entry.userId}-${index}`} className="flex items-center gap-3 py-3 text-sm">
                <div className="w-8 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {index + 1}.
                </div>

                <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full ring-1 ring-gray-300 dark:ring-gray-600">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt={name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-gray-200 text-xs font-semibold dark:bg-gray-700">
                      {initials}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col">
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {name}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {getMeta(entry)}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
