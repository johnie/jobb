/**
 * Limits and fixed addresses for job applications. Kept free of runtime
 * imports so the admin plugin and the browser form can share them.
 */
export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** Whole multipart body: every file at its limit plus room for the fields. */
export const MAX_REQUEST_SIZE = MAX_FILES * MAX_FILE_SIZE + 512 * 1024;

export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_PHONE_LENGTH = 30;

export const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;

export const DEFAULT_RETENTION_MONTHS = 6;

export const NOTIFICATION_FROM = "noreply@johnie.se";

export const ADMIN_PAGE_PATH = "/_emdash/admin/plugins/ansokningar/ansokningar";
export const DOWNLOAD_PATH = "/ansokningar/fil";
