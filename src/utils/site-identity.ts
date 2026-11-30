/** Resolved media reference from getSiteSettings() */
export interface MediaReference {
  mediaId: string;
  alt?: string;
  url?: string;
}

export interface BlogSiteIdentitySettings {
  title?: string;
  tagline?: string;
  logo?: MediaReference;
  favicon?: MediaReference;
}

const DEFAULT_SITE_TITLE = "Jobb";

const SITE_OWNER = "Johnie Hjelm";

const DEFAULT_SITE_TAGLINE =
  "Jobba med mig, Johnie, som min personliga assistent";

export const resolveBlogSiteIdentity = (
  settings?: BlogSiteIdentitySettings
) => {
  const logo = settings?.logo;
  const siteTitle = settings?.title ?? DEFAULT_SITE_TITLE;

  return {
    siteTitle,
    documentTitle: `${siteTitle} | ${SITE_OWNER}`,
    siteTagline: settings?.tagline ?? DEFAULT_SITE_TAGLINE,
    siteLogo: logo && (logo.url ?? "") !== "" ? logo : null,
    hasCustomFavicon: (settings?.favicon?.url ?? "") !== "",
  };
};
