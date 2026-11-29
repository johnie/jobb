/**
 * R2 layout for job applications:
 *
 *   ansokningar/<id>/ansokan.json   full record; listing fields in customMetadata
 *   ansokningar/<id>/filer/<n>-<name>
 *
 * Every function takes the bucket so the module stays free of runtime
 * imports and works from both Astro routes and the admin plugin.
 */
export const APPLICATIONS_PREFIX = "ansokningar/";
const RECORD_NAME = "ansokan.json";
const FILES_SEGMENT = "/filer/";
const ID_PATTERN = /^[a-z0-9-]{1,64}$/u;
const R2_DELETE_BATCH = 1000;

const R2_METADATA_BYTES = {
  name: 300,
  email: 300,
  phone: 64,
  jobSlug: 300,
  jobTitle: 400,
  fileName: 1024,
};

export interface ApplicationFile {
  key: string;
  name: string;
  type: string;
  size: number;
}

export interface ApplicationRecord {
  id: string;
  jobSlug: string;
  jobTitle: string;
  name: string;
  email: string;
  phone: string;
  submittedAt: string;
  files: ApplicationFile[];
}

export interface ApplicationSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  jobSlug: string;
  jobTitle: string;
  submittedAt: string;
  fileCount: number;
}

export interface ApplicationUpload {
  name: string;
  type: string;
  file: File;
}

/** Ids are lowercase base36 timestamp plus UUID; anything else is rejected. */
export const isApplicationId = (value: string) => ID_PATTERN.test(value);

/** Time-ordered, unguessable id: base36 timestamp plus a random UUID. */
export const createApplicationId = () =>
  `${Date.now().toString(36)}-${crypto.randomUUID()}`;

const applicationPrefix = (id: string) => `${APPLICATIONS_PREFIX}${id}/`;
const recordKey = (id: string) => `${applicationPrefix(id)}${RECORD_NAME}`;

/** True for keys of uploaded files, the only objects the download route serves. */
export const isApplicationFileKey = (key: string) =>
  key.startsWith(APPLICATIONS_PREFIX) &&
  key.includes(FILES_SEGMENT) &&
  !key.includes("..");

/** Builds the storage key for the n-th file (0-based) of an application. */
export const createFileKey = (id: string, index: number, safeName: string) =>
  `${applicationPrefix(id)}filer/${index + 1}-${safeName}`;

const truncateUtf8 = (value: string, maxBytes: number) => {
  const encoder = new TextEncoder();

  if (encoder.encode(value).length <= maxBytes) {
    return value;
  }

  let result = "";
  let bytes = 0;

  for (const char of value) {
    const size = encoder.encode(char).length;

    if (bytes + size > maxBytes) {
      break;
    }

    result += char;
    bytes += size;
  }

  return result;
};

const idFromKey = (key: string) =>
  key.slice(
    APPLICATIONS_PREFIX.length,
    key.indexOf("/", APPLICATIONS_PREFIX.length)
  );

const toSummary = (object: R2Object) => {
  const meta = object.customMetadata ?? {};

  return {
    id: idFromKey(object.key),
    name: meta.name ?? "",
    email: meta.email ?? "",
    phone: meta.phone ?? "",
    jobSlug: meta.jobSlug ?? "",
    jobTitle: meta.jobTitle ?? "",
    submittedAt: meta.submittedAt ?? object.uploaded.toISOString(),
    fileCount: Number(meta.fileCount ?? 0),
  } satisfies ApplicationSummary;
};

const listObjects = async (bucket: R2Bucket, options: R2ListOptions) => {
  const page = await bucket.list(options);

  if (!page.truncated) {
    return page.objects;
  }

  const rest: R2Object[] = await listObjects(bucket, {
    ...options,
    cursor: page.cursor,
  });

  return [...page.objects, ...rest];
};

const deleteKeys = async (bucket: R2Bucket, keys: string[]) => {
  const batches: string[][] = [];

  for (let start = 0; start < keys.length; start += R2_DELETE_BATCH) {
    batches.push(keys.slice(start, start + R2_DELETE_BATCH));
  }

  await Promise.all(
    batches.map(async (batch) => {
      await bucket.delete(batch);
    })
  );
};

const isRecordObject = (object: R2Object) =>
  object.key.endsWith(`/${RECORD_NAME}`);

/** Deletes the record and every file under the application's prefix. */
export const deleteApplication = async (bucket: R2Bucket, id: string) => {
  if (!isApplicationId(id)) {
    return;
  }

  const objects = await listObjects(bucket, { prefix: applicationPrefix(id) });

  await deleteKeys(
    bucket,
    objects.map((object) => object.key)
  );
};

/**
 * Writes the files first and the record last, so a listed application
 * always has its files. Removes partial writes when anything fails.
 */
export const saveApplication = async (
  bucket: R2Bucket,
  record: Omit<ApplicationRecord, "files">,
  uploads: (ApplicationUpload & { key: string })[]
) => {
  const full = {
    ...record,
    files: uploads.map(({ key, name, type, file }) => ({
      key,
      name,
      type,
      size: file.size,
    })),
  } satisfies ApplicationRecord;

  try {
    await Promise.all(
      uploads.map(async (upload) => {
        await bucket.put(upload.key, upload.file, {
          httpMetadata: { contentType: upload.type },
          customMetadata: {
            name: truncateUtf8(upload.name, R2_METADATA_BYTES.fileName),
          },
        });
      })
    );

    await bucket.put(recordKey(record.id), JSON.stringify(full), {
      httpMetadata: { contentType: "application/json" },
      customMetadata: {
        name: truncateUtf8(full.name, R2_METADATA_BYTES.name),
        email: truncateUtf8(full.email, R2_METADATA_BYTES.email),
        phone: truncateUtf8(full.phone, R2_METADATA_BYTES.phone),
        jobSlug: truncateUtf8(full.jobSlug, R2_METADATA_BYTES.jobSlug),
        jobTitle: truncateUtf8(full.jobTitle, R2_METADATA_BYTES.jobTitle),
        submittedAt: full.submittedAt,
        fileCount: String(full.files.length),
      },
    });
  } catch (error) {
    await Promise.allSettled([deleteApplication(bucket, record.id)]);
    throw error;
  }

  return full;
};

/** All applications, newest first, from list metadata alone. */
export const listApplications = async (bucket: R2Bucket) => {
  const objects = await listObjects(bucket, {
    prefix: APPLICATIONS_PREFIX,
    include: ["customMetadata"],
  });

  return objects
    .filter(isRecordObject)
    .map(toSummary)
    .toSorted((a, b) => b.submittedAt.localeCompare(a.submittedAt));
};

export const getApplication = async (bucket: R2Bucket, id: string) => {
  if (!isApplicationId(id)) {
    return null;
  }

  const object = await bucket.get(recordKey(id));

  if (object === null) {
    return null;
  }

  const record: ApplicationRecord = await object.json();

  return record;
};

/** Deletes applications submitted before `cutoff`; returns how many. */
export const deleteApplicationsBefore = async (
  bucket: R2Bucket,
  cutoff: Date
) => {
  const objects = await listObjects(bucket, {
    prefix: APPLICATIONS_PREFIX,
    include: ["customMetadata"],
  });

  const expired = new Set(
    objects
      .filter(isRecordObject)
      .map(toSummary)
      .filter(
        (summary) => new Date(summary.submittedAt).getTime() < cutoff.getTime()
      )
      .map((summary) => summary.id)
  );

  await deleteKeys(
    bucket,
    objects
      .filter((object) => expired.has(idFromKey(object.key)))
      .map((object) => object.key)
  );

  return expired.size;
};
