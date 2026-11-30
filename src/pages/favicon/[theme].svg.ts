import type { APIRoute, GetStaticPaths } from "astro";

import { FAVICON_THEMES, faviconSvg } from "../../lib/favicon";

export const prerender = true;

export const getStaticPaths = (() =>
  FAVICON_THEMES.map((theme) => ({
    params: { theme },
  }))) satisfies GetStaticPaths;

/** The site's favicon for one theme; `base.astro` swaps between them. */
export const GET: APIRoute = ({ params }) => {
  const theme = FAVICON_THEMES.find((item) => item === params.theme);

  if (theme === undefined) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(faviconSvg(theme), {
    headers: { "Content-Type": "image/svg+xml" },
  });
};
