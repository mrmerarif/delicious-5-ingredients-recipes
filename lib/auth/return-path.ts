const internalOrigin = "https://internal.invalid";

export function safeReturnPath(value: string | string[] | undefined): string {
  const path = (Array.isArray(value) ? value[0] : value) ?? "";
  if (!path.startsWith("/") || path.length > 4096) return "";

  try {
    const url = new URL(path, internalOrigin);
    if (url.origin !== internalOrigin || url.pathname.startsWith("//")) return "";
    if (/^\/(?:en|es|pt-BR)\/(?:login|signup)\/?$/.test(url.pathname)) return "";
    return url.pathname + url.search + url.hash;
  } catch {
    return "";
  }
}
