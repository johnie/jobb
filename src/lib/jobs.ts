/**
 * Job posting state. The editor sets `job_status`; a passed `deadline` turns
 * an open posting into "expired", which keeps the email button (as a
 * spontaneous application) but hides the upload form.
 */
export type JobState = "open" | "expired" | "paused" | "closed";

export const JOB_STATUS = {
  open: "öppen",
  paused: "pausad",
  closed: "tillsatt",
} as const;

export const DEFAULT_APPLY_EMAIL = "jobb@johnie.se";

/**
 * Slug of the standing spontaneous application. It stays open with no
 * deadline, shows as a small box under the openings on the start page, and
 * gets no JobPosting JSON-LD: Google only allows that markup for actual openings.
 */
export const SPONTANEOUS_SLUG = "spontanansokan";

/**
 * EmDash returns custom `datetime` fields as ISO strings, not Dates.
 * Empty or unparseable values become undefined.
 */
export const parseFieldDate = (value?: string | null) => {
  const date = new Date(value ?? Number.NaN);

  return Number.isNaN(date.getTime()) ? undefined : date;
};

interface JobStateInput {
  job_status?: string | null;
  deadline?: string | null;
}

export const getJobState = (
  { job_status, deadline }: JobStateInput,
  now: Date = new Date()
) => {
  if (job_status === JOB_STATUS.closed) {
    return "closed" satisfies JobState;
  }

  if (job_status === JOB_STATUS.paused) {
    return "paused" satisfies JobState;
  }

  const deadlineDate = parseFieldDate(deadline);

  if (deadlineDate && deadlineDate.getTime() < now.getTime()) {
    return "expired" satisfies JobState;
  }

  return "open" satisfies JobState;
};

/** Open and expired postings are listed as current; the rest as previous. */
export const isCurrentJob = (state: JobState) => state !== "closed";

export const JOB_STATE_LABEL: Record<JobState, string> = {
  open: "Öppen",
  expired: "Spontanansökan",
  paused: "Pausad",
  closed: "Tillsatt",
};
