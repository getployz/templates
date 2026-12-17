import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["wikijs", "wiki", "knowledge-base", "documentation", "markdown", "confluence-alternative", "postgres"],
  website: "https://js.wiki",
  repository: "https://github.com/requarks/wiki",
  docs: "https://docs.js.wiki",
  author: "getployz",
  primaryKeyword: "wiki.js self hosted",
  secondaryKeywords: [
    "self host wiki.js",
    "wiki.js docker",
    "wiki.js 3",
    "open source wiki",
    "confluence alternative self hosted",
  ],
  title: "Self-host Wiki.js, the open-source wiki on PostgreSQL",
  summary: "Run Wiki.js 3 on PostgreSQL on a server you rent: an open-source wiki with Markdown and visual editors, live co-editing, page history and search.",
  about: "Wiki.js is an open-source wiki for teams and communities. Pages are written in a Markdown, visual or AsciiDoc editor that several people can edit at once, organised in folders and browsed through a navigation menu you build. It keeps every page's history, has full-text search, comments and annotations, approval rules, per-group page permissions and over 25 content blocks such as diagrams, galleries and page lists, and can sign people in with its own accounts or through providers such as Google, GitHub, LDAP, SAML and OpenID Connect.\n\nIt suits a team or community that wants a classic wiki on its own server. This template runs Wiki.js 3 on PostgreSQL and keeps everything in the database, uploaded images and files included, so the Wiki.js service has no volume and a backup of PostgreSQL is a backup of the whole wiki.",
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
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Wiki.js needs at least 1 GB of memory, with 2 CPU cores recommended for its background workers.",
  },
  firstSteps: [
    "Open your Wiki.js address, shown on the wikijs service in the Ployz dashboard, once the deploy finishes.",
    "Sign in with the admin email and password you chose at install.",
    "Open **Administration** from the toolbar, choose **Security**, turn on **Trust X-Forwarded-* Proxy Headers** and choose **Apply**. Ployz serves Wiki.js through a proxy, and this lets Wiki.js see each visitor's own address and that the site runs on https.",
    "Back on the wiki, choose **Create the homepage**, then **Using the Markdown Editor**. Write some text, choose **Insert Assets** on the left of the editor, then **Upload**, pick an image, and double-click it to put it in the page. Choose **Create Page**.",
    "Type a word from your page in the search box at the top and press Enter: Wiki.js searches the text of every page.",
  ],
  faqs: [
    {
      q: "How do I sign in to Wiki.js?",
      a: "With the admin email and password you entered when you installed the template. Wiki.js makes that account the administrator the first time it starts, so there's no setup form and no default password for anyone else to find. The install values are used once: change your email later under your profile and your password under **Profile** → **Authentication**. Wiki.js keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Who can read my wiki?",
      a: "Only people who sign in. A new Wiki.js denies guests every page, so visitors land on the sign-in page. To publish pages to everyone, open **Administration** → **Groups** → **Guests** and change its rule from deny to allow, for the whole wiki or a path.",
    },
    {
      q: "How do I add my team?",
      a: "Open **Administration** → **Users** and create an account for each person with their email, name, password and group, and give them the password yourself, since the template doesn't set up email. To let people sign in with Google, GitHub, Microsoft, LDAP, SAML or OpenID Connect, such as the [Keycloak](/templates/keycloak) and [authentik](/templates/authentik) templates, add the provider under **Administration** → **Authentication**. Turn on **Trust X-Forwarded-* Proxy Headers** under **Administration** → **Security** first, or the provider sends people back to an `http://` address.",
    },
    {
      q: "Does Wiki.js send email?",
      a: "Not until you set it up. With no mail server, Wiki.js sends no password resets, welcome messages or notifications. Add your server under **Administration** → **Mail** and choose **Apply**. Wiki.js also sends mail only once it knows its own address: put your Wiki.js address, such as `wikijs.example.com`, in **Site Hostname** under **Administration** → **General** (or fill in **Default Base URL** on the Mail page). Wiki.js keeps these settings in PostgreSQL, like every setting you change under **Administration**, so they stay across deploys.",
    },
    {
      q: "Why does the Administration dashboard warn about a wildcard hostname?",
      a: "A new Wiki.js answers on any address, which its dashboard flags in red with **Fix Now**. Behind Ployz only your Wiki.js address reaches it from outside, so the practical effect is that Wiki.js won't send password resets, welcome messages or notifications until it knows its address. Choose **Fix Now** and put your Wiki.js address (without `https://`) in **Site Hostname** when you set up mail, and change it again if you move Wiki.js to another domain.",
    },
    {
      q: "Where does Wiki.js keep my data?",
      a: "Everything lives in the PostgreSQL service: pages and their history, users and groups, settings, and the images and files you upload. The wikijs service only keeps a cache it rebuilds on its own, so it has no volume and can run on any of your Servers.",
    },
    {
      q: "Can several people edit a page at once?",
      a: "Yes. The Markdown, visual and AsciiDoc editors share edits live: open the same page's editor in two browsers and each sees the other's changes as they type.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the wikijs service and deploy. If you filled in **Site Hostname** under **Administration** → **General**, change it to the new domain too.",
    },
    {
      q: "Can I move a Wiki.js 2 wiki here?",
      a: "Yes, but not by upgrading in place: Wiki.js 3 is a rewrite. In your Wiki.js 2 wiki, update to the latest 2.5 release and use **Administration** → **Utilities** → **Export for Wiki.js 3.x** to make a migration package, then import it into this wiki as Wiki.js's [upgrade guide](https://docs.js.wiki/setup/upgrade#upgrade-from-2x) describes.",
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

import { group, input, inputRef, postgres, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "wiki" });

const app = service("wikijs", {
  image: "ghcr.io/requarks/wiki:3",
  template: { id: "wikijs", version: 1 },
  healthcheck: { path: "/_ready", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_USER: db.env.PGUSER,
    DB_PASS: db.env.PGPASSWORD,
    DB_NAME: db.env.PGDATABASE,
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASS: inputRef("ADMIN_PASS"),
  },
});

export default template({
  id: "wikijs",
  version: 1,
  requires: ["healthcheck_port"],
  appVersion: "3",
  name: "Wiki.js",
  description: "An open-source wiki with Markdown and visual editors, live co-editing, page history and search, on PostgreSQL.",
  category: "productivity",
  icon: "wikijs",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Wiki.js with this email. Put your own.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASS", {
      label: "Admin password",
      hint: "At least 8 characters. Only used to set up the admin account; change it later in Wiki.js.",
      minLength: 8,
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Wiki.js", ["wikijs", "postgres"])],
});
