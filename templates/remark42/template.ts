import { group, hex, input, inputRef, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "v1.19.0";

/**
 * Remark42 keeps comments, images, avatars and its daily backups in BoltDB files under /srv/var, and has no database
 * option of its own, so it runs as one service with a volume. Anonymous sign-in is on so comments work on the first
 * open; email sign-in and reply notifications turn on once the SMTP inputs are filled in.
 */
const app = service("remark42", {
  image: `umputun/remark42:${VERSION}`,
  template: { id: "remark42", version },
  healthcheck: { path: "/ping", port: 8080, timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    REMARK_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SECRET: hex(32),
    SITE: "remark",
    AUTH_ANON: "true",
    AUTH_EMAIL_ENABLE: "true",
    AUTH_EMAIL_FROM: inputRef("SMTP_FROM"),
    NOTIFY_USERS: "email",
    NOTIFY_EMAIL_FROM: inputRef("SMTP_FROM"),
    SMTP_HOST: inputRef("SMTP_HOST"),
    SMTP_PORT: inputRef("SMTP_PORT"),
    SMTP_USERNAME: inputRef("SMTP_USERNAME"),
    SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
    SMTP_STARTTLS: "true",
    TIME_ZONE: "UTC",
  },
});

export default template({
  id: "remark42",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Remark42",
  description: "A privacy-focused comment engine for blogs and sites, with no tracking, anonymous or email sign-in, and replies by email.",
  category: "cms",
  icon: "remark42",
  inputs: [
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Optional. Fill in the SMTP fields to let readers sign in by email and get reply notifications, such as smtp.resend.com. Letters, digits, dots and dashes only.",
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
      hint: "Fill in both the username and the password, or leave both empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Fill in both the username and the password, or leave both empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Remark42's emails come from, which your SMTP provider must accept, such as comments@yourdomain.com. Email sign-in stays off while it's empty.",
      format: "email",
    }),
  ],
  services: [app],
  volumes: [volume("remark42-data", [{ service: "remark42", path: "/srv/var" }], { sizeGb: 5 })],
  groups: [group("Remark42", ["remark42"])],
});

export const meta: TemplateMeta = {
  tags: ["remark42", "comments", "comment engine", "blog comments", "privacy", "disqus alternative", "static site"],
  website: "https://remark42.com",
  repository: "https://github.com/umputun/remark42",
  docs: "https://remark42.com/docs/getting-started/",
  author: "getployz",
  primaryKeyword: "remark42 self hosted",
  secondaryKeywords: [
    "remark42 docker",
    "privacy focused comment system",
    "self hosted blog comments",
    "disqus alternative self hosted",
    "comments without tracking",
  ],
  title: "Self-host Remark42, a privacy-focused comment engine",
  summary: "Run Remark42 on a server you rent: add comments to any blog or site with one script, with no tracking and no third-party cookies.",
  about:
    "Remark42 is a comment engine you embed in your own pages, built for privacy: it shows no ads, tracks nobody, and keeps every comment on your server. Readers sign in with a name only, by email, or through providers you turn on such as GitHub or Google, then write in Markdown, reply in threads, vote, and subscribe to replies by email or RSS.\n\nAs an admin you moderate right inside the comments: pin, delete, block users, verify them, or turn comments off on a post. It also imports from Disqus, WordPress and Commento. This template runs Remark42 with its comments, images and daily backups on a volume. Anonymous sign-in works from the first open, and email sign-in turns on when you give it an SMTP server at install.",
  replaces: [
    {
      name: "Disqus Plus",
      url: "https://disqus.com/pricing/",
      price: "$18 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 0.5,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Remark42 is a single Go service that uses about 20 MB of memory at rest, so it fits beside your other apps.",
  },
  firstSteps: [
    "Open your Remark42 address, shown on the remark42 service in the dashboard, once the deploy finishes, and add `/web/` to it. That's Remark42's demo page, with a working comment box.",
    "Choose **Sign in**, then **Email** if you filled in the SMTP fields at install, or enter a name to comment anonymously. Post your first comment.",
    "To make yourself the admin, sign in by email, choose your name above the comment box, and copy the user ID under your name in the profile (it starts with `email_`). Add a variable `ADMIN_SHARED_ID` with that ID to the remark42 service and deploy, then sign out and in again: **Show settings**, **Disable comments** and **Pin** and **Block** under each comment appear.",
    "Add comments to your site: put a `<div id=\"remark42\"></div>` where comments go, set `var remark_config = { host: 'https://<your Remark42 address>', site_id: 'remark' }` in a script, and load `https://<your Remark42 address>/web/embed.mjs` as a module script, as in [Remark42's installation guide](https://remark42.com/docs/getting-started/installation/).",
  ],
  faqs: [
    {
      q: "Is self-hosted Remark42 free?",
      a: "Yes. Remark42 is open source under the MIT license, with no paid edition and no limit on sites or comments, so you pay only for the server.",
    },
    {
      q: "How do readers sign in to comment?",
      a: "This template turns on anonymous sign-in, where a reader types only a name, and email sign-in, which works once you give it an SMTP server at install. You can add GitHub, Google, Microsoft, Facebook, Apple, Telegram and other providers by adding their `AUTH_<PROVIDER>_CID` and `AUTH_<PROVIDER>_CSEC` variables to the remark42 service, as in [Remark42's authorization docs](https://remark42.com/docs/configuration/authorization/). To require a real sign-in, set `AUTH_ANON` to `false`.",
    },
    {
      q: "How do I become the admin?",
      a: "Remark42 has no separate admin panel or admin password: admins are the users listed in the `ADMIN_SHARED_ID` variable. Sign in by email or another provider, open your profile from your name above the comment box, copy your user ID, add it as `ADMIN_SHARED_ID` on the remark42 service and deploy. Separate several IDs with commas. An anonymous ID changes with the reader's address, so it doesn't make a reliable admin. Admins then moderate right under each comment.",
    },
    {
      q: "Why is there no Ployz login in front of Remark42?",
      a: "Your readers have to reach it from your site to read and write comments, and Remark42 keeps its own sign-in for them. Moderation is limited to the users you list in `ADMIN_SHARED_ID`.",
    },
    {
      q: "Why is a comment waiting for approval?",
      a: "Remark42 holds a comment that contains a link until an admin approves it, unless its author is an admin or a verified user. Admins see **Approve** in the menu under it. Set `PREMODERATION` on the remark42 service to `first` to hold each reader's comments until you approve one of them, `all` to hold every comment, or `none` to hold nothing.",
    },
    {
      q: "Can I use one Remark42 for several sites?",
      a: "Yes. Set `SITE` on the remark42 service to a comma-separated list of site IDs, such as `blog,docs`, and use each ID as `site_id` in that site's `remark_config`. Add `ALLOWED_HOSTS` with your sites' domains and your Remark42 address to stop other sites from embedding your comments.",
    },
    {
      q: "Can I bring my comments from Disqus or WordPress?",
      a: "Yes. Remark42 imports Disqus and WordPress exports and Commento's JSON. Set an `ADMIN_PASSWD` variable on the remark42 service and deploy, then send the export file to Remark42's admin import API at `/api/v1/admin/import` on your address, signed in as `admin` with that password, with `?site=remark&provider=disqus` (or `wordpress`, `commento`), as [Remark42's API docs](https://remark42.com/docs/contributing/api/) describe. An import replaces the comments the site already has.",
    },
    {
      q: "Where are my comments stored?",
      a: "Everything, comments, uploaded images, avatars and Remark42's own daily backups, is on the `remark42-data` volume. Back it up by adding your own S3 bucket in **Organization** → **Backups**: see [Back up volumes](/docs/services/backups).",
    },
    {
      q: "Does Remark42 send email without an SMTP server?",
      a: "No. Without the SMTP fields, email sign-in and reply notifications stay off and Remark42 sends nothing. Your SMTP server must offer STARTTLS on the port you give, as most do on 587. For one that only offers TLS on port 465, set `SMTP_TLS` to `true` and `SMTP_STARTTLS` to `false` on the remark42 service.",
    },
  ],
  pairsWith: ["waline", "ghost", "plausible"],
  license: "MIT",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 19,
    services: {
      remark42: 19,
    },
    diskMb: 1,
  },
};
