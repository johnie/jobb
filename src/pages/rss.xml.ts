import type { APIRoute } from "astro";

import { getEmDashCollection, getSiteSettings } from "emdash";

import { getJobState, parseFieldDate } from "../lib/jobs";
import { getSiteLocale } from "../utils/locale";
import { resolveBlogSiteIdentity } from "../utils/site-identity";

const XML_ESCAPE_PATTERNS = [
  [/&/gu, "&amp;"],
  [/</gu, "&lt;"],
  [/>/gu, "&gt;"],
  [/"/gu, "&quot;"],
  [/'/gu, "&apos;"],
] as const;

const escapeXml = (value: string) => {
  let result = value;

  for (const [pattern, replacement] of XML_ESCAPE_PATTERNS) {
    result = result.replaceAll(pattern, replacement);
  }

  return result;
};

export const GET: APIRoute = async ({ site, url }) => {
  const siteUrl = site ?? new URL(url.origin);

  const { documentTitle, siteTagline } = resolveBlogSiteIdentity(
    await getSiteSettings()
  );

  const { entries: jobs } = await getEmDashCollection("tjanster", {
    orderBy: { published_at: "desc" },
    limit: 20,
  });

  const items = jobs
    .filter((job) => getJobState(job.data) !== "closed")
    .map((job) => {
      const published =
        parseFieldDate(job.data.date_posted) ?? job.data.publishedAt;

      if (!published) {
        return null;
      }

      const pubDate = published.toUTCString();

      const postUrl = new URL(`/jobb/${job.id}`, siteUrl).href;
      const title = escapeXml(job.data.title);
      const description = escapeXml(job.data.excerpt ?? "");

      return `    <item>
      <title>${title}</title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${description}</description>
    </item>`;
    })
    .filter(Boolean)
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(documentTitle)}</title>
    <description>${escapeXml(siteTagline)}</description>
	<link>${siteUrl.href}</link>
	<atom:link href="${new URL("/rss.xml", siteUrl).href}" rel="self" type="application/rss+xml"/>
    <language>${getSiteLocale() ?? "sv-se"}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
