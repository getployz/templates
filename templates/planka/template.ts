import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["planka", "kanban", "project-management", "trello-alternative", "boards", "postgres", "s3"],
  website: "https://planka.app",
  repository: "https://github.com/plankanban/planka",
  docs: "https://docs.planka.cloud/docs/welcome",
  author: "getployz",
  primaryKeyword: "planka self hosted",
  secondaryKeywords: [
    "self host planka",
    "planka docker",
    "planka docker compose",
    "trello alternative self hosted",
    "self hosted kanban board",
  ],
  title: "Self-host PLANKA, the real-time kanban board and Trello alternative",
  summary: "Run PLANKA on PostgreSQL and S3 storage on a server you rent: real-time kanban boards for your team, with your own admin from the first deploy.",
  about: "PLANKA is a kanban board for teams, in the spirit of Trello. You group boards into projects, work in lists of cards, and give each card a description, tasks, labels, due dates, members, comments and attachments. Every change shows up live for everyone looking at the board, and it has notifications, custom fields, board filters and a REST API.\n\nIt suits a team that wants its boards on a server it owns, with no per-user price. This template runs PLANKA on PostgreSQL, keeps attachments, avatars and backgrounds in an S3 store so the PLANKA service keeps nothing on disk, and creates your admin account from the email and password you enter at install.",
  replaces: [
    {
      name: "Trello Standard",
      url: "https://trello.com/pricing",
      price: "$5 per user a month, billed annually",
    },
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
    "Open your PLANKA address, shown on the planka service in the Ployz dashboard, once the deploy finishes.",
    "Sign in with the **Admin email** and **Admin password** you entered at install, then accept PLANKA's terms on the first sign-in.",
    "Choose **Create project**, name it, then choose **Create board** inside it. Add a few lists such as To do, Doing and Done with **Add list**.",
    "Add a card with **Add card**, open it, and drop a file on it to attach it. Drag the card to another list; anyone else looking at the board sees it move live.",
    "To bring in your team, open **Administration** from the menu by your name, choose **Users** → **Add user**, then add them to a project or board.",
  ],
  faqs: [
    {
      q: "How do I sign in to PLANKA the first time?",
      a: "PLANKA has no sign-up page and no default login. The template creates its admin from the **Admin email**, **Admin password** and **Admin name** you enter at install, so you sign in with those as soon as the deploy finishes.",
    },
    {
      q: "How do I change the admin password?",
      a: "PLANKA keeps the install admin locked to the template's variables: its email, password and name can't be changed or deleted inside PLANKA, so you can't lock yourself out. To change the password, open the planka service's **Variables** in the Ployz dashboard, delete `DEFAULT_ADMIN_PASSWORD` from its menu, add it again with **New Variable** and **Sealed** ticked, and deploy. PLANKA applies it when it starts, and the old password stops working. Other users change their own password under **Settings** → **Account**.",
    },
    {
      q: "What if a teammate forgets their password?",
      a: "PLANKA has no self-service password reset. The admin opens **Administration** → **Users**, chooses the user and sets a new password for them.",
    },
    {
      q: "Who can open my PLANKA?",
      a: "Anyone with the address reaches PLANKA's sign-in page, but only accounts an admin has added can get in, since PLANKA has no sign-up. PLANKA keeps its own accounts, so there's no Ployz login in front of it: the mobile apps, API keys and webhooks sign in with PLANKA's own credentials.",
    },
    {
      q: "Where does PLANKA keep my data?",
      a: "Projects, boards, lists, cards, comments and users live in the PostgreSQL service. Attachments, avatars and board backgrounds go to the S3 store in the template, which has no public address: PLANKA reads each file and serves it to signed-in people itself. The planka service keeps nothing on disk. The template generates `SECRET_KEY`, which signs every sign-in token; keep it.",
    },
    {
      q: "Does PLANKA send email?",
      a: "Not until you set it up. Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM` to the planka service and deploy, or fill in the SMTP settings under **Administration** → **SMTP**. Without them PLANKA sends no notification email and doesn't log any.",
    },
    {
      q: "Is self-hosted PLANKA free?",
      a: "Yes, for your own use. The Community edition is under PLANKA's Fair Use License, which lets you self-host it for your own team or company at no cost, but not offer it to others as a paid hosted service. PLANKA sells a Pro edition with extra features and support. Your hosting provider bills you for the server.",
    },
  ],
  license: "LicenseRef-PLANKA-Community-License",
  licenseNote: "PLANKA's Community edition is source-available under its Fair Use License: free to self-host for your own use, but it isn't OSI open source and you may not sell it as a hosted service.",
  verified: "2026-12-16",
  pairsWith: ["outline", "plane"],
};

import { group, hex, input, inputRef, postgres, seaweedfs, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "planka" });
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "planka" });

const app = service("planka", {
  image: "ghcr.io/plankanban/planka:2.3.1",
  template: { id: "planka", version },
  healthcheck: { command: ["node", "healthcheck.js"], timeoutSeconds: 120 },
  public: { port: 1337 },
  env: {
    PORT: "1337",
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TRUST_PROXY: "true",
    DATABASE_URL: db.env.DATABASE_URL,
    SECRET_KEY: hex(32),
    DEFAULT_ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    DEFAULT_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    DEFAULT_ADMIN_NAME: inputRef("ADMIN_NAME"),
    S3_ENDPOINT: s3.env.S3_ENDPOINT,
    S3_REGION: s3.env.S3_REGION,
    S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    S3_BUCKET: "planka",
    S3_FORCE_PATH_STYLE: "true",
  },
});

export default template({
  id: "planka",
  version,
  requires: [],
  appVersion: "2.3",
  name: "PLANKA",
  description: "Real-time kanban boards for teams, a self-hosted Trello alternative, on PostgreSQL and S3 storage.",
  category: "productivity",
  icon: "planka",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to PLANKA with this email. Put your own.",
      required: true,
      default: "admin@example.com",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to PLANKA with this password. To change it later, replace DEFAULT_ADMIN_PASSWORD on the planka service and deploy.",
    }),
    input.string("ADMIN_NAME", {
      label: "Admin name",
      hint: "The name PLANKA shows for you on cards and comments.",
      required: true,
      default: "Admin",
    }),
  ],
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("PLANKA", ["planka", "postgres", "s3"])],
});
