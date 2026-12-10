import { group, hex, input, inputRef, postgres, redis, ref, service, template, volume, type EnvInput, type TemplateSpec } from "../../src/helpers.ts";

/**
 * n8n, alone or in queue mode with `workers` worker replicas. Queue mode only adds services and env, so every key the
 * plain template has keeps its name and an install can switch to workers without a rename. `ployzLogin` puts the editor
 * behind the Ployz login with n8n's public paths left open; without it n8n's own owner login is the only one.
 */
export function n8n(opts: { id: string; version: number; workers: number; ployzLogin: boolean; name: string; description: string }): TemplateSpec {
  const queue = opts.workers > 0;
  const db = postgres("postgres", { database: "n8n" });
  const cache = redis("redis");

  const shared: Record<string, EnvInput> = {
    N8N_PROTOCOL: "https",
    WEBHOOK_URL: queue ? { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/", exported: true } : "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    N8N_ENCRYPTION_KEY: queue ? { value: hex(32), exported: true } : hex(32),
    DB_TYPE: "postgresdb",
    DB_POSTGRESDB_HOST: db.env.PGHOST,
    DB_POSTGRESDB_PORT: db.env.PGPORT,
    DB_POSTGRESDB_DATABASE: db.env.PGDATABASE,
    DB_POSTGRESDB_USER: db.env.PGUSER,
    DB_POSTGRESDB_PASSWORD: db.env.PGPASSWORD,
    GENERIC_TIMEZONE: inputRef("TIMEZONE"),
  };
  const queueEnv: Record<string, EnvInput> = queue
    ? {
        EXECUTIONS_MODE: "queue",
        OFFLOAD_MANUAL_EXECUTIONS_TO_WORKERS: "true",
        QUEUE_BULL_REDIS_HOST: cache.env.REDISHOST,
        QUEUE_BULL_REDIS_PORT: cache.env.REDISPORT,
        QUEUE_BULL_REDIS_USERNAME: cache.env.REDISUSER,
        QUEUE_BULL_REDIS_PASSWORD: cache.env.REDISPASSWORD,
        QUEUE_BULL_REDIS_DUALSTACK: "true",
      }
    : {};

  const app = service("n8n", {
    image: "docker.io/n8nio/n8n:2",
    template: { id: opts.id, version: opts.version },
    healthcheck: { path: "/healthz", timeoutSeconds: 60 },
    public: opts.ployzLogin
      ? {
          port: 5678,
          login: {
            open: ["/webhook/*", "/webhook-test/*", "/webhook-waiting/*", "/form/*", "/form-test/*", "/form-waiting/*", "/mcp/*", "/mcp-test/*"],
          },
        }
      : { port: 5678, ownLogin: "n8n keeps its own owner account, and webhooks, forms and MCP triggers must stay public" },
    env: {
      PORT: "5678",
      N8N_HOST: "${{ PLOYZ_PUBLIC_DOMAIN }}",
      N8N_PORT: "5678",
      ...shared,
      ...queueEnv,
    },
  });

  const worker = service("n8n-worker", {
    image: "docker.io/n8nio/n8n:2",
    startCommand: ["worker"],
    replaceEntrypoint: false,
    replicas: opts.workers,
    healthcheck: { path: "/healthz/readiness", timeoutSeconds: 120 },
    env: {
      PORT: "5678",
      QUEUE_HEALTH_CHECK_ACTIVE: "true",
      QUEUE_HEALTH_CHECK_PORT: "5678",
      ...shared,
      WEBHOOK_URL: ref("n8n", "WEBHOOK_URL"),
      N8N_ENCRYPTION_KEY: ref("n8n", "N8N_ENCRYPTION_KEY"),
      ...queueEnv,
    },
  });

  return template({
    id: opts.id,
    version: opts.version,
    ...(opts.ployzLogin ? { requires: ["login"] } : {}),
    appVersion: "2",
    name: opts.name,
    description: opts.description,
    category: "automation",
    icon: "n8n",
    inputs: [
      input.string("TIMEZONE", {
        label: "Timezone",
        hint: "Optional IANA timezone for scheduled workflows (e.g. America/New_York).",
        required: false,
      }),
    ],
    services: queue ? [app, worker, db.service, cache.service] : [app, db.service],
    volumes: [
      volume("n8n-data", [{ service: "n8n", path: "/home/node/.n8n" }]),
      ...db.volumes,
      ...(queue ? cache.volumes : []),
    ],
    groups: [group("n8n", queue ? ["n8n", "n8n-worker", "postgres", "redis"] : ["n8n", "postgres"])],
  });
}
