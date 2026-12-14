"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STILLEFJERDING_START = new Date("2026-07-17T13:00:00+02:00");

type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
};

function getCountdownParts(): CountdownParts {
  const diff = STILLEFJERDING_START.getTime() - Date.now();

  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isLive: false,
  };
}

export default function StillefjerdingFrontpageModal() {
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
      getCountdownParts(),
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCountdown(getCountdownParts());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  return (
      <section
          aria-labelledby="stillefjerding-frontpage"
          className="stillefjerding-font mx-auto mt-8 max-w-6xl px-4"
          data-aos="fade-up"
      >
        <style>{`
          .fish-morph-btn {
            position: relative;
            border-radius: 1rem;
            -webkit-clip-path: polygon(0% 0%, 24% 0%, 34% 0%, 50% 0%, 60% 0%, 80% 0%, 100% 0%, 100% 100%, 60% 100%, 50% 100%, 40% 100%, 24% 100%, 0% 100%, 0% 50%);
            clip-path: polygon(0% 0%, 24% 0%, 34% 0%, 50% 0%, 60% 0%, 80% 0%, 100% 0%, 100% 100%, 60% 100%, 50% 100%, 40% 100%, 24% 100%, 0% 100%, 0% 50%);
            /* hover-out: wait for the face to fade before un-fishing */
            transition: clip-path 380ms cubic-bezier(0.22, 1, 0.36, 1) 140ms,
                        -webkit-clip-path 380ms cubic-bezier(0.22, 1, 0.36, 1) 140ms,
                        border-radius 380ms ease 140ms,
                        background-color 200ms ease,
                        transform 380ms cubic-bezier(0.22, 1, 0.36, 1) 140ms;
          }
          .fish-morph-btn:hover,
          .fish-morph-btn:focus-visible {
            border-radius: 0;
            /* hover-in: morph immediately */
            transition: clip-path 380ms cubic-bezier(0.22, 1, 0.36, 1),
                        -webkit-clip-path 380ms cubic-bezier(0.22, 1, 0.36, 1),
                        border-radius 380ms ease,
                        background-color 200ms ease,
                        transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
            /* tail tip, body, dorsal fin tip, body, nose, chin, anal fin tip, body, tail tip, tail notch */
            -webkit-clip-path: polygon(0% 18%, 24% 26%, 34% 24%, 50% 4%, 60% 24%, 80% 32%, 100% 50%, 80% 68%, 60% 76%, 50% 96%, 40% 76%, 24% 74%, 0% 82%, 22% 50%);
            clip-path: polygon(0% 18%, 24% 26%, 34% 24%, 50% 4%, 60% 24%, 80% 32%, 100% 50%, 80% 68%, 60% 76%, 50% 96%, 40% 76%, 24% 74%, 0% 82%, 22% 50%);
          }
          .fish-morph-btn .fish-eye {
            position: absolute;
            top: 40%;
            right: 17%;
            height: 5px;
            width: 5px;
            border-radius: 9999px;
            background: #ffffff;
            opacity: 0;
            /* hover-out: vanish fast, no delay */
            transition: opacity 100ms ease;
            pointer-events: none;
          }
          .fish-morph-btn .fish-mouth {
            position: absolute;
            top: 48%;
            right: 7%;
            height: 12px;
            width: 22px;
            border-bottom: 3px solid #ffffff;
            border-radius: 0 0 50% 50%;
            opacity: 0;
            /* hover-out: vanish fast, no delay */
            transition: opacity 100ms ease;
            pointer-events: none;
          }
          .fish-morph-btn:hover .fish-eye,
          .fish-morph-btn:focus-visible .fish-eye,
          .fish-morph-btn:hover .fish-mouth,
          .fish-morph-btn:focus-visible .fish-mouth {
            opacity: 1;
            /* hover-in: appear after the morph has mostly settled */
            transition: opacity 180ms ease 160ms;
          }
          @media (prefers-reduced-motion: no-preference) {
            .fish-morph-btn:hover {
              animation: fish-bob 1.2s ease-in-out infinite;
            }
          }
          @keyframes fish-bob {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-2px) rotate(-1.5deg); }
          }
        `}</style>

        <div className="relative overflow-hidden !text-white">
          <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: 'url("/background.jpg")' }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,10,0.22)_0%,rgba(10,10,10,0.36)_35%,rgba(10,10,10,0.62)_100%)]" />

          <div className="relative z-10 fish-track whitespace-nowrap py-5 text-3xl md:text-5xl">
            <span className="mx-6 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
            <span className="mx-6 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
            <span className="mx-6 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
            <span className="mx-6 inline-block">𓆛𓆝 𓆜 𓆞 𓆟</span>
          </div>

          <div className="relative z-10 mx-auto max-w-4xl px-6 py-8 md:px-10 md:py-12">
            <h2
                id="stillefjerding-frontpage"
                className="mt-4 text-4xl font-semibold tracking-[0.06em] text-white md:text-6xl"
            >
              Stille Fjerding festival
            </h2>
            <p
                className="mt-3 text-xl font-medium md:text-3xl"
                style={{ color: "#ffffff" }}
            >
              17.–19. juli
            </p>
            {countdown.isLive ? (
                <p
                    className="mt-5 inline-flex items-center rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm md:text-base"
                    style={{ color: "#ffffff" }}
                >
                  Festivalen er i gang
                </p>
            ) : (
                <div className="mt-5 flex flex-nowrap gap-2 overflow-x-auto sm:overflow-visible">
                  {[
                    { label: "Dager", value: countdown.days },
                    { label: "Timer", value: countdown.hours },
                    { label: "Min", value: countdown.minutes },
                    { label: "Sek", value: countdown.seconds },
                  ].map((item) => (
                      <div
                          key={item.label}
                          className="min-w-[2.75rem] rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-center"
                      >
                        <div
                            className="text-lg font-medium leading-none tabular-nums md:text-xl"
                            style={{ color: "#ffffff" }}
                        >
                          {String(item.value).padStart(2, "0")}
                        </div>
                        <div
                            className="mt-1 text-[0.6rem] uppercase tracking-wide md:text-[0.65rem]"
                            style={{ color: "rgba(255, 255, 255, 0.65)" }}
                        >
                          {item.label}
                        </div>
                      </div>
                  ))}
                </div>
            )}
            <p
                className="mt-6 max-w-2xl text-base leading-8 md:text-lg md:leading-9"
                style={{ color: "rgba(255, 255, 255, 0.92)" }}
            >
              Festivalprogrammet er ute. Se artister, kart, campinfo, servering
              og transport samlet på ett sted.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                  href="/stillefjerding"
                  className="inline-flex items-center justify-center rounded-2xl bg-white px-5 py-3 text-sm font-medium text-neutral-900 transition-colors hover:bg-white/90"
              >
                Se festivalen
              </Link>
              <Link
                  href="https://event.getynet.com/viewEventNew.php?event=kJQXHsgPXMDMy3VbK79NZcQpyriB4pzvPVrjkS4Pfnry66tlaQ3uXaldt%2FWMyUv1LpYDlrYYZw20msyADsnY2g%3D%3D&languageID=no&show_form=1"
                  aria-label="Kjøp billett"
                  className="fish-morph-btn group inline-flex items-center justify-center border border-white/40 bg-white/10 px-8 py-3 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/25"
              >
                <span className="transition-opacity duration-150 group-hover:opacity-0">
                  Kjøp billett
                </span>
                <span aria-hidden="true" className="fish-eye" />
                <span aria-hidden="true" className="fish-mouth" />
              </Link>
            </div>
          </div>
        </div>
      </section>
  );
}