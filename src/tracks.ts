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
} as const satisfies Record<string, Engine>;

export type EngineId = keyof typeof tracks;
export type Version<E extends EngineId> = (typeof tracks)[E]["lines"][number]["version"];

/** A line's variant id: its version as one DNS label, such as "8-4", since Ployz refuses a dot there. */
export function variantId(version: string): string {
  return version.replace(/\./g, "-");
}

/**
 * An exact upstream release an app template holds a data store at, because the app breaks on a later patch of the line.
 * It's the one way around rule 5's tracks, so it carries why and where upstream says so, and `pnpm check` fails it once
 * its line leaves src/tracks.ts.
 */
export interface Pin<E extends EngineId> {
  /** A full release of one of the engine's lines, such as "26.3.62.3" on line "26.3". */
  readonly version: `${Version<E>}.${number}` | `${Version<E>}.${number}.${number}`;
  /** Why the app can't run the line's newer patches, in a sentence. */
  readonly reason: string;
  /** Upstream issues, changes or files that show it, as https URLs. */
  readonly upstream: readonly [string, ...string[]];
}

const registry = new Map<string, Pin<EngineId>>();

/** Whether a template holds `image` at a `Pin`, as only `pinned()` records it. `pnpm check` reads this. */
export function isPinned(image: string): boolean {
  return registry.has(image);
}

/** Every pinned image of `engine` with its pin. */
export function pinsOf<E extends EngineId>(engine: E): [string, Pin<E>][] {
  return [...registry].filter(([image]) => image.startsWith(`${tracks[engine].image}:`)) as [string, Pin<E>][];
}

/** The image that runs `pin` of `engine`, after checking the pin is a release of a listed line with a reason and links. */
export function pinned<E extends EngineId>(engine: E, pin: Pin<E>): string {
  const { image, lines } = tracks[engine] as Engine;
  if (!lines.some((each) => new RegExp(`^${each.version.replace(".", "\\.")}\\.\\d+(?:\\.\\d+)?$`).test(pin.version))) {
    throw new Error(`${engine} pin ${pin.version} isn't a release of a line in src/tracks.ts`);
  }
  if (pin.reason.trim().length < 20) {
    throw new Error(`${engine} pin ${pin.version} needs a reason`);
  }
  if (!pin.upstream.every((url) => /^https:\/\/\S+$/.test(url))) {
    throw new Error(`${engine} pin ${pin.version} needs upstream https links`);
  }
  const full = `${image}:${pin.version}`;
  registry.set(full, pin);
  return full;
}

/** The line `version` names, or the engine's default, with the image that runs it. */
export function line<E extends EngineId>(engine: E, version?: Version<E>): Line & { id: string; image: string } {
  const { image, lines } = tracks[engine] as Engine;
  const found = version === undefined ? lines[0] : lines.find((each) => each.version === version);
  if (found === undefined) {
    throw new Error(`${engine} has no line ${version} in src/tracks.ts`);
  }
  return { ...found, id: variantId(found.version), image: `${image}:${found.version}` };
}
