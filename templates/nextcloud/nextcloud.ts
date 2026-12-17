import { config, group, input, inputRef, postgres, redis, seaweedfs, service, template, volume, type CheckedService, type EnvInput, type TemplateConfig, type TemplateConfigFile, type TemplateInput, type TemplateSpec, type TemplateVolume } from "../../src/helpers.ts";

const version = 4;
const image = "nextcloud:35-apache";

const repair = `#!/bin/sh
set -eu
php /var/www/html/occ db:add-missing-indices
php /var/www/html/occ maintenance:repair --include-expensive
`;

const hsts = `#!/bin/sh
set -eu
htaccess=/var/www/html/.htaccess
if ! grep -q Strict-Transport-Security "$htaccess"; then
  printf '\\n<IfModule mod_headers.c>\\n  Header always set Strict-Transport-Security "max-age=15552000"\\n</IfModule>\\n' >> "$htaccess"
fi
`;

/** Nextcloud's services, volumes, configs and inputs, for the nextcloud template and a template that pairs an app with it. */
export interface NextcloudStack {
  services: CheckedService[];
  volumes: TemplateVolume[];
  configs: TemplateConfig[];
  inputs: TemplateInput[];
  members: string[];
}

/**
 * Nextcloud with its files on a volume (`local`) or in S3 primary storage (`s3`). The S3 variant only adds the `s3`
 * service and the `OBJECTSTORE_S3_*` env, so every member the local variant has keeps its key and kind (rule 16).
 * `env` and `hooks` add to the nextcloud service's env and entrypoint hooks, for a template that wires an app into it.
 */
export function nextcloudStack(opts: { storage: "local" | "s3"; env?: Record<string, EnvInput>; hooks?: TemplateConfigFile[] }): NextcloudStack {
  const s3Storage = opts.storage === "s3";
  const db = postgres("postgres", { database: "nextcloud" });
  const cache = redis("redis");
  const s3 = seaweedfs("s3", { buckets: "nextcloud", sizeGb: 15 });

  const objectStore: Record<string, EnvInput> = s3Storage
    ? {
        OBJECTSTORE_S3_BUCKET: "nextcloud",
        OBJECTSTORE_S3_HOST: "${{ s3.PLOYZ_PRIVATE_DOMAIN }}",
        OBJECTSTORE_S3_PORT: "8333",
        OBJECTSTORE_S3_SSL: "false",
        OBJECTSTORE_S3_USEPATH_STYLE: "true",
        OBJECTSTORE_S3_REGION: s3.env.S3_REGION,
        OBJECTSTORE_S3_KEY: s3.env.S3_ACCESS_KEY_ID,
        OBJECTSTORE_S3_SECRET: s3.env.S3_SECRET_ACCESS_KEY,
      }
    : {};

  const hooks = config(
    "hooks",
    [
      { name: "post-installation/repair.sh", content: repair, mode: "0555" },
      { name: "post-upgrade/repair.sh", content: repair, mode: "0555" },
      { name: "before-starting/hsts.sh", content: hsts, mode: "0555" },
      ...(opts.hooks ?? []),
    ],
    [{ service: "nextcloud", path: "/docker-entrypoint-hooks.d" }],
  );

  const app = service("nextcloud", {
    image,
    template: { id: "nextcloud", version },
    startCommand: ["sh", "-c", "/cron.sh & exec /entrypoint.sh apache2-foreground"],
    replaceEntrypoint: true,
    stopSignal: "SIGWINCH",
    healthcheck: {
      command: `curl -fsS http://127.0.0.1/status.php | grep '"installed":true' | grep -q '"needsDbUpgrade":false'`,
      timeoutSeconds: 300,
    },
    public: { port: 80 },
    env: {
      NEXTCLOUD_ADMIN_USER: inputRef("ADMIN_USER"),
      NEXTCLOUD_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
      POSTGRES_HOST: db.env.PGHOST,
      POSTGRES_DB: db.env.PGDATABASE,
      POSTGRES_USER: db.env.PGUSER,
      POSTGRES_PASSWORD: db.env.PGPASSWORD,
      REDIS_HOST: cache.env.REDISHOST,
      REDIS_HOST_PASSWORD: cache.env.REDISPASSWORD,
      APACHE_DISABLE_REWRITE_IP: "1",
      TRUSTED_PROXIES: "10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 fd00::/8",
      OVERWRITEHOST: "${{ PLOYZ_PUBLIC_DOMAIN }}",
      OVERWRITEPROTOCOL: "https",
      OVERWRITECLIURL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
      NC_maintenance_window_start: "1",
      ...objectStore,
      ...opts.env,
    },
  });

  const html = volume("nextcloud-data", [{ service: "nextcloud", path: "/var/www/html" }], { sizeGb: s3Storage ? 3 : 15 });

  return {
    services: [app, db.service, cache.service, ...(s3Storage ? [s3.service] : [])],
    volumes: [html, ...db.volumes, ...cache.volumes, ...(s3Storage ? s3.volumes : [])],
    configs: [hooks],
    inputs: [
      input.string("ADMIN_USER", {
        label: "Admin username",
        hint: "The Nextcloud account created at install, with full admin rights. Use letters a-z and A-Z, digits, spaces and the characters _ . @ - ' only.",
        required: true,
        default: "admin",
        pattern: "[a-zA-Z0-9 _.@'-]+",
      }),
      input.secret("ADMIN_PASSWORD", {
        label: "Admin password",
        hint: "Pick a long one you keep in your password manager. You sign in to Nextcloud with it, and can change it there later.",
      }),
    ],
    members: ["nextcloud", "postgres", "redis", ...(s3Storage ? ["s3"] : [])],
  };
}

export function nextcloud(opts: { storage: "local" | "s3" }): TemplateSpec {
  const stack = nextcloudStack(opts);
  return template({
    id: "nextcloud",
    version,
    requires: opts.storage === "s3" ? ["healthcheck_port"] : [],
    appVersion: "35",
    name: "Nextcloud",
    description: "Self-hosted file sync and sharing, a Google Drive and Dropbox alternative, on PostgreSQL and Redis.",
    category: "storage",
    icon: "nextcloud",
    inputs: stack.inputs,
    services: stack.services,
    volumes: stack.volumes,
    configs: stack.configs,
    groups: [group("Nextcloud", stack.members)],
  });
}
