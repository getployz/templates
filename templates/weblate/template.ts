import { group, input, inputRef, postgres, redis, secret, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "2026.12";

const db = postgres("postgres", { database: "weblate" });
const cache = redis("redis");

const app = service("weblate", {
  image: `weblate/weblate:${VERSION}`,
  template: { id: "weblate", version },
  healthcheck: { path: "/healthz/", port: 8080, timeoutSeconds: 600 },
  public: { port: 8080 },
  env: {
    WEBLATE_SITE_DOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    WEBLATE_ENABLE_HTTPS: "1",
    WEBLATE_SECURE_PROXY_SSL_HEADER: "HTTP_X_FORWARDED_PROTO,https",
    WEBLATE_IP_PROXY_HEADER: "HTTP_X_FORWARDED_FOR",
    WEBLATE_TRUSTED_PROXY_ADDRESSES: "10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 fd00::/8",
    WEBLATE_SECRET_KEY: secret(50),
    WEBLATE_ADMIN_NAME: "Weblate Admin",
    WEBLATE_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    WEBLATE_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    WEBLATE_SERVER_EMAIL: inputRef("ADMIN_EMAIL"),
    WEBLATE_DEFAULT_FROM_EMAIL: inputRef("ADMIN_EMAIL"),
    WEBLATE_REGISTRATION_OPEN: "0",
    POSTGRES_HOST: db.env.PGHOST,
    POSTGRES_PORT: db.env.PGPORT,
    POSTGRES_USER: db.env.PGUSER,
    POSTGRES_PASSWORD: db.env.PGPASSWORD,
    POSTGRES_DB: db.env.PGDATABASE,
    REDIS_HOST: cache.env.REDISHOST,
    REDIS_PORT: cache.env.REDISPORT,
    REDIS_PASSWORD: cache.env.REDISPASSWORD,
  },
});

export default template({
  id: "weblate",
  version,
  requires: ["healthcheck_port", "long_healthcheck"],
  appVersion: VERSION,
  name: "Weblate",
  description: "A web-based translation platform tied to your Git repositories: translators work in the browser, and Weblate commits their work back, on PostgreSQL and Redis.",
  category: "development",
  icon: "weblate",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Weblate as admin or with this email.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 10 characters. Weblate sets the admin password from it every time it starts.",
      minLength: 10,
      maxLength: 128,
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [volume("data", [{ service: "weblate", path: "/app/data" }], { sizeGb: 10 }), ...db.volumes, ...cache.volumes],
  groups: [group("Weblate", ["weblate", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["weblate", "translation", "localization", "i18n", "l10n", "gettext", "git"],
  website: "https://weblate.org",
  repository: "https://github.com/WeblateOrg/weblate",
  docs: "https://docs.weblate.org",
  author: "getployz",
  primaryKeyword: "weblate self hosted",
  secondaryKeywords: [
    "weblate docker",
    "self host weblate",
    "weblate docker compose",
    "open source translation management",
    "self hosted localization platform",
    "crowdin alternative",
  ],
  title: "Self-host Weblate, the open-source translation platform",
  summary: "Run Weblate with PostgreSQL and Redis on a server you rent: connect a Git repository, let translators work in the browser, and get their work back as commits.",
  about:
    "Weblate is a translation platform built around version control. Point it at a Git repository, and it finds your translation files (gettext PO, Android strings, iOS strings, JSON, XLIFF, YAML and dozens more), shows every string to translators in the browser, and commits their work back to the repository, ready to push or open as a pull request.\n\nTranslators get suggestions from translation memory and machine translation, glossaries, comments, screenshots and quality checks that catch broken placeholders, missing punctuation and inconsistent terms. You decide who can translate, who reviews, and which languages each project offers. This template runs Weblate with its background workers on PostgreSQL and Redis, keeps repository checkouts on a volume, and closes sign-up so only people you add can join.",
  replaces: [
    {
      name: "Hosted Weblate 40k",
      url: "https://weblate.org/en/hosting/",
      price: "€70 a month for 40,000 hosted strings",
    },
    {
      name: "Crowdin Pro",
      url: "https://crowdin.com/pricing",
      price: "From $75 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Weblate, PostgreSQL and Redis use about 900 MB of memory at rest, and Weblate sizes its background workers to the memory it sees, so it fits beside small apps.",
  },
  firstSteps: [
    "Open your Weblate address, shown on the weblate service in the dashboard, once the deploy finishes. The first start sets up the database and takes a minute or two.",
    "Choose **Sign in** and sign in as `admin`, or with the admin email you chose at install, and the admin password you chose. Weblate's sign-up is closed, so only people you add can join.",
    "Open the **+** menu → **Add new translation project**, give it a name and your project's website, and choose **Save**. Then choose **Add new translation component**, paste your Git repository's address under **Source code repository** and choose **Continue**. Weblate clones it and lists the translation files it found; pick one and choose **Continue**, then **Save**.",
    "Open a language in the component and choose **Translate**. Type a translation and choose **Save and continue**. Weblate commits translations to its copy of the repository; add a push URL under the component's **Operations** → **Settings** → **Version control** to send them back.",
  ],
  faqs: [
    {
      q: "Is self-hosted Weblate free?",
      a: "Yes. Weblate is libre software under the GPLv3 with no paid edition or license key: every feature works on your own server, with no limit on strings, projects or translators. Weblate's team sells hosting and support, which you don't need to run it.",
    },
    {
      q: "How do I add translators?",
      a: "Weblate keeps its own accounts, so there's no Ployz login in front of it, and this template closes sign-up. As admin, open **Administration** → **Users**, fill in **Add new user** with their email and a team such as **Users**, and choose **Add**. Weblate emails them an invitation to set a password, so set up email first. To let anyone sign up instead, for an open-source project, add the variable `WEBLATE_REGISTRATION_OPEN` = `1` to the weblate service and deploy. People in the **Users** team can translate your projects; Weblate's [access control docs](https://docs.weblate.org/en/latest/admin/access.html) cover private projects and per-project teams.",
    },
    {
      q: "How do I set up email?",
      a: "Weblate needs email for invitations, sign-up confirmations, password resets and notifications. Add `WEBLATE_EMAIL_HOST`, `WEBLATE_EMAIL_PORT`, `WEBLATE_EMAIL_HOST_USER` and `WEBLATE_EMAIL_HOST_PASSWORD` (as a Sealed variable) to the weblate service and deploy. Weblate sends from the admin email you chose; if your mail provider only allows a verified sender, set `WEBLATE_DEFAULT_FROM_EMAIL` and `WEBLATE_SERVER_EMAIL` to that address. Until then, **Administration** → **Performance report** shows a \"Cannot send e-mail\" error, and mail is dropped rather than written to the logs.",
    },
    {
      q: "How do I change the admin password?",
      a: "Weblate sets the `admin` account's password from the weblate service's `WEBLATE_ADMIN_PASSWORD` variable every time it starts, so a password changed in Weblate's own settings goes back to that one on the next deploy. Change the variable in the dashboard and deploy instead. To manage the admin password in Weblate from then on, delete the variable and deploy.",
    },
    {
      q: "How does Weblate push translations back to my repository?",
      a: "Weblate commits translations to its own copy of the repository, kept on the weblate service's volume. To send them back, set a push URL under the component's **Operations** → **Settings** → **Version control**, or have Weblate open pull requests on GitHub, GitLab, Gitea and others, with an account added under **Administration** → **Code-hosting connections**. For a private repository over SSH, add the SSH key Weblate shows under **Administration** → **SSH keys** to your repository as a deploy key. To have Weblate pull new strings as soon as you push, add the webhook from Weblate's [continuous localization docs](https://docs.weblate.org/en/latest/admin/continuous.html) to your repository; it points at `https://<your address>/hooks/…`.",
    },
    {
      q: "Can I use machine translation?",
      a: "Yes. Choose **Administration** → **Translation services** and add a service such as DeepL, Google Cloud Translation, LibreTranslate or an OpenAI-compatible model with its API key. Weblate's own translation memory works with no setup.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the weblate service in the dashboard and point its DNS at your server. `WEBLATE_SITE_DOMAIN` follows the first domain on the service, so links in email and webhooks use it after you deploy.",
    },
    {
      q: "How do I back up Weblate?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `weblate-data`, `weblate-postgres-data` and `weblate-redis-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore the data and PostgreSQL volumes together. Weblate's own **Administration** → **Backups** can also send encrypted backups to a remote repository.",
    },
  ],
  pairsWith: ["gitea", "forgejo", "gitlab", "languagetool", "tolgee", "libretranslate"],
  license: "GPL-3.0-or-later",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 912,
    services: {
      weblate: 824,
      postgres: 80,
      redis: 8,
    },
    diskMb: 22,
  },
};
