import { group, postgres, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["listmonk", "newsletter", "mailing list", "email marketing", "mailchimp alternative", "postgres"],
  website: "https://listmonk.app",
  repository: "https://github.com/knadh/listmonk",
  docs: "https://listmonk.app/docs/",
  author: "getployz",
  primaryKeyword: "listmonk self hosted",
  secondaryKeywords: [
    "self host listmonk",
    "listmonk docker",
    "listmonk hosting",
    "deploy listmonk",
    "self hosted newsletter",
    "mailchimp alternative self hosted",
  ],
  title: "Self-host listmonk, the open-source newsletter manager",
  summary: "Run listmonk with PostgreSQL on a server you rent: newsletters and mailing lists for any number of subscribers, sent through the SMTP service you pick.",
  about:
    "listmonk is a self-hosted newsletter and mailing list manager in a single fast binary. You keep subscribers in lists with custom attributes, segment them with SQL, write campaigns in a rich text, Markdown, HTML or visual editor, and send them through one or more SMTP servers. It tracks opens and clicks, handles double opt-in, unsubscribes and bounces, offers public subscription forms and a campaign archive, and has an API for everything.\n\nSelf-hosting suits you if your list is big, since listmonk has no per-contact pricing: you pay for the server and for the emails your SMTP provider sends, often a fraction of a hosted newsletter tool. This template runs the official listmonk image on PostgreSQL and gives it an https address for its admin, subscription forms, unsubscribe and tracking links.",
  replaces: [
    {
      name: "Mailchimp Standard",
      url: "https://mailchimp.com/pricing/marketing/",
      price: "From $20 a month for 500 contacts",
    },
    {
      name: "Mailchimp Essentials",
      url: "https://mailchimp.com/pricing/marketing/",
      price: "From $13 a month for 500 contacts",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Your SMTP provider bills you for the emails it sends.",
  },
  firstSteps: [
    "Open your listmonk address, shown on the listmonk service in the dashboard, and choose **Login**. listmonk asks you to create the Super Admin account first. Whoever finishes this form first becomes the admin, so do it right after the deploy.",
    "Go to **Settings** → **General**, set **Root URL** to your listmonk address (it starts as `http://localhost:9000`) and **Default `from` email** to a sender your mail provider accepts, then save. Unsubscribe, tracking and form links use the Root URL.",
    "Under **Settings** → **SMTP**, enter your mail provider's host, port, username and password, save, and choose **Test connection**.",
    "Create a list under **Lists** → **New**, add yourself under **Subscribers** → **New**, then write a campaign under **Campaigns** → **New** for that list and choose **Start campaign**. The sample lists, subscribers and campaign listmonk installs can be deleted.",
  ],
  faqs: [
    {
      q: "Is self-hosted listmonk free?",
      a: "Yes. listmonk is open source under the AGPL-3.0 license, with no paid edition and no limit on lists, subscribers or campaigns. You pay your hosting provider for the server and your SMTP provider for the emails it sends.",
    },
    {
      q: "How does listmonk send email?",
      a: "Through SMTP servers you add under **Settings** → **SMTP**, such as Amazon SES, Postmark, Brevo, Mailgun, Resend or your own mail server. listmonk sends each campaign in parallel through them, with rate limits you set under **Settings** → **Performance**. Most providers want you to verify your sending domain, with SPF and DKIM records, before they deliver bulk mail.",
    },
    {
      q: "Who can sign in?",
      a: "Only people with a listmonk account. Whoever completes the first-run form becomes the Super Admin; after that the form is gone. Add teammates under **Users** with a role that limits what they can do. There's no Ployz login in front of listmonk, because subscribers must reach its subscription forms, unsubscribe pages and tracking links without an account.",
    },
    {
      q: "Why do I set the Root URL myself?",
      a: "listmonk keeps its settings, Root URL included, in PostgreSQL and only reads them there, so the template can't set it for you. Until you set it to your listmonk address under **Settings** → **General**, unsubscribe, tracking and form links in your emails point to `localhost`. The setting is kept in the database, so it stays through deploys. Use your own domain there once you add one to the listmonk service.",
    },
    {
      q: "Can people subscribe from my website?",
      a: "Yes. Mark a list **Public**, then open **Lists** → **Forms** to get an HTML subscription form for your site. listmonk also serves a hosted form at `/subscription/form` on your listmonk address, and new subscribers confirm by email on double opt-in lists.",
    },
    {
      q: "Can I import my subscribers from Mailchimp?",
      a: "Yes. Export your audience from Mailchimp as CSV and rename its columns to the headers listmonk reads: `email`, `name` and, optionally, `attributes` as JSON. Then use **Subscribers** → **Import** in listmonk, pick the lists, and choose whether existing subscribers are overwritten.",
    },
    {
      q: "Where is my data stored?",
      a: "Subscribers, lists, campaigns, settings and statistics live in PostgreSQL on the postgres service's volume. Images you upload in the campaign editor go to the `listmonk-uploads` volume, mounted at `/listmonk/uploads`. listmonk can store media in S3 instead, under **Settings** → **Media**. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-16",
  pairsWith: ["umami", "n8n", "ghost", "mailpit"],
};

const db = postgres("postgres", { database: "listmonk" });

const app = service("listmonk", {
  image: "listmonk/listmonk:v6.2.0",
  template: { id: "listmonk", version: 3 },
  startCommand: [
    "sh",
    "-c",
    "./listmonk --install --idempotent --yes --config '' && ./listmonk --upgrade --yes --config '' && exec ./listmonk --config ''",
  ],
  healthcheck: { path: "/health", port: 9000, timeoutSeconds: 120 },
  public: { port: 9000 },
  env: {
    TZ: "Etc/UTC",
    LISTMONK_app__address: "0.0.0.0:9000",
    LISTMONK_db__host: db.env.PGHOST,
    LISTMONK_db__port: db.env.PGPORT,
    LISTMONK_db__user: db.env.PGUSER,
    LISTMONK_db__password: db.env.PGPASSWORD,
    LISTMONK_db__database: db.env.PGDATABASE,
    LISTMONK_db__ssl_mode: "disable",
  },
});

export default template({
  id: "listmonk",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "6.2",
  name: "listmonk",
  description: "Self-hosted newsletter and mailing list manager: lists, campaigns, templates and analytics on PostgreSQL, sent through your SMTP.",
  category: "marketing",
  icon: "listmonk",
  services: [app, db.service],
  volumes: [volume("listmonk-uploads", [{ service: "listmonk", path: "/listmonk/uploads" }], { sizeGb: 2 }), ...db.volumes],
  groups: [group("listmonk", ["listmonk", "postgres"])],
});
