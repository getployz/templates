import { config, group, input, inputRef, postgres, redis, ref, seaweedfs, service, template, volume, type EnvInput, type TemplateSpec } from "../../src/helpers.ts";

const version = 1;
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

/**
 * Nextcloud with its files on a volume (`local`) or in S3 primary storage (`s3`). The S3 variant only adds the `s3`
 * service and the `OBJECTSTORE_S3_*` env, so every member the local variant has keeps its key and kind (rule 16).
 */
export function nextcloud(opts: { storage: "local" | "s3" }): TemplateSpec {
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

  const shared: Record<string, EnvInput> = {
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_HOST_PASSWORD: cache.env.REDISPASSWORD,
    TRUSTED_PROXIES: "10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 fd00::/8",
    OVERWRITEPROTOCOL: "https",
    NC_maintenance_window_start: "1",
    ...objectStore,
  };

  const hooks = config(
    "hooks",
    [
      { name: "post-installation/repair.sh", content: repair, mode: "0555" },
      { name: "post-upgrade/repair.sh", content: repair, mode: "0555" },
      { name: "before-starting/hsts.sh", content: hsts, mode: "0555" },
    ],
    [{ service: "nextcloud", path: "/docker-entrypoint-hooks.d" }],
  );

  const app = service("nextcloud", {
    image,
    template: { id: "nextcloud", version },
    healthcheck: { path: "/status.php", timeoutSeconds: 300 },
    public: { port: 80 },
    env: {
      NEXTCLOUD_ADMIN_USER: inputRef("ADMIN_USER"),
      NEXTCLOUD_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
      NEXTCLOUD_TRUSTED_DOMAINS: "${{ PLOYZ_PUBLIC_DOMAIN }}",
      POSTGRES_HOST: db.env.PGHOST,
      POSTGRES_DB: db.env.PGDATABASE,
      POSTGRES_USER: db.env.PGUSER,
      POSTGRES_PASSWORD: db.env.PGPASSWORD,
      APACHE_DISABLE_REWRITE_IP: "1",
      OVERWRITEHOST: { value: "${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
      OVERWRITECLIURL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
      ...shared,
    },
  });

  const cron = service("cron", {
    image,
    startCommand: ["/cron.sh"],
    replaceEntrypoint: false,
    after: ["nextcloud"],
    healthcheck: { command: `su -p -s /bin/sh www-data -c "php /var/www/html/occ status --exit-code"`, timeoutSeconds: 120 },
    env: {
      OVERWRITEHOST: ref("nextcloud", "OVERWRITEHOST"),
      OVERWRITECLIURL: ref("nextcloud", "OVERWRITECLIURL"),
      ...shared,
    },
  });

  const html = volume(
    "nextcloud-data",
    [
      { service: "nextcloud", path: "/var/www/html" },
      { service: "cron", path: "/var/www/html" },
    ],
    { sizeGb: s3Storage ? 3 : 15, sharedWrites: true },
  );

  const members = ["nextcloud", "cron", "postgres", "redis", ...(s3Storage ? ["s3"] : [])];
  return template({
    id: "nextcloud",
    version,
    appVersion: "35",
    name: "Nextcloud",
    description: "Self-hosted file sync and sharing, a Google Drive and Dropbox alternative, on PostgreSQL and Redis.",
    category: "storage",
    icon: "nextcloud",
    inputs: [
      input.string("ADMIN_USER", {
        label: "Admin username",
        hint: "The Nextcloud account created at install, with full admin rights.",
        required: true,
        default: "admin",
      }),
      input.secret("ADMIN_PASSWORD", {
        label: "Admin password",
        hint: "Pick a long one you keep in your password manager. You sign in to Nextcloud with it, and can change it there later.",
      }),
    ],
    services: [app, cron, db.service, cache.service, ...(s3Storage ? [s3.service] : [])],
    volumes: [html, ...db.volumes, ...cache.volumes, ...(s3Storage ? s3.volumes : [])],
    configs: [hooks],
    groups: [group("Nextcloud", members)],
  });
}
