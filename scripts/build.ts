import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { TemplateIndex, TemplateIndexEntry, TemplateSpec } from "../src/ployz.ts";
import type { TemplateMeta } from "../src/meta.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = join(root, "templates");
const distDir = join(root, "dist");
const versionsDir = join(root, "versions");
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

function checkMeta(dirName: string, meta: TemplateMeta): void {
  const where = `templates/${dirName}/template.ts: meta`;
  if (meta.summary !== undefined && meta.summary.length > 160) {
    throw new Error(`${where}.summary is ${meta.summary.length} characters; the limit is 160`);
  }
  if (meta.verified !== undefined) {
    const date = new Date(`${meta.verified}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.verified) || date.toISOString().slice(0, 10) !== meta.verified) {
      throw new Error(`${where}.verified must be a YYYY-MM-DD date; got "${meta.verified}"`);
    }
  }
  if (meta.minServer !== undefined && !(meta.minServer.memoryGb > 0)) {
    throw new Error(`${where}.minServer.memoryGb must be positive`);
  }
  if (meta.monthlyCost !== undefined && !(meta.monthlyCost.usd >= 0)) {
    throw new Error(`${where}.monthlyCost.usd must not be negative`);
  }
  if (meta.pairsWith?.includes(dirName)) {
    throw new Error(`${where}.pairsWith must not list the template itself`);
  }
}

/** `template()` types cover these; this catches a default export built without it. */
function checkHealthchecks(dirName: string, spec: TemplateSpec): void {
  for (const service of spec.services) {
    const where = `templates/${dirName}/template.ts: service "${service.key}"`;
    const check = service.healthcheck as { path?: unknown; command?: unknown } | null | undefined;
    const set = (probe: unknown) => typeof probe === "string" && probe.trim() !== "";
    if (!set(check?.path) && !set(check?.command)) {
      throw new Error(`${where} has no healthcheck; set a path or a command`);
    }
    if (check?.path !== undefined && check.command !== undefined) {
      throw new Error(`${where}: a healthcheck sets a path or a command, not both`);
    }
  }
}

async function publishScreenshots(dirName: string, folder: string, meta: TemplateMeta): Promise<TemplateMeta> {
  if (!meta.screenshots) {
    return meta;
  }
  const screenshots = await Promise.all(
    meta.screenshots.map(async (shot) => {
      if (/^https?:\/\//.test(shot.src)) {
        return shot;
      }
      const name = basename(shot.src);
      if (name !== shot.src) {
        throw new Error(`templates/${dirName}: screenshot "${shot.src}" must be a URL or a file name in the template folder`);
      }
      try {
        await readFile(join(folder, name));
      } catch {
        throw new Error(`templates/${dirName}: missing screenshot ${name}`);
      }
      if (!checkOnly) {
        await mkdir(join(distDir, "screenshots", dirName), { recursive: true });
        await copyFile(join(folder, name), join(distDir, "screenshots", dirName, name));
      }
      return { ...shot, src: `${baseUrl}/screenshots/${dirName}/${name}` };
    }),
  );
  return { ...meta, screenshots };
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
const indexEntries: TemplateIndexEntry[] = [];
const seenIds = new Set<string>();

function specText(spec: TemplateSpec): string {
  return `${JSON.stringify(sortKeys(spec), null, 2)}\n`;
}

async function readText(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

async function publishedVersions(id: string): Promise<number[]> {
  try {
    const files = await readdir(join(versionsDir, id));
    return files.filter((file) => /^[1-9][0-9]*\.json$/.test(file)).map((file) => Number.parseInt(file, 10));
  } catch {
    return [];
  }
}

/**
 * A published version never changes: `versions/<id>/<version>.json` holds it, and the build refuses a template whose
 * spec differs from its version's file. `pnpm build` writes the file for a new version; commit it.
 */
async function freeze(spec: TemplateSpec & { id: string; version: number }): Promise<void> {
  const where = `templates/${spec.id}/template.ts`;
  const published = await publishedVersions(spec.id);
  const newest = Math.max(0, ...published);
  if (spec.version < newest) {
    throw new Error(`${where}: version ${spec.version} is older than the published version ${newest}`);
  }
  const file = join(versionsDir, spec.id, `${spec.version}.json`);
  const text = specText(spec);
  const frozen = await readText(file);
  if (frozen === text) {
    return;
  }
  if (frozen !== null) {
    throw new Error(`${where}: version ${spec.version} is published and this spec differs from it. Bump version to ${newest + 1}.`);
  }
  if (checkOnly) {
    throw new Error(`${where}: version ${spec.version} isn't in versions/. Run pnpm build and commit versions/${spec.id}/${spec.version}.json.`);
  }
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text, "utf8");
}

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

  if (spec.version === undefined) {
    throw new Error(`templates/${dirName}/template.ts: spec.version is required`);
  }
  const primary = spec.services.find((service) => service.key === spec.id);
  if (primary !== undefined && (primary.template?.id !== spec.id || primary.template.version !== spec.version)) {
    throw new Error(`templates/${dirName}/template.ts: service "${primary.key}" must carry template: { id: "${spec.id}", version: ${spec.version} }`);
  }
  checkHealthchecks(dirName, spec);
  await freeze({ ...spec, id: spec.id, version: spec.version });

  const normalizedSpec = sortKeys(spec) as TemplateSpec;
  checkMeta(dirName, mod.meta ?? {});
  const meta = await publishScreenshots(dirName, folder, mod.meta ?? {});
  specs.push(normalizedSpec);
  indexEntries.push({
    id: spec.id,
    version: spec.version,
    schema: spec.schema,
    name: spec.name,
    description: spec.description,
    category: spec.category,
    ...(spec.appVersion ? { appVersion: spec.appVersion } : {}),
    icon: `icons/${spec.id}.svg`,
  });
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

const versionIds = (await readdir(versionsDir, { withFileTypes: true }).catch(() => []))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
for (const id of versionIds) {
  if (!seenIds.has(id)) {
    throw new Error(`versions/${id}: no template folder publishes it; a published template is never removed`);
  }
}

for (const spec of specs) {
  for (const service of spec.services) {
    const stamp = service.template;
    if (stamp !== undefined && !(await publishedVersions(stamp.id)).includes(stamp.version)) {
      throw new Error(`templates/${spec.id}/template.ts: service "${service.key}" names ${stamp.id} version ${stamp.version}, which isn't published`);
    }
  }
}

for (const entry of entries) {
  for (const id of entry.meta.pairsWith ?? []) {
    if (!seenIds.has(id)) {
      throw new Error(`templates/${entry.id}/template.ts: meta.pairsWith lists unknown template "${id}"`);
    }
  }
}

if (!checkOnly) {
  // What released CLIs and Clouds read (ployz v0.4.1 and earlier). Keep it until no supported release reads it.
  await writeFile(
    join(distDir, "specs.json"),
    `${JSON.stringify(specs, null, 2)}\n`,
    "utf8",
  );

  // The catalog Ployz reads: each template's latest version, and every version ever published, unchanged.
  const index: TemplateIndex = { templates: indexEntries };
  await writeFile(join(distDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");
  for (const id of versionIds) {
    for (const version of await publishedVersions(id)) {
      await mkdir(join(distDir, "templates", id), { recursive: true });
      await copyFile(join(versionsDir, id, `${version}.json`), join(distDir, "templates", id, `${version}.json`));
    }
  }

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
