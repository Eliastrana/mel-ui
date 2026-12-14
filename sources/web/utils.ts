// utils/avatar.ts
export function upscaleGoogleAvatar(
  url?: string | null,
  size = 256,
): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);

    // Only touch Google avatars
    if (u.hostname.endsWith("googleusercontent.com")) {
      // Handle path tokens like "=s96-c" or "/s96-c/"
      u.pathname = u.pathname
        .replace(/=s\d+-c$/, `=s${size}-c`)
        .replace(/\/s\d+-c\//, `/s${size}-c/`);

      // Handle query param "sz"
      if (u.searchParams.has("sz")) {
        u.searchParams.set("sz", String(size));
      } else {
        u.searchParams.append("sz", String(size));
      }
      return u.toString();
    }
  } catch {
    // Fallback regex if URL ctor fails
    return url
      .replace(/=s\d+-c$/, `=s${size}-c`)
      .replace(/\/s\d+-c\//, `/s${size}-c/`);
  }
  return url;
}
