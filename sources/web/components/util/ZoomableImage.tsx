// components/ZoomableImage.tsx

"use client";

import React, { useState } from "react";
import Image from "next/image";
import { FaSearchMinus, FaSearchPlus } from "react-icons/fa";
import { urlFor } from "@/sanityImageUrl";
import { SanityImageSource } from "@sanity/image-url/lib/types/types";

interface ZoomableImageProps {
  image: SanityImageSource;
  alt: string;
  containerHeight?: string; // Optional: Allow custom container heights
}

const ZoomableImage: React.FC<ZoomableImageProps> = ({
  image,
  alt,
  containerHeight = "h-96 md:h-[80vh]", // Default height
}) => {
  const [showFullImage, setShowFullImage] = useState(false);

  const toggleView = () => {
    setShowFullImage(!showFullImage);
  };

  return (
    <div
      className={`relative w-full ${containerHeight} mb-6 overflow-hidden rounded cursor-pointer`}
      onClick={toggleView}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          toggleView();
        }
      }}
      aria-label="Toggle image view"
      role="button"
      aria-pressed={showFullImage}
    >
      <Image
        src={urlFor(image).auto("format").fit("max").url()}
        alt={alt}
        fill
        className={`transition-transform duration-500 ease-in-out ${
          showFullImage ? "object-contain scale-100" : "object-cover scale-105"
        }`}
      />
      <button
        onClick={(e) => {
          e.stopPropagation(); // Prevent parent onClick
          toggleView();
        }}
        className="absolute top-4 right-4 bg-black bg-opacity-50 text-white p-2 rounded-full focus:outline-none"
        aria-label={showFullImage ? "Show cropped view" : "Show full image"}
        aria-pressed={showFullImage}
      >
        {showFullImage ? <FaSearchPlus /> : <FaSearchMinus />}
      </button>
    </div>
  );
};

export default ZoomableImage;
