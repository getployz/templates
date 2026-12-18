import { group, mongodb, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "v13.72";

// A replica set gives MongoDB an oplog, which WeKan tails to push board changes to everyone at once instead of polling.
const db = mongodb("mongodb", { replicaSet: true });

const app = service("wekan", {
  image: `ghcr.io/wekan/wekan:${VERSION}`,
  template: { id: "wekan", version },
  healthcheck: { path: "/healthz", port: 8080 },
  public: { port: 8080 },
  env: {
    ROOT_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WEKAN_DB: "mongodb",
    MONGO_URL: `${db.env.MONGO_URL}/wekan?directConnection=true&authSource=admin`,
    MONGO_OPLOG_URL: `${db.env.MONGO_URL}/local?directConnection=true&authSource=admin`,
    WRITABLE_PATH: "/data",
    HTTP_FORWARDED_COUNT: "1",
  },
});

export default template({
  id: "wekan",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION.slice(1),
  name: "WeKan",
  description: "Open-source kanban boards, a self-hosted Trello alternative with swimlanes, checklists and rules, on MongoDB.",
  category: "productivity",
  icon: "wekan",
  services: [app, db.service],
  volumes: [volume("wekan-data", [{ service: "wekan", path: "/data" }]), ...db.volumes],
  groups: [group("WeKan", ["wekan", "mongodb"])],
});

export const meta: TemplateMeta = {
  tags: ["wekan", "kanban", "trello alternative", "boards", "project management", "mongodb"],
  website: "https://wekan.fi",
  repository: "https://github.com/wekan/wekan",
  docs: "https://github.com/wekan/wekan/tree/main/docs",
  author: "getployz",
  primaryKeyword: "wekan self hosted",
  secondaryKeywords: [
    "self host wekan",
    "wekan docker",
    "wekan docker compose",
    "trello alternative self hosted",
    "open source kanban board",
    "self hosted kanban",
  ],
  title: "Self-host WeKan, the open-source kanban board and Trello alternative",
  summary: "Run WeKan on MongoDB on a server you rent: kanban boards with swimlanes, checklists, due dates and automation rules for your team, with no per-user bill.",
  about:
    "WeKan is an open-source kanban board in the spirit of Trello. Boards hold lists and swimlanes of cards, and each card takes a description, members, labels, due dates, checklists, attachments, comments and custom fields. Boards update live for everyone looking at them. Rules automate the routine (move a card when its checklist is done, add a label when it lands in a list), and WeKan imports boards from Trello, CSV and other WeKan installs.\n\nIt suits a team that wants its boards on a server it owns, with no per-user price and no feature locked behind a plan. This template runs WeKan's official image on MongoDB as a one-member replica set, so changes reach every open board at once, and keeps attachments and avatars on a volume. The first account you register becomes the admin.",
  replaces: [
    { name: "Trello Standard", url: "https://trello.com/pricing", price: "$5 per user a month, billed annually" },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your WeKan address, shown on the wekan service in the Ployz dashboard, once the deploy finishes.",
    "Choose **Register**, and enter a username, your email and a password. The first account registered becomes WeKan's admin.",
    "Turn off open sign-up: open **Admin Panel** from the menu under your name, go to **People** → **Login** and untick **Self-Registration**. Once a mail server is set up (see the email question below), invite your team from the **Invite People** box that appears there. Until then, add people yourself under **Admin Panel** → **People** → **People**.",
    "Choose **Add Board**, name it and choose **Create**. Add lists such as To do, Doing and Done with **Add List**, then a card with **Add Card**. Open the card to give it a due date, a checklist or an attachment, and drag it to another list; everyone looking at the board sees it move.",
  ],
  faqs: [
    {
      q: "Is self-hosted WeKan free?",
      a: "Yes. WeKan is open source under the MIT license, with no limit on users or boards and no paid edition. You pay your hosting provider for the server.",
    },
    {
      q: "How do I sign in the first time?",
      a: "There's no default login. Choose **Register** on your WeKan address and create an account; the first account registered becomes the admin. Until then anyone who reaches the address could register first, so do it as soon as the deploy is done.",
    },
    {
      q: "Who can open my WeKan?",
      a: "Anyone with an account. Sign-up is open until you untick **Self-Registration** under **Admin Panel** → **People** → **Login**; after that, people register with the invitation code you send them from the **Invite People** box on the same page, which needs a mail server, or an admin adds them under **Admin Panel** → **People** → **People**. WeKan keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Does WeKan send email?",
      a: "Not until you give it a mail server. Without one, invitations, password resets and due-date notifications aren't delivered. Add `MAIL_URL` as a Sealed variable (an SMTP address such as `smtp://user:password@smtp.example.com:587/`, with special characters in the password URL-encoded) and `MAIL_FROM` (such as `WeKan <boards@example.com>`) to the wekan service, and deploy. You can also enter the SMTP server under **Admin Panel** → **People** → **Email** instead. When someone forgets their password before mail is set up, an admin sets a new one by editing them under **Admin Panel** → **People** → **People**.",
    },
    {
      q: "Where does WeKan keep my data?",
      a: "Boards, cards, comments, users and settings are in the MongoDB service. Attachments and avatars are saved on the `wekan-data` volume of the wekan service. Under **Admin Panel** → **Attachments**, you can store new attachments in MongoDB (GridFS) or an S3 bucket instead, and move existing ones there.",
    },
    {
      q: "Can I import my Trello boards?",
      a: "Yes. Choose **Add Board** → **Import** and pick Trello, then paste the JSON from Trello's board menu → **Print, export and share** → **Export as JSON**, or upload the exported file. WeKan then asks you to match Trello members to WeKan users. It imports CSV and other WeKan boards the same way.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the wekan service in the dashboard, point its DNS at your server, and deploy. `ROOT_URL` follows the service's domain, so links in emails and attachments use the new address.",
    },
  ],
  license: "MIT",
  pairsWith: ["leantime", "planka", "plane", "kimai", "outline", "mailpit"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 417,
    services: {
      wekan: 281,
      mongodb: 136,
    },
    diskMb: 3,
  },
};
