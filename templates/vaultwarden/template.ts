import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["vaultwarden", "bitwarden", "password manager", "security"],
  website: "https://github.com/dani-garcia/vaultwarden",
  repository: "https://github.com/dani-garcia/vaultwarden",
  docs: "https://github.com/dani-garcia/vaultwarden/wiki",
  author: "getployz",
  primaryKeyword: "vaultwarden self hosted",
  secondaryKeywords: [
    "self host vaultwarden",
    "vaultwarden docker",
    "self hosted bitwarden",
    "self hosted password manager",
  ],
  title: "Self-host Vaultwarden, a Bitwarden server, on your own server",
  summary: "Run Vaultwarden with PostgreSQL on a server you rent and use the official Bitwarden apps and browser extensions with your own password vault.",
  about: "Vaultwarden is a lightweight server for Bitwarden, the open-source password manager. The official Bitwarden apps, browser extensions and web vault all work with it, so your family or team keeps passwords, passkeys, cards and notes in one place.\n\nHosting it yourself suits you if you want your vault on a server you control without a per-user bill. Your vault is encrypted on your device with your master password before it reaches the server. This template runs Vaultwarden with PostgreSQL and gives it the https address the Bitwarden apps need.",
  replaces: [
    {
      name: "Bitwarden Families",
      url: "https://bitwarden.com/pricing/",
      price: "$3.99 a month for up to 6 users",
    },
    {
      name: "Bitwarden Teams",
      url: "https://bitwarden.com/pricing/business/",
      price: "$4 a month per user",
    },
    {
      name: "1Password Families",
      url: "https://1password.com/pricing/password-manager",
      price: "$5.99 a month billed yearly for up to 5 people",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Vaultwarden address, shown on the service in the dashboard. It opens the Bitwarden web vault.",
    "Choose **Create account**, then pick a strong master password and keep it safe. It encrypts your vault, so nobody, Ployz included, can reset it.",
    "Skip the browser extension prompt for now, then choose **Add** > **Login** and save your first password.",
    "In a Bitwarden app or browser extension, pick **self-hosted** on the sign-in screen, enter your Vaultwarden address, and sign in.",
    "Once everyone has an account, set `SIGNUPS_ALLOWED` to `false` in the vaultwarden service's Variables and deploy. You can still invite people to an organization from the web vault, then send them your address to sign up with the invited email.",
  ],
  faqs: [
    {
      q: "Is Vaultwarden free?",
      a: "Yes. Vaultwarden is open source under the AGPL-3.0 license, and organizations, sharing, attachments and two-step login need no paid plan. You pay only for the server.",
    },
    {
      q: "Do the official Bitwarden apps work with it?",
      a: "Yes. On the sign-in screen of a Bitwarden app or browser extension, choose **self-hosted** and enter your Vaultwarden address.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "The Bitwarden apps and extensions sign in to your Vaultwarden with your own account and master password, and a sign-in page in front of it would block them. Your master password also encrypts the vault, so it can't be swapped for another login.",
    },
    {
      q: "Can anyone create an account?",
      a: "At first, yes, so you can create yours. Once your family or team has signed up, set `SIGNUPS_ALLOWED` to `false` on the vaultwarden service and deploy. Organization owners can still invite people in the web vault. Vaultwarden sends no email until you set up SMTP, so send invitees your address yourself; they sign up with the invited email.",
    },
    {
      q: "Is the admin page on?",
      a: "No. `/admin` stays off until you add an `ADMIN_TOKEN` variable to the vaultwarden service, ticked **Sealed**, and deploy. Choose a long random value and keep a copy, because a sealed value can't be read back.",
    },
    {
      q: "Where is my vault stored?",
      a: "Vault items live in PostgreSQL, encrypted with your master password before they leave your device. Attachments, Sends and the server's signing key live on a volume.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-11",
  pairsWith: [
    "uptime-kuma",
    "code-server",
    "privatebin",
  ],
};

import { group, postgres, service, template, volume } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "vaultwarden" });

const app = service("vaultwarden", {
  image: "vaultwarden/server:1.37.5",
  template: { id: "vaultwarden", version: 3 },
  healthcheck: { path: "/alive", timeoutSeconds: 60 },
  public: { port: 80 },
  env: {
    DOMAIN: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    DATABASE_URL: db.env.DATABASE_URL,
    SIGNUPS_ALLOWED: "true",
    IP_HEADER: "X-Forwarded-For",
  },
});

export default template({
  id: "vaultwarden",
  version: 3,
  appVersion: "1.37",
  name: "Vaultwarden",
  description: "A Bitwarden-compatible password manager server, backed by PostgreSQL.",
  category: "security",
  icon: "vaultwarden",
  services: [app, db.service],
  volumes: [
    volume("vaultwarden-data", [{ service: "vaultwarden", path: "/data" }], { sizeGb: 1 }),
    ...db.volumes,
  ],
  groups: [group("Vaultwarden", ["vaultwarden", "postgres"])],
});
