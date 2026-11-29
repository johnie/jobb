import { env } from "cloudflare:workers";

// WARNING: secrets can be unset at runtime although Env types them as string.
const readVar = (value: string | undefined) => value?.trim() ?? "";

/** Public Turnstile site key, or "" when unset. */
export const getTurnstileSiteKey = () => readVar(env.TURNSTILE_SITE_KEY);

/** Turnstile secret for siteverify, or "" when unset. */
export const getTurnstileSecretKey = () => readVar(env.TURNSTILE_SECRET_KEY);

/** The upload form needs both Turnstile keys; otherwise apply by email. */
export const isApplicationFormConfigured = () =>
  getTurnstileSiteKey() !== "" && getTurnstileSecretKey() !== "";
