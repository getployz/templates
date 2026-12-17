import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["wikijs", "wiki", "knowledge-base", "documentation", "markdown", "confluence-alternative", "postgres"],
  website: "https://js.wiki",
  repository: "https://github.com/requarks/wiki",
  docs: "https://docs.requarks.io",
  author: "getployz",
  primaryKeyword: "wiki.js self hosted",
  secondaryKeywords: [
    "self host wiki.js",
    "wiki.js docker",
    "wiki.js postgres",
    "open source wiki",
    "confluence alternative self hosted",
  ],
  title: "Self-host Wiki.js, the open-source wiki on PostgreSQL",
  summary: "Run Wiki.js 2 on PostgreSQL on a server you rent: an open-source wiki with Markdown and visual editors, page history, search and its own accounts.",
  about: "Wiki.js is an open-source wiki for teams and communities. Pages are written in Markdown, a visual editor or raw HTML, organised by path and browsed through a navigation menu you build. It keeps every page's history, has search, comments, tags and per-group page permissions, and can sign people in with its own accounts or through providers such as Google, GitHub, LDAP, SAML and OpenID Connect.\n\nIt suits a team or community that wants a classic wiki on its own server. This template runs Wiki.js 2 on PostgreSQL and keeps everything in the database, uploaded images and files included, so the Wiki.js service has no volume and a backup of PostgreSQL is a backup of the whole wiki.",
  replaces: [
    {
      name: "Confluence Standard",
      url: "https://www.atlassian.com/software/confluence/pricing",
      price: "from $5.78 per user a month",
    },
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Wiki.js and PostgreSQL together use well under 1 GB for a small team.",
  },
  firstSteps: [
    "Open your Wiki.js address, shown on the wikijs service in the Ployz dashboard, once the deploy finishes.",
    "Wiki.js opens on its setup form. Enter the administrator email and a password (at least 6 characters, twice), and replace **Site URL** with your Wiki.js address, starting with `https://`. Choose **Install**, then sign in with that email and password. Whoever finishes the form first becomes the administrator, so do it right after the deploy.",
    "Choose **Create Home Page** and pick **Markdown**. Give the page a title under **Page Properties** and choose **OK**, then write some text. To add an image, choose the pictures icon on the left of the editor, choose **Browse…**, pick an image and choose **Upload**, then select it and choose **Insert**. Choose **Create** to publish the page.",
    "To make search look inside pages, open **Administration** from the cog icon, choose **Search Engine**, pick **Database - PostgreSQL**, choose **Apply**, then **Rebuild Index**. Type a word from your page in the search box at the top.",
  ],
  faqs: [
    {
      q: "How do I sign in to Wiki.js the first time?",
      a: "There's no default login. A new Wiki.js opens on its own setup form, where you choose the administrator's email and password and the wiki's address; Wiki.js then makes that account the administrator and shows its sign-in page. Finish the form right after the deploy, because until someone does, anyone with the address can. Wiki.js keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add my team?",
      a: "Open **Administration** → **Users** and choose **New User**: enter their email, a password and a group, and choose **Create**. Give each person their password yourself, since the template doesn't set up email. To let people sign in with Google, GitHub, Microsoft, LDAP or an OpenID Connect provider such as the [Keycloak](/templates/keycloak) and [authentik](/templates/authentik) templates, add the provider under **Administration** → **Authentication**.",
    },
    {
      q: "Does Wiki.js send email?",
      a: "Not until you set it up. Wiki.js has no mail server configured, so **Forgot your password?** and invitations send nothing; it only notes in its logs that mail isn't set up, without the reset link. Add your mail server under **Administration** → **Mail** and choose **Save**. The setting is kept in PostgreSQL, so it stays across deploys.",
    },
    {
      q: "Where does Wiki.js keep my data?",
      a: "Everything lives in the PostgreSQL service: pages and their history, users and groups, settings you change under **Administration**, and the images and files you upload. The wikijs service only keeps a cache it rebuilds on its own, so it has no volume and can run on any of your Servers.",
    },
    {
      q: "Why doesn't search find words inside my pages?",
      a: "A new Wiki.js uses its basic database search, which looks at page titles and descriptions. Switch to **Database - PostgreSQL** under **Administration** → **Search Engine**, choose **Apply** and then **Rebuild Index**, and search reads page text too, with results ranked by relevance.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the wikijs service and deploy, then change **Site URL** under **Administration** → **General** to the new address and choose **Apply**. Wiki.js uses it in links it sends by email and to tell its own links from outside ones.",
    },
    {
      q: "Is Wiki.js 3 available?",
      a: "Not yet as a stable release. Wiki.js 3 is a rewrite still in development, and Wiki.js 2 is the version its authors ship and support. This template runs the 2.5 line and picks up its updates on each deploy.",
    },
    {
      q: "Is self-hosted Wiki.js free?",
      a: "Yes. Wiki.js is open source under the AGPL 3.0 license, with no paid edition: every feature works on your own server. Your hosting provider bills you for the server.",
    },
  ],
  verified: "2026-12-17",
  license: "AGPL-3.0-only",
  pairsWith: ["keycloak", "authentik", "outline"],
};

import { group, postgres, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "wiki" });

const app = service("wikijs", {
  image: "ghcr.io/requarks/wiki:2.5",
  template: { id: "wikijs", version: 1 },
  healthcheck: { path: "/healthz", port: 3000, timeoutSeconds: 180 },
  public: { port: 3000 },
  env: {
    DB_TYPE: "postgres",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_USER: db.env.PGUSER,
    DB_PASS: db.env.PGPASSWORD,
    DB_NAME: db.env.PGDATABASE,
    HA_ACTIVE: "true",
  },
});

export default template({
  id: "wikijs",
  version: 1,
  requires: ["healthcheck_port"],
  appVersion: "2.5",
  name: "Wiki.js",
  description: "An open-source wiki with Markdown and visual editors, page history and search, on PostgreSQL.",
  category: "productivity",
  icon: "wikijs",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Wiki.js", ["wikijs", "postgres"])],
});
