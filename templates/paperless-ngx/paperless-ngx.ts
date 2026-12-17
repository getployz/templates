import { group, hex, input, inputRef, postgres, service, template, valkey, volume, type TemplateSpec } from "../../src/helpers.ts";

export const version = 4;

/**
 * Paperless-ngx, alone or with Tika and Gotenberg for Office documents and email. The Office variant only adds the two
 * services and the env that points Paperless at them, so every member Basic has keeps its key and kind (rule 16).
 */
export function paperless(opts: { office: boolean }): TemplateSpec {
  const db = postgres("postgres", { database: "paperless" });
  const broker = valkey("valkey");

  const app = service("paperless-ngx", {
    image: "ghcr.io/paperless-ngx/paperless-ngx:3.5",
    template: { id: "paperless-ngx", version },
    // Django answers only the PAPERLESS_URL host and loopback, so an HTTP probe from the bridge address gets a 400. Like the
    // image's own HEALTHCHECK, this curls localhost, but the login page, which answers 200 without a redirect.
    healthcheck: { command: ["curl", "-fsS", "--max-time", "5", "-o", "/dev/null", "http://localhost:8000/accounts/login/"], timeoutSeconds: 300 },
    public: { port: 8000 },
    env: {
      PAPERLESS_PORT: "8000",
      PAPERLESS_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
      PAPERLESS_SECRET_KEY: hex(32),
      PAPERLESS_PROXY_SSL_HEADER: '["HTTP_X_FORWARDED_PROTO", "https"]',
      PAPERLESS_ALLAUTH_TRUSTED_PROXY_COUNT: "1",
      PAPERLESS_DBENGINE: "postgresql",
      PAPERLESS_DBHOST: db.env.PGHOST,
      PAPERLESS_DBPORT: db.env.PGPORT,
      PAPERLESS_DBNAME: db.env.PGDATABASE,
      PAPERLESS_DBUSER: db.env.PGUSER,
      PAPERLESS_DBPASS: db.env.PGPASSWORD,
      PAPERLESS_REDIS: broker.env.REDIS_URL,
      PAPERLESS_ADMIN_USER: inputRef("ADMIN_USER"),
      PAPERLESS_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
      PAPERLESS_OCR_LANGUAGE: inputRef("OCR_LANGUAGE"),
      ...(opts.office
        ? {
            PAPERLESS_TIKA_ENABLED: "1",
            PAPERLESS_TIKA_ENDPOINT: "http://${{ tika.PLOYZ_PRIVATE_DOMAIN }}:9998",
            PAPERLESS_TIKA_GOTENBERG_ENDPOINT: "http://${{ gotenberg.PLOYZ_PRIVATE_DOMAIN }}:3000",
          }
        : {}),
    },
  });

  const gotenberg = service("gotenberg", {
    image: "docker.io/gotenberg/gotenberg:8",
    // Paperless converts .eml files with Gotenberg's Chromium; upstream's compose turns off JavaScript and remote content.
    startCommand: ["gotenberg", "--chromium-disable-javascript=true", "--chromium-allow-list=^file:///tmp/.*"],
    healthcheck: { path: "/health", port: 3000, timeoutSeconds: 120 },
  });

  const tika = service("tika", {
    image: "apache/tika:3.4.0.0",
    healthcheck: { path: "/version", port: 9998, timeoutSeconds: 120 },
  });

  return template({
    id: "paperless-ngx",
    version,
    requires: opts.office ? ["healthcheck_port"] : [],
    appVersion: "3.5",
    name: "Paperless-ngx",
    description: "Scan, OCR and search your paper documents: a self-hosted document archive backed by PostgreSQL.",
    category: "productivity",
    icon: "paperless-ngx",
    inputs: [
      input.string("ADMIN_USER", {
        label: "Admin username",
        hint: "The Paperless-ngx account created on the first deploy, with full admin rights.",
        required: true,
        default: "admin",
      }),
      input.secret("ADMIN_PASSWORD", {
        label: "Admin password",
        hint: "You sign in to Paperless-ngx with it. Pick a long one you keep in your password manager; you can change it in Paperless-ngx later.",
      }),
      input.string("OCR_LANGUAGE", {
        label: "Document language",
        hint: "The language OCR reads, as a Tesseract code: eng, deu, fra, ita or spa. Join several with +, as in deu+eng.",
        required: true,
        default: "eng",
        pattern: "[a-z_]+([+][a-z_]+)*",
      }),
    ],
    services: opts.office ? [app, gotenberg, tika, db.service, broker.service] : [app, db.service, broker.service],
    volumes: [
      volume("data", [{ service: "paperless-ngx", path: "/usr/src/paperless/data" }], { sizeGb: 2 }),
      volume("media", [{ service: "paperless-ngx", path: "/usr/src/paperless/media" }], { sizeGb: 10 }),
      volume("consume", [{ service: "paperless-ngx", path: "/usr/src/paperless/consume" }], { sizeGb: 1 }),
      ...db.volumes,
      ...broker.volumes,
    ],
    groups: [
      group(
        "Paperless-ngx",
        opts.office ? ["paperless-ngx", "gotenberg", "tika", "postgres", "valkey"] : ["paperless-ngx", "postgres", "valkey"],
      ),
    ],
  });
}
