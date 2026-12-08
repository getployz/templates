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

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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

  const cards = entries
    .map(
      (entry) => `      <article class="card">
        <div class="head">
          <img src="./icons/${escapeHtml(entry.id)}.svg" alt="${escapeHtml(entry.name)}" width="24" height="24" />
          <h2>${escapeHtml(entry.name)}${entry.appVersion ? ` <span>${escapeHtml(entry.appVersion)}</span>` : ""}</h2>
          <span class="cat">${escapeHtml(entry.category)}</span>
        </div>
        <p>${escapeHtml(entry.description)}</p>
        <div class="links">
          <code>ployz template install ${escapeHtml(entry.id)}</code>
          <a href="./templates/${escapeHtml(entry.id)}.json">spec.json</a>
        </div>
      </article>`,
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Ployz Templates Catalog</title>
    <style>
      :root { color-scheme: light dark; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
      body { max-width: 880px; margin: 40px auto; padding: 0 20px; line-height: 1.5; }
      header { margin-bottom: 24px; }
      header p { opacity: 0.75; margin: 6px 0 0; }
      .endpoints { display: flex; gap: 12px; flex-wrap: wrap; margin: 16px 0 28px; font-size: 13px; }
      .endpoints a { text-decoration: none; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); padding: 4px 10px; border-radius: 6px; color: inherit; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; }
      .card { border: 1px solid color-mix(in srgb, currentColor 16%, transparent); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
      .head { display: flex; align-items: center; gap: 10px; }
      .head h2 { font-size: 16px; margin: 0; font-weight: 600; }
      .head h2 span { font-family: ui-monospace, monospace; font-size: 12px; opacity: 0.65; font-weight: 400; }
      .cat { margin-left: auto; font-size: 12px; opacity: 0.7; }
      .card p { margin: 0; font-size: 13px; opacity: 0.8; }
      .links { margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
      code { font-family: ui-monospace, monospace; background: color-mix(in srgb, currentColor 8%, transparent); padding: 3px 6px; border-radius: 5px; }
    </style>
  </head>
  <body>
    <header>
      <h1>Ployz Templates</h1>
      <p>Static online template catalog published from <code>getployz/templates</code>.</p>
    </header>
    <div class="endpoints">
      <a href="./specs.json">specs.json (Ployz CLI / Cloud)</a>
      <a href="./catalog.json">catalog.json (SEO + README + metadata)</a>
      <a href="https://github.com/getployz/templates">GitHub repository</a>
    </div>
    <section class="grid">
${cards}
    </section>
  </body>
</html>
`;

  await writeFile(join(distDir, "index.html"), html, "utf8");
  console.log(`Built ${entries.length} templates into dist/.`);
} else {
  console.log(`Validated ${entries.length} templates.`);
}
