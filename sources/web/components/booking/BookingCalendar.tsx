"use client";

import React, { useState, useEffect } from "react";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import isBetween from "dayjs/plugin/isBetween";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "dayjs/locale/nb";
import { fetchDateSpans } from "@/app/utils/fetchDateSpans";

dayjs.extend(isBetween);
dayjs.locale("nb");
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault("Europe/Oslo");

export interface DateSpan {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  imageUrl?: string;
}

interface BookingCalendarProps {
  initialDateSpans: DateSpan[];
}

const BookingCalendar: React.FC<BookingCalendarProps> = ({
  initialDateSpans,
}) => {
  const [currentDate, setCurrentDate] = useState(dayjs().tz());
  const [dateSpans, setDateSpans] = useState<DateSpan[]>(initialDateSpans);
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(
    dayjs().tz().startOf("day"),
  );

  useEffect(() => {
    const loadDateSpans = async () => {
      try {
        const start = currentDate.startOf("month").toISOString();
        const end = currentDate.endOf("month").toISOString();
        const spans = await fetchDateSpans(start, end);
        setDateSpans(spans);
      } catch (err: unknown) {
        if (err instanceof Error) {
          console.error("Error fetching date spans:", err.message);
        }
      }
    };

    loadDateSpans();
  }, [currentDate]);

  const startOfMonth = currentDate.startOf("month");
  const startDayOfWeek = (startOfMonth.day() + 6) % 7; // Monday-based start
  const daysInMonth = currentDate.daysInMonth();

  const prevMonth = () => setCurrentDate(currentDate.subtract(1, "month"));
  const nextMonth = () => setCurrentDate(currentDate.add(1, "month"));

  const getSpanBounds = (span: DateSpan) => ({
    start: dayjs(span.startDate).tz("Europe/Oslo").startOf("day"),
    end: dayjs(span.endDate).tz("Europe/Oslo").startOf("day"),
  });

  const isDateWithinSpan = (date: dayjs.Dayjs, span: DateSpan) => {
    const { start, end } = getSpanBounds(span);
    return date.isBetween(start, end, "day", "[]");
  };

  const days: (number | null)[] = [
    ...Array(startDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const getSpansForDate = (date: dayjs.Dayjs) =>
    dateSpans.filter((span) => isDateWithinSpan(date, span));

  const handleDayClick = (day: number | null) => {
    if (day) {
      const date = currentDate.date(day).startOf("day");
      setSelectedDate(date);
    } else {
      setSelectedDate(null);
    }
  };

  return (
    <div className="max-w-2xl md:mx-auto bg-white dark:bg-[#0f2f2d] rounded-lg shadow-lg p-4 mx-4 flex flex-col md:flex-row mt-40 md:mt-40 ">
      <div className="w-full p-2">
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

        <div className="grid grid-cols-7 text-center text-gray-600 dark:text-gray-300 mb-2">
          {["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"].map((wd) => (
            <span key={wd} className="text-sm font-semibold">
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 space-y-4">
          {days.map((day, index) => {
            if (!day) {
              return <div key={index} className=""></div>;
            }
            const cellDate = currentDate.date(day).startOf("day");
            const spans = getSpansForDate(cellDate);
            const isBooked = spans.length > 0;

            let bookingStyle = "";
            if (isBooked) {
              const hasBookingPreviousDay = spans.some((span) =>
                isDateWithinSpan(cellDate.subtract(1, "day"), span),
              );
              const hasBookingNextDay = spans.some((span) =>
                isDateWithinSpan(cellDate.add(1, "day"), span),
              );

              if (!hasBookingPreviousDay && !hasBookingNextDay) {
                bookingStyle = "rounded-full";
              } else if (!hasBookingPreviousDay) {
                bookingStyle = "rounded-l-full";
              } else if (!hasBookingNextDay) {
                bookingStyle = "rounded-r-full";
              }
            }

            const isSelected =
              selectedDate &&
              day === selectedDate.date() &&
              currentDate.isSame(selectedDate, "month");
            const isToday =
              day === dayjs().date() && currentDate.isSame(dayjs(), "month");

            const baseCellClasses =
              " flex items-center justify-center cursor-pointer";

            const bookedClasses = isBooked
              ? `h-10 bg-[#fad3d0] dark:text-black  ${bookingStyle} hover:cursor-not-allowed`
              : " h-10";

            let stateClasses = "";
            if (!isBooked) {
              if (isSelected) {
                stateClasses =
                  "bg-black rounded-full text-white  font-semibold dark:bg-white dark:text-black";
              } else if (isToday) {
                stateClasses =
                  "border-2 border-black text-black font-semibold dark:border-white dark:text-white";
              } else {
                stateClasses = "text-gray-700 dark:text-gray-300";
              }
            }

            const hoverClasses =
              "hover:bg-black hover:rounded-full dark:hover:bg-white hover:text-white dark:hover:text-black";

            const cellClasses = [
              baseCellClasses,
              bookedClasses,
              stateClasses,
              hoverClasses,
            ].join(" ");

            return (
              <div key={index} className="relative">
                <div
                  onClick={() => handleDayClick(day)}
                  className={cellClasses}
                >
                  {day}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BookingCalendar;
