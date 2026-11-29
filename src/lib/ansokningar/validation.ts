import type { ApplicationUpload } from "./store";

import {
  MAX_EMAIL_LENGTH,
  MAX_FILE_SIZE,
  MAX_FILES,
  MAX_NAME_LENGTH,
  MAX_PHONE_LENGTH,
} from "./constants";

const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/u;
const PHONE_PATTERN = /^\+?[\d\s()-]+$/u;
const CONTROL_CHARS = /\p{Cc}/gu;
const NON_DIGITS = /\D/gu;
const PATH_SEPARATORS = /[/\\]/u;
const UNSAFE_FILENAME_CHARS = /[^\p{L}\p{N}._ -]/gu;
const WHITESPACE = /\s+/gu;
const LEADING_DOTS = /^\.+/u;
const MAX_SAFE_NAME_LENGTH = 100;
const MIN_PHONE_DIGITS = 6;
const MAX_PHONE_DIGITS = 15;

const FILE_KINDS = [
  {
    extension: ".pdf",
    magic: [0x25, 0x50, 0x44, 0x46],
    contentType: "application/pdf",
  },
  {
    extension: ".doc",
    magic: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1],
    contentType: "application/msword",
  },
  {
    extension: ".docx",
    magic: [0x50, 0x4b, 0x03, 0x04],
    contentType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
] as const;

const fail = (status: number, error: string) =>
  ({ ok: false, status, error }) as const;

/** A trimmed text field without control characters; "" when absent or a file. */
export const readFormText = (form: FormData, field: string) => {
  const value = form.get(field);

  return value === null || value instanceof File
    ? ""
    : value.replaceAll(CONTROL_CHARS, "").trim();
};

/** Reads and validates the applicant fields and the consent checkbox. */
export const validateApplicant = (form: FormData) => {
  const name = readFormText(form, "namn");
  const email = readFormText(form, "epost").toLowerCase();
  const phone = readFormText(form, "telefon");
  const phoneDigits = phone.replaceAll(NON_DIGITS, "").length;

  if (name === "" || name.length > MAX_NAME_LENGTH) {
    return fail(400, "Fyll i ditt namn.");
  }

  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return fail(400, "Fyll i en giltig e-postadress.");
  }

  if (
    phone.length > MAX_PHONE_LENGTH ||
    !PHONE_PATTERN.test(phone) ||
    phoneDigits < MIN_PHONE_DIGITS ||
    phoneDigits > MAX_PHONE_DIGITS
  ) {
    return fail(400, "Fyll i ett giltigt telefonnummer.");
  }

  if (form.get("samtycke") !== "on") {
    return fail(400, "Du behöver godkänna hur dina uppgifter hanteras.");
  }

  return { ok: true, value: { name, email, phone } } as const;
};

/** Keeps letters, digits, dots, dashes and underscores; never a path. */
export const sanitizeFileName = (name: string) => {
  const base = name.split(PATH_SEPARATORS).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const extension = dot > 0 ? base.slice(dot).toLowerCase() : "";

  const stem = (dot > 0 ? base.slice(0, dot) : base)
    .normalize("NFC")
    .replaceAll(UNSAFE_FILENAME_CHARS, "_")
    .replaceAll(WHITESPACE, "-")
    .replace(LEADING_DOTS, "")
    .slice(0, MAX_SAFE_NAME_LENGTH);

  return `${stem === "" ? "fil" : stem}${extension}`;
};

const detectKind = async (file: File) => {
  const lower = file.name.toLowerCase();
  const kind = FILE_KINDS.find(({ extension }) => lower.endsWith(extension));

  if (kind === undefined) {
    return null;
  }

  const head = new Uint8Array(
    await file.slice(0, kind.magic.length).arrayBuffer()
  );

  const matches = kind.magic.every((byte, index) => head[index] === byte);

  return matches ? kind : null;
};

/**
 * Checks count, size, extension and magic bytes. The stored content type
 * comes from the verified kind, never from the browser.
 */
export const validateFiles = async (form: FormData) => {
  const files = form
    .getAll("filer")
    .filter((entry) => entry instanceof File)
    .filter((file) => file.size > 0);

  if (files.length === 0) {
    return fail(400, "Bifoga ditt CV och personliga brev.");
  }

  if (files.length > MAX_FILES) {
    return fail(400, `Du kan bifoga högst ${MAX_FILES} filer.`);
  }

  const tooLarge = files.find((file) => file.size > MAX_FILE_SIZE);

  if (tooLarge !== undefined) {
    return fail(413, `${tooLarge.name} är större än 5 MB.`);
  }

  const kinds = await Promise.all(files.map(detectKind));
  const uploads: ApplicationUpload[] = [];

  for (const [index, file] of files.entries()) {
    const kind = kinds[index];

    if (kind === null || kind === undefined) {
      return fail(
        415,
        `${file.name} går inte att ta emot. Endast PDF, DOC och DOCX godkänns.`
      );
    }

    uploads.push({
      name: sanitizeFileName(file.name),
      type: kind.contentType,
      file,
    });
  }

  return { ok: true, value: uploads } as const;
};
