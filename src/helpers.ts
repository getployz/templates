import type {
  Replicas,
  ServiceRestartPolicy,
  ServiceStopSignal,
  ServiceTemplate,
  TemplateConfig,
  TemplateConfigFile,
  TemplateEnvEntry,
  TemplateGroup,
  TemplateHealthcheck,
  TemplateInput,
  TemplateMount,
  TemplatePublic,
  TemplateService,
  TemplateSpec,
  TemplateVolume,
} from "./ployz.ts";

export type * from "./ployz.ts";

export type EnvInput = string | TemplateEnvEntry;

export interface ServiceOptions {
  image: string;
  template?: ServiceTemplate;
  startCommand?: string;
  preDeployCommand?: string;
  healthcheck: TemplateHealthcheck;
  replicas?: Replicas;
  stopGracePeriod?: number;
  stopSignal?: ServiceStopSignal;
  restartPolicy?: ServiceRestartPolicy;
  public?: TemplatePublic;
  env?: Record<string, EnvInput>;
}

/** A Service with a health check; `template()` takes only these. */
export type CheckedService = TemplateService & { healthcheck: TemplateHealthcheck };

export function secret(length: number, charset = "a-zA-Z0-9"): string {
  return `\${{ secret(${length}, "${charset}") }}`;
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

export function ref(serviceKey: string, key: string): string {
  return `\${{ ${serviceKey}.${key} }}`;
}

export function inputRef(key: string): string {
  return `\${{ inputs.${key} }}`;
}

export const input = {
  string(key: string, opts: { label: string; hint?: string; required?: boolean; default?: string }): TemplateInput {
    return { key, label: opts.label, kind: "string", required: opts.required ?? false, ...(opts.hint !== undefined ? { hint: opts.hint } : {}), ...(opts.default !== undefined ? { default: opts.default } : {}) };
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
  secret(key: string, opts: { label: string; hint?: string; required?: boolean }): TemplateInput {
    return { key, label: opts.label, kind: "secret", required: opts.required ?? true, ...(opts.hint !== undefined ? { hint: opts.hint } : {}) };
  },
};

export function service(key: string, opts: ServiceOptions): CheckedService {
  const env: Record<string, TemplateEnvEntry> = {};
  for (const [envKey, entry] of Object.entries(opts.env ?? {})) {
    env[envKey] = typeof entry === "string" ? { value: entry } : entry;
  }
  return {
    key,
    source: { kind: "image", image: opts.image },
    ...(opts.template !== undefined ? { template: opts.template } : {}),
    ...(opts.startCommand !== undefined ? { startCommand: opts.startCommand } : {}),
    ...(opts.preDeployCommand !== undefined ? { preDeployCommand: opts.preDeployCommand } : {}),
    healthcheck: opts.healthcheck,
    ...(opts.replicas !== undefined ? { replicas: opts.replicas } : {}),
    ...(opts.stopGracePeriod !== undefined ? { stopGracePeriod: opts.stopGracePeriod } : {}),
    ...(opts.stopSignal !== undefined ? { stopSignal: opts.stopSignal } : {}),
    ...(opts.restartPolicy !== undefined ? { restartPolicy: opts.restartPolicy } : {}),
    ...(opts.public !== undefined ? { public: opts.public } : {}),
    env,
  };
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

/** The catalog schema these helpers write: ployz hides a template whose schema it doesn't read. */
export const SCHEMA = 1;

export function template(
  spec: Omit<TemplateSpec, "schema" | "id" | "version" | "services"> & { id: string; version: number; services: CheckedService[] },
): TemplateSpec {
  return { schema: SCHEMA, ...spec };
}

export interface DatabaseBundle {
  service: CheckedService;
  volume: TemplateVolume;
  env: Record<string, string>;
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

export function postgres(key = "postgres", opts?: { database?: string; user?: string; volumeKey?: string }): DatabaseBundle {
  const db = opts?.database ?? "ployz";
  const user = opts?.user ?? "postgres";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "ghcr.io/railwayapp-templates/postgres-ssl:18",
      template: { id: "postgres", version: 1 },
      healthcheck: { command: "pg_isready -h 127.0.0.1 -p 5432" },
      env: exportedEnv({
        POSTGRES_USER: user,
        POSTGRES_PASSWORD: DATABASE_PASSWORD,
        POSTGRES_DB: db,
        PGDATA: "/var/lib/postgresql/data/pgdata",
        SSL_CERT_DAYS: "820",
        PGUSER: "${{ POSTGRES_USER }}",
        PGPASSWORD: "${{ POSTGRES_PASSWORD }}",
        PGDATABASE: "${{ POSTGRES_DB }}",
        PGHOST: PRIVATE_HOST,
        PGPORT: "5432",
        DATABASE_URL: `postgresql://\${{ PGUSER }}:\${{ POSTGRES_PASSWORD }}@${PRIVATE_HOST}:5432/\${{ PGDATABASE }}`,
      }),
    }),
    volume: volume(volKey, [{ service: key, path: "/var/lib/postgresql/data" }]),
    env: {
      DATABASE_URL: ref(key, "DATABASE_URL"),
      PGHOST: ref(key, "PGHOST"),
      PGPORT: ref(key, "PGPORT"),
      PGUSER: ref(key, "PGUSER"),
      PGPASSWORD: ref(key, "POSTGRES_PASSWORD"),
      PGDATABASE: ref(key, "PGDATABASE"),
    },
  };
}

export function redis(key = "redis", opts?: { volumeKey?: string }): DatabaseBundle {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "redis:8",
      template: { id: "redis", version: 2 },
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
    volume: volume(volKey, [{ service: key, path: "/data" }]),
    env: {
      REDIS_URL: ref(key, "REDIS_URL"),
      REDISHOST: ref(key, "REDISHOST"),
      REDISPORT: ref(key, "REDISPORT"),
      REDISUSER: ref(key, "REDISUSER"),
      REDISPASSWORD: ref(key, "REDIS_PASSWORD"),
    },
  };
}

export function mongodb(key = "mongodb", opts?: { user?: string; volumeKey?: string }): DatabaseBundle {
  const user = opts?.user ?? "mongo";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "mongo:8",
      template: { id: "mongodb", version: 2 },
      startCommand: "docker-entrypoint.sh mongod --ipv6 --bind_ip ::,0.0.0.0 --setParameter diagnosticDataCollectionEnabled=false",
      healthcheck: { command: `mongosh --quiet --host 127.0.0.1 --eval "db.adminCommand('ping').ok" | grep -q 1` },
      env: exportedEnv({
        MONGO_INITDB_ROOT_USERNAME: user,
        MONGO_INITDB_ROOT_PASSWORD: DATABASE_PASSWORD,
        MONGOUSER: "${{ MONGO_INITDB_ROOT_USERNAME }}",
        MONGOPASSWORD: "${{ MONGO_INITDB_ROOT_PASSWORD }}",
        MONGOHOST: PRIVATE_HOST,
        MONGOPORT: "27017",
        MONGO_URL: `mongodb://\${{ MONGO_INITDB_ROOT_USERNAME }}:\${{ MONGO_INITDB_ROOT_PASSWORD }}@${PRIVATE_HOST}:27017`,
      }),
    }),
    volume: volume(volKey, [{ service: key, path: "/data/db" }]),
    env: {
      MONGO_URL: ref(key, "MONGO_URL"),
      MONGOHOST: ref(key, "MONGOHOST"),
      MONGOPORT: ref(key, "MONGOPORT"),
      MONGOUSER: ref(key, "MONGOUSER"),
      MONGOPASSWORD: ref(key, "MONGO_INITDB_ROOT_PASSWORD"),
    },
  };
}

export function mysql(key = "mysql", opts?: { database?: string; volumeKey?: string }): DatabaseBundle {
  const db = opts?.database ?? "ployz";
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "mysql:9",
      template: { id: "mysql", version: 2 },
      startCommand: "docker-entrypoint.sh mysqld --innodb-use-native-aio=0 --disable-log-bin --performance_schema=0",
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
    volume: volume(volKey, [{ service: key, path: "/var/lib/mysql" }]),
    env: {
      MYSQL_URL: ref(key, "MYSQL_URL"),
      MYSQLHOST: ref(key, "MYSQLHOST"),
      MYSQLPORT: ref(key, "MYSQLPORT"),
      MYSQLUSER: ref(key, "MYSQLUSER"),
      MYSQLPASSWORD: ref(key, "MYSQL_ROOT_PASSWORD"),
      MYSQLDATABASE: ref(key, "MYSQL_DATABASE"),
    },
  };
}

export interface ServiceBundle {
  service: CheckedService;
  volumes: TemplateVolume[];
  configs: TemplateConfig[];
  env: Record<string, string>;
}

export function memcached(key = "memcached", opts?: { itemSizeMb?: number }): ServiceBundle {
  return {
    service: service(key, {
      image: "memcached:1.6-alpine",
      startCommand: `memcached -I ${opts?.itemSizeMb ?? 1}M`,
      healthcheck: { command: "echo stats | nc 127.0.0.1 11211" },
      env: exportedEnv({ MEMCACHED_HOST: PRIVATE_HOST, MEMCACHED_PORT: "11211" }),
    }),
    volumes: [],
    configs: [],
    env: {
      MEMCACHED_HOST: ref(key, "MEMCACHED_HOST"),
      MEMCACHED_PORT: ref(key, "MEMCACHED_PORT"),
    },
  };
}

export function clickhouse(key = "clickhouse", opts?: { sizeGb?: number; configFile?: string; volumeKey?: string; env?: Record<string, string> }): ServiceBundle {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "clickhouse/clickhouse-server:26.8.36.3@sha256:d426d2f612e1e189c90f9a3f8dcd85a03c6851273833817a296bb327e63aa7a7",
      healthcheck: { command: "wget -q -O /dev/null http://127.0.0.1:8123/ping", timeoutSeconds: 120 },
      env: {
        ...opts?.env,
        ...exportedEnv({
        CLICKHOUSE_USER: "default",
        CLICKHOUSE_PASSWORD: DATABASE_PASSWORD,
        CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT: "1",
        CLICKHOUSE_HOST: PRIVATE_HOST,
        CLICKHOUSE_PORT: "9000",
        CLICKHOUSE_HTTP_PORT: "8123",
        }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/clickhouse" }], opts?.sizeGb !== undefined ? { sizeGb: opts.sizeGb } : undefined)],
    configs: opts?.configFile !== undefined
      ? [config(`${key}-config`, [{ name: "server.xml", content: opts.configFile }], [{ service: key, path: "/etc/clickhouse-server/config.d" }])]
      : [],
    env: {
      CLICKHOUSE_HOST: ref(key, "CLICKHOUSE_HOST"),
      CLICKHOUSE_PORT: ref(key, "CLICKHOUSE_PORT"),
      CLICKHOUSE_HTTP_PORT: ref(key, "CLICKHOUSE_HTTP_PORT"),
      CLICKHOUSE_USER: ref(key, "CLICKHOUSE_USER"),
      CLICKHOUSE_PASSWORD: ref(key, "CLICKHOUSE_PASSWORD"),
    },
  };
}

/** A single-node KRaft Kafka with no auth, reachable only on the private network. */
export function kafka(key = "kafka", opts?: { sizeGb?: number; volumeKey?: string; env?: Record<string, string> }): ServiceBundle {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "confluentinc/cp-kafka:7.6.14@sha256:b20da2c030172c556f1a5569ef70110e1b2937dcc03356a90da93ffa4467791f",
      healthcheck: { command: "nc -z 127.0.0.1 9092", timeoutSeconds: 120 },
      env: {
        CLUSTER_ID: "MkU3OEVBNTcwNTJENDM2Qk",
        KAFKA_NODE_ID: "1001",
        KAFKA_PROCESS_ROLES: "broker,controller",
        KAFKA_CONTROLLER_LISTENER_NAMES: "CONTROLLER",
        KAFKA_CONTROLLER_QUORUM_VOTERS: "1001@127.0.0.1:29093",
        KAFKA_LISTENERS: "PLAINTEXT://0.0.0.0:29092,INTERNAL://0.0.0.0:9093,EXTERNAL://0.0.0.0:9092,CONTROLLER://0.0.0.0:29093",
        KAFKA_ADVERTISED_LISTENERS: `PLAINTEXT://127.0.0.1:29092,INTERNAL://${PRIVATE_HOST}:9093,EXTERNAL://${PRIVATE_HOST}:9092`,
        KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: "PLAINTEXT:PLAINTEXT,INTERNAL:PLAINTEXT,EXTERNAL:PLAINTEXT,CONTROLLER:PLAINTEXT",
        KAFKA_INTER_BROKER_LISTENER_NAME: "PLAINTEXT",
        KAFKA_OFFSETS_TOPIC_NUM_PARTITIONS: "1",
        KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: "1",
        KAFKA_LOG_DIRS: "/var/lib/kafka/data/logs",
        KAFKA_LOG4J_ROOT_LOGLEVEL: "WARN",
        KAFKA_TOOLS_LOG4J_LOGLEVEL: "WARN",
        CONFLUENT_SUPPORT_METRICS_ENABLE: "false",
        ...opts?.env,
        ...exportedEnv({ KAFKA_BROKERS: `${PRIVATE_HOST}:9092` }),
      },
    }),
    volumes: [volume(volKey, [{ service: key, path: "/var/lib/kafka/data" }], opts?.sizeGb !== undefined ? { sizeGb: opts.sizeGb } : undefined)],
    configs: [],
    env: { KAFKA_BROKERS: ref(key, "KAFKA_BROKERS") },
  };
}

/** SeaweedFS in single-process mode as an S3-compatible store. Buckets are created by the app. */
export function seaweedfs(key = "s3", opts?: { sizeGb?: number; volumeKey?: string }): ServiceBundle {
  const volKey = opts?.volumeKey ?? `${key}-data`;
  return {
    service: service(key, {
      image: "chrislusf/seaweedfs:4.51_large_disk@sha256:f44a1d38dd2da974a16ccb26f9f9447152fd1c101ca03032e88819c6318d7bf6",
      startCommand: "weed mini -dir=/data -filer.defaultReplicaPlacement=000 -master.telemetry=false -volume.dir.idx=/data/idx -volume.index=leveldbLarge -volume.preStopSeconds=8 -volume.readMode=redirect -ip.bind=0.0.0.0 -webdav=false",
      healthcheck: { command: "wget -q -O /dev/null http://127.0.0.1:8333/healthz", timeoutSeconds: 120 },
      env: exportedEnv({
        AWS_ACCESS_KEY_ID: secret(20, "A-Z0-9"),
        AWS_SECRET_ACCESS_KEY: secret(40, "a-zA-Z0-9"),
        S3_ENDPOINT: `http://${PRIVATE_HOST}:8333`,
        S3_REGION: "us-east-1",
      }),
    }),
    volumes: [volume(volKey, [{ service: key, path: "/data" }], opts?.sizeGb !== undefined ? { sizeGb: opts.sizeGb } : undefined)],
    configs: [],
    env: {
      S3_ENDPOINT: ref(key, "S3_ENDPOINT"),
      S3_REGION: ref(key, "S3_REGION"),
      S3_ACCESS_KEY_ID: ref(key, "AWS_ACCESS_KEY_ID"),
      S3_SECRET_ACCESS_KEY: ref(key, "AWS_SECRET_ACCESS_KEY"),
    },
  };
}
