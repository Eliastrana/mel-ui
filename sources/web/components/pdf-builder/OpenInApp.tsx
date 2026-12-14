"use client";

import { useSyncExternalStore } from "react";

const APP_LINK = "meloyapp://pdf-builder";
const APP_STORE = "https://apps.apple.com/no/app/id6756573425";

export type Device = "ios" | "android" | "desktop";

const noChanges = () => () => {};

function phone(): Device {
  const agent = navigator.userAgent;
  if (/iPhone|iPod/.test(agent)) return "ios";
  if (/Android/.test(agent) && /Mobile/.test(agent)) return "android";
  return "desktop";
}

/** Which kind of phone this is. Null until the browser has taken over from the server. */
export function useDevice(): Device | null {
  return useSyncExternalStore<Device | null>(noChanges, phone, () => null);
}

/** Phones get the poster builder in the app, which is made for small screens. */
export default function OpenInApp({ device }: { device: "ios" | "android" }) {
  return (
    <main className="mx-auto max-w-md px-4 py-32 text-center text-neutral-900 dark:text-neutral-100">
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 dark:border-neutral-800 dark:bg-neutral-950">
        <h1 className="text-3xl font-semibold">Plakatbygger</h1>
        <p className="mt-4 text-base leading-7">
          På mobil lager du plakater i Meløya-appen. Du finner Plakatbygger under
          Profil.
        </p>
        <a
          href={APP_LINK}
          className="mt-6 block rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white dark:bg-white dark:text-neutral-900"
        >
          Åpne i appen
        </a>
        {device === "ios" && (
          <a href={APP_STORE} className="mt-4 block text-sm underline">
            Har du ikke appen? Last den ned
          </a>
        )}
      </div>
    </main>
  );
}
