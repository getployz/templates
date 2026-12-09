import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { mongodb, mysql, postgres, redis, type DatabaseBundle } from "../src/helpers.ts";
import type { TemplateMeta } from "../src/meta.ts";
import type { TemplateService, TemplateSpec } from "../src/ployz.ts";

/** Checks the rules in STANDARDS.md that a machine can check. Rule numbers match STANDARDS.md. */

/**
 * Violations from before a rule was checked, each with the thread that fixes it. Each entry covers one occurrence. Any
 * other violation fails, and so does an entry that no longer matches one, so the list only shrinks.
 */
const pending: [violation: string, reason: string][] = [
  ["ghost: rule 3: meta.firstSteps uses `ployz get ghost.domains`", "PLOY-270"],
  ["grafana: rule 3: meta.firstSteps uses `ployz get grafana.domains`", "PLOY-270"],
  ["grafana: rule 3: meta.firstSteps uses `ployz exec grafana -- printenv GF_SECURITY_ADMIN_PASSWORD`", "PLOY-270"],
  ["grafana: rule 3: meta.faqs uses `ployz exec grafana -- printenv GF_SECURITY_ADMIN_PASSWORD`", "PLOY-270"],
  ["mongodb: rule 3: meta.firstSteps uses `ployz service port-forward mongodb 27017:27017`", "no dashboard path to a database from a laptop yet"],
  ["mongodb: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["mongodb: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.firstSteps uses `ployz service port-forward mysql 3306:3306`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["n8n: rule 3: meta.firstSteps uses `ployz get n8n.domains`", "not yet scheduled"],
  ["postgres: rule 3: meta.firstSteps uses `ployz service port-forward postgres 5432:5432`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.faqs uses `ployz exec -T postgres -- pg_dump --format=custom > postgres.dump`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.firstSteps uses `ployz service port-forward redis 6379:6379`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["umami: rule 3: meta.firstSteps uses `ployz get umami.domains`", "not yet scheduled"],
  ["grafana: rule 2: env GF_SECURITY_ADMIN_PASSWORD on grafana generates an admin password the user can't read", "PLOY-270"],
  ["grafana: rule 5: image grafana/grafana-oss:13.0.2 on grafana isn't a major or minor track", "PLOY-270"],
];

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = join(root, "templates");

const cliCommands = /\bployz\s+(?:get|exec|service\s+port-forward|port-forward)\b[^`\n]*/g;
const imageTrack = /^v?\d+(?:\.\d+)?(?:-[a-z0-9][a-z0-9.-]*)?$/i;
const credentialName = /PASSWORD|PASSWD|SECRET|TOKEN|(?:^|_)(?:PASS|KEY)(?:_|$)/i;
const adminPasswordName = /ADMIN.*PASS/i;
const generated = /^\s*\$\{\{\s*secret\s*\(/;
const internalHost = /(?:^|\/\/|@|[\s"'=,])([a-z0-9-]+\.internal)(?=[:/?#\s"']|$)/i;
const helpers: Record<string, (key: string) => DatabaseBundle> = { postgres, redis, mysql, mongodb };
const helperImages: Record<string, string> = { postgres: "postgres", "postgres-ssl": "postgres", redis: "redis", mysql: "mysql", mongo: "mongodb" };
const helperFor = (image: string) => helperImages[image.split("@")[0]!.split("/").pop()!.split(":")[0]!] ?? null;

function tag(image: string): string | null {
  const name = image.split("@")[0]!;
  const colon = name.lastIndexOf(":");
  return colon > name.lastIndexOf("/") ? name.slice(colon + 1) : null;
}

function imageVariants(spec: TemplateSpec, image: string): string[] {
  let variants = [image];
  for (const match of image.matchAll(/\$\{\{\s*inputs\.([A-Za-z0-9_]+)\s*\}\}/g)) {
    const options = spec.inputs?.find((input) => input.key === match[1])?.options ?? [];
    variants = variants.flatMap((variant) => options.map((option) => variant.replace(match[0], option)));
  }
  return variants;
}

function namesSiblingHost(value: string, keys: readonly string[], envName: string): string | null {
  for (const key of keys) {
    if (new RegExp(`(?://|@|^)${key}(?=:\\d|:$|[/?]|$)`).test(value) && (value !== key || /HOST$/i.test(envName))) {
      return key;
    }
  }
  return null;
}

function sameAsHelper(service: TemplateService, helper: string): boolean {
  const built = helpers[helper]!(service.key).service;
  const shape = (s: TemplateService) => JSON.stringify([s.source, s.startCommand, s.healthcheck, s.template?.id]);
  return shape(service) === shape(built);
}

function check(spec: TemplateSpec, meta: TemplateMeta, readme: string): string[] {
  const found: string[] = [];
  const keys = spec.services.map((service) => service.key);

  for (const service of spec.services) {
    for (const image of imageVariants(spec, service.source.image)) {
      const imageTag = tag(image);
      if (!/@sha256:[0-9a-f]{64}$/.test(image) && (imageTag === null || !imageTrack.test(imageTag))) {
        found.push(`rule 5: image ${image} on ${service.key} isn't a major or minor track`);
      }
      const helper = helperFor(image);
      if (helper !== null && !sameAsHelper(service, helper)) {
        found.push(`rule 11: service ${service.key} runs ${image} by hand; use ${helper}() from src/helpers.ts`);
      }
    }
    for (const [name, entry] of Object.entries(service.env)) {
      const value = entry.value;
      if (adminPasswordName.test(name) && generated.test(value)) {
        found.push(`rule 2: env ${name} on ${service.key} generates an admin password the user can't read`);
      }
      if (credentialName.test(name) && !/_FILE$/i.test(name) && !value.includes("${{")) {
        found.push(`rule 7: env ${name} on ${service.key} is a literal credential`);
      }
      const literal = value.replace(/\$\{\{[^}]*\}\}/g, "");
      const internal = literal.match(internalHost);
      if (internal) {
        found.push(`rule 8: env ${name} on ${service.key} hard-codes ${internal[1]}`);
      }
      const sibling = namesSiblingHost(literal, keys, name);
      if (sibling !== null) {
        found.push(`rule 8: env ${name} on ${service.key} hard-codes host ${sibling}`);
      }
    }
  }

  const texts: [string, string][] = [
    ...(meta.firstSteps ?? []).map((step): [string, string] => ["meta.firstSteps", step]),
    ...(meta.faqs ?? []).map((faq): [string, string] => ["meta.faqs", `${faq.q}\n${faq.a}`]),
    ["README.md", readme],
  ];
  for (const [where, text] of texts) {
    for (const match of text.matchAll(cliCommands)) {
      found.push(`rule 3: ${where} uses \`${match[0].trim().replace(/\s+/g, " ")}\``);
    }
  }
  return found;
}

const dirs = (await readdir(templatesDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const errors: string[] = [];
const waiting: string[] = [];
const unused = [...pending];
for (const dirName of dirs) {
  const folder = join(templatesDir, dirName);
  const mod = (await import(pathToFileURL(join(folder, "template.ts")).href)) as { default: TemplateSpec; meta?: TemplateMeta };
  const readme = await readFile(join(folder, "README.md"), "utf8");
  for (const violation of check(mod.default, mod.meta ?? {}, readme)) {
    const key = `${dirName}: ${violation}`;
    const index = unused.findIndex(([entry]) => entry === key);
    if (index !== -1) {
      waiting.push(`${key} (${unused.splice(index, 1)[0]![1]})`);
    } else {
      errors.push(`templates/${key}. See STANDARDS.md.`);
    }
  }
}
for (const [key] of unused) {
  errors.push(`scripts/standards.ts: "${key}" is fixed; remove it from pending`);
}

if (waiting.length > 0) {
  console.log(`Pending standards fixes:\n  ${waiting.join("\n  ")}`);
}
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Checked ${dirs.length} templates against STANDARDS.md.`);
