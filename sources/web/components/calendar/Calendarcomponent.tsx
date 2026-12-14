"use client";

import React, { useState, useEffect, useMemo } from "react";
import dayjs from "@/app/utils/dayjsConfig";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { fetchAktiviteter } from "@/app/utils/fetchAktiviteter"; // The file above
import {
  expandRecurrences,
  ExpandedAktivitet,
} from "@/app/utils/expandRecurrences";
import { Aktiviteter } from "@/types/aktiviteter";
import Image from "next/image";
import "dayjs/locale/nb";
import Link from "next/link";

// Extend dayjs
dayjs.locale("nb");
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Europe/Oslo");

const Calendar = () => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [currentDate, setCurrentDate] = useState(dayjs().tz());
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [expandedEvents, setExpandedEvents] = useState<ExpandedAktivitet[]>([]);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(
    dayjs().tz().startOf("day"),
  );
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [loading, setLoading] = useState<boolean>(true);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [error, setError] = useState<string | null>(null);
  // Bumped when the tab is shown again after a while, so edits made in Sanity appear without reloading the page.
  const [reloadKey, setReloadKey] = useState(0);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    const loadEvents = async () => {
      try {
        setLoading(true);
        setError(null);

        // Build a start/end range for the current month
        const startDate = currentDate.startOf("month").tz().toISOString();
        const endDate = currentDate.endOf("month").tz().toISOString();

        // 1) fetchAktiviteter returns a combined array
        //    - all recurring (no filter)
        //    - non-recurring in [startDate, endDate]
        const aktiviteter: Aktiviteter[] = await fetchAktiviteter(
          startDate,
          endDate,
        );

        // 2) Expand recurrences
        const events = expandRecurrences(aktiviteter, {
          from: currentDate.startOf("month").subtract(1, "day").toDate(),
          to: currentDate.endOf("month").add(1, "day").toDate(),
        });

        setExpandedEvents(events);
      } catch (err) {
        if (err instanceof Error) {
          console.error("Error fetching activities:", err.message);
          setError("Failed to load activities.");
        } else {
          console.error("Unexpected error:", err);
          setError("An unexpected error occurred.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [currentDate, reloadKey]);

  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 2 * 60 * 1000) {
        hiddenAt = 0;
        setReloadKey((k) => k + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Generate days for the calendar grid
  const startOfMonth = currentDate.startOf("month");
  const startDayOfWeek = (startOfMonth.day() + 6) % 7; // Adjust Sunday=0 to Monday=0
  const daysInMonth = currentDate.daysInMonth();

  const prevMonth = () => setCurrentDate(currentDate.subtract(1, "month"));
  const nextMonth = () => setCurrentDate(currentDate.add(1, "month"));

  // Array of "cells" in the monthly grid
  const days = [];
  for (let i = 0; i < startDayOfWeek; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  // Events grouped by Oslo calendar day, built once per load instead of on every render.
  const eventsByDay = useMemo(() => {
    const map = new Map<string, ExpandedAktivitet[]>();
    for (const event of expandedEvents) {
      const key = dayjs(event.occurrenceDate).tz("Europe/Oslo").format("YYYY-MM-DD");
      const list = map.get(key);
      if (list) list.push(event);
      else map.set(key, [event]);
    }
    map.forEach((list) => list.sort((a, b) => a.occurrenceDate.getTime() - b.occurrenceDate.getTime()));
    return map;
  }, [expandedEvents]);

  const getEventsForDay = (day: number) =>
    eventsByDay.get(currentDate.date(day).format("YYYY-MM-DD")) ?? [];

  const today = dayjs();

  const handleDayClick = (day: number | null) => {
    if (day) {
      const date = currentDate.date(day).startOf("day");
      setSelectedDate(date);
    } else {
      setSelectedDate(null);
    }
  };

  // All events for the selected day
  const selectedDayEvents = selectedDate
    ? getEventsForDay(selectedDate.date())
    : [];

  return (
    <div className="max-w-4xl md:mx-auto bg-white dark:bg-[#0f2f2d] border border-neutral-100 shadow-sm dark:border-neutral-800 rounded-2xl  p-4 mx-4 flex flex-col md:flex-row">
      {/* Left side: Calendar Grid */}
      <div className="w-full md:w-1/2 p-2">
        <div className="flex justify-between items-center mb-4">
          <button onClick={prevMonth} aria-label="Previous Month">
            <FaChevronLeft className="w-6 h-6 text-gray-500 dark:text-gray-400" />
          </button>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {currentDate.format("MMMM YYYY")}
          </h2>
          <button onClick={nextMonth} aria-label="Next Month">
            <FaChevronRight className="w-6 h-6 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Weekday headings */}
        <div className="grid grid-cols-7 gap-2 text-center text-gray-600 dark:text-gray-300 mb-2">
          {["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"].map((wd) => (
            <span key={wd} className="text-sm font-semibold">
              {wd}
            </span>
          ))}
        </div>

        {/* Month Days */}
        <div className="grid grid-cols-7 gap-2">
          {days.map((day, index) => {
            if (!day) {
              return <div key={index} className="h-10 w-10"></div>;
            }

            const dayEvents = getEventsForDay(day);
            const isToday =
              day === today.date() && currentDate.isSame(today, "month");
            const isSelected =
              selectedDate &&
              day === selectedDate.date() &&
              currentDate.isSame(selectedDate, "month");

            return (
              <div key={index} className="relative">
                <div
                  onClick={() => handleDayClick(day)}
                  className={`h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer
                    ${
                      isSelected
                        ? "bg-blue-600 text-white font-semibold dark:bg-blue-400 dark:text-neutral-950"
                        : isToday
                          ? "border-2 border-black text-black font-semibold dark:border-white dark:text-white"
                          : "text-gray-700 dark:text-gray-300"
                    }
                    hover:bg-blue-600 dark:hover:bg-blue-400 hover:text-white dark:hover:text-neutral-950
                  `}
                >
                  {day}
                </div>
                {/* Red dot if there are events */}
                {dayEvents.length > 0 && (
                  <div className="absolute bottom-1 left-1 right-1 flex justify-center">
                    <span className="h-2 w-2 bg-blue-600 dark:bg-blue-400 rounded-full"></span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right side: Events list for the selected day */}
      <div className="w-full md:w-1/2 pl-0 md:pl-4 mt-4 md:mt-0 border-t md:border-t-0 md:border-l border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-4 mt-2 sm:mt-0 text-gray-900 dark:text-gray-100">
          Aktiviteter: {selectedDayEvents.length}
        </h3>
        <div className="overflow-y-auto max-h-64">
          {loading ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Laster inn aktiviteter...
            </p>
          ) : error ? (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          ) : selectedDate ? (
            selectedDayEvents.length > 0 ? (
              <ul className="divide-y divide-[#dde5de] dark:divide-white/10">
                {selectedDayEvents.map((event) => {
                  const idForLink = String(event._id).replace(/^drafts\./, "");
                  const start = dayjs(event.occurrenceDate).tz("Europe/Oslo");
                  const end = event.endTime ? dayjs(event.endTime).tz("Europe/Oslo") : null;

                  return (
                    <li key={`${event._id}-${event.occurrenceDate}`}>
                      <Link
                        href={`/kalender/${encodeURIComponent(idForLink)}/${start.format("YYYY-MM-DD")}`}
                        className="flex items-stretch gap-3 py-3 transition hover:opacity-80"
                      >
                        {/* Time column and accent bar, as on the app's frontpage */}
                        <div className="w-14 shrink-0 leading-tight">
                          <p className="text-xs font-bold text-[#0e6b63] dark:text-[#7cc4b6]">
                            {start.format("D. MMM").replace(/^(\d+\. )(.)/, (_, d, c) => d + c.toUpperCase())}
                          </p>
                          <p className="text-base font-extrabold text-neutral-900 dark:text-white">{start.format("HH:mm")}</p>
                          {end && <p className="text-xs text-[#5e726e] dark:text-neutral-400">{end.format("HH:mm")}</p>}
                        </div>
                        <span className="w-[3px] shrink-0 rounded-full bg-[#0e6b63] dark:bg-[#4a9c8e]" aria-hidden />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-base font-bold leading-snug text-neutral-900 dark:text-white">{event.title}</h4>
                          {event.location && (
                            <p className="mt-0.5 truncate text-sm text-[#5e726e] dark:text-neutral-400">{event.location}</p>
                          )}
                          {event.description && (
                            <p className="mt-1 line-clamp-2 text-sm text-neutral-700 dark:text-neutral-300">{event.description}</p>
                          )}
                        </div>
                        {event.imageUrl && (
                          <Image
                            src={event.imageUrl}
                            alt=""
                            width={120}
                            height={120}
                            className="h-16 w-16 shrink-0 rounded-xl object-cover"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Ingen aktiviteter denne dagen.
              </p>
            )
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Klikk på en dag for å se aktiviteter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Calendar;
