import type { APIRoute } from "astro";

import { decodeSlug, getEmDashEntry, getSiteSettings } from "emdash";
import { ImageResponse, loadGoogleFont } from "workers-og";

import { getDeadlineNote, getJobFacts } from "../../lib/job-display";
import { getJobState, JOB_STATE_LABEL } from "../../lib/jobs";
import { LOGO_PATHS, LOGO_VIEW_BOX } from "../../lib/logo";
import { escapeHtml } from "../../utils/escape-html";
import { resolveBlogSiteIdentity } from "../../utils/site-identity";

const WIDTH = 1200;
const HEIGHT = 630;

const LOGO_SRC = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEW_BOX}" fill="#22201b">${LOGO_PATHS.map((d) => `<path d="${d}"/>`).join("")}</svg>`
)}`;

const LONG_TITLE = 70;

/** Share image for a job posting: title, status and key facts on the site's paper canvas. */
export const GET: APIRoute = async ({ params }) => {
  const slug = decodeSlug(params.slug);

  if (slug === undefined) {
    return new Response("Not found", { status: 404 });
  }

  const [{ entry: job }, settings] = await Promise.all([
    getEmDashEntry("tjanster", slug),
    getSiteSettings(),
  ]);

  if (!job) {
    return new Response("Not found", { status: 404 });
  }

  const { siteTitle } = resolveBlogSiteIdentity(settings);
  const state = getJobState(job.data);
  const facts = getJobFacts(job.data).join("  ·  ");
  const note = getDeadlineNote(state, job.data.deadline);
  const { title } = job.data;

  const titleSize = title.length > LONG_TITLE ? 52 : 64;

  const dot =
    state === "open" || state === "expired"
      ? "background:#22201b;"
      : "border:2px solid #686253;";

  const html = `
<div style="display:flex;width:${WIDTH}px;height:${HEIGHT}px;background:#f3efe6;font-family:Geist;color:#22201b;">
  <div style="display:flex;flex-direction:column;justify-content:space-between;width:100%;height:100%;margin:0 56px;padding:64px 56px;border-left:1px solid #d8d2c0;border-right:1px solid #d8d2c0;">
    <div style="display:flex;align-items:center;">
      <div style="display:flex;align-items:center;padding:6px 16px;background:#faf8f3;border:1px solid #d8d2c0;font-family:'Geist Mono';font-size:20px;font-weight:500;letter-spacing:0.08em;color:#4a463d;">
        <div style="display:flex;width:10px;height:10px;margin-right:12px;${dot}"></div>
        ${escapeHtml(JOB_STATE_LABEL[state].toUpperCase())}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;">
      <div style="display:flex;font-size:${titleSize}px;font-weight:600;line-height:1.08;letter-spacing:-0.03em;">${escapeHtml(title)}</div>
      <div style="display:flex;margin-top:28px;font-size:26px;color:#686253;">${escapeHtml(facts)}</div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:28px;border-top:1px solid #d8d2c0;font-size:24px;">
      <div style="display:flex;align-items:center;margin-right:32px;font-family:'Geist Mono';font-weight:500;">
        <img src="${LOGO_SRC}" width="40" height="40" style="margin-right:20px;" />
        <div style="display:flex;margin-right:20px;color:#686253;">/</div>
        ${escapeHtml(siteTitle.toLocaleLowerCase("sv-SE"))}
      </div>
      <div style="display:flex;font-size:22px;color:#4a463d;">${escapeHtml(note)}</div>
    </div>
  </div>
</div>`;

  const [regular, semibold, mono] = await Promise.all([
    loadGoogleFont({ family: "Geist", weight: 400 }),
    loadGoogleFont({ family: "Geist", weight: 600 }),
    loadGoogleFont({ family: "Geist Mono", weight: 500 }),
  ]);

  return new ImageResponse(html, {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      { name: "Geist", data: regular, weight: 400, style: "normal" },
      { name: "Geist", data: semibold, weight: 600, style: "normal" },
      { name: "Geist Mono", data: mono, weight: 500, style: "normal" },
    ],
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
};
