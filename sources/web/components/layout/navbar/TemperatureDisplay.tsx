"use client";

import { useEffect, useState } from "react";

type TideState = {
  label: string;
  isRising: boolean;
};

function TemperatureIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 14.76V5a2 2 0 0 0-4 0v9.76a4 4 0 1 0 4 0Z" />
      <path d="M12 10v8" />
    </svg>
  );
}

function TideIcon({ isRising }: { isRising: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 16c1.2 0 1.8-.8 2.5-1.5S7 13 8.2 13s1.8.8 2.5 1.5 1.3 1.5 2.5 1.5 1.8-.8 2.5-1.5 1.3-1.5 2.5-1.5 1.8.8 2.5 1.5" />
      <path d="M3 20c1.2 0 1.8-.8 2.5-1.5S7 17 8.2 17s1.8.8 2.5 1.5 1.3 1.5 2.5 1.5 1.8-.8 2.5-1.5 1.3-1.5 2.5-1.5 1.8.8 2.5 1.5" />
      {isRising ? (
        <path d="M12 10V4m0 0-2.5 2.5M12 4l2.5 2.5" />
      ) : (
        <path d="M12 4v6m0 0-2.5-2.5M12 10l2.5-2.5" />
      )}
    </svg>
  );
}

export default function TemperatureDisplay() {
  const [temperature, setTemperature] = useState<string>("Laster...");
  const [tide, setTide] = useState<TideState | null>(null);

  useEffect(() => {
    const latitude = 66.82330379293023;
    const longitude = 13.407559450744314;

    const fetchData = async () => {
      try {
        const weatherUrl =
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
          `&hourly=temperature_2m&forecast_days=1`;
        const marineUrl =
          `https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}` +
          `&hourly=sea_level_height_msl&forecast_days=1`;

        const [weatherRes, marineRes] = await Promise.all([
          fetch(weatherUrl),
          fetch(marineUrl),
        ]);

        if (!weatherRes.ok || !marineRes.ok) {
          throw new Error("Failed to fetch weather data");
        }

        const [weatherData, marineData] = await Promise.all([
          weatherRes.json(),
          marineRes.json(),
        ]);

        const firstTemp = weatherData.hourly?.temperature_2m?.[0];
        const currentSeaLevel = marineData.hourly?.sea_level_height_msl?.[0];
        const nextSeaLevel = marineData.hourly?.sea_level_height_msl?.[1];

        if (typeof firstTemp === "number") {
          setTemperature(`${Math.round(firstTemp)}°C`);
        } else {
          setTemperature("Ingen temp");
        }

        if (
          typeof currentSeaLevel === "number" &&
          typeof nextSeaLevel === "number"
        ) {
          setTide({
            label: nextSeaLevel >= currentSeaLevel ? "Flo" : "Fjære",
            isRising: nextSeaLevel >= currentSeaLevel,
          });
        } else {
          setTide(null);
        }
      } catch (error) {
        console.error(error);
        setTemperature("Feil");
        setTide(null);
      }
    };

    fetchData();

    const intervalId = setInterval(fetchData, 10 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="flex items-center gap-2 text-sm text-neutral-900 dark:text-white">
      <div className="nav-glass gap-2 px-4">
        <TemperatureIcon />
        <span>{temperature}</span>
      </div>

      {tide && (
        <div className="nav-glass gap-2 px-4">
          <TideIcon isRising={tide.isRising} />
          <span>{tide.label}</span>
        </div>
      )}
    </div>
  );
}
