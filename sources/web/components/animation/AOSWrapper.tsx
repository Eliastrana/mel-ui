// src/components/AOSWrapper.tsx

"use client"; // This directive makes the component a Client Component

import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";

interface AOSWrapperProps {
  children: React.ReactNode;
}

const AOSWrapper: React.FC<AOSWrapperProps> = ({ children }) => {
  useEffect(() => {
    AOS.init({
      duration: 1000, // Animation duration in milliseconds
      once: true, // Whether animation should happen only once while scrolling down
      mirror: false, // Whether elements should animate out while scrolling past them
    });

    // Optional: Refresh AOS on updates (if dynamic content is involved)
    // AOS.refresh();
  }, []);

  return <>{children}</>;
};

export default AOSWrapper;
