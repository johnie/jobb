import type { ApplicationRecord } from "../lib/ansokningar/store";
import type { PluginContext, RouteContext } from "emdash";

import { z } from "astro/zod";
import { definePlugin } from "emdash";

import {
  DEFAULT_RETENTION_MONTHS,
  DOWNLOAD_PATH,
} from "../lib/ansokningar/constants";
import {
  deleteApplication,
  deleteApplicationsBefore,
  getApplication,
  isApplicationId,
  listApplications,
} from "../lib/ansokningar/store";

const PLUGIN_ID = "ansokningar";
const CLEANUP_TASK = "rensa";
const CLEANUP_SCHEDULE = "0 3 * * *";
const MAX_ROWS = 100;
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;

interface ButtonElement {
  type: "button";
  action_id: string;
  label: string;
  style?: "primary" | "danger" | "secondary";
  value?: string;
  confirm?: { title: string; text: string; confirm: string; deny: string };
}

interface LinkElement {
  type: "link";
  label: string;
  target: { kind: "external"; url: string } | { kind: "plugin-settings" };
  appearance?: "inline" | "primary" | "secondary";
}

type Element = ButtonElement | LinkElement;

type Block =
  | { type: "header"; text: string }
  | { type: "context"; text: string }
  | { type: "divider" }
  | { type: "fields"; fields: { label: string; value: string }[] }
  | { type: "actions"; elements: Element[] }
  | { type: "empty"; title: string; description?: string }
  | {
      type: "table";
      columns: { key: string; label: string; format?: "text" | "element" }[];
      rows: Record<string, string | Element>[];
      page_action_id: string;
      empty_text?: string;
    };

interface Toast {
  message: string;
  type: "success" | "error" | "info";
}

// WARNING: native Block Kit responses skip host validation; keep shapes identical to @emdash-cms/blocks.
interface BlockResponse {
  blocks: Block[];
  toast?: Toast;
}

const interactionSchema = z.union([
  z.object({ type: z.literal("page_load") }),
  z.object({
    type: z.literal("block_action"),
    action_id: z.string(),
    value: z.unknown().optional(),
  }),
  z.object({ type: z.literal("form_submit"), action_id: z.string() }),
]);

const applicationIdSchema = z.string().refine(isApplicationId);

const DATE_TIME = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Stockholm",
});

const DATE = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "long",
  timeZone: "Europe/Stockholm",
});

const getBucket = async () => {
  // WARNING: cloudflare:workers only resolves in workerd, so import it lazily.
  const { env } = await import("cloudflare:workers");

  return env.APPLICATIONS;
};

const getRetentionMonths = async (ctx: PluginContext) => {
  const value = Number(await ctx.settings.get<number>("retentionMonths"));

  return Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : DEFAULT_RETENTION_MONTHS;
};

const addMonths = (date: Date, months: number) => {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);

  return result;
};

const ensureCleanupScheduled = async (ctx: PluginContext) => {
  if (!ctx.cron) {
    ctx.log.warn("Cron is unavailable; old applications are not deleted.");

    return;
  }

  try {
    const tasks = await ctx.cron.list();

    if (!tasks.some((task) => task.name === CLEANUP_TASK)) {
      await ctx.cron.schedule(CLEANUP_TASK, { schedule: CLEANUP_SCHEDULE });
    }
  } catch (error) {
    ctx.log.error("Could not schedule cleanup", error);
  }
};

const formatSize = (bytes: number) =>
  bytes < BYTES_PER_MB
    ? `${Math.max(1, Math.round(bytes / BYTES_PER_KB))} kB`
    : `${(bytes / BYTES_PER_MB).toFixed(1).replace(".", ",")} MB`;

const renderList = async (ctx: PluginContext, toast?: Toast) => {
  const [applications, months] = await Promise.all([
    getBucket().then(listApplications),
    getRetentionMonths(ctx),
  ]);

  const blocks: Block[] = [
    { type: "header", text: "Ansökningar" },
    {
      type: "context",
      text: `Ansökningar och bifogade filer raderas automatiskt ${months} månader efter att de skickats.`,
    },
    {
      type: "actions",
      elements: [
        {
          type: "link",
          label: "Ändra lagringstid",
          target: { kind: "plugin-settings" },
          appearance: "secondary",
        },
      ],
    },
  ];

  if (applications.length === 0) {
    blocks.push({
      type: "empty",
      title: "Inga ansökningar",
      description:
        "Ansökningar som skickas via formuläret på en tjänst visas här.",
    });

    return { blocks, toast } satisfies BlockResponse;
  }

  blocks.push({
    type: "table",
    page_action_id: "sida",
    columns: [
      { key: "namn", label: "Namn" },
      { key: "tjanst", label: "Tjänst" },
      { key: "skickad", label: "Skickad" },
      { key: "filer", label: "Filer" },
      { key: "visa", label: "Ansökan", format: "element" },
    ],
    rows: applications.slice(0, MAX_ROWS).map((application) => ({
      namn: application.name,
      tjanst: application.jobTitle,
      skickad: DATE_TIME.format(new Date(application.submittedAt)),
      filer: String(application.fileCount),
      visa: {
        type: "button",
        action_id: "visa",
        label: "Visa",
        value: application.id,
      },
    })),
  });

  if (applications.length > MAX_ROWS) {
    blocks.push({
      type: "context",
      text: `Visar de ${MAX_ROWS} senaste av ${applications.length} ansökningar.`,
    });
  }

  return { blocks, toast } satisfies BlockResponse;
};

const renderDetail = async (
  ctx: RouteContext,
  application: ApplicationRecord
) => {
  const months = await getRetentionMonths(ctx);
  const submitted = new Date(application.submittedAt);
  const subject = encodeURIComponent(`Din ansökan: ${application.jobTitle}`);

  return {
    blocks: [
      { type: "header", text: application.name },
      {
        type: "fields",
        fields: [
          { label: "Namn", value: application.name },
          { label: "E-post", value: application.email },
          { label: "Telefon", value: application.phone },
          { label: "Tjänst", value: application.jobTitle },
          { label: "Skickad", value: DATE_TIME.format(submitted) },
          {
            label: "Raderas automatiskt",
            value: DATE.format(addMonths(submitted, months)),
          },
        ],
      },
      { type: "context", text: "Bifogade filer" },
      {
        type: "actions",
        elements: application.files.map((file) => ({
          type: "link",
          label: `${file.name} (${formatSize(file.size)})`,
          target: {
            kind: "external",
            // WARNING: ctx.url() is relative when no site URL is set; links need absolute URLs.
            url: new URL(
              `${DOWNLOAD_PATH}?key=${encodeURIComponent(file.key)}`,
              ctx.request.url
            ).href,
          },
          appearance: "secondary",
        })),
      },
      { type: "divider" },
      {
        type: "actions",
        elements: [
          {
            type: "link",
            label: "Svara via e-post",
            target: {
              kind: "external",
              url: `mailto:${application.email}?subject=${subject}`,
            },
            appearance: "primary",
          },
          { type: "button", action_id: "tillbaka", label: "Tillbaka" },
          {
            type: "button",
            action_id: "radera",
            label: "Radera",
            style: "danger",
            value: application.id,
            confirm: {
              title: "Radera ansökan?",
              text: `Ansökan från ${application.name} och alla bifogade filer raderas permanent.`,
              confirm: "Radera",
              deny: "Avbryt",
            },
          },
        ],
      },
    ],
  } satisfies BlockResponse;
};

const handleAdmin = async (ctx: RouteContext) => {
  const parsed = interactionSchema.safeParse(ctx.input);

  if (!parsed.success) {
    return { blocks: [] } satisfies BlockResponse;
  }

  const interaction = parsed.data;

  if (interaction.type === "page_load") {
    await ensureCleanupScheduled(ctx);

    return await renderList(ctx);
  }

  if (interaction.type !== "block_action") {
    return await renderList(ctx);
  }

  const id = applicationIdSchema.safeParse(interaction.value);

  if (interaction.action_id === "visa" && id.success) {
    const application = await getApplication(await getBucket(), id.data);

    return application === null
      ? await renderList(ctx, {
          message: "Ansökan finns inte längre.",
          type: "error",
        })
      : await renderDetail(ctx, application);
  }

  if (interaction.action_id === "radera" && id.success) {
    await deleteApplication(await getBucket(), id.data);
    ctx.log.info("Application deleted", { id: id.data });

    return await renderList(ctx, {
      message: "Ansökan raderad.",
      type: "success",
    });
  }

  return await renderList(ctx);
};

/** Native EmDash plugin: lists job applications in the admin and deletes expired ones. */
export const createPlugin = () =>
  definePlugin({
    id: PLUGIN_ID,
    version: "0.1.0",
    displayName: "Ansökningar",
    description: "Ansökningar som skickats via formuläret på tjänstesidorna.",
    routes: {
      admin: { handler: handleAdmin },
    },
    hooks: {
      "plugin:activate": async (_event, ctx) => {
        await ensureCleanupScheduled(ctx);
      },
      cron: async (event, ctx) => {
        if (event.name !== CLEANUP_TASK) {
          return;
        }

        const months = await getRetentionMonths(ctx);

        const deleted = await deleteApplicationsBefore(
          await getBucket(),
          addMonths(new Date(), -months)
        );

        ctx.log.info("Expired applications deleted", { deleted, months });
      },
    },
    admin: {
      pages: [{ path: "/ansokningar", label: "Ansökningar", icon: "file" }],
      settingsSchema: {
        retentionMonths: {
          type: "number",
          label: "Radera ansökningar efter (månader)",
          description:
            "Ansökningar och bifogade filer raderas automatiskt efter så här många månader.",
          default: DEFAULT_RETENTION_MONTHS,
          min: 1,
        },
      },
    },
  });
