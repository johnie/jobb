import { getI18nConfig } from "emdash";

const DEFAULT_LOCALE = "sv-SE";
const TIME_ZONE = "Europe/Stockholm";

/**
 * The default locale from the site's Astro `i18n` config, if it names a
 * language this runtime can format. Callers fall back to Swedish when it's
 * undefined.
 */
export const getSiteLocale = () => {
  const locale = getI18nConfig()?.defaultLocale;

  let supportedLocale: string | undefined;

  if (locale !== undefined && locale !== "") {
    try {
      [supportedLocale] = Intl.DateTimeFormat.supportedLocalesOf(locale);
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error;
      }
    }
  }

  return supportedLocale;
};

/** Formats a date in the site's locale (Swedish by default), in Stockholm time. */
export const formatDate = (date: Date, month: "long" | "short") =>
  date.toLocaleDateString(getSiteLocale() ?? DEFAULT_LOCALE, {
    year: "numeric",
    month,
    day: "numeric",
    timeZone: TIME_ZONE,
  });

const DAY_KEY = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

const DAY_MS = 86_400_000;

/** Whole calendar days from `from` to `to`, counted in Stockholm time. */
export const calendarDaysBetween = (from: Date, to: Date) =>
  Math.round(
    (Date.parse(DAY_KEY.format(to)) - Date.parse(DAY_KEY.format(from))) / DAY_MS
  );
