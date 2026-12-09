import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["ghost", "cms", "blog", "publishing"],
  website: "https://ghost.org",
  repository: "https://github.com/TryGhost/Ghost",
  docs: "https://ghost.org/docs/",
  author: "getployz",
  primaryKeyword: "ghost hosting",
  secondaryKeywords: [
    "host ghost",
    "self host ghost",
    "self hosted ghost",
    "ghost docker",
    "ghost vps",
  ],
  title: "Host Ghost on your own server",
  summary: "Run Ghost with MySQL on a server you rent, with your images and themes kept on a volume. Ployz is free on your own servers.",
  about: "Ghost is a publishing platform for blogs, newsletters and paid memberships. Writers get a clean editor, readers can subscribe, and you can charge for posts through Stripe.\n\nSelf-hosting suits you if you want your own Ghost without a plan's limits on members or staff users. This template runs Ghost with MySQL, keeps your images and themes on a volume, and sets Ghost's site address for you.",
  replaces: [
    {
      name: "Ghost(Pro) Starter",
      url: "https://ghost.org/pricing/",
      price: "$18 a month, billed yearly, for 1,000 members",
    },
    {
      name: "Ghost(Pro) Publisher",
      url: "https://ghost.org/pricing/",
      price: "$29 a month, billed yearly",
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
    "Open your Ghost address, shown on the service in the dashboard, and add `/ghost` to it.",
    "Choose **Continue with Ployz**, then create the Ghost owner account. Ghost asks for it on the first visit.",
    "Pick a theme and set your site title under **Settings**.",
    "To send newsletters, connect Mailgun in Ghost's email settings.",
  ],
  faqs: [
    {
      q: "Is self-hosted Ghost free?",
      a: "Ghost is open source under the MIT license, so the software costs nothing. You pay for the server, and for Mailgun if you send newsletters.",
    },
    {
      q: "Can this Ghost send newsletters?",
      a: "Once you connect Mailgun. Ghost sends newsletters only through Mailgun, which you set up in Ghost's email settings. Member sign-in emails need mail settings too: see [Ghost's mail config](https://ghost.org/docs/config/#mail).",
    },
    {
      q: "Where do I sign in to Ghost Admin?",
      a: "At `/ghost` on your Ghost address. It asks for your Ployz login first, then Ghost's own. The first visit asks you to create the owner account.",
    },
    {
      q: "Who can reach Ghost Admin?",
      a: "Only members of your Ployz organization: `/ghost` and Ghost's Admin API ask for the Ployz login. Your site, posts, member sign-up and search stay open to everyone. An outside tool that calls the Admin API with an integration key needs `/ghost/api/admin/*` removed from the domain's **Login paths**; keep `/ghost/` there.",
    },
    {
      q: "Can I charge for subscriptions?",
      a: "Yes. Connect Stripe in Ghost's membership settings. Ghost takes no cut of what members pay; Stripe charges its usual fees.",
    },
  ],
  license: "MIT",
  pairsWith: [
    "umami",
    "n8n",
    "mysql",
  ],
};

import { group, mysql, service, template, volume } from "../../src/helpers.ts";

const db = mysql("mysql", { database: "ghost" });

const app = service("ghost", {
  image: "ghost:6-alpine",
  template: { id: "ghost", version: 5 },
  startCommand:
    'sh -c \'export url="$GHOST_URL" database__client=mysql database__connection__host="$GHOST_DB_HOST" database__connection__port="$GHOST_DB_PORT" database__connection__user="$GHOST_DB_USER" database__connection__password="$GHOST_DB_PASSWORD" database__connection__database="$GHOST_DB_NAME"; exec docker-entrypoint.sh node current/index.js\'',
  healthcheck: { path: "/ghost/api/admin/authentication/setup/", timeoutSeconds: 60 },
  public: { port: 2368, login: { only: ["/ghost/", "/ghost/api/admin/*"] } },
  env: {
    NODE_ENV: "production",
    PORT: "2368",
    GHOST_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    GHOST_DB_HOST: db.env.MYSQLHOST!,
    GHOST_DB_PORT: db.env.MYSQLPORT!,
    GHOST_DB_USER: db.env.MYSQLUSER!,
    GHOST_DB_PASSWORD: db.env.MYSQLPASSWORD!,
    GHOST_DB_NAME: db.env.MYSQLDATABASE!,
  },
});

export default template({
  id: "ghost",
  version: 5,
  requires: ["login"],
  appVersion: "6",
  name: "Ghost",
  description: "Publish a blog, newsletter or membership site, backed by MySQL.",
  category: "cms",
  icon: "ghost",
  services: [app, db.service],
  volumes: [
    volume("ghost-content", [{ service: "ghost", path: "/var/lib/ghost/content" }]),
    db.volume,
  ],
  groups: [group("Ghost", ["ghost", "mysql"])],
});
