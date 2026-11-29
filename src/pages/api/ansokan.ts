import type { APIContext, APIRoute } from "astro";

import { env } from "cloudflare:workers";
import { getEmDashEntry } from "emdash";

import { getTurnstileSecretKey } from "../../lib/ansokningar/config";
import { MAX_REQUEST_SIZE } from "../../lib/ansokningar/constants";
import { sendApplicationNotification } from "../../lib/ansokningar/email";
import {
  createApplicationId,
  createFileKey,
  saveApplication,
} from "../../lib/ansokningar/store";
import { verifyTurnstile } from "../../lib/ansokningar/turnstile";
import {
  readFormText,
  validateApplicant,
  validateFiles,
} from "../../lib/ansokningar/validation";
import { getJobState } from "../../lib/jobs";

type ApiBody = { ok: true } | { ok: false; error: string };

const MAX_SLUG_LENGTH = 200;

const json = (body: ApiBody, status: number) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

const failure = (status: number, error: string) =>
  json({ ok: false, error }, status);

const getClientIp = ({ request, clientAddress }: APIContext) => {
  const header = request.headers.get("cf-connecting-ip");

  if (header !== null && header !== "") {
    return header;
  }

  try {
    return clientAddress;
  } catch {
    return null;
  }
};

const guardRequest = async (request: Request, ip: string | null) => {
  const { success } = await env.APPLY_RATE_LIMITER.limit({
    key: ip ?? "unknown",
  });

  if (!success) {
    return failure(429, "För många försök. Vänta en minut och försök igen.");
  }

  if (getTurnstileSecretKey() === "") {
    return failure(
      503,
      "Formuläret är inte tillgängligt just nu. Skicka din ansökan via e-post i stället."
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.startsWith("multipart/form-data")) {
    return failure(415, "Ansökan måste skickas via formuläret.");
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_SIZE) {
    return failure(413, "Ansökan är för stor. Varje fil får vara högst 5 MB.");
  }

  return null;
};

const verifyHuman = async (form: FormData, ip: string | null) => {
  const outcome = await verifyTurnstile(
    getTurnstileSecretKey(),
    readFormText(form, "cf-turnstile-response"),
    ip ?? undefined
  );

  if (outcome === "unavailable") {
    return failure(
      503,
      "Det gick inte att verifiera ansökan just nu. Försök igen om en stund."
    );
  }

  if (outcome === "invalid") {
    return failure(
      400,
      "Verifieringen misslyckades. Ladda om sidan och försök igen."
    );
  }

  return null;
};

const findOpenJob = async (slug: string) => {
  if (slug === "" || slug.length > MAX_SLUG_LENGTH) {
    return failure(404, "Tjänsten finns inte.");
  }

  const { entry, error } = await getEmDashEntry("tjanster", slug);

  if (error) {
    throw error;
  }

  if (!entry) {
    return failure(404, "Tjänsten finns inte.");
  }

  const state = getJobState(entry.data);

  if (entry.data.form_enabled !== true || state !== "open") {
    return failure(
      409,
      "Tjänsten tar inte emot ansökningar via formuläret just nu."
    );
  }

  return { slug: entry.id, title: entry.data.title };
};

const handle = async (context: APIContext) => {
  const { request } = context;
  const ip = getClientIp(context);
  const rejected = await guardRequest(request, ip);

  if (rejected) {
    return rejected;
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return failure(400, "Ansökan kunde inte läsas. Försök igen.");
  }

  const unverified = await verifyHuman(form, ip);

  if (unverified) {
    return unverified;
  }

  const applicant = validateApplicant(form);

  if (!applicant.ok) {
    return failure(applicant.status, applicant.error);
  }

  const job = await findOpenJob(readFormText(form, "tjanst"));

  if (job instanceof Response) {
    return job;
  }

  const files = await validateFiles(form);

  if (!files.ok) {
    return failure(files.status, files.error);
  }

  const id = createApplicationId();

  const record = await saveApplication(
    env.APPLICATIONS,
    {
      id,
      jobSlug: job.slug,
      jobTitle: job.title,
      ...applicant.value,
      submittedAt: new Date().toISOString(),
    },
    files.value.map((upload, index) => ({
      ...upload,
      key: createFileKey(id, index, upload.name),
    }))
  );

  await sendApplicationNotification(
    env.APPLICATION_EMAIL,
    record,
    new URL(request.url).origin
  );

  return json({ ok: true }, 201);
};

export const POST: APIRoute = async (context) => {
  try {
    return await handle(context);
  } catch (error) {
    console.error("[ansokningar] Application failed", {
      error: error instanceof Error ? error.message : String(error),
    });

    return failure(500, "Något gick fel. Försök igen senare.");
  }
};
