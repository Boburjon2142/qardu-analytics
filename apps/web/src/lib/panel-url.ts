/**
 * Address of the separate QarDU statistics panel (its own login page).
 *
 * Set `NEXT_PUBLIC_PANEL_URL` at build time (e.g. a dedicated subdomain). Unset or invalid means
 * "panel not available": the "Kirish" button keeps showing its informational dialog. Only
 * https:// (or http:// on localhost) is accepted, so a bad value can never become a
 * `javascript:` link. No credentials or session data are ever passed to the panel.
 */
export function getPanelUrl(raw: string | undefined = process.env.NEXT_PUBLIC_PANEL_URL): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || (url.protocol === "http:" && local)) return url.toString();
  } catch {
    /* fall through */
  }
  return null;
}
