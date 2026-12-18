import { config, group, hex, input, inputRef, postgres, redis, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "discourse" });
const cache = redis("redis");

const setup = [
  "set -e",
  "mkdir -p /shared/log/rails",
  "chown -R discourse:www-data /shared/log/rails",
  "cd /var/www/discourse",
  "su discourse -c 'bundle exec rake db:migrate'",
  `su discourse -c 'bundle exec rails runner "SiteSetting.force_https = true"'`,
].join("; ");

const realIp = `set_real_ip_from 10.0.0.0/8;
set_real_ip_from 172.16.0.0/12;
set_real_ip_from 192.168.0.0/16;
set_real_ip_from fc00::/7;
real_ip_header X-Forwarded-For;
real_ip_recursive on;
`;

const app = service("discourse", {
  image: "discourse/discourse:2026.7.7",
  template: { id: "discourse", version },
  preDeployCommand: setup,
  preDeployTimeout: 1200,
  healthcheck: { path: "/srv/status", port: 80, timeoutSeconds: 900 },
  public: { port: 80 },
  env: {
    DISCOURSE_HOSTNAME: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    DISCOURSE_DEVELOPER_EMAILS: inputRef("ADMIN_EMAIL"),
    DISCOURSE_SECRET_KEY_BASE: hex(64),
    DISCOURSE_DB_HOST: db.env.PGHOST,
    DISCOURSE_DB_PORT: db.env.PGPORT,
    DISCOURSE_DB_NAME: db.env.PGDATABASE,
    DISCOURSE_DB_USERNAME: db.env.PGUSER,
    DISCOURSE_DB_PASSWORD: db.env.PGPASSWORD,
    DISCOURSE_REDIS_HOST: cache.env.REDISHOST,
    DISCOURSE_REDIS_PORT: cache.env.REDISPORT,
    DISCOURSE_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    DISCOURSE_SMTP_ADDRESS: inputRef("SMTP_HOST"),
    DISCOURSE_SMTP_PORT: inputRef("SMTP_PORT"),
    DISCOURSE_SMTP_USER_NAME: inputRef("SMTP_USERNAME"),
    DISCOURSE_SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
    DISCOURSE_NOTIFICATION_EMAIL: inputRef("SMTP_FROM"),
    MIGRATE_ON_BOOT: "0",
  },
});

export default template({
  id: "discourse",
  version,
  requires: ["healthcheck_port", "long_healthcheck"],
  appVersion: "2026.7",
  name: "Discourse",
  description: "Open-source community forum with categories, threaded discussions, search, chat, moderation and email notifications, on PostgreSQL and Redis.",
  category: "communication",
  icon: "discourse",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "Sign up on your forum with this email to become its admin. Put your own: Discourse emails it a link to activate the account.",
      required: true,
      format: "email",
    }),
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Discourse emails sign-up links and notifications, so it needs a mail server, such as smtp.resend.com or smtp-relay.brevo.com. Letters, digits, dots and dashes only.",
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
      hint: "Leave empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Leave empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Discourse's emails come from, which your SMTP provider must accept, such as forum@yourdomain.com.",
      required: true,
      format: "email",
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [volume("shared", [{ service: "discourse", path: "/shared" }], { sizeGb: 10 }), ...db.volumes, ...cache.volumes],
  configs: [config("nginx", [{ name: "real-ip.conf", content: realIp }], [{ service: "discourse", path: "/etc/nginx/sites-enabled" }])],
  groups: [group("Discourse", ["discourse", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["discourse", "forum", "community", "discussion board", "message board", "chat", "postgres", "redis"],
  website: "https://www.discourse.org",
  repository: "https://github.com/discourse/discourse",
  docs: "https://meta.discourse.org/c/documentation/10",
  author: "getployz",
  primaryKeyword: "discourse self hosted",
  secondaryKeywords: [
    "self host discourse",
    "discourse docker",
    "discourse hosting",
    "open source forum software",
    "community forum self hosted",
  ],
  title: "Self-host Discourse, the open-source community forum",
  summary: "Run a Discourse forum on PostgreSQL and Redis on a server you rent: categories, threaded discussions, search, chat and moderation, with no staff-seat cap.",
  about:
    "Discourse is open-source forum software for communities, product support and team discussions. Members start topics in categories and reply in one long, readable thread, with likes, mentions, quotes, polls, real-time updates and email notifications and replies. It has full-text search, chat, private messages, trust levels that hand moderation to trusted members as they earn it, spam protection, badges, an API and webhooks.\n\nIt suits a community or company that wants a forum on its own server and domain, without the staff-seat and pageview limits of Discourse's hosted plans. This template runs Discourse's official image on PostgreSQL and Redis, from its 2026.7 Extended Support Release. Discourse confirms every new account by email, so you give it your SMTP server when you install.",
  replaces: [
    {
      name: "Discourse Pro",
      url: "https://www.discourse.org/pricing",
      price: "$100 a month with 5 staff seats",
    },
    {
      name: "Circle Professional",
      url: "https://circle.so/pricing",
      price: "$89 a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Discourse, PostgreSQL and Redis use about 1.5 GB of memory together.",
  },
  firstSteps: [
    "Open your Discourse address, shown on the discourse service in the dashboard, once the deploy finishes. The first deploy prepares the database and each start builds Discourse's stylesheets, so it takes a few minutes.",
    "Discourse opens on **Congratulations, you installed Discourse!** Choose **Register**. The form already holds the admin email you gave at install; pick a username and a password and choose **Register**.",
    "Open the email Discourse sends you, follow its link and choose **Click here to activate your account**. You're the forum's admin, and Discourse asks once for your community's name, whether it's public or private, and how people join; choose **Let's go!**",
    "Choose **New Topic**, pick a category, write a title and a first post, and choose **Create Topic**. Choose **Invite** in the sidebar to invite members, or share the address if sign-ups are open.",
  ],
  faqs: [
    {
      q: "Is self-hosted Discourse free?",
      a: "Yes. Discourse is open source under the GPL 2.0 or later license, with no limit on members, staff or pageviews. You pay your hosting provider for the server and your mail provider for sending.",
    },
    {
      q: "Why does Discourse need an SMTP server?",
      a: "Discourse confirms every new account, yours included, through a link it emails, and it sends notifications, digests, invites and password resets by email. Without email, nobody can finish signing up. Use any SMTP service, such as Resend, Brevo, Postmark, Mailgun or Amazon SES, and give its host, port, username, password and a sender address it accepts when you install. For a server that only offers implicit TLS on port 465, set the port to 465 and add `DISCOURSE_SMTP_FORCE_TLS=true` to the discourse service.",
    },
    {
      q: "Who can open my Discourse?",
      a: "Anyone with the address, unless you choose **Private** when Discourse first asks, or later turn on **login required** under **Admin** → **All site settings**. Discourse keeps its own accounts, so there's no Ployz login in front of it. Only the address you gave as the admin email becomes an admin when it signs up, so sign up with it right after the deploy.",
    },
    {
      q: "Is this Discourse's official install?",
      a: "It runs Discourse's own `discourse/discourse` image, which Discourse publishes for each release but still calls experimental: Discourse supports only its launcher install on a server you manage. This template follows the 2026.7 Extended Support Release, which Discourse fixes until 30 March 2027. Plugins outside the ones Discourse bundles can't be added to this image.",
    },
    {
      q: "Where does Discourse keep my data?",
      a: "Topics, posts, users and settings are in the postgres service. Uploaded images and files, Discourse's own backups and its logs are on the `discourse-shared` volume. Redis holds the job queue, caches and live updates.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the discourse service in the dashboard and point its DNS at your server. Discourse's hostname follows the first domain on the discourse service when you deploy, so links in new emails use it.",
    },
    {
      q: "How do I back up Discourse?",
      a: "Discourse makes its own backups of the database and uploads under **Admin** → **Backups**, kept on the `discourse-shared` volume; download one there to keep it elsewhere. Add your own S3 bucket in **Organization** → **Backups** too, and Ployz backs up the template's volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups).",
    },
  ],
  license: "GPL-2.0-or-later",
  verified: "2026-12-18",
  pairsWith: ["n8n", "chatwoot", "uptime-kuma", "libretranslate"],
};
