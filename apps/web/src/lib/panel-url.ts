/**
 * Address of the QarDU statistics panel (its own login page).
 *
 * `NEXT_PUBLIC_PANEL_URL` is inlined at build time (see next.config.mjs: production builds default
 * to the same-site path `/panel/`, served by Nginx). Unset or invalid means "panel not available":
 * the "Kirish" button keeps showing its informational dialog. Accepted: a same-site path such as
 * `/panel/`, https://, or http:// on localhost, so a bad value can never become a `javascript:`
 * link. No credentials or session data are ever passed to the panel.
 */
export function getPanelUrl(raw: string | undefined = process.env.NEXT_PUBLIC_PANEL_URL): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || (url.protocol === "http:" && local)) return url.toString();
  } catch {
    /* fall through */
  }
  return null;
}
