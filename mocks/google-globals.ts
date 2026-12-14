/** Some components build Google's own objects (sizes, points, bounds) directly. */
class Anything {
  constructor(..._: unknown[]) {}
  extend() { return this; }
}
const maps = { Size: Anything, Point: Anything, LatLng: Anything, LatLngBounds: Anything, Marker: Anything, InfoWindow: Anything, Polyline: Anything, Polygon: Anything, SymbolPath: {}, event: { addListener: () => ({ remove() {} }), removeListener() {} }, Animation: {} };
(window as any).google ??= { maps };
