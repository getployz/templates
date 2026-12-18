import { copyFile, cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { TemplateVariants } from "../src/helpers.ts";
import type { TemplateIndex, TemplateIndexEntry, TemplateSpec, TemplateVariant } from "../src/ployz.ts";
import type { TemplateMeasured, TemplateMeta } from "../src/meta.ts";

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

function checkDate(where: string, value: string): void {
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${where} must be a YYYY-MM-DD date; got "${value}"`);
  }
}

function checkMeasured(where: string, measured: TemplateMeasured, spec: TemplateSpec): void {
  checkDate(`${where}.at`, measured.at);
  const sizes: [string, number | undefined][] = [
    ["idleMemoryMb", measured.idleMemoryMb],
    ["diskMb", measured.diskMb],
    ...Object.entries(measured.services).map(([key, mb]): [string, number] => [`services.${key}`, mb]),
  ];
  for (const [name, mb] of sizes) {
    if (mb !== undefined && !(Number.isInteger(mb) && mb >= 0)) {
      throw new Error(`${where}.${name} must be a whole number of MB; got ${mb}`);
    }
  }
  const keys = spec.services.map((service) => service.key).sort();
  const measuredKeys = Object.keys(measured.services).sort();
  if (keys.join() !== measuredKeys.join()) {
    throw new Error(`${where}.services must list exactly the default build's services (${keys.join(", ")}); got ${measuredKeys.join(", ")}`);
  }
  const total = Object.values(measured.services).reduce((sum, mb) => sum + mb, 0);
  if (measured.idleMemoryMb !== total) {
    throw new Error(`${where}.idleMemoryMb is ${measured.idleMemoryMb}, but its services add up to ${total}`);
  }
}

function checkMeta(dirName: string, meta: TemplateMeta, spec: TemplateSpec): void {
  const where = `templates/${dirName}/template.ts: meta`;
  if (meta.summary !== undefined && meta.summary.length > 160) {
    throw new Error(`${where}.summary is ${meta.summary.length} characters; the limit is 160`);
  }
  if (meta.verified !== undefined) {
    checkDate(`${where}.verified`, meta.verified);
  }
  if (meta.measured !== undefined) {
    checkMeasured(`${where}.measured`, meta.measured, spec);
  }
  const licenseId = "(?:LicenseRef-[A-Za-z0-9.-]+|[A-Za-z0-9.+-]+)";
  if (meta.license === undefined || !new RegExp(`^${licenseId}(?: (?:AND|OR|WITH) ${licenseId})*$`).test(meta.license)) {
    throw new Error(`${where}.license must be an SPDX expression from the upstream LICENSE file, such as "MIT"; got ${JSON.stringify(meta.license)}`);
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

/** A service with no check at all is rule 4's (`pnpm check`); this catches a check that probes nothing. */
function checkHealthchecks(dirName: string, spec: TemplateSpec): void {
  for (const service of spec.services) {
    const where = `templates/${dirName}/template.ts: service "${service.key}"`;
    const check = service.healthcheck as { path?: unknown; command?: unknown } | null | undefined;
    const set = (probe: unknown) => typeof probe === "string" && probe.trim() !== "";
    const argv = (probe: unknown) => Array.isArray(probe) && set(probe[0]);
    if (check !== undefined && !set(check?.path) && !set(check?.command) && !argv(check?.command)) {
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
  readonly kind?: TemplateSpec["kind"];
  readonly category: string;
  readonly appVersion?: string;
  readonly iconUrl: string;
  readonly specUrl: string;
  readonly meta: TemplateMeta;
  readonly readme: string;
  readonly spec: TemplateSpec;
  readonly variants?: readonly (TemplateVariant & { readonly specUrl: string })[];
}

/** One spec a template publishes: its only one, or one of its variants, the default first. */
interface Built {
  readonly variant: (TemplateVariant & { readonly default: boolean }) | null;
  readonly spec: TemplateSpec;
}

function built(exported: TemplateSpec | TemplateVariants): Built[] {
  if (!("variants" in exported)) {
    return [{ variant: null, spec: exported }];
  }
  return exported.variants.map(({ id, name, description, spec }) => ({
    variant: { id, name, description, ...(spec.requires?.length ? { requires: spec.requires } : {}), default: id === exported.default },
    spec,
  }));
}

/** Where a spec sits under versions/ and in the catalog: a default variant where a reader from before variants looks. */
function specPath(id: string, version: number, variant: Built["variant"]): string {
  return variant === null || variant.default ? `${id}/${version}.json` : `${id}/${version}/${variant.id}.json`;
}

const dirs = (await readdir(templatesDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (dirs.length === 0) {
  throw new Error("No template folders found under templates/.");
}

const entries: CatalogEntry[] = [];
/** What a picker shows next to an entry, read from meta; Ployz ignores fields it doesn't know. */
type IndexEntry = TemplateIndexEntry & Pick<TemplateMeta, "verified" | "measured">;
const indexEntries: IndexEntry[] = [];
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
async function freeze(spec: TemplateSpec & { id: string; version: number }, variant: Built["variant"], published: number[]): Promise<void> {
  const where = `templates/${spec.id}/template.ts${variant ? ` (variant ${variant.id})` : ""}`;
  const newest = Math.max(0, ...published);
  if (spec.version < newest) {
    throw new Error(`${where}: version ${spec.version} is older than the published version ${newest}`);
  }
  const path = specPath(spec.id, spec.version, variant);
  const file = join(versionsDir, path);
  const text = specText(spec);
  const frozen = await readText(file);
  if (frozen === text) {
    return;
  }
  if (frozen !== null) {
    throw new Error(`${where}: version ${spec.version} is published and this spec differs from it. Bump version to ${newest + 1}.`);
  }
  if (published.includes(spec.version)) {
    throw new Error(`${where}: version ${spec.version} is published without this variant. Bump version to ${newest + 1}.`);
  }
  if (checkOnly) {
    throw new Error(`${where}: version ${spec.version} isn't in versions/. Run pnpm build and commit versions/${path}.`);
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
    default?: TemplateSpec | TemplateVariants;
    meta?: TemplateMeta;
  };
  if (!mod.default) {
    throw new Error(`templates/${dirName}/template.ts: default export must be a TemplateSpec or variants()`);
  }
  const specs = built(mod.default);
  const spec = specs[0]!.spec;
  if (!spec.id) {
    throw new Error(`templates/${dirName}/template.ts: default export must be a TemplateSpec with an id`);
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
  const published = await publishedVersions(spec.id);
  for (const { variant, spec: each } of specs) {
    const where = `templates/${dirName}/template.ts${variant ? ` (variant ${variant.id})` : ""}`;
    if (each.id !== spec.id || each.version !== spec.version) {
      throw new Error(`${where}: every variant has the template's id "${spec.id}" and version ${spec.version}`);
    }
    const primary = each.services.find((service) => service.key === spec.id);
    if (primary !== undefined && (primary.template?.id !== spec.id || primary.template.version !== spec.version)) {
      throw new Error(`${where}: service "${primary.key}" must carry template: { id: "${spec.id}", version: ${spec.version} }`);
    }
    checkHealthchecks(dirName, each);
    await freeze({ ...each, id: spec.id, version: spec.version }, variant, published);
  }
  const variants = specs.flatMap(({ variant }): TemplateVariant[] => (variant === null ? [] : [{
    id: variant.id,
    name: variant.name,
    description: variant.description,
    ...(variant.requires ? { requires: variant.requires } : {}),
  }]));

  const normalizedSpec = sortKeys(spec) as TemplateSpec;
  checkMeta(dirName, mod.meta ?? {}, specs.find(({ variant }) => variant === null || variant.default)!.spec);
  const meta = await publishScreenshots(dirName, folder, mod.meta ?? {});
  indexEntries.push({
    id: spec.id,
    version: spec.version,
    ...(spec.requires?.length ? { requires: spec.requires } : {}),
    name: spec.name,
    description: spec.description,
    ...(spec.kind ? { kind: spec.kind } : {}),
    category: spec.category,
    ...(spec.appVersion ? { appVersion: spec.appVersion } : {}),
    icon: `icons/${spec.id}.svg`,
    ...(variants.length > 0 ? { variants } : {}),
    ...(meta.verified ? { verified: meta.verified } : {}),
    ...(meta.measured ? { measured: meta.measured } : {}),
  });
  entries.push({
    id: spec.id,
    name: spec.name,
    description: spec.description,
    ...(spec.kind ? { kind: spec.kind } : {}),
    category: spec.category,
    ...(spec.appVersion ? { appVersion: spec.appVersion } : {}),
    iconUrl: `${baseUrl}/icons/${spec.id}.svg`,
    specUrl: `${baseUrl}/templates/${spec.id}/${spec.version}.json`,
    meta,
    readme,
    spec: normalizedSpec,
    ...(variants.length > 0
      ? {
          variants: specs.map(({ variant }) => ({
            ...variants.find((each) => each.id === variant!.id)!,
            specUrl: `${baseUrl}/templates/${specPath(spec.id!, spec.version!, variant)}`,
          })),
        }
      : {}),
  });

  if (!checkOnly) {
    await copyFile(iconFile, join(distDir, "icons", `${spec.id}.svg`));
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

for (const { spec } of entries) {
  for (const service of spec.services) {
    const stamp = service.template;
    if (stamp !== undefined && !(await publishedVersions(stamp.id)).includes(stamp.version)) {
      throw new Error(`templates/${spec.id}/template.ts: service "${service.key}" names ${stamp.id} version ${stamp.version}, which isn't published`);
    }
    if (stamp?.variant !== undefined) {
      const named = JSON.parse((await readText(join(versionsDir, stamp.id, `${stamp.version}.json`)))!) as TemplateSpec;
      if (named.variant !== stamp.variant && (await readText(join(versionsDir, stamp.id, String(stamp.version), `${stamp.variant}.json`))) === null) {
        throw new Error(`templates/${spec.id}/template.ts: service "${service.key}" names ${stamp.id} version ${stamp.version} variant ${stamp.variant}, which isn't published`);
      }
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
  // The catalog Ployz reads: each template's latest version, and every version ever published, unchanged.
  const index: TemplateIndex = { templates: indexEntries };
  await writeFile(join(distDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");
  for (const id of versionIds) {
    await cp(join(versionsDir, id), join(distDir, "templates", id), { recursive: true });
  }

  // The ployz.dev directory's feed: each template's spec with its SEO metadata, README markdown, and icon URL.
  await writeFile(
    join(distDir, "catalog.json"),
    `${JSON.stringify({ templates: entries }, null, 2)}\n`,
    "utf8",
  );

  // Prevent search engines from indexing the raw GitHub Pages JSON/SVG origin.
  await writeFile(join(distDir, "robots.txt"), "User-agent: *\nDisallow: /\n", "utf8");
  console.log(`Built ${entries.length} templates into dist/.`);
} else {
  console.log(`Validated ${entries.length} templates.`);
}
