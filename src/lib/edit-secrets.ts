const SECRETS_KEY = "ocsb_edit_secrets";

export function getSavedEditSecret(slug: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SECRETS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed[slug] ?? null;
  } catch {
    return null;
  }
}

export function saveEditSecret(slug: string, secret: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(SECRETS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[slug] = secret;
    window.localStorage.setItem(SECRETS_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage quota errors
  }
}
