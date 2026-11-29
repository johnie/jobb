const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const MAX_TOKEN_LENGTH = 2048;

/** Verifies a Turnstile token server-side. Each token is single use. */
export const verifyTurnstile = async (
  secret: string,
  token: string,
  remoteIp: string | undefined
) => {
  if (token === "" || token.length > MAX_TOKEN_LENGTH) {
    return "invalid" as const;
  }

  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);

  if (remoteIp !== undefined) {
    body.append("remoteip", remoteIp);
  }

  try {
    const response = await fetch(SITEVERIFY_URL, { method: "POST", body });

    if (!response.ok) {
      return "unavailable" as const;
    }

    const result: { success?: boolean } = await response.json();

    return result.success === true ? ("valid" as const) : ("invalid" as const);
  } catch {
    return "unavailable" as const;
  }
};
