"use client";

import React from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import InnerMap from "./InnerMap";

import { SearchResult } from "@/components/chatbot/types";
import { LocationCardData } from "@/components/lokasjoner/types";

export default function MapComponent(props: {
  locations: (LocationCardData | SearchResult)[];
  centerOverride?: { lat: number; lng: number };
  initialZoom?: number;
  autoSelectFirst?: boolean;
  disableCustomPins?: boolean;

  // NEW:
  autoFitBounds?: boolean;
  fitPadding?: number | { top: number; right: number; bottom: number; left: number };
}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

  if (!apiKey) {
    return (
        <p className="text-sm text-red-600">
          Mangler NEXT_PUBLIC_GOOGLE_MAPS_API_KEY – kartet kan ikke vises.
        </p>
    );
  }

  return (
      <APIProvider apiKey={apiKey}>
        <InnerMap {...props} />
      </APIProvider>
  );
}