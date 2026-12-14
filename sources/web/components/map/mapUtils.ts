// components/map/mapUtils.ts
export const FALLBACK_CENTER = { lat: 66.827472, lng: 13.387028 };

export const mapStyles: google.maps.MapTypeStyle[] = [
  { featureType: "poi", elementType: "all", stylers: [{ visibility: "off" }] },
  {
    featureType: "administrative",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "road",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "transit",
    elementType: "all",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "landscape",
    elementType: "geometry.fill",
    stylers: [{ color: "#abce83" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#aee2e0" }],
  },
];

export type WithCoords = {
  latitude: number;
  longitude: number;
};

export function isWithCoords(item: unknown): item is WithCoords {
  return (
    typeof item === "object" &&
    item !== null &&
    typeof (item as any).latitude === "number" &&
    typeof (item as any).longitude === "number"
  );
}

export function getKey(loc: any) {
  return loc?._id ?? `${loc.latitude}_${loc.longitude}`;
}

export async function convertImageToBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        reader.result
          ? resolve(reader.result.toString())
          : reject(new Error("Failed to read image"));
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

export const generateCustomIcon = (dataUrl: string) =>
  `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' width='50' height='70' viewBox='0 0 50 70'>
      <defs>
        <clipPath id='circleClip'><circle cx='25' cy='25' r='20'/></clipPath>
      </defs>
      <path d='M25 55 L15 45 L35 45 Z' fill='#333'/>
      <circle cx='25' cy='25' r='23' fill='white' stroke='#333' stroke-width='2'/>
      <image href='${dataUrl}' x='5' y='5' width='40' height='40' clip-path='url(#circleClip)' preserveAspectRatio='xMidYMid slice'/>
    </svg>`)}
  `;

export function withImageParams(url: string, w: number, h: number) {
  try {
    const u = new URL(url);
    u.searchParams.set("w", String(w));
    u.searchParams.set("h", String(h));
    u.searchParams.set("fit", "crop");
    u.searchParams.set("auto", "format");
    return u.toString();
  } catch {
    return url;
  }
}
