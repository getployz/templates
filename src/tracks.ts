/**
 * The upstream lines each data-store helper and template may run, the default first. A line is listed only while
 * upstream publishes the last day it ships fixes for it, so innovation, rapid and preview lines, which end whenever the
 * next one ships, never appear. `pnpm check` (STANDARDS.md rule 5) fails a line past its `endOfSupport`, a default that
 * isn't the line supported longest, and an image of one of these engines whose tag isn't listed here.
 */
export interface Line {
  /** The helper's `version` and the image tag: a major or minor track that picks up upstream's patch releases, such as "8.4". */
  readonly version: string;
  /** The last day upstream ships fixes for the line, as YYYY-MM-DD. */
  readonly endOfSupport: string;
}

export interface Engine {
  /** The product name a variant is called by, such as "PostgreSQL". */
  readonly name: string;
  /** The image every line runs, without its tag. */
  readonly image: string;
  /** What follows the version in the image tag, for a publisher whose tracks aren't bare versions, such as "-latest". */
  readonly tagSuffix?: string;
  /** Upstream's page that publishes each line's end of support. */
  readonly source: string;
  /** Every line offered for new installs, the default first. */
  readonly lines: readonly [Line, ...Line[]];
}

export const tracks = {
  postgres: {
    name: "PostgreSQL",
    image: "ghcr.io/railwayapp-templates/postgres-ssl",
    source: "https://www.postgresql.org/support/versioning/",
    lines: [
      { version: "18", endOfSupport: "2030-11-14" },
      { version: "17", endOfSupport: "2029-11-08" },
      { version: "16", endOfSupport: "2028-11-09" },
      { version: "15", endOfSupport: "2027-11-11" },
    ],
  },
  mysql: {
    name: "MySQL",
    image: "mysql",
    source: "https://www.oracle.com/us/support/library/lifetime-support-technology-069183.pdf",
    lines: [
      { version: "9.7", endOfSupport: "2034-04-30" },
      { version: "8.4", endOfSupport: "2032-04-30" },
    ],
  },
  mariadb: {
    name: "MariaDB",
    image: "mariadb",
    source: "https://mariadb.org/about/#maintenance-policy",
    lines: [
      { version: "12.3", endOfSupport: "2029-06-12" },
      { version: "11.8", endOfSupport: "2028-06-04" },
      { version: "11.4", endOfSupport: "2029-05-29" },
      { version: "10.11", endOfSupport: "2028-02-16" },
    ],
  },
  mongodb: {
    name: "MongoDB",
    image: "mongo",
    source: "https://www.mongodb.com/legal/support-policy/lifecycles",
    lines: [
      { version: "9.0", endOfSupport: "2031-10-31" },
      { version: "8.0", endOfSupport: "2029-10-31" },
      { version: "7.0", endOfSupport: "2027-08-31" },
    ],
  },
  redis: {
    name: "Redis",
    image: "redis",
    source: "https://redis.io/docs/latest/operate/rs/installing-upgrading/product-lifecycle/",
    lines: [
      { version: "8.2", endOfSupport: "2030-09-01" },
      { version: "7.2", endOfSupport: "2029-12-01" },
    ],
  },
  valkey: {
    name: "Valkey",
    image: "valkey/valkey",
    source: "https://valkey.io/topics/releases/",
    lines: [
      { version: "9.2", endOfSupport: "2031-11-19" },
      { version: "8.1", endOfSupport: "2030-03-31" },
    ],
  },
  clickhouse: {
    name: "ClickHouse",
    image: "clickhouse/clickhouse-server",
    source: "https://clickhouse.com/docs/faq/operations/production",
    lines: [
      { version: "26.8", endOfSupport: "2027-08-27" },
      { version: "26.3", endOfSupport: "2027-03-26" },
    ],
  },
  mssql: {
    name: "SQL Server",
    image: "mcr.microsoft.com/mssql/server",
    tagSuffix: "-latest",
    source: "https://learn.microsoft.com/en-us/lifecycle/products/?terms=sql%20server",
    lines: [
      { version: "2025", endOfSupport: "2036-01-07" },
      { version: "2022", endOfSupport: "2033-01-11" },
    ],
  },
} as const satisfies Record<string, Engine>;

export type EngineId = keyof typeof tracks;
export type Version<E extends EngineId> = (typeof tracks)[E]["lines"][number]["version"];

/** A line's variant id: its version as one DNS label, such as "8-4", since Ployz refuses a dot there. */
export function variantId(version: string): string {
  return version.replace(/\./g, "-");
}

/** The line `version` names, or the engine's default, with the image that runs it. */
export function line<E extends EngineId>(engine: E, version?: Version<E>): Line & { id: string; image: string } {
  const { image, lines, tagSuffix } = tracks[engine] as Engine;
  const found = version === undefined ? lines[0] : lines.find((each) => each.version === version);
  if (found === undefined) {
    throw new Error(`${engine} has no line ${version} in src/tracks.ts`);
  }
  return { ...found, id: variantId(found.version), image: `${image}:${lineTag(found, tagSuffix)}` };
}

/** The image tag that runs `line`: its version, then the engine's `tagSuffix`. */
export function lineTag(each: Line, tagSuffix?: string): string {
  return `${each.version}${tagSuffix ?? ""}`;
}
