/** Drawn stand-ins for photographs, so the repository holds no pictures of people or places. */
const scenes = [
  ["#CFE6F2", "#3F5551", "#0E6B63", "#EBD9B4"],
  ["#F1E2C6", "#5E726E", "#1D5F94", "#F9DFB5"],
  ["#C5D0E0", "#0F2F2D", "#228074", "#FFFFFF"],
  ["#D9ECE4", "#1F3D3A", "#4A9C8E", "#EBD9B4"],
];

export function photo(seed = 0, w = 800, h = 500) {
  const [sky, hill, sea, sun] = scenes[Math.abs(seed) % scenes.length];
  const x = 90 + ((seed * 37) % 60);
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill="${sky}"/><circle cx="${x}" cy="30" r="12" fill="${sun}"/><path d="M0 70 40 ${24 + (seed % 14)}l26 34 22-20 40 38 32-24v44H0z" fill="${hill}"/><path d="M0 72h160v28H0z" fill="${sea}"/></svg>`)}`;
}
