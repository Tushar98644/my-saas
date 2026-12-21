// Company names and roles are the user's own text: escaped in the emails.
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// PNG: email clients don't show inline SVG. Drawn at 2x (96px), shown at 48px.
export const OTTO_HEAD_EMAIL_PATH = "/email/otto-head.png";

export const INK = "#12241d";
export const MUTED = "#475850";
export const FOREST = "#0e3b2e";
export const RULE = "#dbe4de";
export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
