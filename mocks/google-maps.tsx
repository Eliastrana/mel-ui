/** Google Maps needs a paid key, so maps are drawn here, with the real components' pins in their rough places. */
import { createContext, useContext, type ReactNode } from "react";

export const APILoadingStatus = { NOT_LOADED: "NOT_LOADED", LOADING: "LOADING", LOADED: "LOADED", FAILED: "FAILED", AUTH_FAILURE: "AUTH_FAILURE" };
export const APIProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
export const useApiLoadingStatus = () => APILoadingStatus.LOADED;
export const useMap = () => null;
export const useMapsLibrary = () => null;

const Center = createContext({ lat: 66.86, lng: 13.71 });
export function Map({ children, defaultCenter, center, style, className }: any) {
  return (
    <Center.Provider value={center ?? defaultCenter ?? { lat: 66.86, lng: 13.71 }}>
      <div className={className} style={{ position: "relative", width: "100%", height: "100%", minHeight: 260, overflow: "hidden", background: "#CFE6F2", ...style }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <path d="M0 62 18 55l14 8 19-14 17 6 14-17 18 4v58H0z" fill="#DDE5D4" />
          <path d="M8 18 22 12l9 9-7 10-13-3zM62 14l12-4 7 8-9 7z" fill="#DDE5D4" />
        </svg>
        <span style={{ position: "absolute", left: 10, bottom: 8, font: "12px system-ui", color: "#3F5551" }}>Tegnet kart (Google Maps brukes i nettsiden)</span>
        {children}
      </div>
    </Center.Provider>
  );
}
export function Marker({ position, onClick, title, children }: any) {
  const c = useContext(Center);
  const clamp = (n: number) => Math.min(92, Math.max(8, n));
  return (
    <button type="button" title={title} onClick={onClick} style={{ position: "absolute", left: `${clamp(50 + ((position?.lng ?? c.lng) - c.lng) * 900)}%`, top: `${clamp(50 - ((position?.lat ?? c.lat) - c.lat) * 1800)}%`, transform: "translate(-50%, -100%)" }}>
      {children ?? <span style={{ fontSize: 28 }}>📍</span>}
    </button>
  );
}
export const AdvancedMarker = Marker;
export type MapMouseEvent = unknown;
