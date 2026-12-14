"use client"; // Ensure this is the first line

import Link from "next/link";
import React, { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import DarkModeToggle from "@/components/layout/navbar/DarkModeToggle";
import SearchModal from "@/components/util/SearchModal";
import TemperatureDisplay from "@/components/layout/navbar/TemperatureDisplay";
import UserMenu from "@/components/layout/navbar/UserMenu";
import Image from "next/image"; // For Next.js 13 App Router

const Navbar = () => {
  const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties>({});
  const navRef = useRef<HTMLUListElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false); // Controls layout visibility
  const [prevScrollPos, setPrevScrollPos] = useState(0); // Tracks previous scroll position

  const [searchOpen, setSearchOpen] = useState(false);

  const pathname = usePathname(); // Current route path

  // Slide the navbar down after 3 seconds, or when the hero intro overlay is gone if it is still playing then.
  useEffect(() => {
    const show = () => setNavbarVisible(true);
    const timer = setTimeout(() => {
      if (document.documentElement.dataset.intro !== "playing") show();
    }, 3000);
    window.addEventListener("meloya:intro-done", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("meloya:intro-done", show);
    };
  }, []);

  // Handle scroll events to show/hide layout
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollPos = window.pageYOffset;
      const isScrollingUp = currentScrollPos < prevScrollPos;

      if (currentScrollPos > 100) {
        // Adjust threshold as needed
        setNavbarVisible(isScrollingUp);
      } else {
        setNavbarVisible(true);
      }

      setPrevScrollPos(currentScrollPos);
    };

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, [prevScrollPos]);

  const handleMouseEnter = (e: React.MouseEvent<HTMLLIElement>) => {
    const target = e.currentTarget; // The <li> element
    if (target && navRef.current) {
      const rect = target.getBoundingClientRect();
      const parentRect = navRef.current.getBoundingClientRect();
      const left = rect.left - parentRect.left;
      const width = rect.width;
      setIndicatorStyle({
        left: left,
        width: width,
        opacity: 1,
      });
    }
  };

  const handleMouseLeave = () => {
    setIndicatorStyle((prevStyle) => ({
      ...prevStyle,
      opacity: 0,
    }));
  };

  const menuItems = [
    { label: "Hjem", href: "/" },
    { label: "Nyheter", href: "/nyheter" },
    { label: "Turisme", href: "/lokasjoner" },
    { label: "Lokalinfo", href: "/lokalinfo" },
    { label: "Marked", href: "/marked" },
  ];

  return (
    <>
      {/* Mobile Navbar */}
      <div className="site-navbar lg:hidden fixed top-0 w-full flex items-center justify-between px-4 py-4 z-20 ">
        <Link href="/">
          <Image
            src="/logo/oya.png"
            alt="Logo"
            width={100}
            height={40}
            className="dark:invert"
          />
        </Link>

        <div className="flex items-center space-x-3">
          <UserMenu />

          <button
            className="text-sm text-black dark:text-gray-300 focus:outline-none"
            onClick={() => setSearchOpen(true)}
            aria-label="Open search modal"
          >
            <div className="flex items-center justify-center">
              <span className="material-symbols-outlined text-xl dark:text-white">
                search
              </span>
            </div>
          </button>

          <button
            className="text-black dark:text-gray-200 focus:outline-none"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open mobile menu"
          >
            {/* Hamburger Icon */}
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Desktop Navbar */}

      <nav
        className={`site-navbar hidden lg:flex fixed w-full items-center justify-between px-4 z-20 transition-transform duration-300 mt-4 ${
          navbarVisible ? "translate-y-0" : "-translate-y-[calc(100%+1rem)]"
        }`}
      >
        <div className="flex-1" />

        <div className="nav-glass relative text-lg px-2">
          <ul className="flex gap-8 relative" ref={navRef}>
            {/* Sliding indicator */}
            <div
              className="absolute top-0 left-0 h-full bg-white/50 dark:bg-[#153a37] rounded-full transition-all duration-300 ease-in-out"
              style={{
                ...indicatorStyle,
                pointerEvents: "none",
              }}
            ></div>
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li
                  key={item.label}
                  className="relative z-10 group"
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                >
                  <Link href={item.href}>
                    <span
                      className={`relative px-3 py-2 cursor-pointer transition-colors duration-300 ${
                        isActive
                          ? "font-semibold text-black dark:text-white"
                          : "text-gray-700 dark:text-gray-200"
                      } `}
                    >
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex-1 flex justify-end">
          <div className="flex items-center gap-2">
            <UserMenu />
            <TemperatureDisplay />
            <button
                className="text-sm text-gray-700 dark:text-gray-300 focus:outline-none"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search modal"
            >
              <div className="nav-glass w-11">
        <span className="material-symbols-outlined dark:text-white text-neutral-950">
          search
        </span>
              </div>
            </button>
            <DarkModeToggle />
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-white dark:bg-[#0f2f2d] z-30 flex flex-col items-center justify-center">
          <button
            className="absolute top-4 right-4 text-black dark:text-gray-200 focus:outline-none"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close mobile menu"
          >
            {/* Close Icon */}
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>


          <Link href="/" className="absolute top-4 left-4">
            <Image
              src="/logo/oya.png"
              alt="Logo"
              width={100}
              height={40}
              className="dark:invert"
            />
          </Link>

          <ul className="space-y-8 text-2xl text-center">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.label}>
                  <Link href={item.href}>
                    <span
                      className={`cursor-pointer ${
                        isActive
                          ? "dark:text-white underline font-semibold"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}

            <div className="lg:hidden inset-0 flex justify-center items-baseline mt-4">
              <div className="flex flex-row gap-4 items-center">
                <DarkModeToggle />

                <Link href="/ferga">
                  <span
                    onClick={() => setMobileMenuOpen(false)}
                    className=" cursor-pointer"
                  >
                    <Image
                      src="/boaticon.png"
                      alt="Boat Icon"
                      width={40}
                      height={40}
                    />
                  </span>
                </Link>
              </div>
            </div>
          </ul>

          <div className="absolute bottom-4 flex gap-2">
            <SearchModal
              open={searchOpen}
              onClose={() => setSearchOpen(false)}
            />
            <TemperatureDisplay />
          </div>
        </div>
      )}

      {/* Search Modal (Rendered Once) */}
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
