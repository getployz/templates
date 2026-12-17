import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, input, inputRef, mariadb, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = mariadb("mariadb", { database: "passbolt" });

/**
 * Passbolt's Docker image installs itself with no admin, and upstream makes the first admin with `register_user` in a
 * shell. start.sh runs the image's own entrypoint and, on the first start, registers the admin from the install inputs
 * once Passbolt answers, so Passbolt emails the setup link. A marker on the passbolt-gpg volume keeps a later start
 * from making a deleted admin again. The link is never written to the logs. The OpenPGP server key and the JWT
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
  about:
    "Passbolt is an open-source password manager built for teams. Each person signs in with a browser extension that holds their own OpenPGP key, and every password is encrypted in the browser before it reaches the server. Sharing a password with a colleague or a group encrypts it again for each of their keys, so the server never sees a password in plain text. Passbolt keeps passwords, TOTP codes, notes and custom fields in private and shared folders, and it has mobile apps for iOS and Android and a desktop app for Windows.\n\nThis template runs Passbolt Community Edition from its official Docker image, with MariaDB and your Server's HTTPS in front. Passbolt invites everyone by email, so you give it your SMTP server when you install, and the template registers the first admin for you, which upstream's guide does with a command in the container.",
  replaces: [
    {
      name: "Passbolt Cloud Business",
      url: "https://www.passbolt.com/pricing/cloud",
      price: "$5.40 a month per user, at least 10 users",
    },
    {
      name: "1Password Teams Starter Pack",
      url: "https://1password.com/pricing/password-manager",
      price: "$19.95 a month for up to 10 people",
    },
    {
      name: "Bitwarden Teams",
      url: "https://bitwarden.com/pricing/business/",
      price: "$4 a month per user",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Once the deploy finishes, Passbolt emails the admin address you gave at install a **Welcome to passbolt** message, usually within two minutes. Choose **Get started** in it.",
    "Passbolt asks you to install its browser extension. Install it for your browser, then choose **Refresh to detect extension**.",
    "Choose a passphrase, download your recovery kit and tick **I safely stored my recovery kit**, then pick the colour and three letters of your security token. Your passphrase and recovery kit are the only way into your account: nobody, Ployz included, can reset them.",
    "Choose **Create** → **Password** and save your first password. To bring your team in, open **Users**, choose **Create** → **User**, and Passbolt emails them an invite.",
  ],
  faqs: [
    {
      q: "Is Passbolt free?",
      a: "Passbolt Community Edition is open source under the AGPL-3.0 license, with unlimited users, sharing, folders, groups, TOTP, the browser extensions and the mobile apps. SSO, LDAP sync, account recovery, tags and the activity log are in Passbolt Pro, a paid subscription key for the Pro image. You pay only for the server.",
    },
    {
      q: "Why does Passbolt need an SMTP server?",
      a: "Passbolt has no sign-up form: every account, the first admin included, starts from an email with a setup link, and the same goes for account recovery. Use any SMTP service, such as Resend, Brevo, Postmark, Mailgun or Amazon SES, and give its host, port, username, password and a sender address it accepts when you install. The template uses STARTTLS, which port 587 needs. For port 465, set `EMAIL_TRANSPORT_DEFAULT_HOST` on the passbolt service to `ssl://` followed by the host and delete `EMAIL_TRANSPORT_DEFAULT_TLS`, then deploy.",
    },
    {
      q: "The welcome email never came. What now?",
      a: "Check the SMTP variables on the passbolt service, fix them and deploy. Then open `https://<your Passbolt address>/users/recover`, enter the admin email, accept the terms and choose **Next**: Passbolt emails a new setup link to an account that hasn't finished setup. The template never writes the setup link to the logs, because anyone holding it could take over the admin account.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Passbolt signs people in with the private key in their browser extension, and the extensions, mobile apps and CLI talk to the server's API directly. A sign-in page in front would block them, and it can't stand in for each person's key.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes, but pick it before you invite your team. Add the domain to the passbolt service in the dashboard and point its DNS at your Server, then deploy again so Passbolt's address follows it. Each browser extension and mobile app is tied to the address it was set up with, so after a change everyone has to recover their account on the new address with their recovery kit.",
    },
    {
      q: "What should I back up?",
      a: "The passbolt-mariadb-data volume holds the encrypted passwords and users, and passbolt-gpg holds the server's OpenPGP key. Keep Ployz backups of both, from the same time. Each browser extension checks the server key on every sign-in, so restoring the database without its key locks everyone out until the key is back.",
    },
    {
      q: "How do I update Passbolt?",
      a: "Passbolt publishes only full release tags such as `5.19.0-1-ce-non-root`, so the template pins a release. To update, set the passbolt service's **Container image** to the newer `passbolt/passbolt:<version>-ce-non-root` tag and deploy. Passbolt migrates its database when it starts. Read the release notes first and keep a backup of the database and the passbolt-gpg volume.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  pairsWith: ["vaultwarden", "infisical", "openbao"],
};
