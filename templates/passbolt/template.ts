import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, input, inputRef, mariadb, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = mariadb("mariadb", { database: "passbolt" });

/**
 * Passbolt's Docker image installs itself with no admin, and upstream makes the first admin with `register_user` in a
 * shell. start.sh runs the image's own entrypoint and, once Passbolt answers, registers the admin from the install
 * inputs, so Passbolt emails the setup link. The link is never written to the logs. The OpenPGP server key and the JWT
 * keys for the mobile apps are made by the entrypoint on first start and kept on volumes, as upstream's compose does.
 */
const app = service("passbolt", {
  image: "passbolt/passbolt:5.19.0-1-ce-non-root",
  template: { id: "passbolt", version },
  replaceEntrypoint: true,
  startCommand: ["bash", "/etc/passbolt-ployz/start.sh"],
  healthcheck: { path: "/healthcheck/status.json", timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    APP_FULL_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DATASOURCES_DEFAULT_HOST: db.env.MYSQLHOST,
    DATASOURCES_DEFAULT_PORT: db.env.MYSQLPORT,
    DATASOURCES_DEFAULT_USERNAME: db.env.MYSQLUSER,
    DATASOURCES_DEFAULT_PASSWORD: db.env.MYSQLPASSWORD,
    DATASOURCES_DEFAULT_DATABASE: db.env.MYSQLDATABASE,
    PASSBOLT_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    PASSBOLT_ADMIN_FIRST_NAME: inputRef("ADMIN_FIRST_NAME"),
    PASSBOLT_ADMIN_LAST_NAME: inputRef("ADMIN_LAST_NAME"),
    PASSBOLT_KEY_EMAIL: inputRef("SMTP_FROM"),
    EMAIL_DEFAULT_FROM: inputRef("SMTP_FROM"),
    EMAIL_TRANSPORT_DEFAULT_HOST: inputRef("SMTP_HOST"),
    EMAIL_TRANSPORT_DEFAULT_PORT: inputRef("SMTP_PORT"),
    EMAIL_TRANSPORT_DEFAULT_USERNAME: inputRef("SMTP_USERNAME"),
    EMAIL_TRANSPORT_DEFAULT_PASSWORD: inputRef("SMTP_PASSWORD"),
    EMAIL_TRANSPORT_DEFAULT_TLS: "true",
  },
});

export default template({
  id: "passbolt",
  version,
  appVersion: "5.19",
  name: "Passbolt",
  description: "An open-source password manager for teams, with end-to-end encrypted sharing, browser extensions and mobile apps, on MariaDB.",
  category: "security",
  icon: "passbolt",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "Passbolt emails the first admin account's setup link to this address.",
      required: true,
      format: "email",
    }),
    input.string("ADMIN_FIRST_NAME", {
      label: "Admin first name",
      required: true,
      minLength: 1,
      maxLength: 64,
    }),
    input.string("ADMIN_LAST_NAME", {
      label: "Admin last name",
      required: true,
      minLength: 1,
      maxLength: 64,
    }),
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Passbolt invites every user, the first admin included, by email, so it needs a mail server, such as smtp.resend.com or smtp-relay.brevo.com. Letters, digits, dots and dashes only.",
      required: true,
      pattern: "[A-Za-z0-9.-]+",
    }),
    input.number("SMTP_PORT", {
      label: "SMTP port",
      hint: "587 for STARTTLS, which most providers offer.",
      required: true,
      default: 587,
      min: 1,
      max: 65535,
    }),
    input.string("SMTP_USERNAME", {
      label: "SMTP username",
      hint: "The username your SMTP provider gives you, often an email address or a fixed word such as resend or apikey.",
      required: true,
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key.",
      required: true,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Passbolt's emails come from, which your SMTP provider must accept, such as passbolt@yourdomain.com.",
      required: true,
      format: "email",
    }),
  ],
  services: [app, db.service],
  volumes: [
    volume("passbolt-gpg", [{ service: "passbolt", path: "/etc/passbolt/gpg" }], { sizeGb: 1 }),
    volume("passbolt-jwt", [{ service: "passbolt", path: "/etc/passbolt/jwt" }], { sizeGb: 1 }),
    ...db.volumes,
  ],
  configs: [config("start", [{ name: "start.sh", content: file("start.sh") }], [{ service: "passbolt", path: "/etc/passbolt-ployz" }])],
  groups: [group("Passbolt", ["passbolt", "mariadb"])],
});

export const meta: TemplateMeta = {
  tags: ["passbolt", "password manager", "team password manager", "security", "mariadb"],
  website: "https://www.passbolt.com",
  repository: "https://github.com/passbolt/passbolt_api",
  docs: "https://www.passbolt.com/docs/hosting/install/ce/docker/",
  author: "getployz",
  primaryKeyword: "passbolt self hosted",
  secondaryKeywords: ["passbolt docker", "passbolt docker compose", "self host passbolt", "self hosted team password manager", "passbolt community edition"],
  title: "Self-host Passbolt, the open-source team password manager",
  summary: "Run Passbolt Community Edition with MariaDB on a server you rent, and share passwords with your team through its browser extensions and mobile apps.",
  about: "TODO",
  license: "AGPL-3.0-only",
};
