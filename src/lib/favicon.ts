import { LOGO_PATHS, LOGO_VIEW_BOX } from "./logo";

/** One favicon per site theme; `system` follows the OS colour scheme. */
export const FAVICON_THEMES = ["light", "dark", "system"] as const;

export type FaviconTheme = (typeof FAVICON_THEMES)[number];

const LIGHT = { paper: "#f3efe6", ink: "#22201b" };
const DARK = { paper: "#171613", ink: "#ebe6da" };

const palette = ({ paper, ink }: typeof LIGHT) =>
  `.paper{fill:${paper}}.ink{fill:${ink}}`;

const STYLES: Record<FaviconTheme, string> = {
  light: palette(LIGHT),
  dark: palette(DARK),
  system: `${palette(LIGHT)}@media (prefers-color-scheme:dark){${palette(DARK)}}`,
};

const SIZE = 64;
const MARK = 44;
const INSET = (SIZE - MARK) / 2;

const PATHS = LOGO_PATHS.map((d) => `<path d="${d}"/>`).join("");

/** Johnie's mark in ink on a square paper tile, in the colours of `theme`. */
export const faviconSvg = (theme: FaviconTheme) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><style>${STYLES[theme]}</style><rect class="paper" width="${SIZE}" height="${SIZE}"/><svg class="ink" x="${INSET}" y="${INSET}" width="${MARK}" height="${MARK}" viewBox="${LOGO_VIEW_BOX}">${PATHS}</svg></svg>`;
