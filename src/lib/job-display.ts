import type { JobState } from "./jobs";

import { calendarDaysBetween, formatDate } from "../utils/locale";
import { parseFieldDate } from "./jobs";

interface JobFactsInput {
  percentage?: number | null;
  location?: string | null;
  hours?: string | null;
}

const STATE_NOTES = {
  expired:
    "Sista ansökningsdagen har passerat. Spontanansökningar är välkomna.",
  paused: "Ansökningarna är pausade just nu.",
  closed: "Tjänsten är tillsatt.",
} as const;

/** Short facts for cards: "50 %", "Sigtuna/Stockholm", "Vardagar, 07–19". */
export const getJobFacts = ({ percentage, location, hours }: JobFactsInput) =>
  [(percentage ?? 0) > 0 ? `${percentage} %` : null, location, hours].filter(
    (fact): fact is string => typeof fact === "string" && fact !== ""
  );

/** One line telling the reader where the posting stands. */
export const getDeadlineNote = (
  state: JobState,
  deadlineValue?: string | null
) => {
  if (state !== "open") {
    return STATE_NOTES[state];
  }

  const deadline = parseFieldDate(deadlineValue);

  return deadline
    ? `Sök senast ${formatDate(deadline, "long")}`
    : "Urval sker löpande";
};

/**
 * Short line under the deadline on cards: days left while the posting is
 * open, otherwise why it isn't. Null for an open posting with no deadline.
 */
export const getDeadlineCountdown = (
  state: JobState,
  deadline?: Date,
  now: Date = new Date()
) => {
  if (state === "expired") {
    return "Har passerat";
  }

  if (state === "paused") {
    return "Ansökningarna är pausade";
  }

  if (state === "closed") {
    return "Tjänsten är tillsatt";
  }

  if (!deadline) {
    return null;
  }

  const days = calendarDaysBetween(now, deadline);

  if (days <= 0) {
    return "Sista dagen i dag";
  }

  return days === 1 ? "1 dag kvar" : `${days} dagar kvar`;
};

/** Share of the application period that has passed, from 0 to 1. */
export const getDeadlineProgress = (
  start: Date,
  deadline: Date,
  now: Date = new Date()
) => {
  const total = calendarDaysBetween(start, deadline);

  if (total <= 0) {
    return 1;
  }

  return Math.min(1, Math.max(0, calendarDaysBetween(start, now) / total));
};

export const mailtoHref = (email: string, subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;
