// Password hashing for local auth mode.
// Format: "sha256:<salt>:<hex>" via WebCrypto; "plain:<pw>" fallback when
// crypto.subtle is unavailable (e.g. non-HTTPS hosting without localhost).
// Seeded users start with "seed:<pw>" markers upgraded to sha256 on first boot.
// Warning: demo-grade security — when you switch to Supabase mode, Supabase Auth
// (bcrypt, server-side) takes over automatically.

export async function hashPassword(pw: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const saltBytes = crypto.getRandomValues(new Uint8Array(16));
      const salt = [...saltBytes].map((b) => b.toString(16).padStart(2, "0")).join("");
      const data = new TextEncoder().encode(`${salt}:${pw}`);
      const digest = await crypto.subtle.digest("SHA-256", data);
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      return `sha256:${salt}:${hex}`;
    } catch {
      /* fall through to plain */
    }
  }
  return `plain:${pw}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  if (stored.startsWith("seed:")) return pw === stored.slice(5);
  if (stored.startsWith("plain:")) return pw === stored.slice(6);
  if (stored.startsWith("sha256:")) {
    const [, salt, hex] = stored.split(":");
    if (!salt || !hex) return false;
    if (typeof crypto !== "undefined" && crypto.subtle) {
      try {
        const data = new TextEncoder().encode(`${salt}:${pw}`);
        const digest = await crypto.subtle.digest("SHA-256", data);
        const cand = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
        return cand === hex;
      } catch {
        return false;
      }
    }
    return false;
  }
  return false;
}
