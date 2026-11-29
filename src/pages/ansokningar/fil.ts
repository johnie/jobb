import type { APIRoute } from "astro";

import { env } from "cloudflare:workers";

import { isApplicationFileKey } from "../../lib/ansokningar/store";

const ROLE_ADMIN = 50;
const NON_ASCII_OR_QUOTE = /[^\u0020-\u007E]|["\\]/gu;
const RFC5987_RESERVED = /['()*]/gu;

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

const plain = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: {
      ...PRIVATE_HEADERS,
      "Content-Type": "text/plain; charset=utf-8",
    },
  });

const contentDisposition = (name: string) => {
  const fallback = name.replaceAll(NON_ASCII_OR_QUOTE, "_");

  const encoded = encodeURIComponent(name).replaceAll(
    RFC5987_RESERVED,
    (char) => `%${(char.codePointAt(0) ?? 0).toString(16).toUpperCase()}`
  );

  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
};

export const GET: APIRoute = async ({ url, locals }) => {
  if (!locals.user) {
    return plain("Logga in för att ladda ner filen.", 401);
  }

  if (locals.user.role < ROLE_ADMIN) {
    return plain("Du har inte behörighet att ladda ner filen.", 403);
  }

  const key = url.searchParams.get("key") ?? "";

  if (!isApplicationFileKey(key)) {
    return plain("Filen finns inte.", 404);
  }

  const object = await env.APPLICATIONS.get(key);

  if (!object) {
    return plain("Filen finns inte.", 404);
  }

  const name =
    object.customMetadata?.name ??
    key.slice(key.lastIndexOf("/") + 1).replace(/^\d+-/u, "");

  return new Response(object.body, {
    headers: {
      ...PRIVATE_HEADERS,
      "Content-Type":
        object.httpMetadata?.contentType ?? "application/octet-stream",
      "Content-Length": String(object.size),
      "Content-Disposition": contentDisposition(name),
    },
  });
};
