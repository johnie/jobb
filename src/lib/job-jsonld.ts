import type { PortableTextBlock } from "emdash";

import { extractPlainText } from "emdash";

import { escapeHtml } from "../utils/escape-html";

const HIRING_ORGANIZATION = {
  "@type": "Organization",
  name: "ENKV assistans AB",
  sameAs: "https://enkv.se",
} as const;

const FULL_TIME_THRESHOLD = 80;
const DEFAULT_LOCALITY = "Sigtuna";

/** schema.org JobPosting as emitted on posting pages. */
export interface JobPostingSchema {
  "@context": "https://schema.org";
  "@type": "JobPosting";
  title: string;
  description: string;
  datePosted: string;
  validThrough?: string;
  employmentType: "FULL_TIME" | "PART_TIME";
  hiringOrganization: typeof HIRING_ORGANIZATION;
  jobLocation: {
    "@type": "Place";
    address: {
      "@type": "PostalAddress";
      addressLocality: string;
      addressRegion: string;
      addressCountry: string;
    };
  };
  workHours?: string;
  directApply: boolean;
  url: string;
  image: string;
}

/** schema.org BreadcrumbList for a posting's trail back to the start page. */
export interface BreadcrumbListSchema {
  "@context": "https://schema.org";
  "@type": "BreadcrumbList";
  itemListElement: {
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }[];
}

const blockTag = (block: PortableTextBlock) => {
  if ("listItem" in block && block.listItem !== undefined) {
    return "li";
  }

  if ("style" in block && (block.style === "h2" || block.style === "h3")) {
    return block.style;
  }

  return "p";
};

const toDescriptionHtml = (
  excerpt: string | undefined,
  content: PortableTextBlock[] | undefined
) => {
  const parts =
    excerpt === undefined || excerpt === ""
      ? []
      : [`<p>${escapeHtml(excerpt)}</p>`];

  for (const block of content ?? []) {
    const text = extractPlainText([block]).trim();

    if (block._type !== "block" || text === "") {
      continue;
    }

    const tag = blockTag(block);

    parts.push(`<${tag}>${escapeHtml(text)}</${tag}>`);
  }

  return parts.join("");
};

interface JobPostingInput {
  title: string;
  excerpt?: string;
  content?: PortableTextBlock[];
  location?: string;
  hours?: string;
  percentage?: number;
  datePosted: Date;
  deadline?: Date;
  url: string;
  image: string;
}

/** schema.org JobPosting for Google Jobs; the description is HTML, as Google requires. */
export const buildJobPosting = (job: JobPostingInput) => {
  const locality = job.location?.split("/")[0]?.trim() ?? "";

  const posting: JobPostingSchema = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: toDescriptionHtml(job.excerpt, job.content),
    datePosted: job.datePosted.toISOString(),
    employmentType:
      (job.percentage ?? 0) >= FULL_TIME_THRESHOLD ? "FULL_TIME" : "PART_TIME",
    hiringOrganization: HIRING_ORGANIZATION,
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: locality === "" ? DEFAULT_LOCALITY : locality,
        addressRegion: "Stockholms län",
        addressCountry: "SE",
      },
    },
    directApply: true,
    url: job.url,
    image: job.image,
  };

  if (job.deadline !== undefined) {
    posting.validThrough = job.deadline.toISOString();
  }

  if (job.hours !== undefined && job.hours !== "") {
    posting.workHours = job.hours;
  }

  return posting;
};

export const buildBreadcrumbs = (items: { name: string; url: string }[]) => {
  const breadcrumbs: BreadcrumbListSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return breadcrumbs;
};

/** JSON for a `<script type="application/ld+json">`, safe against `</script>`. */
export const serializeJsonLd = (
  schema: JobPostingSchema | BreadcrumbListSchema
) => JSON.stringify(schema).replaceAll("<", String.raw`\u003c`);
