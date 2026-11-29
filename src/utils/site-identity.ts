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

const DEFAULT_SITE_TAGLINE =
  "Jobba med mig, Johnie, som min personliga assistent";

export const resolveBlogSiteIdentity = (
  settings?: BlogSiteIdentitySettings
) => {
  const logo = settings?.logo;

  return {
    siteTitle: settings?.title ?? DEFAULT_SITE_TITLE,
    siteTagline: settings?.tagline ?? DEFAULT_SITE_TAGLINE,
    siteLogo: logo && (logo.url ?? "") !== "" ? logo : null,
  };
};
