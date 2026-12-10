import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { clickhouse, kafka, meilisearch, memcached, mongodb, mysql, ollama, postgres, redis, seaweedfs, valkey, type Bundle, type TemplateVariants } from "../src/helpers.ts";
import type { TemplateMeta } from "../src/meta.ts";
import type { TemplateFeature, TemplateService, TemplateSpec } from "../src/ployz.ts";

/** Checks the rules in STANDARDS.md that a machine can check. Rule numbers match STANDARDS.md. */

/**
 * Violations from before a rule was checked, each with the thread that fixes it. Each entry covers one occurrence. Any
 * other violation fails, and so does an entry that no longer matches one, so the list only shrinks.
 */
const pending: [violation: string, reason: string][] = [
  ["mongodb: rule 3: meta.firstSteps uses `ployz service port-forward mongodb 27017:27017`", "no dashboard path to a database from a laptop yet"],
  ["mongodb: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["mongodb: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.firstSteps uses `ployz service port-forward mysql 3306:3306`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.firstSteps uses `ployz service port-forward postgres 5432:5432`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.faqs uses `ployz exec -T postgres -- pg_dump --format=custom > postgres.dump`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.firstSteps uses `ployz service port-forward redis 6379:6379`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
];

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = join(root, "templates");

const cliCommands = /\bployz\s+(?:get|exec|service\s+port-forward|port-forward)\b[^`\n]*/g;
const imageTrack = /^v?\d+(?:\.\d+)?(?:\.x)?(?:[-_][a-z0-9][a-z0-9._-]*)?$/i;
/** Publishers that tag only full versions, so a full version is the narrowest pin there is. */
const onlyFullVersions: Record<string, string> = {
  "apache/kafka": "Apache publishes no major or minor tags",
  "codercom/code-server": "Coder publishes no major or minor tags",
  "nocodb/nocodb": "NocoDB publishes only full release tags and latest",
  "vaultwarden/server": "Vaultwarden publishes no major or minor tags",
  "ollama/ollama": "Ollama publishes no major or minor tags",
  "langflowai/langflow": "Langflow publishes only full release tags, dev builds and latest",
  "ghcr.io/activepieces/activepieces": "Activepieces publishes only full release tags, hotfixes and latest",
  "ghcr.io/berriai/litellm": "LiteLLM publishes only full release tags, branch builds and latest",
  "chatwoot/chatwoot": "Chatwoot publishes only full release tags, -ce builds, develop and latest",
};
const fullVersion = /^v?\d+\.\d+\.\d+$/;
const credentialName = /PASSWORD|PASSWD|SECRET|TOKEN|(?:^|_)(?:PASS|KEY)(?:_|$)/i;
const adminPasswordName = /ADMIN.*PASS/i;
const generated = /^\s*\$\{\{\s*secret\s*\(/;
const internalHost = /(?:^|\/\/|@|[\s"'=,])([a-z0-9-]+\.internal)(?=[:/?#\s"']|$)/i;
const helpers: Record<string, (key: string) => Bundle<string>> = { postgres, redis, valkey, mysql, mongodb, memcached, clickhouse, kafka, seaweedfs, meilisearch, ollama };
const helperImages: Record<string, string> = {
  postgres: "postgres",
  "postgres-ssl": "postgres",
  redis: "redis",
  valkey: "valkey",
  mysql: "mysql",
  mongo: "mongodb",
  memcached: "memcached",
  "clickhouse-server": "clickhouse",
  kafka: "kafka",
  seaweedfs: "seaweedfs",
  meilisearch: "meilisearch",
  ollama: "ollama",
};
/** A single netcat `-z` probe or `/dev/tcp` open, with nothing after it that asks the app anything. */
function portOnly(command: string): boolean {
  const inner = command.replace(/^\s*(?:\S*\/)?(?:sh|bash|ash|dash)\s+-[a-z]*c[a-z]*\s+(['"])(.*)\1\s*$/s, "$2").trim();
  if (/&&|\|\||[|;]/.test(inner)) {
    return false;
  }
  return /^(?:\S*\/)?(?:nc|netcat)\s(?:.*\s)?-[a-z]*z/i.test(inner) || /[<>]\s*\/dev\/tcp\//.test(inner);
}
const shellSyntax = /\$|[&|;<>`]/;
const viaShell = /^\s*(?:\S*\/)?(?:sh|bash|ash|dash)\s+-[a-z]*c[a-z]*\s/;
const helperFor = (image: string) => helperImages[image.split("@")[0]!.split("/").pop()!.split(":")[0]!] ?? null;

function imageName(image: string): string {
  const name = image.split("@")[0]!;
  const colon = name.lastIndexOf(":");
  return colon > name.lastIndexOf("/") ? name.slice(0, colon) : name;
}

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
  const shape = (s: TemplateService) => JSON.stringify([s.source, s.healthcheck, s.template?.id]);
  return shape(service) === shape(built);
}

function check(spec: TemplateSpec, meta: TemplateMeta, readme: string): string[] {
  const found: string[] = [];
  const keys = spec.services.map((service) => service.key);

  for (const service of spec.services) {
    const images = service.source.kind === "image" ? imageVariants(spec, service.source.image) : [];
    for (const image of images) {
      const imageTag = tag(image);
      const pinnedFull = imageTag !== null && fullVersion.test(imageTag) && imageName(image) in onlyFullVersions;
      if (image.includes("@") || imageTag === null || !(imageTrack.test(imageTag) || pinnedFull)) {
        found.push(`rule 5: image ${image} on ${service.key} isn't a major or minor track`);
      }
      const helper = helperFor(image);
      if (helper !== null && !sameAsHelper(service, helper)) {
        found.push(`rule 11: service ${service.key} runs ${image} by hand; use ${helper}() from src/helpers.ts`);
      }
    }
    const check = service.healthcheck;
    if (check !== undefined && "command" in check && portOnly([check.command].flat().join(" "))) {
      found.push(`rule 4: the health check on ${service.key} only tests that a port opens; use the app's own check`);
    }
    if (typeof service.startCommand === "string" && !viaShell.test(service.startCommand) && shellSyntax.test(service.startCommand)) {
      found.push(`rule 13: the start command on ${service.key} needs a shell; wrap it in sh -c '…'`);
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

  const used = new Set<TemplateFeature>();
  for (const service of spec.services) {
    if (service.public?.login !== undefined) used.add("login");
    if (service.source.kind === "repository") used.add("repository");
    if ((service.domains ?? []).length > 0) used.add("domains");
    if (service.cpuLimit !== undefined || service.memLimit !== undefined) used.add("limits");
  }
  const requires = new Set(spec.requires ?? []);
  for (const feature of requires) {
    if (!used.has(feature)) {
      found.push(`rule 14: requires lists ${feature}, which no service uses`);
    }
  }
  for (const feature of used) {
    if (!requires.has(feature)) {
      found.push(`rule 14: a service uses ${feature}; add it to requires`);
    }
  }

  const steps = meta.firstSteps ?? [];
  if (spec.services.some((service) => service.public !== undefined || (service.domains ?? []).length > 0) && steps.length === 0) {
    found.push("rule 15: a public service needs meta.firstSteps");
  }
  if (requires.has("login") && !steps.some((step) => step.includes("**Continue with Ployz**"))) {
    found.push("rule 15: meta.firstSteps doesn't say where to choose **Continue with Ployz**");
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

/**
 * What a member is, beyond its key: two variants that share a member agree on this, and differ only in its settings, so
 * moving an install between them adds and removes members but never renames, re-kinds or regenerates one.
 */
function members(spec: TemplateSpec): Map<string, string> {
  const found = new Map<string, string>();
  const generator = /^\s*\$\{\{\s*(?:secret|hex|base64|keypair)\s*\(.*\)\s*\}\}\s*$/;
  for (const service of spec.services) {
    const source = service.source.kind === "image" ? `image ${imageName(service.source.image)}` : `repository ${service.source.repository}`;
    found.set(`service ${service.key}`, source);
    for (const [name, entry] of Object.entries(service.env)) {
      found.set(`env ${name} on ${service.key}`, generator.test(entry.value) ? `generated ${entry.value.replace(/\s+/g, "")}` : "set");
    }
  }
  for (const volume of spec.volumes ?? []) {
    const mounts = volume.mounts.map((mount) => `${mount.service}:${mount.path}`).sort().join(", ");
    found.set(`volume ${volume.key}`, `${volume.sharedWrites ? "shared " : ""}mounted at ${mounts}`);
  }
  for (const config of spec.configs ?? []) {
    found.set(`config ${config.key}`, `files ${config.files.map((file) => file.name).sort().join(", ")}`);
  }
  for (const input of spec.inputs ?? []) {
    found.set(`input ${input.key}`, input.kind);
  }
  return found;
}

/** Rule 16: every pair of variants agrees on each member they share. */
function checkVariants(exported: TemplateVariants): string[] {
  const found: string[] = [];
  const all = exported.variants.map((variant) => ({ id: variant.id, members: members(variant.spec) }));
  all.forEach((one, i) => {
    for (const other of all.slice(i + 1)) {
      for (const [key, kind] of one.members) {
        const theirs = other.members.get(key);
        if (theirs !== undefined && theirs !== kind) {
          found.push(`rule 16: ${key} is ${kind} in ${one.id} but ${theirs} in ${other.id}`);
        }
      }
    }
  });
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
  const mod = (await import(pathToFileURL(join(folder, "template.ts")).href)) as { default: TemplateSpec | TemplateVariants; meta?: TemplateMeta };
  const readme = await readFile(join(folder, "README.md"), "utf8");
  const exported = mod.default;
  const violations =
    "variants" in exported
      ? [
          ...new Set(exported.variants.flatMap((variant) => check(variant.spec, mod.meta ?? {}, readme).map((v) => `${variant.id}: ${v}`))),
          ...checkVariants(exported),
        ]
      : check(exported, mod.meta ?? {}, readme);
  for (const violation of violations) {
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
