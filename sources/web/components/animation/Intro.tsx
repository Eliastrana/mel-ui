"use client";

import React, { useEffect, useLayoutEffect, useState } from "react";
import sanityClient from "@/SanityClient";

interface ImageData {
  _id: string;
  imageUrl: string;
  photographer: string;
  description: string;
}

export default function Home() {
  const [images, setImages] = useState<ImageData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const [fetched, setFetched] = useState(false);

  // NEW: controls whether the entry overlay animates (only once)
  const [shouldEntryAnimate, setShouldEntryAnimate] = useState(false);

  // One-time entry animation flag
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasAnimated = sessionStorage.getItem("meloya_home_entry_animated"); // or localStorage
    if (!hasAnimated) {
      setShouldEntryAnimate(true);
      sessionStorage.setItem("meloya_home_entry_animated", "1"); // or localStorage
    }
  }, []);

  // While the intro overlay is up, the navbar stays hidden (see .site-navbar in globals.css).
  useLayoutEffect(() => {
    if (sessionStorage.getItem("meloya_home_entry_animated")) return;
    document.documentElement.dataset.intro = "playing";
    return () => {
      delete document.documentElement.dataset.intro;
      window.dispatchEvent(new Event("meloya:intro-done")); // never leave the navbar waiting
    };
  }, []);

  // Fetch images from Sanity
  useEffect(() => {
    const fetchImages = async () => {
      const query = `*[_type == "frontpageImage"] {
        _id,
        "imageUrl": image.asset->url,
        photographer,
        description
      }`;

      try {
        const data: ImageData[] = await sanityClient.fetch(query);
        setImages(data);
      } catch (error) {
        console.error("Error fetching images:", error);
      } finally {
        setFetched(true);
      }
    };

    fetchImages();
  }, []);

  // Cycle through images every 8 seconds with fade animation
  useEffect(() => {
    if (images.length === 0) return;

    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
        setIsFading(false);
      }, 1000); // match your fade duration
    }, 8000);

    return () => clearInterval(interval);
  }, [images]);

  const currentImageUrl =
    images.length > 0 ? images[currentIndex].imageUrl : "/images/forsidebilde.jpg";

  // The title is filled with the photo, so the intro only starts fading once that photo has loaded (or 4s passed).
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const done = () => live && setLoadedUrl(currentImageUrl);
    const img = new window.Image();
    img.onload = done;
    img.onerror = done;
    img.src = currentImageUrl;
    const t = setTimeout(done, 4000);
    return () => { live = false; clearTimeout(t); };
  }, [currentImageUrl]);
  const imageReady = fetched && loadedUrl === currentImageUrl;

  return (
    <div className="relative h-screen overflow-hidden">
      {/* Background Image */}
      <div
        className={`absolute inset-0 -z-10 no-drag transition-opacity duration-1000 ${
          isFading || !imageReady ? "opacity-0" : "opacity-100"
        }`}
        style={{
          backgroundImage: `url(${currentImageUrl})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
          animation: "slowZoom 20s infinite alternate",
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      {shouldEntryAnimate && (
        <div
          className={`absolute inset-0 flex justify-center items-center bg-black z-10 ${imageReady ? "animate-fadeOut" : ""}`}
          onAnimationEnd={(e) => {
            if (e.target !== e.currentTarget) return; // ignore the title's own animation
            delete document.documentElement.dataset.intro;
            window.dispatchEvent(new Event("meloya:intro-done"));
            setShouldEntryAnimate(false);
          }} // remove after it finishes
        >
          <h1
            className="text-5xl font-bold text-transparent dark:text-transparent"
            style={{
              animation: imageReady ? "introTitleIn 1.4s cubic-bezier(0.22, 1, 0.36, 1) both" : "none",
              opacity: imageReady ? undefined : 0,
              fontFamily: '"Redaction", Georgia, serif',
              fontWeight: 700,
              WebkitTextFillColor: "transparent",
              backgroundImage: fetched ? `url(${currentImageUrl})` : "none",
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              fontSize: "clamp(4rem, 12vw, 20rem)",
            }}
          >
            Meløya.no
          </h1>
        </div>
      )}

      {/*{shouldEntryAnimate && (*/}
      {/*    <div*/}
      {/*        className="absolute inset-0 flex justify-center items-center bg-black z-10 animate-fadeOut"*/}
      {/*        onAnimationEnd={() => setShouldEntryAnimate(false)}*/}
      {/*    >*/}
      {/*      <div*/}
      {/*          className="pointer-events-none"*/}
      {/*          style={{*/}
      {/*            width: "clamp(440px, 60vw, 2400px)",*/}
      {/*            height: "clamp(440px, 60vw, 2400px)",*/}

      {/*            // this is the "fill" (same idea you used for text)*/}
      {/*            backgroundImage: `url(${currentImageUrl})`,*/}
      {/*            backgroundSize: "cover",*/}
      {/*            backgroundPosition: "center",*/}
      {/*            backgroundRepeat: "no-repeat",*/}

      {/*            // PNG becomes the shape (mask)*/}
      {/*            WebkitMaskImage: "url('/logo/mountain.png')",*/}
      {/*            WebkitMaskRepeat: "no-repeat",*/}
      {/*            WebkitMaskPosition: "center",*/}
      {/*            WebkitMaskSize: "contain",*/}

      {/*            maskImage: "url('/logo/mountain.png')",*/}
      {/*            maskRepeat: "no-repeat",*/}
      {/*            maskPosition: "center",*/}
      {/*            maskSize: "contain",*/}
      {/*          }}*/}
      {/*      />*/}
      {/*    </div>*/}
      {/*)}*/}

      {/* Image Credits */}
      {images.length > 0 && (
        <div className="absolute bottom-4 left-4 p-2 bg-black bg-opacity-50 rounded-md">
          <p className="text-sm !text-white ">
            {images[currentIndex].description} - Av{" "}
            {images[currentIndex].photographer}
          </p>
        </div>
      )}
    </div>
  );
}
