import { readFile } from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";
import { z } from "zod";

export const ActionSchema = z.object({
  type: z.enum(["click", "fill", "hover", "wait", "scroll"]),
  selector: z.string().min(1).optional(),
  value: z.string().optional(),
  ms: z.number().int().min(0).max(30000).optional(),
});

export const BranchSchema = z.object({
  label: z.string().min(1),
  description: z.string().optional(),
  targetStepId: z.string().min(1),
});

export const LocaleTextSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(""),
});

export const StepSchema = z.object({
  id: z.string().min(1).regex(/^[a-zA-Z0-9_-]+$/, "Step id must be alphanumeric, '_' or '-'"),
  title: z.string().min(1),
  description: z.string().default(""),
  i18n: z.record(z.string(), LocaleTextSchema).optional(),
  url: z.string().min(1).optional(),
  action: ActionSchema.optional(),
  highlight: z.string().min(1).optional(),
  placement: z.enum(["auto", "top", "bottom", "left", "right"]).default("auto"),
  branches: z.array(BranchSchema).optional(),
});

export const TourSpecSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  baseUrl: z.string().url().optional(),
  viewport: z
    .object({
      width: z.number().int().min(320).max(2560).default(1280),
      height: z.number().int().min(320).max(2560).default(720),
    })
    .default({ width: 1280, height: 720 }),
  imageFormat: z.enum(["jpeg", "png"]).default("jpeg"),
  imageQuality: z.number().int().min(30).max(100).default(86),
  defaultLocale: z.string().min(1).optional(),
  locales: z.array(z.string().min(1)).optional(),
  theme: z.string().min(1).default("clean-light"),
  cta: z
    .object({
      label: z.string().min(1),
      url: z.string().url(),
    })
    .optional(),
  steps: z.array(StepSchema).min(1),
});

export function validateTourSpec(input) {
  const parsed = TourSpecSchema.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid tour spec: ${details}`);
  }
  const spec = parsed.data;
  const ids = new Set();
  for (const step of spec.steps) {
    if (ids.has(step.id)) {
      throw new Error(`Invalid tour spec: duplicate step id "${step.id}"`);
    }
    ids.add(step.id);
  }
  for (const step of spec.steps) {
    if (step.branches) {
      for (const b of step.branches) {
        if (!ids.has(b.targetStepId)) {
          throw new Error(
            `Invalid tour spec: step "${step.id}" branch "${b.label}" targets unknown step id "${b.targetStepId}"`
          );
        }
      }
    }
  }
  if (spec.defaultLocale && spec.locales && !spec.locales.includes(spec.defaultLocale)) {
    throw new Error(
      `Invalid tour spec: defaultLocale "${spec.defaultLocale}" is not listed in locales`
    );
  }
  return spec;
}

export async function parseTourFile(filePath) {
  const abs = path.resolve(filePath);
  const raw = await readFile(abs, "utf8");
  const ext = path.extname(abs).toLowerCase();
  let data;
  if (ext === ".json") {
    data = JSON.parse(raw);
  } else {
    data = YAML.parse(raw);
  }
  return { spec: validateTourSpec(data), filePath: abs };
}
