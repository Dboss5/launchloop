/** Turns a YouTube, Vimeo or Loom page into its embed address. Returns null for anything else. */
export function videoEmbed(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  const id = (value: string | null | undefined, pattern: RegExp) => (value && pattern.test(value) ? value : null);

  if (host === "youtu.be" || host === "youtube.com") {
    const video = id(host === "youtu.be" ? parts[0] : (url.searchParams.get("v") ?? parts[1]), /^[\w-]{11}$/);
    return video && `https://www.youtube-nocookie.com/embed/${video}`;
  }
  if (host === "vimeo.com") {
    const video = id(parts[0], /^\d+$/);
    return video && `https://player.vimeo.com/video/${video}`;
  }
  if (host === "loom.com" && parts[0] === "share") {
    const video = id(parts[1], /^[a-f0-9]{32}$/);
    return video && `https://www.loom.com/embed/${video}`;
  }
  return null;
}

export function mediaType(url: string): "VIDEO" | "IMAGE" {
  return videoEmbed(url) || /\.(mp4|webm)(\?|$)/i.test(url) ? "VIDEO" : "IMAGE";
}
