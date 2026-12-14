// components/ThemeInitializer.tsx
"use client";

import { useEffect } from "react";

const ThemeInitializer: React.FC = () => {
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else if (savedTheme === "light") {
        document.documentElement.classList.remove("dark");
      } else {
        // If no preference, use system preference
        const prefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)",
        ).matches;
        if (prefersDark) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
    } catch (e) {
      console.error("Error setting initial theme:", e);
    }
  }, []);

  return null; // This component does not render anything
};

export default ThemeInitializer;
