import type {
  TemplateConfig,
  TemplateConfigFile,
  TemplateEnvEntry,
  TemplateGroup,
  TemplateHealthcheck,
  TemplateInput,
  TemplateLogin,
  TemplateMount,
  TemplateService,
  TemplateSpec,
  TemplateVolume,
} from "./ployz.ts";
import { line, tracks, variantId, type EngineId, type Line, type Version } from "./tracks.ts";

export type * from "./ployz.ts";

export type EnvInput = string | TemplateEnvEntry;

/**
 * A public service keeps the app's own login unless the Ployz login replaces it: the app signs people in from
 * `login.userHeader`, or `appAuthOff` says how the template turns the app's own auth off. `appAuthOff` is for the reader
 * and isn't published.
 */
export type PublicOptions = { port?: number } & (
  | { login?: never; appAuthOff?: never }
  | { login: Extract<TemplateLogin, object> & { userHeader: string }; appAuthOff?: never }
  | { login: TemplateLogin; appAuthOff: string }
);

export interface ServiceOptions extends Omit<TemplateService, "key" | "source" | "build" | "healthcheck" | "public" | "env"> {
  image: string;
  /**
   * The app's own check (rule 4). `"none"` only for an image that can run no check at all, listed with why in
   * `noHealthcheck` in scripts/standards.ts.
   */
  healthcheck: TemplateHealthcheck | "none";
  public?: PublicOptions;
  env?: Record<string, EnvInput>;
}

/** A Service made by `service()`, with a health check unless its image can't run one, which `pnpm check` enforces (rule 4). */
export type CheckedService = TemplateService & { healthcheck?: TemplateHealthcheck };

/** Brackets the call number `pnpm check` appends to each generated value while tracing (rule 19). */
export const generatedMark = "\u2063";
let generatedCalls = 0;
let tracing = false;

/** While on, each generated value carries its own call number, so `pnpm check` can tell one value used twice from two. */
export function traceGenerated(on: boolean): void {
  tracing = on;
}

function generated(value: string): string {
  return tracing ? `${value}${generatedMark}${++generatedCalls}${generatedMark}` : value;
}

export function secret(length: number, charset = "a-zA-Z0-9"): string {
  return generated(`\${{ secret(${length}, "${charset}") }}`);
}

export function hex(bytes: number): string {
  return secret(bytes * 2, "0-9a-f");
}

export function base64(bytes: number): string {
  if (bytes <= 0 || bytes % 3 !== 0) {
    throw new Error(`base64(bytes) requires a positive multiple of 3 for unpadded output; got ${bytes}`);
  }
  return secret((bytes / 3) * 4, "A-Za-z0-9+/");
}

/** A random version 4 UUID, made and sealed at install like `secret()`. */
export function uuid(): string {
  return generated("${{ uuid() }}");
}

/**
 * An Ed25519 private key, sealed like `secret()`. Its public key lands in the plain variable `publicVar` of the same
 * Service, so other Services reference it as `${{ service.publicVar }}`.
 */
export function keypair(publicVar: string, encoding: "base64url" | "base64" | "hex" = "base64url"): string {
  return generated(
    encoding === "base64url" ? `\${{ keypair("ed25519", "${publicVar}") }}` : `\${{ keypair("ed25519", "${publicVar}", "${encoding}") }}`,
  );
}

export function ref(serviceKey: string, key: string): string {
  return `\${{ ${serviceKey}.${key} }}`;
}

export function inputRef(key: string): string {
  return `\${{ inputs.${key} }}`;
}

/**
 * Rules a string or secret input's value must meet, checked by the install form and the CLI before anything is staged:
 * `pattern` must match the whole value, in the regex syntax Rust and JavaScript share. An optional input left empty
 * passes.
 */
export type TextRules = Pick<TemplateInput, "minLength" | "maxLength" | "pattern" | "format">;

function textRules(opts: TextRules): TextRules {
  return {
    ...(opts.minLength !== undefined ? { minLength: opts.minLength } : {}),
    ...(opts.maxLength !== undefined ? { maxLength: opts.maxLength } : {}),
    ...(opts.pattern !== undefined ? { pattern: opts.pattern } : {}),
    ...(opts.format !== undefined ? { format: opts.format } : {}),
  };
}

export const input = {
  string(key: string, opts: { label: string; hint?: string; required?: boolean; default?: string } & TextRules): TemplateInput {
    return { key, label: opts.label, kind: "string", required: opts.required ?? false, ...(opts.hint !== undefined ? { hint: opts.hint } : {}), ...(opts.default !== undefined ? { default: opts.default } : {}), ...textRules(opts) };
  },
  number(key: string, opts: { label: string; hint?: string; required?: boolean; default?: number; min?: number; max?: number }): TemplateInput {
    return { key, label: opts.label, kind: "number", required: opts.required ?? false, ...(opts.hint !== undefined ? { hint: opts.hint } : {}), ...(opts.default !== undefined ? { default: opts.default } : {}), ...(opts.min !== undefined ? { min: opts.min } : {}), ...(opts.max !== undefined ? { max: opts.max } : {}) };
  },
  boolean(key: string, opts: { label: string; hint?: string; required?: boolean; default?: boolean }): TemplateInput {
    return { key, label: opts.label, kind: "boolean", required: opts.required ?? false, ...(opts.hint !== undefined ? { hint: opts.hint } : {}), ...(opts.default !== undefined ? { default: opts.default } : {}) };
  },
  select(key: string, opts: { label: string; hint?: string; required?: boolean; default?: string; options: string[] }): TemplateInput {
    return { key, label: opts.label, kind: "select", required: opts.required ?? false, options: opts.options, ...(opts.hint !== undefined ? { hint: opts.hint } : {}), ...(opts.default !== undefined ? { default: opts.default } : {}) };
  },
  secret(key: string, opts: { label: string; hint?: string; required?: boolean } & TextRules): TemplateInput {
    return { key, label: opts.label, kind: "secret", required: opts.required ?? true, ...(opts.hint !== undefined ? { hint: opts.hint } : {}), ...textRules(opts) };
  },
};

export function service(key: string, opts: ServiceOptions): CheckedService {
  const { image, env: authored, public: publicOptions, healthcheck, ...settings } = opts;
  const env: Record<string, TemplateEnvEntry> = {};
  for (const [envKey, entry] of Object.entries(authored ?? {})) {
    env[envKey] = typeof entry === "string" ? { value: entry } : entry;
  }
  const published = publicOptions === undefined
    ? {}
    : {
        public: {
          ...(publicOptions.port !== undefined ? { port: publicOptions.port } : {}),
          ...(publicOptions.login !== undefined ? { login: publicOptions.login } : {}),
        },
      };
  return { key, source: { kind: "image", image }, ...settings, ...(healthcheck === "none" ? {} : { healthcheck }), ...published, env };
}

export function volume(key: string, mounts: TemplateMount[], opts?: { sizeGb?: number; sharedWrites?: boolean }): TemplateVolume {
  return {
    key,
    mounts,
    ...(opts?.sizeGb !== undefined ? { sizeGb: opts.sizeGb } : {}),
    ...(opts?.sharedWrites !== undefined ? { sharedWrites: opts.sharedWrites } : {}),
  };
}

export function config(key: string, files: TemplateConfigFile[], mounts: TemplateMount[]): TemplateConfig {
  return { key, files, mounts };
}

export function group(name: string, members: string[], children: TemplateGroup[] = []): TemplateGroup {
  return { name, members, children };
}

/** One build of a template a person picks at install: a complete spec of its own. */
export interface TemplateVariantSpec {
  /** Shown in the variant picker, e.g. "Queue with workers". */
  readonly name: string;
  /** One line on when to pick it. */
  readonly description: string;
  readonly spec: TemplateSpec;
}

/** A template built as several complete specs, one per variant, from one `default`. */
export interface TemplateVariants {
  readonly default: string;
  /** Each variant's spec, named and stamped with its variant id, the default first. */
  readonly variants: readonly (TemplateVariantSpec & { readonly id: string; readonly spec: TemplateSpec & { variant: string } })[];
}

/**
 * A template with variants, such as n8n alone or in queue mode. Every variant is a complete flat spec with the same id
 * and version, and the build publishes each; there are no conditionals in a spec. Variants keep the members they share
 * identical in key and kind (`pnpm check`, rule 16), so a later move between them only adds or removes members.
 */
export function variants<Id extends string>(opts: { default: NoInfer<Id>; variants: Record<Id, TemplateVariantSpec> }): TemplateVariants {
  const ids = Object.keys(opts.variants) as Id[];
  const ordered = [opts.default, ...ids.filter((id) => id !== opts.default)];
  return {
    default: opts.default,
    variants: ordered.map((id) => {
      const { name, description, spec } = opts.variants[id];
      const services = spec.services.map((service) => {
        const stamp = service.template;
        return stamp !== undefined && stamp.id === spec.id ? { ...service, template: { ...stamp, variant: id } } : service;
      });
      return { id, name, description, spec: { ...spec, variant: id, services } };
    }),
  };
}

/**
 * A data-store template offering each line of `engine` in src/tracks.ts as a variant whose id is the line's, the default
 * first. `build` returns one line's complete spec.
 */
export function trackVariants<E extends EngineId>(engine: E, build: (version: Version<E>) => TemplateSpec): TemplateVariants {
  const { name, lines } = tracks[engine];
  const until = (each: Line) =>
    new Date(`${each.endOfSupport}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const built = variants({
    default: variantId(lines[0].version),
    variants: Object.fromEntries(
      lines.map((each: Line, i) => [
        variantId(each.version),
        {
          name: `${name} ${each.version}`,
          description: `${i === 0 ? "Recommended for new installs. " : ""}Upstream ships fixes for it until ${until(each)}.`,
          spec: build(each.version as Version<E>),
        },
      ]),
    ),
  });
  return { ...built, variants: lines.map((each: Line) => built.variants.find((variant) => variant.id === variantId(each.version))!) };
}

/**
 * A catalog template. Ployz ignores fields it doesn't know, so an optional field needs nothing more; a field whose
 * meaning a reader must implement goes with its feature in `requires`, and a Ployz without that feature hides the
 * template. Its own services' stamps take its version, so a helper's stamp follows a bump of the helper's template.
 */
export function template(
  spec: Omit<TemplateSpec, "id" | "version" | "services"> & { id: string; version: number; services: CheckedService[] },
): TemplateSpec {
  const services = spec.services.map((service) =>
    service.template?.id === spec.id ? { ...service, template: { ...service.template, version: spec.version } } : service,
  );
  return { ...spec, services };
}

/**
 * A shared building block: its service with what it mounts, and `env`, the references other services read, such as
 * `db.env.DATABASE_URL` for `${{ postgres.DATABASE_URL }}`. A name `env` doesn't have fails `tsc`.
 */
export interface Bundle<Env extends string> {
  service: CheckedService;
  volumes: TemplateVolume[];
  configs: TemplateConfig[];
  env: Record<Env, string>;
}

const DATABASE_PASSWORD = secret(32, "a-zA-Z");
const PRIVATE_HOST = "${{ PLOYZ_PRIVATE_DOMAIN }}";

function exportedEnv(entries: Record<string, string>): Record<string, TemplateEnvEntry> {
  const out: Record<string, TemplateEnvEntry> = {};
  for (const [k, v] of Object.entries(entries)) {
    out[k] = { value: v, exported: true };
  }
  return out;
}

function refs<Env extends string>(key: string, vars: Record<Env, string>): Record<Env, string> {
  const out = {} as Record<Env, string>;
  for (const [name, variable] of Object.entries(vars) as [Env, string][]) {
    out[name] = ref(key, variable);
  }
  return out;
}

function sized(sizeGb: number | undefined): { sizeGb?: number } | undefined {
  return sizeGb !== undefined ? { sizeGb } : undefined;
}

/**
 * Immich's build of PostgreSQL with the VectorChord and pgvector extensions, VectorChord preloaded. Its tags name the
 * extension versions after the Postgres major and are rebuilt for Postgres patch releases; there is no floating tag, so
 * a new extension release is a change here.
 */
const VECTORCHORD_IMAGE = "ghcr.io/immich-app/postgres";
const VECTORCHORD_TAG = "vectorchord1.5.0-pgvector0.8.7";

/**
 * PostgreSQL on `version`, a line in src/tracks.ts (its default when unset), with a generated password. `settings`
 * become `-c name=value` server flags, for an app that needs one raised. `vectorchord` runs the same line with the
 * VectorChord and pgvector extensions (Immich needs them); that build isn't the postgres template, so it carries no stamp.
 * `locale` sets the cluster's collation and character type, with UTF-8, when it's first created (Synapse needs `C`).
 * `databases` creates more databases beside `database` when the cluster is first created, for a second app that keeps
 * its own (Formbricks' SpiceDB and Hub); an existing cluster doesn't get them. Its init config replaces the image's
 * /docker-entrypoint-initdb.d.
 */
export function postgres(
  key = "postgres",
  opts?: {
    version?: Version<"postgres">;
    database?: string;
    user?: string;
    volumeKey?: string;
    settings?: Record<string, string>;
    vectorchord?: boolean;
    locale?: string;
    databases?: string[];
  },
): Bundle<"DATABASE_URL" | "PGHOST" | "PGPORT" | "PGUSER" | "PGPASSWORD" | "PGDATABASE"> {
  const track = line("postgres", opts?.version);
  const vectorchord = opts?.vectorchord === true;
  const db = opts?.database ?? "ployz";
  const user = opts?.user ?? "postgres";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const settings = Object.entries(opts?.settings ?? {});
  const configFile = vectorchord ? ["-c", "config_file=/etc/postgresql/postgresql.conf"] : [];
  return {
    service: service(key, {
      image: vectorchord ? `${VECTORCHORD_IMAGE}:${track.version}-${VECTORCHORD_TAG}` : track.image,
      ...(vectorchord ? {} : { template: { id: "postgres", version: 4, variant: track.id } }),
      ...(settings.length
        ? {
            startCommand: [
              "postgres",
              ...configFile,
              "-p",
              "5432",
              "-c",
              "listen_addresses=*",
              ...settings.flatMap(([k, v]) => ["-c", `${k}=${v}`]),
            ],
            replaceEntrypoint: false,
          }
        : {}),
      healthcheck: { command: ["pg_isready", "-h", "127.0.0.1", "-p", "5432"] },
      env: exportedEnv({
        POSTGRES_USER: user,
        POSTGRES_PASSWORD: DATABASE_PASSWORD,
        POSTGRES_DB: db,
        ...(opts?.locale !== undefined ? { POSTGRES_INITDB_ARGS: `--encoding=UTF8 --locale=${opts.locale}` } : {}),
        PGDATA: "/var/lib/postgresql/data/pgdata",
        ...(vectorchord ? {} : { SSL_CERT_DAYS: "820" }),
        PGUSER: "${{ POSTGRES_USER }}",
        PGPASSWORD: "${{ POSTGRES_PASSWORD }}",
        PGDATABASE: "${{ POSTGRES_DB }}",
        PGHOST: PRIVATE_HOST,
        PGPORT: "5432",
        DATABASE_URL: `postgresql://\${{ PGUSER }}:\${{ POSTGRES_PASSWORD }}@${PRIVATE_HOST}:5432/\${{ PGDATABASE }}`,
      }),
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/postgresql/data" }])],
    configs: opts?.databases?.length
      ? [
          config(
            `${key}-init`,
            [{ name: "databases.sql", content: opts.databases.map((name) => `CREATE DATABASE "${name}";\n`).join("") }],
            [{ service: key, path: "/docker-entrypoint-initdb.d" }],
          ),
        ]
      : [],
    env: refs(key, {
      DATABASE_URL: "DATABASE_URL",
      PGHOST: "PGHOST",
      PGPORT: "PGPORT",
      PGUSER: "PGUSER",
      PGPASSWORD: "POSTGRES_PASSWORD",
      PGDATABASE: "PGDATABASE",
    }),
  };
}

/** Redis on `version`, a line in src/tracks.ts (its default when unset), with a password and its data saved to a volume. */
export function redis(
  key = "redis",
  opts?: { version?: Version<"redis">; volumeKey?: string },
): Bundle<"REDIS_URL" | "REDISHOST" | "REDISPORT" | "REDISUSER" | "REDISPASSWORD"> {
  const track = line("redis", opts?.version);
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: track.image,
      template: { id: "redis", version: 4, variant: track.id },
      startCommand: `sh -c 'exec docker-entrypoint.sh redis-server --requirepass "$REDIS_PASSWORD" --save 60 1 --dir /data'`,
      healthcheck: { command: `redis-cli -h 127.0.0.1 -a "$REDIS_PASSWORD" --no-auth-warning ping | grep -q PONG` },
      env: exportedEnv({
        REDIS_PASSWORD: DATABASE_PASSWORD,
        REDISUSER: "default",
        REDISPASSWORD: "${{ REDIS_PASSWORD }}",
        REDISHOST: PRIVATE_HOST,
        REDISPORT: "6379",
        REDIS_URL: "redis://${{ REDISUSER }}:${{ REDIS_PASSWORD }}@${{ REDISHOST }}:${{ REDISPORT }}",
      }),
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }])],
    configs: [],
    env: refs(key, {
      REDIS_URL: "REDIS_URL",
      REDISHOST: "REDISHOST",
      REDISPORT: "REDISPORT",
      REDISUSER: "REDISUSER",
      REDISPASSWORD: "REDIS_PASSWORD",
    }),
  };
}

/**
 * Valkey, the open-source Redis fork, on `version`, a line in src/tracks.ts (its default when unset), with a generated
 * password and AOF plus RDB snapshots on its volume. `env` has the same names as `redis()`'s, so a template switches by
 * swapping the helper.
 */
export function valkey(
  key = "valkey",
  opts?: { version?: Version<"valkey">; volumeKey?: string },
): Bundle<"REDIS_URL" | "REDISHOST" | "REDISPORT" | "REDISUSER" | "REDISPASSWORD"> {
  const track = line("valkey", opts?.version);
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: track.image,
      template: { id: "valkey", version: 2, variant: track.id },
      startCommand: `sh -c 'exec docker-entrypoint.sh valkey-server --requirepass "$VALKEY_PASSWORD" --appendonly yes --save 60 1 --dir /data'`,
      healthcheck: { command: `valkey-cli -h 127.0.0.1 -a "$VALKEY_PASSWORD" --no-auth-warning ping | grep -q PONG` },
      env: exportedEnv({
        VALKEY_PASSWORD: DATABASE_PASSWORD,
        VALKEYUSER: "default",
        VALKEYPASSWORD: "${{ VALKEY_PASSWORD }}",
        VALKEYHOST: PRIVATE_HOST,
        VALKEYPORT: "6379",
        VALKEY_URL: "redis://${{ VALKEYUSER }}:${{ VALKEY_PASSWORD }}@${{ VALKEYHOST }}:${{ VALKEYPORT }}",
      }),
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }])],
    configs: [],
    env: refs(key, {
      REDIS_URL: "VALKEY_URL",
      REDISHOST: "VALKEYHOST",
      REDISPORT: "VALKEYPORT",
      REDISUSER: "VALKEYUSER",
      REDISPASSWORD: "VALKEY_PASSWORD",
    }),
  };
}

/**
 * Dragonfly, a multi-threaded Redis-compatible store, with a generated password and a snapshot of its data written to
 * its volume every minute and on shutdown. Its flags come from `DFLY_` variables, so the image's entrypoint runs as
 * shipped. `env` has the same names as `redis()`'s, so a template switches by swapping the helper.
 */
export function dragonfly(
  key = "dragonfly",
  opts?: { sizeGb?: number; volumeKey?: string },
): Bundle<"REDIS_URL" | "REDISHOST" | "REDISPORT" | "REDISUSER" | "REDISPASSWORD"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "ghcr.io/dragonflydb/dragonfly:v2.2.1",
      template: { id: "dragonfly", version: 1 },
      healthcheck: { command: `redis-cli -h 127.0.0.1 -a "$DRAGONFLY_PASSWORD" --no-auth-warning ping | grep -q PONG` },
      env: {
        DFLY_requirepass: "${{ DRAGONFLY_PASSWORD }}",
        DFLY_dir: "/data",
        DFLY_dbfilename: "dump",
        DFLY_snapshot_cron: "* * * * *",
        ...exportedEnv({
          DRAGONFLY_PASSWORD: DATABASE_PASSWORD,
          DRAGONFLYUSER: "default",
          DRAGONFLYHOST: PRIVATE_HOST,
          DRAGONFLYPORT: "6379",
          DRAGONFLY_URL: "redis://${{ DRAGONFLYUSER }}:${{ DRAGONFLY_PASSWORD }}@${{ DRAGONFLYHOST }}:${{ DRAGONFLYPORT }}",
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, {
      REDIS_URL: "DRAGONFLY_URL",
      REDISHOST: "DRAGONFLYHOST",
      REDISPORT: "DRAGONFLYPORT",
      REDISUSER: "DRAGONFLYUSER",
      REDISPASSWORD: "DRAGONFLY_PASSWORD",
    }),
  };
}

/**
 * MongoDB on `version`, a line in src/tracks.ts (its default when unset), with a generated root password.
 * `replicaSet` runs it as a one-member replica set named `rs0`, for apps that need change streams or transactions
 * (Rocket.Chat). The health check initiates the set on the first start and passes once this member is primary. The member
 * is recorded as 127.0.0.1, because the private domain resolves only once the service is healthy, so clients connect
 * with `directConnection=true` rather than `replicaSet=`. The key file that a replica set's auth needs is generated.
 */
export function mongodb(
  key = "mongodb",
  opts?: { version?: Version<"mongodb">; user?: string; volumeKey?: string; replicaSet?: boolean },
): Bundle<"MONGO_URL" | "MONGOHOST" | "MONGOPORT" | "MONGOUSER" | "MONGOPASSWORD"> {
  const track = line("mongodb", opts?.version);
  const user = opts?.user ?? "mongo";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const replicaSet = opts?.replicaSet === true ? "rs0" : undefined;
  const auth = `-u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin`;
  const keyFile = "/tmp/mongo-keyfile";
  return {
    service: service(key, {
      image: track.image,
      template: { id: "mongodb", version: 5, variant: track.id },
      ...(replicaSet === undefined
        ? {
            startCommand: "mongod --setParameter diagnosticDataCollectionEnabled=false",
            healthcheck: { command: `mongosh --quiet --host 127.0.0.1 --eval "db.adminCommand('ping').ok" | grep -q 1` },
          }
        : {
            startCommand: `sh -c 'rm -f ${keyFile} && printf %s "$MONGO_REPLICA_KEY" > ${keyFile} && chown mongodb:mongodb ${keyFile} && chmod 400 ${keyFile} && exec docker-entrypoint.sh mongod --replSet ${replicaSet} --keyFile ${keyFile} --setParameter diagnosticDataCollectionEnabled=false'`,
            healthcheck: {
              command: `mongosh --quiet --host 127.0.0.1 ${auth} --eval 'try { rs.status() } catch (e) { rs.initiate({ _id: "${replicaSet}", members: [{ _id: 0, host: "127.0.0.1:27017" }] }) } db.hello().isWritablePrimary' | grep -q true`,
              timeoutSeconds: 120,
            },
          }),
      env: {
        ...exportedEnv({
          MONGO_INITDB_ROOT_USERNAME: user,
          MONGO_INITDB_ROOT_PASSWORD: DATABASE_PASSWORD,
          MONGOUSER: "${{ MONGO_INITDB_ROOT_USERNAME }}",
          MONGOPASSWORD: "${{ MONGO_INITDB_ROOT_PASSWORD }}",
          MONGOHOST: PRIVATE_HOST,
          MONGOPORT: "27017",
          MONGO_URL: `mongodb://\${{ MONGO_INITDB_ROOT_USERNAME }}:\${{ MONGO_INITDB_ROOT_PASSWORD }}@${PRIVATE_HOST}:27017`,
        }),
        ...(replicaSet === undefined ? {} : { MONGO_REPLICA_KEY: { value: secret(256, "a-zA-Z0-9") } }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data/db" }])],
    configs: [],
    env: refs(key, {
      MONGO_URL: "MONGO_URL",
      MONGOHOST: "MONGOHOST",
      MONGOPORT: "MONGOPORT",
      MONGOUSER: "MONGOUSER",
      MONGOPASSWORD: "MONGO_INITDB_ROOT_PASSWORD",
    }),
  };
}

/**
 * MySQL on `version`, a line in src/tracks.ts (its default when unset), with a generated root password. Every line
 * authenticates with caching_sha2_password; 8.4 ships mysql_native_password disabled and 9.x without it.
 */
export function mysql(
  key = "mysql",
  opts?: { version?: Version<"mysql">; database?: string; volumeKey?: string },
): Bundle<"MYSQL_URL" | "MYSQLHOST" | "MYSQLPORT" | "MYSQLUSER" | "MYSQLPASSWORD" | "MYSQLDATABASE"> {
  const track = line("mysql", opts?.version);
  const db = opts?.database ?? "ployz";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: track.image,
      template: { id: "mysql", version: 5, variant: track.id },
      startCommand: "mysqld --innodb-use-native-aio=0 --disable-log-bin --performance_schema=0",
      healthcheck: { command: `mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD" --silent` },
      env: exportedEnv({
        MYSQL_ROOT_PASSWORD: DATABASE_PASSWORD,
        MYSQL_DATABASE: db,
        MYSQLUSER: "root",
        MYSQLPASSWORD: "${{ MYSQL_ROOT_PASSWORD }}",
        MYSQLDATABASE: "${{ MYSQL_DATABASE }}",
        MYSQLHOST: PRIVATE_HOST,
        MYSQLPORT: "3306",
        MYSQL_URL: `mysql://\${{ MYSQLUSER }}:\${{ MYSQL_ROOT_PASSWORD }}@${PRIVATE_HOST}:3306/\${{ MYSQL_DATABASE }}`,
      }),
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/mysql" }])],
    configs: [],
    env: refs(key, {
      MYSQL_URL: "MYSQL_URL",
      MYSQLHOST: "MYSQLHOST",
      MYSQLPORT: "MYSQLPORT",
      MYSQLUSER: "MYSQLUSER",
      MYSQLPASSWORD: "MYSQL_ROOT_PASSWORD",
      MYSQLDATABASE: "MYSQL_DATABASE",
    }),
  };
}

/**
 * MariaDB on `version`, a line in src/tracks.ts (its default when unset), with a generated root password that may sign
 * in from any host. `settings` become `--name=value` server flags, for an app that needs its character set or isolation
 * changed. `env` has the same names as `mysql()`'s, so a template switches by swapping the helper.
 */
export function mariadb(
  key = "mariadb",
  opts?: { version?: Version<"mariadb">; database?: string; volumeKey?: string; sizeGb?: number; settings?: Record<string, string> },
): Bundle<"MYSQL_URL" | "MYSQLHOST" | "MYSQLPORT" | "MYSQLUSER" | "MYSQLPASSWORD" | "MYSQLDATABASE"> {
  const track = line("mariadb", opts?.version);
  const db = opts?.database ?? "ployz";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const settings = Object.entries(opts?.settings ?? {}).map(([k, v]) => `--${k}=${v}`);
  return {
    service: service(key, {
      image: track.image,
      template: { id: "mariadb", version: 1, variant: track.id },
      startCommand: ["mariadbd", "--innodb-use-native-aio=0", ...settings],
      replaceEntrypoint: false,
      healthcheck: { command: ["healthcheck.sh", "--connect", "--innodb_initialized"] },
      env: {
        MARIADB_AUTO_UPGRADE: "1",
        ...exportedEnv({
          MARIADB_ROOT_PASSWORD: DATABASE_PASSWORD,
          MARIADB_DATABASE: db,
          MARIADBUSER: "root",
          MARIADBPASSWORD: "${{ MARIADB_ROOT_PASSWORD }}",
          MARIADBDATABASE: "${{ MARIADB_DATABASE }}",
          MARIADBHOST: PRIVATE_HOST,
          MARIADBPORT: "3306",
          MARIADB_URL: `mysql://\${{ MARIADBUSER }}:\${{ MARIADB_ROOT_PASSWORD }}@${PRIVATE_HOST}:3306/\${{ MARIADB_DATABASE }}`,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/mysql" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, {
      MYSQL_URL: "MARIADB_URL",
      MYSQLHOST: "MARIADBHOST",
      MYSQLPORT: "MARIADBPORT",
      MYSQLUSER: "MARIADBUSER",
      MYSQLPASSWORD: "MARIADB_ROOT_PASSWORD",
      MYSQLDATABASE: "MARIADB_DATABASE",
    }),
  };
}

/**
 * Microsoft SQL Server on `version`, a line in src/tracks.ts (its default when unset), reachable only on the private
 * network. Clients sign in as `sa` with `password`, such as a secret input reference, or a generated one: SQL Server
 * refuses to start on a password without three of capital letters, small letters, digits and symbols, so a generated one
 * is 96 letters and digits. `edition` is the `MSSQL_PID` it runs as, Express (free for production) when unset; deploying
 * it accepts Microsoft's license terms for that edition. SQL Server takes 80% of the Server's memory unless capped, so
 * `memoryMb` caps it, 2048 when unset. On a fresh volume the image creates `database` once the server is up, and the
 * health check passes only when it exists. The image runs as `mssql`, and Docker's copy-up hands the empty volume to it.
 */
export function mssql(
  key = "mssql",
  opts?: { version?: Version<"mssql">; edition?: string; password?: string; database?: string; memoryMb?: number; sizeGb?: number; volumeKey?: string },
): Bundle<"MSSQL_CONNECTION_STRING" | "MSSQLHOST" | "MSSQLPORT" | "MSSQLUSER" | "MSSQLPASSWORD" | "MSSQLDATABASE"> {
  const track = line("mssql", opts?.version);
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: track.image,
      template: { id: "mssql", version: 1, variant: track.id },
      healthcheck: {
        command: `SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd -S 127.0.0.1 -U sa -C -b -d "$MSSQL_DB" -Q "SELECT 1"`,
        timeoutSeconds: 180,
      },
      env: {
        ACCEPT_EULA: "Y",
        MSSQL_PID: opts?.edition ?? "Express",
        MSSQL_MEMORY_LIMIT_MB: String(opts?.memoryMb ?? 2048),
        ...exportedEnv({
          MSSQL_SA_PASSWORD: opts?.password ?? secret(96, "a-zA-Z0-9"),
          MSSQL_DB: opts?.database ?? "ployz",
          MSSQLUSER: "sa",
          MSSQLPASSWORD: "${{ MSSQL_SA_PASSWORD }}",
          MSSQLDATABASE: "${{ MSSQL_DB }}",
          MSSQLHOST: PRIVATE_HOST,
          MSSQLPORT: "1433",
          MSSQL_CONNECTION_STRING: `Server=${PRIVATE_HOST};Database=\${{ MSSQL_DB }};User Id=sa;Password=\${{ MSSQL_SA_PASSWORD }};Encrypt=True;TrustServerCertificate=True`,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/opt/mssql" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, {
      MSSQL_CONNECTION_STRING: "MSSQL_CONNECTION_STRING",
      MSSQLHOST: "MSSQLHOST",
      MSSQLPORT: "MSSQLPORT",
      MSSQLUSER: "MSSQLUSER",
      MSSQLPASSWORD: "MSSQL_SA_PASSWORD",
      MSSQLDATABASE: "MSSQL_DB",
    }),
  };
}

/** Memcached with no auth and no volume, reachable only on the private network. */
export function memcached(key = "memcached", opts?: { itemSizeMb?: number }): Bundle<"MEMCACHED_HOST" | "MEMCACHED_PORT"> {
  return {
    service: service(key, {
      image: "memcached:1.6-alpine",
      startCommand: `memcached -I ${opts?.itemSizeMb ?? 1}M`,
      healthcheck: { command: "echo version | nc -w 1 127.0.0.1 11211 | grep -q VERSION" },
      env: exportedEnv({ MEMCACHED_HOST: PRIVATE_HOST, MEMCACHED_PORT: "11211" }),
    }),
    volumes: [],
    configs: [],
    env: refs(key, { MEMCACHED_HOST: "MEMCACHED_HOST", MEMCACHED_PORT: "MEMCACHED_PORT" }),
  };
}

const CLICKHOUSE_LISTEN = `<clickhouse>
    <listen_host>::</listen_host>
    <listen_host>0.0.0.0</listen_host>
    <listen_try>1</listen_try>
</clickhouse>
`;

const CLICKHOUSE_LOGS = `<clickhouse>
    <logger>
        <level>warning</level>
        <console>true</console>
    </logger>
    <metric_log remove="remove" />
    <asynchronous_metric_log remove="remove" />
    <query_metric_log remove="remove" />
    <text_log remove="remove" />
    <trace_log remove="remove" />
    <background_schedule_pool_log remove="remove" />
    <opentelemetry_span_log remove="remove" />
${["query_log", "query_thread_log", "query_views_log", "part_log", "error_log"]
  .map((table) => `    <${table}>\n        <ttl>event_date + INTERVAL 30 DAY DELETE</ttl>\n    </${table}>\n`)
  .join("")}</clickhouse>
`;

/**
 * ClickHouse on `version`, a line in src/tracks.ts (its default when unset), signed in as `user` (`default` when unset)
 * with `password` (generated when unset). `public` serves its HTTP interface on the service's public domain, which every
 * client reaches with that user and password. Its `config.d` keeps the image's listen settings and turns off the system
 * logs that ClickHouse keeps forever, giving the rest 30 days, as ClickHouse advises below 16 GB of memory. `configFile`
 * lands beside them in `config.d/server.xml`; `env` adds the app's own variables.
 */
export function clickhouse(
  key = "clickhouse",
  opts?: {
    version?: Version<"clickhouse">;
    user?: string;
    password?: string;
    public?: boolean;
    sizeGb?: number;
    configFile?: string;
    volumeKey?: string;
    configKey?: string;
    env?: Record<string, string>;
  },
): Bundle<"CLICKHOUSE_HOST" | "CLICKHOUSE_PORT" | "CLICKHOUSE_HTTP_PORT" | "CLICKHOUSE_USER" | "CLICKHOUSE_PASSWORD"> {
  const track = line("clickhouse", opts?.version);
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: track.image,
      template: { id: "clickhouse", version: 4, variant: track.id },
      healthcheck: { path: "/ping", port: 8123, timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 8123 } } : {}),
      env: {
        ...opts?.env,
        ...exportedEnv({
          CLICKHOUSE_USER: opts?.user ?? "default",
          CLICKHOUSE_PASSWORD: opts?.password ?? DATABASE_PASSWORD,
          CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT: "1",
          CLICKHOUSE_HOST: PRIVATE_HOST,
          CLICKHOUSE_PORT: "9000",
          CLICKHOUSE_HTTP_PORT: "8123",
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/clickhouse" }], sized(opts?.sizeGb))],
    configs: [
      config(
        opts?.configKey ?? `${key}-config`,
        [
          { name: "docker_related_config.xml", content: CLICKHOUSE_LISTEN },
          { name: "logs.xml", content: CLICKHOUSE_LOGS },
          ...(opts?.configFile !== undefined ? [{ name: "server.xml", content: opts.configFile }] : []),
        ],
        [{ service: key, path: "/etc/clickhouse-server/config.d" }],
      ),
    ],
    env: refs(key, {
      CLICKHOUSE_HOST: "CLICKHOUSE_HOST",
      CLICKHOUSE_PORT: "CLICKHOUSE_PORT",
      CLICKHOUSE_HTTP_PORT: "CLICKHOUSE_HTTP_PORT",
      CLICKHOUSE_USER: "CLICKHOUSE_USER",
      CLICKHOUSE_PASSWORD: "CLICKHOUSE_PASSWORD",
    }),
  };
}

/**
 * A single-node KRaft Kafka with no auth, reachable only on the private network. Each install generates its own
 * cluster ID: 22 base64url characters, never a leading `-`, which `kafka-storage format` would read as a flag.
 */
export function kafka(key = "kafka", opts?: { sizeGb?: number; volumeKey?: string; env?: Record<string, string> }): Bundle<"KAFKA_BROKERS"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "apache/kafka:4.4.0",
      template: { id: "kafka", version: 1 },
      healthcheck: {
        command: `KAFKA_HEAP_OPTS=-Xmx64m KAFKA_JVM_PERFORMANCE_OPTS="-XX:TieredStopAtLevel=1 -XX:+UseSerialGC" /opt/kafka/bin/kafka-broker-api-versions.sh --bootstrap-server 127.0.0.1:29092 >/dev/null`,
        timeoutSeconds: 120,
      },
      env: {
        KAFKA_NODE_ID: "1001",
        KAFKA_PROCESS_ROLES: "broker,controller",
        KAFKA_CONTROLLER_LISTENER_NAMES: "CONTROLLER",
        KAFKA_CONTROLLER_QUORUM_VOTERS: "1001@127.0.0.1:29093",
        KAFKA_LISTENERS: "PLAINTEXT://0.0.0.0:29092,EXTERNAL://0.0.0.0:9092,CONTROLLER://0.0.0.0:29093",
        KAFKA_ADVERTISED_LISTENERS: `PLAINTEXT://127.0.0.1:29092,EXTERNAL://${PRIVATE_HOST}:9092`,
        KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: "PLAINTEXT:PLAINTEXT,EXTERNAL:PLAINTEXT,CONTROLLER:PLAINTEXT",
        KAFKA_INTER_BROKER_LISTENER_NAME: "PLAINTEXT",
        KAFKA_OFFSETS_TOPIC_NUM_PARTITIONS: "1",
        KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: "1",
        KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: "1",
        KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: "1",
        KAFKA_LOG_DIRS: "/var/lib/kafka/data/logs",
        ...opts?.env,
        CLUSTER_ID: secret(22, "A-Za-z0-9_"),
        ...exportedEnv({ KAFKA_BROKERS: `${PRIVATE_HOST}:9092` }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/kafka/data" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { KAFKA_BROKERS: "KAFKA_BROKERS" }),
  };
}

type RabbitmqEnv = "RABBITMQ_HOST" | "RABBITMQ_PORT" | "RABBITMQ_USER" | "RABBITMQ_PASSWORD";
type RabbitmqOptions = { user?: string; public?: boolean; sizeGb?: number; volumeKey?: string };

/**
 * RabbitMQ with its management plugin, signed in as `user` (`rabbitmq` when unset) with `password` (generated when
 * unset). RabbitMQ creates that user only on its first start; later changes happen in the management UI. AMQP stays on
 * the private network; `public` serves the management UI on the service's public domain. The node name is fixed, since
 * RabbitMQ names its data directory after it and the container's hostname changes on each deploy. The health check runs
 * as the rabbitmq user: run as root before the server's first start, the CLI writes a root-owned Erlang cookie into the
 * volume, and the server then can't read it and exits. `RABBITMQ_URL` comes
 * only with a generated password: Ployz's catalog check installs without secret inputs, so a variable reading a
 * secret-input password reads as a broken reference there.
 */
export function rabbitmq(key?: string, opts?: RabbitmqOptions & { password?: undefined }): Bundle<RabbitmqEnv | "RABBITMQ_URL">;
export function rabbitmq(key: string, opts: RabbitmqOptions & { password: string }): Bundle<RabbitmqEnv>;
export function rabbitmq(key = "rabbitmq", opts?: RabbitmqOptions & { password?: string }): Bundle<RabbitmqEnv | "RABBITMQ_URL"> | Bundle<RabbitmqEnv> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const generated = opts?.password === undefined;
  const parts = {
    RABBITMQ_HOST: "RABBITMQ_HOST",
    RABBITMQ_PORT: "RABBITMQ_PORT",
    RABBITMQ_USER: "RABBITMQ_DEFAULT_USER",
    RABBITMQ_PASSWORD: "RABBITMQ_DEFAULT_PASS",
  };
  return {
    service: service(key, {
      image: "rabbitmq:4.4-management",
      template: { id: "rabbitmq", version: 1 },
      healthcheck: { command: ["gosu", "rabbitmq", "rabbitmq-diagnostics", "-q", "check_port_connectivity"], timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 15672 } } : {}),
      env: {
        RABBITMQ_NODENAME: "rabbit@localhost",
        ...exportedEnv({
          RABBITMQ_DEFAULT_USER: opts?.user ?? "rabbitmq",
          RABBITMQ_DEFAULT_PASS: opts?.password ?? DATABASE_PASSWORD,
          RABBITMQ_HOST: PRIVATE_HOST,
          RABBITMQ_PORT: "5672",
          ...(generated ? { RABBITMQ_URL: `amqp://\${{ RABBITMQ_DEFAULT_USER }}:\${{ RABBITMQ_DEFAULT_PASS }}@${PRIVATE_HOST}:5672` } : {}),
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/rabbitmq" }], sized(opts?.sizeGb))],
    configs: [],
    env: generated ? refs(key, { ...parts, RABBITMQ_URL: "RABBITMQ_URL" }) : refs(key, parts),
  };
}

/**
 * Meilisearch in production mode with a generated master key. Services in the project read `MEILI_URL` and
 * `MEILI_MASTER_KEY`; `public` also gives it a public address, which every client reaches with an API key.
 */
export function meilisearch(
  key = "meilisearch",
  opts?: { public?: boolean; sizeGb?: number; volumeKey?: string },
): Bundle<"MEILI_URL" | "MEILI_MASTER_KEY"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "getmeili/meilisearch:v1.60",
      template: { id: "meilisearch", version: 2 },
      healthcheck: { path: "/health", port: 7700, timeoutSeconds: 60 },
      ...(opts?.public === true ? { public: { port: 7700 } } : {}),
      env: {
        MEILI_ENV: "production",
        MEILI_NO_ANALYTICS: "true",
        MEILI_DB_PATH: "/meili_data/data.ms",
        ...exportedEnv({
          MEILI_MASTER_KEY: secret(32, "a-zA-Z0-9"),
          MEILI_URL: `http://${PRIVATE_HOST}:7700`,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/meili_data" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { MEILI_URL: "MEILI_URL", MEILI_MASTER_KEY: "MEILI_MASTER_KEY" }),
  };
}

/**
 * Qdrant, a vector database, with an API key that every request but the health endpoints needs: `apiKey`, such as a
 * secret input reference, or a generated one. Services in the project read `QDRANT_URL` and `QDRANT_API_KEY`; `public`
 * also gives it a public address for its REST API and web dashboard. Snapshots are kept on the same volume as the
 * collections.
 */
export function qdrant(
  key = "qdrant",
  opts?: { apiKey?: string; public?: boolean; sizeGb?: number; volumeKey?: string },
): Bundle<"QDRANT_URL" | "QDRANT_API_KEY"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const apiKey = opts?.apiKey ?? secret(32, "a-zA-Z0-9");
  return {
    service: service(key, {
      image: "qdrant/qdrant:v1.20",
      template: { id: "qdrant", version: 2 },
      healthcheck: { path: "/readyz", port: 6333, timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 6333 } } : {}),
      env: {
        QDRANT__TELEMETRY_DISABLED: "true",
        QDRANT__STORAGE__STORAGE_PATH: "/qdrant/storage",
        QDRANT__STORAGE__SNAPSHOTS_PATH: "/qdrant/storage/snapshots",
        QDRANT__SERVICE__API_KEY: opts?.apiKey ?? "${{ QDRANT_API_KEY }}",
        ...exportedEnv({
          QDRANT_API_KEY: apiKey,
          QDRANT_URL: `http://${PRIVATE_HOST}:6333`,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/qdrant/storage" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { QDRANT_URL: "QDRANT_URL", QDRANT_API_KEY: "QDRANT_API_KEY" }),
  };
}

const OPENSEARCH_START = `set -eo pipefail
tools=plugins/opensearch-security/tools
if ! bash $tools/install_demo_configuration.sh -y -i -s > /tmp/security-setup.log 2>&1; then
  if grep -q "failed validation" /tmp/security-setup.log; then
    echo "OpenSearch refused the admin password as too easy to guess. Set OPENSEARCH_INITIAL_ADMIN_PASSWORD to a longer one that mixes uppercase and lowercase letters, digits and symbols, then deploy again." >&2
  else
    echo "OpenSearch's security setup failed before the first start." >&2
  fi
  rm -f /tmp/security-setup.log
  exit 1
fi
rm -f /tmp/security-setup.log
admin=$($tools/hash.sh -env OPENSEARCH_INITIAL_ADMIN_PASSWORD | tail -n 1)
dashboards=$($tools/hash.sh -env DASHBOARDS_PASSWORD | tail -n 1)
cat > config/opensearch-security/internal_users.yml <<EOF
_meta:
  type: internalusers
  config_version: 2
admin:
  hash: "$admin"
  reserved: true
  backend_roles: [admin]
  description: Admin user
kibanaserver:
  hash: "$dashboards"
  reserved: true
  description: OpenSearch Dashboards server user
EOF
export DISABLE_INSTALL_DEMO_CONFIG=true
exec ./opensearch-docker-entrypoint.sh opensearch -Ediscovery.type=single-node -Eplugins.security.ssl.http.enabled=false -Ecluster.default_number_of_replicas=0 -Etransport.host=127.0.0.1
`;

type OpensearchEnv = "OPENSEARCH_URL" | "OPENSEARCH_DASHBOARDS_PASSWORD";
type OpensearchOptions = { public?: boolean; sizeGb?: number; volumeKey?: string };

/**
 * One OpenSearch node with the security plugin on. Before the first start it replaces the demo users with `admin`,
 * signed in with `adminPassword`, and `kibanaserver`, with a generated password that OpenSearch Dashboards and the
 * health check use. `adminPassword` is a secret input a person signs in with; without it the admin password is
 * generated, prefixed so it always has the uppercase letter, digit and symbol OpenSearch asks for, and exported as
 * `OPENSEARCH_PASSWORD` for an app that indexes as admin. `public` serves the REST API on the service's public domain.
 */
export function opensearch(key?: string, opts?: OpensearchOptions & { adminPassword?: undefined }): Bundle<OpensearchEnv | "OPENSEARCH_PASSWORD">;
export function opensearch(key: string, opts: OpensearchOptions & { adminPassword: string }): Bundle<OpensearchEnv>;
export function opensearch(
  key = "opensearch",
  opts?: OpensearchOptions & { adminPassword?: string },
): Bundle<OpensearchEnv | "OPENSEARCH_PASSWORD"> | Bundle<OpensearchEnv> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const generated = opts?.adminPassword === undefined;
  const parts = { OPENSEARCH_URL: "OPENSEARCH_URL", OPENSEARCH_DASHBOARDS_PASSWORD: "DASHBOARDS_PASSWORD" };
  return {
    service: service(key, {
      image: "opensearchproject/opensearch:3",
      template: { id: "opensearch", version: 2 },
      replaceEntrypoint: true,
      startCommand: ["bash", "-c", OPENSEARCH_START],
      healthcheck: {
        command: 'curl -fsS -o /dev/null -u "kibanaserver:$DASHBOARDS_PASSWORD" "http://127.0.0.1:9200/_cluster/health?wait_for_status=yellow&timeout=1s"',
        timeoutSeconds: 300,
      },
      ...(opts?.public === true ? { public: { port: 9200 } } : {}),
      env: {
        ...(generated
          ? {
              OPENSEARCH_ADMIN_KEY: secret(32),
              OPENSEARCH_INITIAL_ADMIN_PASSWORD: { value: "Os1-${{ OPENSEARCH_ADMIN_KEY }}", exported: true },
            }
          : { OPENSEARCH_INITIAL_ADMIN_PASSWORD: opts.adminPassword! }),
        DASHBOARDS_PASSWORD: { value: secret(32), exported: true },
        OPENSEARCH_URL: { value: `http://${PRIVATE_HOST}:9200`, exported: true },
        DISABLE_PERFORMANCE_ANALYZER_AGENT_CLI: "true",
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/usr/share/opensearch/data" }], sized(opts?.sizeGb))],
    configs: [],
    env: generated ? refs(key, { ...parts, OPENSEARCH_PASSWORD: "OPENSEARCH_INITIAL_ADMIN_PASSWORD" }) : refs(key, parts),
  };
}

/**
 * One Elasticsearch node with security on over plain HTTP, reachable only on the private network. Every request signs
 * in as `elastic` with a generated password. `heapMb` sets the JVM heap (1024 when unset); without it Elasticsearch
 * takes half the Server's memory. Machine learning is off, and the index reads files instead of memory-mapping them,
 * so it runs without raising the Server's `vm.max_map_count`.
 */
export function elasticsearch(
  key = "elasticsearch",
  opts?: { heapMb?: number; sizeGb?: number; volumeKey?: string },
): Bundle<"ELASTICSEARCH_URL" | "ELASTICSEARCH_HOST" | "ELASTICSEARCH_PORT" | "ELASTICSEARCH_USER" | "ELASTICSEARCH_PASSWORD"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const heap = opts?.heapMb ?? 1024;
  return {
    service: service(key, {
      image: "elasticsearch:9.5.8",
      healthcheck: {
        command: 'curl -fsS -o /dev/null -u "elastic:$ELASTIC_PASSWORD" "http://127.0.0.1:9200/_cluster/health?wait_for_status=yellow&timeout=1s"',
        timeoutSeconds: 300,
      },
      env: {
        ES_SETTING_DISCOVERY_TYPE: "single-node",
        ES_SETTING_XPACK_SECURITY_ENABLED: "true",
        ES_SETTING_XPACK_SECURITY_HTTP_SSL_ENABLED: "false",
        ES_SETTING_XPACK_SECURITY_TRANSPORT_SSL_ENABLED: "false",
        ES_SETTING_XPACK_ML_ENABLED: "false",
        ES_SETTING_NODE_STORE_ALLOW__MMAP: "false",
        ES_JAVA_OPTS: `-Xms${heap}m -Xmx${heap}m`,
        ELASTIC_PASSWORD: { value: secret(32), exported: true },
        ...exportedEnv({
          ELASTICSEARCH_HOST: PRIVATE_HOST,
          ELASTICSEARCH_PORT: "9200",
          ELASTICSEARCH_USER: "elastic",
          ELASTICSEARCH_URL: `http://${PRIVATE_HOST}:9200`,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/usr/share/elasticsearch/data" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, {
      ELASTICSEARCH_URL: "ELASTICSEARCH_URL",
      ELASTICSEARCH_HOST: "ELASTICSEARCH_HOST",
      ELASTICSEARCH_PORT: "ELASTICSEARCH_PORT",
      ELASTICSEARCH_USER: "ELASTICSEARCH_USER",
      ELASTICSEARCH_PASSWORD: "ELASTIC_PASSWORD",
    }),
  };
}

type NatsEnv = "NATS_HOST" | "NATS_PORT" | "NATS_URL";
type NatsOptions = { sizeGb?: number; volumeKey?: string };

/** NATS's server config with password auth: values written as `$NAME` come from the service's variables. */
const natsConfig = (websocket: boolean) => `port: 4222
http_port: 8222
jetstream {
  store_dir: "/data"
}
authorization {
  user: $NATS_USER
  password: $NATS_PASSWORD
}
${websocket ? "websocket {\n  port: 8080\n  no_tls: true\n}\n" : ""}`;

/**
 * A single NATS server with JetStream, its streams kept on a volume, reachable on the private network. Without
 * `password` it has no auth. With `password`, such as a secret input reference, every client signs in as `admin` with
 * it, and `public` also serves NATS over WebSocket on the service's public domain, where Ployz ends TLS. NATS reads the
 * password through its config file, which parses it as a config value, so a secret input should take only a letter
 * followed by letters, digits, `-` and `_`: an all-digit value crashes it. Its monitoring port answers the health check.
 */
export function nats(key?: string, opts?: NatsOptions & { password?: undefined; public?: undefined; configKey?: undefined }): Bundle<NatsEnv>;
export function nats(
  key: string,
  opts: NatsOptions & { password: string; public?: boolean; configKey?: string },
): Bundle<NatsEnv | "NATS_USER" | "NATS_PASSWORD">;
export function nats(
  key = "nats",
  opts?: NatsOptions & { password?: string; public?: boolean; configKey?: string },
): Bundle<NatsEnv> | Bundle<NatsEnv | "NATS_USER" | "NATS_PASSWORD"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const volumes = [volume(volKey, [{ service: key, path: "/data" }], sized(opts?.sizeGb))];
  const healthcheck = { path: "/healthz?js-enabled-only=true", port: 8222, timeoutSeconds: 60 };
  const parts = { NATS_HOST: "NATS_HOST", NATS_PORT: "NATS_PORT", NATS_URL: "NATS_URL" };
  if (opts?.password === undefined) {
    return {
      service: service(key, {
        image: "nats:2.15",
        template: { id: "nats", version: 1 },
        startCommand: ["-js", "-sd", "/data", "--http_port", "8222"],
        healthcheck,
        env: exportedEnv({ NATS_HOST: PRIVATE_HOST, NATS_PORT: "4222", NATS_URL: `nats://${PRIVATE_HOST}:4222` }),
      }),
      volumes,
      configs: [],
      env: refs(key, parts),
    };
  }
  const websocket = opts.public === true;
  return {
    service: service(key, {
      image: "nats:2.15",
      template: { id: "nats", version: 1 },
      startCommand: ["-c", "/etc/nats/nats.conf"],
      healthcheck,
      ...(websocket ? { public: { port: 8080 } } : {}),
      env: exportedEnv({
        NATS_USER: "admin",
        NATS_PASSWORD: opts.password,
        NATS_HOST: PRIVATE_HOST,
        NATS_PORT: "4222",
        NATS_URL: `nats://\${{ NATS_USER }}:\${{ NATS_PASSWORD }}@${PRIVATE_HOST}:4222`,
      }),
    }),
    volumes,
    configs: [config(opts.configKey ?? `${key}-config`, [{ name: "nats.conf", content: natsConfig(websocket) }], [{ service: key, path: "/etc/nats" }])],
    env: refs(key, { ...parts, NATS_USER: "NATS_USER", NATS_PASSWORD: "NATS_PASSWORD" }),
  };
}

/**
 * Typesense, a search engine, with an admin API key that every request but `/health` needs: `apiKey`, such as a secret
 * input reference, or a generated one. Services in the project read `TYPESENSE_URL` and `TYPESENSE_API_KEY`; `public`
 * also gives it a public address for its HTTP API.
 */
export function typesense(
  key = "typesense",
  opts?: { apiKey?: string; public?: boolean; sizeGb?: number; volumeKey?: string },
): Bundle<"TYPESENSE_URL" | "TYPESENSE_API_KEY"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "typesense/typesense:30.2",
      template: { id: "typesense", version: 1 },
      healthcheck: { path: "/health", port: 8108, timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 8108 } } : {}),
      env: {
        TYPESENSE_DATA_DIR: "/data",
        TYPESENSE_API_KEY: { value: opts?.apiKey ?? secret(32, "a-zA-Z0-9"), exported: true },
        ...exportedEnv({ TYPESENSE_URL: `http://${PRIVATE_HOST}:8108` }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { TYPESENSE_URL: "TYPESENSE_URL", TYPESENSE_API_KEY: "TYPESENSE_API_KEY" }),
  };
}

/**
 * Weaviate, a vector database, with API-key auth on and anonymous access off: `apiKey`, such as a secret input
 * reference, or a generated one, signs in as `admin`, which may do everything. Services in the project read
 * `WEAVIATE_URL` (REST), `WEAVIATE_HOST` (REST on 8080 and gRPC on 50051) and `WEAVIATE_API_KEY`; `public` also gives
 * it a public address for its REST and GraphQL API. The node name is fixed, so a new container keeps its Raft state.
 */
export function weaviate(
  key = "weaviate",
  opts?: { apiKey?: string; public?: boolean; sizeGb?: number; volumeKey?: string },
): Bundle<"WEAVIATE_URL" | "WEAVIATE_HOST" | "WEAVIATE_API_KEY"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const apiKey = opts?.apiKey ?? secret(32, "a-zA-Z0-9");
  return {
    service: service(key, {
      image: "semitechnologies/weaviate:1.41.3",
      template: { id: "weaviate", version: 1 },
      healthcheck: { path: "/v1/.well-known/ready", port: 8080, timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 8080 } } : {}),
      env: {
        PERSISTENCE_DATA_PATH: "/var/lib/weaviate",
        CLUSTER_HOSTNAME: "node1",
        DISABLE_TELEMETRY: "true",
        AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED: "false",
        AUTHENTICATION_APIKEY_ENABLED: "true",
        AUTHENTICATION_APIKEY_ALLOWED_KEYS: opts?.apiKey ?? "${{ WEAVIATE_API_KEY }}",
        AUTHENTICATION_APIKEY_USERS: "admin",
        ...exportedEnv({
          WEAVIATE_API_KEY: apiKey,
          WEAVIATE_URL: `http://${PRIVATE_HOST}:8080`,
          WEAVIATE_HOST: PRIVATE_HOST,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/weaviate" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { WEAVIATE_URL: "WEAVIATE_URL", WEAVIATE_HOST: "WEAVIATE_HOST", WEAVIATE_API_KEY: "WEAVIATE_API_KEY" }),
  };
}

type SurrealdbEnv = "SURREAL_URL" | "SURREAL_USER" | "SURREAL_PASSWORD";

/**
 * SurrealDB in single-node mode on a volume, reachable on the private network, on the 4.1 line with SurrealKV unless
 * `version` names the 2.x line, which runs RocksDB. Every client signs in as `root` with `password`, such as a secret
 * input reference, or a generated one; SurrealDB creates that user only on its first start. `public` also serves its
 * HTTP and WebSocket APIs on the service's public domain. Services in the project read `SURREAL_URL` (the WebSocket RPC
 * endpoint), `SURREAL_USER` and `SURREAL_PASSWORD`. The image has no shell and runs as UID 65532, so the volume mounts on
 * the home directory that user owns, and Docker's copy-up hands the empty volume to it.
 */
export function surrealdb(
  key = "surrealdb",
  opts?: { version?: "v4.1" | "v2"; password?: string; public?: boolean; sizeGb?: number; volumeKey?: string },
): Bundle<SurrealdbEnv> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const version = opts?.version ?? "v4.1";
  return {
    service: service(key, {
      image: `surrealdb/surrealdb:${version}`,
      template: { id: "surrealdb", version: 1 },
      startCommand: ["start"],
      healthcheck: { path: "/health", port: 8000, timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 8000 } } : {}),
      env: {
        SURREAL_PATH: version === "v2" ? "rocksdb:/home/nonroot/data" : "surrealkv:/home/nonroot/data",
        SURREAL_LOG: "info",
        SURREAL_PASS: { value: opts?.password ?? secret(32), exported: true },
        ...exportedEnv({
          SURREAL_USER: "root",
          SURREAL_URL: `ws://${PRIVATE_HOST}:8000/rpc`,
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/home/nonroot" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { SURREAL_URL: "SURREAL_URL", SURREAL_USER: "SURREAL_USER", SURREAL_PASSWORD: "SURREAL_PASS" }),
  };
}

/**
 * Ollama serving local models on the private network, with no auth. `models` is a space-separated list, such as an
 * input reference, that Ollama downloads after it starts; an empty or dropped value downloads nothing.
 */
export function ollama(key = "ollama", opts?: { models?: string; sizeGb?: number; volumeKey?: string }): Bundle<"OLLAMA_BASE_URL"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "ollama/ollama:0.40.21",
      template: { id: "ollama", version: 2 },
      replaceEntrypoint: true,
      startCommand: [
        "sh",
        "-c",
        `(until ollama list >/dev/null 2>&1; do sleep 1; done; for model in $PULL_MODELS; do ollama pull "$model"; done) & exec ollama serve`,
      ],
      healthcheck: { path: "/api/version", port: 11434, timeoutSeconds: 60 },
      env: {
        OLLAMA_HOST: "0.0.0.0:11434",
        ...(opts?.models !== undefined ? { PULL_MODELS: opts.models } : {}),
        ...exportedEnv({ OLLAMA_BASE_URL: `http://${PRIVATE_HOST}:11434` }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/root/.ollama" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, { OLLAMA_BASE_URL: "OLLAMA_BASE_URL" }),
  };
}

/**
 * SeaweedFS in single-process mode as an S3-compatible store with generated keys. `buckets`, comma-separated and possibly
 * an input reference, are created at startup for an app that expects its bucket to exist; otherwise the app creates its
 * own. `public` serves the S3 API on the service's public domain. `publicRead` lists `bucket/prefix*` patterns anyone
 * may read without a key: on the public domain, for an app that links browsers straight to its public files, or only on
 * the private address, for a proxy in the template that serves them. With `public`, `privateSignatures` also accepts on
 * the public domain a URL the app signed for the private address, for an app that signs download links against its
 * private endpoint and swaps in the public host (PeerTube). The admin UI listens on port 12535 of the private address
 * with no password.
 */
export function seaweedfs(
  key = "s3",
  opts?: { sizeGb?: number; volumeKey?: string; buckets?: string; public?: boolean; publicRead?: string[]; privateSignatures?: boolean },
): Bundle<"S3_ENDPOINT" | "S3_REGION" | "S3_ACCESS_KEY_ID" | "S3_SECRET_ACCESS_KEY"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const publicRead = opts?.publicRead ?? [];
  const s3Config = "/etc/seaweedfs-s3";
  return {
    service: service(key, {
      image: "chrislusf/seaweedfs:4.57_large_disk",
      template: { id: "seaweedfs", version: 3 },
      startCommand: `mini -dir=/data -filer.defaultReplicaPlacement=000 -master.telemetry=false -volume.dir.idx=/data/idx -volume.index=leveldbLarge -volume.readMode=redirect -ip.bind=0.0.0.0 -webdav=false${publicRead.length ? ` -s3.config=${s3Config}/s3.json` : ""}`,
      healthcheck: { path: "/healthz", port: 8333, timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 8333 } } : {}),
      env: {
        ...(opts?.buckets !== undefined ? { S3_BUCKET: opts.buckets } : {}),
        ...(opts?.public === true
          ? { S3_EXTERNAL_URL: opts.privateSignatures === true ? `http://${PRIVATE_HOST}:8333` : "https://${{ PLOYZ_PUBLIC_DOMAIN }}" }
          : {}),
        ...exportedEnv({
          AWS_ACCESS_KEY_ID: secret(20, "A-Z0-9"),
          AWS_SECRET_ACCESS_KEY: secret(40, "a-zA-Z0-9"),
          S3_ENDPOINT: `http://${PRIVATE_HOST}:8333`,
          S3_REGION: "us-east-1",
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }], sized(opts?.sizeGb))],
    configs: publicRead.length
      ? [
          config(
            `${key}-config`,
            [{ name: "s3.json", content: JSON.stringify({ identities: [{ name: "anonymous", actions: publicRead.map((path) => `Read:${path}`) }] }) }],
            [{ service: key, path: s3Config }],
          ),
        ]
      : [],
    env: refs(key, {
      S3_ENDPOINT: "S3_ENDPOINT",
      S3_REGION: "S3_REGION",
      S3_ACCESS_KEY_ID: "AWS_ACCESS_KEY_ID",
      S3_SECRET_ACCESS_KEY: "AWS_SECRET_ACCESS_KEY",
    }),
  };
}

/**
 * RustFS as an S3-compatible store with generated keys, taking the same options as `seaweedfs()` and exporting the same
 * names, and listening on 8333 as it does. `buckets`, comma-separated and possibly an input reference, are created at
 * every start by the image's own bootstrap, and the health check passes only once they all exist. `public` serves the S3
 * API on the service's public domain. `publicRead` lists `bucket/prefix*` patterns anyone may read without a key, as a
 * bucket policy: on the public domain, or only on the private address for a proxy in the template. RustFS ignores object
 * ACLs, so an app that makes single files public with `public-read` needs a `publicRead` pattern instead. It accepts a
 * signed URL only on the host it was signed for, so it has no `privateSignatures`. Browsers may call it from any origin,
 * as SeaweedFS allows. The console is off.
 */
export function rustfs(
  key = "s3",
  opts?: { sizeGb?: number; volumeKey?: string; buckets?: string; public?: boolean; publicRead?: string[] },
): Bundle<"S3_ENDPOINT" | "S3_REGION" | "S3_ACCESS_KEY_ID" | "S3_SECRET_ACCESS_KEY"> {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  const api = "http://127.0.0.1:8333";
  const bootstrap = [
    "set -e",
    "dir=/tmp/rustfs-bootstrap",
    "rm -rf $dir && mkdir -p $dir/policies",
    `jq -n --arg b "$S3_BUCKETS" '$b | split(",") | map(gsub("^\\\\s+|\\\\s+$"; "")) | map(select(length > 0))' > $dir/buckets.json`,
    `echo '{"block_public_acls":false,"ignore_public_acls":true,"block_public_policy":false,"restrict_public_buckets":false}' > $dir/public-access-block.json`,
    `for bucket in $(jq -r '.[]' $dir/buckets.json); do`,
    `  jq -n --arg b "arn:aws:s3:::$bucket/" --arg p "$S3_PUBLIC_READ" '$p | split(" ") | map(select(startswith($b))) | select(length > 0) | {Version: "2012-10-17", Statement: [{Effect: "Allow", Principal: {AWS: ["*"]}, Action: ["s3:GetObject"], Resource: .}]}' > $dir/policies/$bucket.json`,
    "  [ -s $dir/policies/$bucket.json ] || rm $dir/policies/$bucket.json",
    "done",
    "export RUSTFS_BOOTSTRAP_DIR=$dir",
    "exec /etc/rustfs/entrypoint.sh rustfs",
  ].join("\n");
  const ready = [
    `curl -fsS -o /dev/null ${api}/health/ready`,
    `for bucket in $(echo "$S3_BUCKETS" | tr ',' ' '); do curl -fsS -o /dev/null -I --aws-sigv4 "aws:amz:$S3_REGION:s3" -u "$RUSTFS_ACCESS_KEY:$RUSTFS_SECRET_KEY" ${api}/$bucket || exit 1; done`,
  ].join(" && ");
  return {
    service: service(key, {
      image: "rustfs/rustfs:1.0.7",
      template: { id: "rustfs", version: 1 },
      replaceEntrypoint: true,
      startCommand: ["sh", "-c", bootstrap],
      healthcheck: { command: ["sh", "-c", ready], timeoutSeconds: 120 },
      ...(opts?.public === true ? { public: { port: 8333 } } : {}),
      env: {
        RUSTFS_ADDRESS: "0.0.0.0:8333",
        RUSTFS_BOOTSTRAP_ENDPOINT: api,
        RUSTFS_CONSOLE_ENABLE: "false",
        RUSTFS_CORS_ALLOWED_ORIGINS: "*",
        RUSTFS_OBS_LOG_DIRECTORY: "",
        S3_BUCKETS: opts?.buckets ?? "",
        S3_PUBLIC_READ: (opts?.publicRead ?? []).map((path) => `arn:aws:s3:::${path}`).join(" "),
        ...exportedEnv({
          RUSTFS_ACCESS_KEY: secret(20, "A-Z0-9"),
          RUSTFS_SECRET_KEY: secret(40, "a-zA-Z0-9"),
          S3_ENDPOINT: `http://${PRIVATE_HOST}:8333`,
          S3_REGION: "us-east-1",
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }], sized(opts?.sizeGb))],
    configs: [],
    env: refs(key, {
      S3_ENDPOINT: "S3_ENDPOINT",
      S3_REGION: "S3_REGION",
      S3_ACCESS_KEY_ID: "RUSTFS_ACCESS_KEY",
      S3_SECRET_ACCESS_KEY: "RUSTFS_SECRET_KEY",
    }),
  };
}

/**
 * Temporal's server on `db`'s PostgreSQL, with its `temporal` and `temporal_visibility` databases, and a `<key>-admin`
 * service (or `adminKey`) on Temporal's admin-tools image that creates and upgrades both schemas before the server starts. The server
 * registers the `default` namespace with `retentionDays` of history the first time it starts. Its gRPC frontend
 * (`TEMPORAL_ADDRESS`) and HTTP API on 7243 are private and have no auth of their own.
 */
export function temporal(
  key = "temporal",
  opts: { db: Bundle<"PGHOST" | "PGPORT" | "PGUSER" | "PGPASSWORD">; adminKey?: string; retentionDays?: number },
): Bundle<"TEMPORAL_ADDRESS"> & { setup: CheckedService } {
  const version = "1.32";
  const adminKey = opts.adminKey ?? `${key}-admin`;
  const configDir = "/etc/temporal/dynamicconfig";
  const sqlEnv = {
    DB: "postgres12",
    DB_PORT: opts.db.env.PGPORT,
    POSTGRES_SEEDS: opts.db.env.PGHOST,
    POSTGRES_USER: opts.db.env.PGUSER,
    POSTGRES_PWD: opts.db.env.PGPASSWORD,
  };
  const schemas = "/etc/temporal/schema/postgresql/v12";
  const schemaSetup = [
    "set -e",
    "export SQL_PLUGIN=postgres12 SQL_HOST=$POSTGRES_SEEDS SQL_PORT=$DB_PORT SQL_USER=$POSTGRES_USER SQL_PASSWORD=$POSTGRES_PWD",
    "for db in temporal temporal_visibility; do temporal-sql-tool --db $db create || true; temporal-sql-tool --db $db setup-schema -v 0.0; done",
    `temporal-sql-tool --db temporal update-schema -d ${schemas}/temporal/versioned`,
    `temporal-sql-tool --db temporal_visibility update-schema -d ${schemas}/visibility/versioned`,
    "touch /tmp/schema-ready",
    "exec sleep infinity",
  ].join("\n");
  const api = "http://127.0.0.1:7243/api/v1/namespaces";
  const retention = `${(opts.retentionDays ?? 1) * 86400}s`;
  const register = `wget -qO /dev/null --header 'Content-Type: application/json' --post-data '{"namespace":"default","workflowExecutionRetentionPeriod":"${retention}"}' ${api}`;
  const serverWithNamespace = [
    "/etc/temporal/entrypoint.sh & server=$!",
    "trap 'kill -TERM $server; wait $server' TERM INT",
    `until wget -qO /dev/null ${api}/default || ${register}; do kill -0 $server || exit 1; sleep 2; done`,
    "wait $server",
  ].join("\n");
  return {
    service: service(key, {
      image: `temporalio/server:${version}`,
      template: { id: "temporal", version: 1 },
      after: [adminKey],
      startCommand: ["sh", "-c", serverWithNamespace],
      replaceEntrypoint: true,
      healthcheck: { path: "/api/v1/namespaces/default", port: 7243, timeoutSeconds: 120 },
      env: {
        ...sqlEnv,
        BIND_ON_IP: "0.0.0.0",
        DYNAMIC_CONFIG_FILE_PATH: `${configDir}/dynamic.yaml`,
        ...exportedEnv({ TEMPORAL_ADDRESS: `${PRIVATE_HOST}:7233` }),
      },
    }),
    setup: service(adminKey, {
      image: `temporalio/admin-tools:${version}`,
      startCommand: ["sh", "-c", schemaSetup],
      replaceEntrypoint: true,
      healthcheck: { command: ["test", "-f", "/tmp/schema-ready"], timeoutSeconds: 120 },
      env: sqlEnv,
    }),
    volumes: [],
    configs: [
      config(
        `${key}-dynamic-config`,
        [{ name: "dynamic.yaml", content: "limit.maxIDLength:\n  - value: 255\n    constraints: {}\n" }],
        [{ service: key, path: configDir }],
      ),
    ],
    env: refs(key, { TEMPORAL_ADDRESS: "TEMPORAL_ADDRESS" }),
  };
}
