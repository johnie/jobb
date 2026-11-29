import type { ApplicationRecord } from "./store";

import { escapeHtml } from "../../utils/escape-html";
import { DEFAULT_APPLY_EMAIL } from "../jobs";
import { ADMIN_PAGE_PATH, NOTIFICATION_FROM } from "./constants";

const SUBMITTED_FORMAT = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Stockholm",
});

/**
 * Notifies the site owner about a new application. Never throws: the
 * application is already stored, so a mail failure is only logged.
 */
export const sendApplicationNotification = async (
  mailer: SendEmail,
  record: ApplicationRecord,
  origin: string
) => {
  const adminUrl = `${origin}${ADMIN_PAGE_PATH}`;

  const rows: [string, string][] = [
    ["Tjänst", record.jobTitle],
    ["Namn", record.name],
    ["E-post", record.email],
    ["Telefon", record.phone],
    ["Bifogade filer", String(record.files.length)],
    ["Skickad", SUBMITTED_FORMAT.format(new Date(record.submittedAt))],
  ];

  const text = [
    `Ny ansökan till ${record.jobTitle}.`,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    `Läs ansökan och ladda ner filerna: ${adminUrl}`,
  ].join("\n");

  const html = `<p>Ny ansökan till <strong>${escapeHtml(record.jobTitle)}</strong>.</p>
<table cellpadding="4">${rows
    .map(
      ([label, value]) =>
        `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`
    )
    .join("")}</table>
<p><a href="${escapeHtml(adminUrl)}">Läs ansökan och ladda ner filerna</a></p>`;

  try {
    await mailer.send({
      from: NOTIFICATION_FROM,
      to: DEFAULT_APPLY_EMAIL,
      replyTo: record.email,
      subject: `Ny ansökan: ${record.jobTitle} – ${record.name}`.replaceAll(
        /[\r\n]+/gu,
        " "
      ),
      text,
      html,
    });
  } catch (error) {
    console.error("[ansokningar] Notification mail failed", {
      id: record.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
