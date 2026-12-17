import { readFileSync } from "node:fs";
import { config, group, hex, input, inputRef, postgres, redis, ref, seaweedfs, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const caddyfile = readFileSync(new URL("./files/Caddyfile", import.meta.url), "utf8");

// AppFlowy keeps AI search embeddings with pgvector, which this PostgreSQL build carries.
const db = postgres("postgres", { database: "appflowy", vectorchord: true });
const cache = redis("redis");
// AppFlowy signs file links for its private S3 address; the appflowy front service serves them at /minio-api.
const s3 = seaweedfs("s3", { sizeGb: 20, buckets: "appflowy" });

const publicUrl = `https://${ref("appflowy", "PLOYZ_PUBLIC_DOMAIN")}`;
const gotrueUrl = `http://${ref("gotrue", "PLOYZ_PRIVATE_DOMAIN")}:9999`;
const cloudUrl = `http://${ref("cloud", "PLOYZ_PRIVATE_DOMAIN")}:8000`;

const storage = {
  APPFLOWY_S3_USE_MINIO: "true",
  APPFLOWY_S3_MINIO_URL: s3.env.S3_ENDPOINT,
  APPFLOWY_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  APPFLOWY_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  APPFLOWY_S3_BUCKET: "appflowy",
  APPFLOWY_S3_REGION: s3.env.S3_REGION,
};

const gotrue = service("gotrue", {
  image: "appflowyinc/gotrue:0.23.0",
  healthcheck: { path: "/health", port: 9999, timeoutSeconds: 120 },
  env: {
    PORT: "9999",
    DATABASE_URL: `${db.env.DATABASE_URL}?search_path=auth`,
    GOTRUE_DB_DRIVER: "postgres",
    API_EXTERNAL_URL: `${publicUrl}/gotrue`,
    GOTRUE_SITE_URL: "appflowy-flutter://",
    GOTRUE_URI_ALLOW_LIST: "**",
    GOTRUE_JWT_SECRET: hex(32),
    GOTRUE_JWT_EXP: "604800",
    GOTRUE_JWT_ADMIN_GROUP_NAME: "supabase_admin",
    GOTRUE_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    GOTRUE_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    GOTRUE_DISABLE_SIGNUP: "true",
    GOTRUE_MAILER_AUTOCONFIRM: "true",
    GOTRUE_MAILER_URLPATHS_CONFIRMATION: "/gotrue/verify",
    GOTRUE_MAILER_URLPATHS_INVITE: "/gotrue/verify",
    GOTRUE_MAILER_URLPATHS_RECOVERY: "/gotrue/verify",
    GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE: "/gotrue/verify",
  },
});

const cloud = service("cloud", {
  image: "appflowyinc/appflowy_cloud:0.23.0",
  healthcheck: { path: "/api/health", port: 8000, timeoutSeconds: 300 },
  env: {
    RUST_LOG: "info",
    APPFLOWY_ENVIRONMENT: "production",
    APPFLOWY_BASE_URL: publicUrl,
    APPFLOWY_WEB_URL: publicUrl,
    APPFLOWY_DATABASE_URL: db.env.DATABASE_URL,
    APPFLOWY_DATABASE_MAX_CONNECTIONS: "40",
    APPFLOWY_REDIS_URI: cache.env.REDIS_URL,
    APPFLOWY_GOTRUE_BASE_URL: gotrueUrl,
    APPFLOWY_GOTRUE_JWT_SECRET: ref("gotrue", "GOTRUE_JWT_SECRET"),
    APPFLOWY_ACCESS_CONTROL: "true",
    ...storage,
    APPFLOWY_S3_CREATE_BUCKET: "true",
    APPFLOWY_S3_PRESIGNED_URL_ENDPOINT: `${publicUrl}/minio-api`,
    AI_ENABLED: "false",
    APPFLOWY_SEARCH_ENABLED: "true",
    APPFLOWY_SEARCH_SERVICE_URL: `http://${ref("search", "PLOYZ_PRIVATE_DOMAIN")}:4002`,
    APPFLOWY_MCP_BASE_URL: "",
  },
});

const worker = service("worker", {
  image: "appflowyinc/appflowy_worker:0.23.0",
  healthcheck: { path: "/ready", port: 4001, timeoutSeconds: 300 },
  after: ["cloud"],
  env: {
    RUST_LOG: "info",
    APPFLOWY_ENVIRONMENT: "production",
    APPFLOWY_WORKER_ENVIRONMENT: "production",
    APPFLOWY_WORKER_PORT: "4001",
    APPFLOWY_WORKER_DATABASE_URL: db.env.DATABASE_URL,
    APPFLOWY_WORKER_DATABASE_NAME: db.env.PGDATABASE,
    APPFLOWY_WORKER_REDIS_URL: cache.env.REDIS_URL,
    APPFLOWY_WORKER_IMPORT_TICK_INTERVAL: "30",
    ...storage,
    AI_ENABLED: "false",
  },
});

const search = service("search", {
  image: "appflowyinc/appflowy_search:0.23.0",
  healthcheck: { path: "/health", port: 4002, timeoutSeconds: 300 },
  env: {
    RUST_LOG: "info",
    APPFLOWY_SEARCH_HOST: "[::]",
    APPFLOWY_SEARCH_PORT: "4002",
    APPFLOWY_SEARCH_DATABASE_URL: db.env.DATABASE_URL,
    APPFLOWY_WEB_URL: publicUrl,
    APPFLOWY_GOTRUE_JWT_SECRET: ref("gotrue", "GOTRUE_JWT_SECRET"),
    ...storage,
    APPFLOWY_BACKGROUND_INDEXER_ENABLED: "true",
    APPFLOWY_KEYWORD_SEARCH_ENABLED: "true",
    APPFLOWY_KEYWORD_WORKER_ENABLED: "true",
    APPFLOWY_KEYWORD_INDEX_DIR: "/var/lib/appflowy/keyword_index",
    AI_ENABLED: "false",
  },
});

const admin = service("admin", {
  image: "appflowyinc/admin_frontend:0.22.8",
  healthcheck: { path: "/console/login", port: 3000, timeoutSeconds: 120 },
  env: {
    APPFLOWY_BASE_URL: publicUrl,
    APPFLOWY_GOTRUE_BASE_URL: gotrueUrl,
    ADMIN_FRONTEND_APPFLOWY_CLOUD_URL: cloudUrl,
  },
});

const web = service("web", {
  image: "appflowyinc/appflowy_web:0.22.7",
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 120 },
  env: {
    APPFLOWY_BASE_URL: publicUrl,
    APPFLOWY_GOTRUE_BASE_URL: `${publicUrl}/gotrue`,
    APPFLOWY_WS_BASE_URL: `wss://${ref("appflowy", "PLOYZ_PUBLIC_DOMAIN")}/ws/v2`,
    APPFLOWY_MCP_BASE_URL: "",
  },
});

const front = service("appflowy", {
  image: "caddy:2",
  template: { id: "appflowy", version },
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:2019/config/"], timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    GOTRUE: `${ref("gotrue", "PLOYZ_PRIVATE_DOMAIN")}:9999`,
    CLOUD: `${ref("cloud", "PLOYZ_PRIVATE_DOMAIN")}:8000`,
    ADMIN: `${ref("admin", "PLOYZ_PRIVATE_DOMAIN")}:3000`,
    WEB: `${ref("web", "PLOYZ_PRIVATE_DOMAIN")}:80`,
    S3: `${ref("s3", "PLOYZ_PRIVATE_DOMAIN")}:8333`,
  },
});

export default template({
  id: "appflowy",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.23",
  name: "AppFlowy",
  description: "AppFlowy Cloud, the Notion alternative with docs, wikis, databases and kanban boards, with its web app and admin console on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "appflowy",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to AppFlowy and its admin console with this email. It doesn't need to receive mail.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 72 characters. You sign in to AppFlowy and its admin console with it.",
      minLength: 8,
      maxLength: 72,
    }),
  ],
  services: [front, cloud, gotrue, worker, search, admin, web, db.service, cache.service, s3.service],
  volumes: [volume("search-index", [{ service: "search", path: "/var/lib/appflowy/keyword_index" }], { sizeGb: 5 }), ...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [config("proxy", [{ name: "Caddyfile", content: caddyfile }], [{ service: "appflowy", path: "/etc/caddy" }])],
  groups: [group("AppFlowy", ["appflowy", "cloud", "gotrue", "worker", "search", "admin", "web", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["appflowy", "notion alternative", "notes", "wiki", "docs", "kanban", "knowledge base", "postgres"],
  website: "https://appflowy.com",
  repository: "https://github.com/AppFlowy-IO/AppFlowy-SelfHost-Commercial",
  docs: "https://appflowy.com/docs/Step-by-step-Self-Hosting-Guide---From-Zero-to-Production",
  author: "getployz",
  license: "LicenseRef-AppFlowy-Self-Hosted",
  licenseNote: "The server images are AppFlowy's own self-hosted build under its commercial license, free for one member with up to three guest editors; AppFlowy Web and the desktop and mobile apps are AGPL-3.0.",
  verified: "2026-12-17",
};
