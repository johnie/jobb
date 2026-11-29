import type { APIRoute } from "astro";

import { decodeSlug, getEmDashEntry, getSiteSettings } from "emdash";
import { ImageResponse, loadGoogleFont } from "workers-og";

import { getDeadlineNote, getJobFacts } from "../../lib/job-display";
import { getJobState, JOB_STATE_LABEL } from "../../lib/jobs";
import { escapeHtml } from "../../utils/escape-html";
import { resolveBlogSiteIdentity } from "../../utils/site-identity";

const WIDTH = 1200;
const HEIGHT = 630;
const LONG_TITLE = 70;

/** Share image for a job posting: title, status and key facts on the site's neutral canvas. */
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
      ? "background:#171717;"
      : "border:2px solid #6b6b6b;";

  const html = `
<div style="display:flex;width:${WIDTH}px;height:${HEIGHT}px;background:#fafafa;font-family:Inter;color:#171717;">
  <div style="display:flex;flex-direction:column;justify-content:space-between;width:100%;height:100%;margin:0 56px;padding:64px 56px;border-left:1px solid #e5e5e5;border-right:1px solid #e5e5e5;">
    <div style="display:flex;align-items:center;">
      <div style="display:flex;align-items:center;padding:6px 16px;border-radius:999px;background:#ffffff;border:1px solid #e5e5e5;font-size:22px;font-weight:600;color:#525252;">
        <div style="display:flex;width:10px;height:10px;margin-right:10px;border-radius:999px;${dot}"></div>
        ${escapeHtml(JOB_STATE_LABEL[state].toUpperCase())}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;">
      <div style="display:flex;font-size:${titleSize}px;font-weight:600;line-height:1.08;letter-spacing:-0.03em;">${escapeHtml(title)}</div>
      <div style="display:flex;margin-top:28px;font-size:26px;color:#6b6b6b;">${escapeHtml(facts)}</div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:28px;border-top:1px solid #e5e5e5;font-size:24px;">
      <div style="display:flex;align-items:center;font-weight:600;">
        <div style="display:flex;align-items:center;justify-content:center;width:40px;height:40px;margin-right:14px;border-radius:10px;background:#171717;color:#ffffff;font-size:22px;">${escapeHtml(siteTitle.trim().charAt(0).toUpperCase())}</div>
        ${escapeHtml(siteTitle)}
      </div>
      <div style="display:flex;color:#525252;">${escapeHtml(note)}</div>
    </div>
  </div>
</div>`;

  const [regular, semibold] = await Promise.all([
    loadGoogleFont({ family: "Inter", weight: 400 }),
    loadGoogleFont({ family: "Inter", weight: 600 }),
  ]);

  return new ImageResponse(html, {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      { name: "Inter", data: regular, weight: 400, style: "normal" },
      { name: "Inter", data: semibold, weight: 600, style: "normal" },
    ],
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
};
