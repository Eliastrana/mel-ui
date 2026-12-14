import { photo } from "./art";

/** Every image builder ends in a drawing. */
export default function imageUrlBuilder() {
  const build = (source: any): any => {
    const url: string = source?.url ?? source?.asset?.url ?? photo(String(source?.asset?._ref ?? source?._ref ?? "").length);
    const b: any = new Proxy({}, { get: (_, key) => (key === "url" || key === "toString" ? () => url : key === "then" ? undefined : () => b) });
    return b;
  };
  return { image: build };
}
export const createImageUrlBuilder = imageUrlBuilder;
