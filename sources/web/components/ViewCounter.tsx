"use client";

import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import {db} from "@/lib/firebaseClient";

type Props = {
    displayCounterId: string;        // which count to show
    incrementCounters?: string[];    // which counters to increment on mount
    className?: string;
};

export default function ViewCounter({
                                        displayCounterId,
                                        incrementCounters = [],
                                        className = "",
                                    }: Props) {
    const [count, setCount] = useState<number>(0);
    const hasSent = useRef(false);

    // Live read
    useEffect(() => {
        const ref = doc(db, "viewCounters", displayCounterId);

        const unsub = onSnapshot(ref, (snap) => {
            const data = snap.data();
            setCount(typeof data?.count === "number" ? data.count : 0);
        });

        return () => unsub();
    }, [displayCounterId]);

    // Increment once
    useEffect(() => {
        if (!incrementCounters.length) return;
        if (hasSent.current) return; // guards React dev double-renders
        hasSent.current = true;

        // Optional: prevent counting refresh/back-forward multiple times in same session
        const key = `counted:${displayCounterId}`;
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");

        void fetch("/api/views", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ counters: incrementCounters }),
        });
    }, [displayCounterId, incrementCounters]);

    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
      <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
    </span>

            <span className="font-mono text-neutral-800 dark:text-neutral-200">
      Antall visninger:{" "}
                <span className="tabular-nums font-semibold">
        {count.toLocaleString("nb-NO")}
      </span>
    </span>
  </span>
    );}