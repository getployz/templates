import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { TemplateSpec } from "../src/helpers.ts";
import type { TemplateMeta } from "../src/meta.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = join(root, "templates");
const distDir = join(root, "dist");
const checkOnly = process.argv.includes("--check");
const baseUrl = (process.env.PAGES_BASE_URL ?? "https://getployz.github.io/templates").replace(/\/+$/, "");

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const entry = (value as Record<string, unknown>)[key];
      if (entry !== undefined) {
        out[key] = sortKeys(entry);
      }
    }
    return out;
  }
  return value;
}

interface CatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly appVersion?: string;
  readonly iconUrl: string;
  readonly specUrl: string;
  readonly meta: TemplateMeta;
  readonly readme: string;
  readonly spec: TemplateSpec;
}

const dirs = (await readdir(templatesDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (dirs.length === 0) {
  throw new Error("No template folders found under templates/.");
}

const specs: TemplateSpec[] = [];
const entries: CatalogEntry[] = [];
const seenIds = new Set<string>();

if (!checkOnly) {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(join(distDir, "templates"), { recursive: true });
  await mkdir(join(distDir, "icons"), { recursive: true });
}

for (const dirName of dirs) {
  const folder = join(templatesDir, dirName);
  const templateFile = join(folder, "template.ts");
  const iconFile = join(folder, "icon.svg");
  const readmeFile = join(folder, "README.md");

  let iconSvg: string;
  try {
    iconSvg = await readFile(iconFile, "utf8");
  } catch {
    throw new Error(`templates/${dirName}: missing required icon.svg`);
  }
  if (!iconSvg.includes("<svg")) {
    throw new Error(`templates/${dirName}/icon.svg: must contain an <svg> element`);
  }

  let readme: string;
  try {
    readme = (await readFile(readmeFile, "utf8")).trim();
  } catch {
    throw new Error(`templates/${dirName}: missing required README.md`);
  }
  if (readme.length === 0) {
    throw new Error(`templates/${dirName}/README.md: must not be empty`);
  }

  const mod = (await import(pathToFileURL(templateFile).href)) as {
    default?: TemplateSpec;
    meta?: TemplateMeta;
  };
  const spec = mod.default;
  if (!spec || spec.schema !== 1 || !spec.id) {
    throw new Error(`templates/${dirName}/template.ts: default export must be a schema 1 TemplateSpec with an id`);
  }
  if (spec.id !== dirName) {
    throw new Error(`templates/${dirName}/template.ts: spec.id "${spec.id}" must match folder name "${dirName}"`);
  }
  if (seenIds.has(spec.id)) {
    throw new Error(`Duplicate template id "${spec.id}"`);
  }
  seenIds.add(spec.id);

  const normalizedSpec = sortKeys(spec) as TemplateSpec;
  const meta: TemplateMeta = mod.meta ?? {};
  specs.push(normalizedSpec);
  entries.push({
    id: spec.id,
    name: spec.name,
    description: spec.description,
    category: spec.category,
    ...(spec.appVersion ? { appVersion: spec.appVersion } : {}),
    iconUrl: `${baseUrl}/icons/${spec.id}.svg`,
    specUrl: `${baseUrl}/templates/${spec.id}.json`,
    meta,
    readme,
    spec: normalizedSpec,
  });

  if (!checkOnly) {
    await copyFile(iconFile, join(distDir, "icons", `${spec.id}.svg`));
    await writeFile(
      join(distDir, "templates", `${spec.id}.json`),
      `${JSON.stringify(normalizedSpec, null, 2)}\n`,
      "utf8",
    );
  }
}

if (!checkOnly) {
  // Pure TemplateSpec[] for ployz-store / CLI deserialization (strict deny_unknown_fields).
  await writeFile(
    join(distDir, "specs.json"),
    `${JSON.stringify(specs, null, 2)}\n`,
    "utf8",
  );

  // Rich catalog JSON (specs + Railway-style SEO metadata, README markdown, and icon URLs).
  await writeFile(
    join(distDir, "catalog.json"),
    `${JSON.stringify({ schema: 1, templates: entries }, null, 2)}\n`,
    "utf8",
  );

  // Prevent search engines from indexing the raw GitHub Pages JSON/SVG origin.
  await writeFile(join(distDir, "robots.txt"), "User-agent: *\nDisallow: /\n", "utf8");
  console.log(`Built ${entries.length} templates into dist/.`);
} else {
  console.log(`Validated ${entries.length} templates.`);
}
