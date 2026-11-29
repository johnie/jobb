import type { JobState } from "./jobs";

import { formatDate } from "../utils/locale";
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

export const mailtoHref = (email: string, subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;
