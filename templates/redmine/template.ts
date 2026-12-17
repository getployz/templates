import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, postgres, service, template, volume } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["redmine", "project-management", "issue-tracker", "bug-tracker", "jira-alternative", "postgresql"],
  website: "https://www.redmine.org",
  repository: "https://github.com/redmine/redmine",
  docs: "https://www.redmine.org/guide",
  author: "getployz",
  primaryKeyword: "redmine docker",
  secondaryKeywords: [
    "self host redmine",
    "redmine hosting",
    "redmine docker compose",
    "deploy redmine",
    "redmine postgresql",
    "jira alternative self hosted",
  ],
  title: "Self-host Redmine with Docker, the open-source issue tracker",
  summary: "Run Redmine on PostgreSQL on a server you rent: issues, Gantt charts, wikis and time tracking for every project, with no per-user bill.",
  about:
    "Redmine is an open-source project management and issue tracking tool that teams have run since 2006. Each project gets its own issue tracker, roadmap, Gantt chart, calendar, wiki, forums, documents and files, with time tracking and custom fields on top. Roles and workflows decide who can do what in each project, so one Redmine can hold internal work, client projects and a public bug tracker side by side.\n\nIt suits a team that wants a stable, no-nonsense tracker it owns, without paying per seat. This template runs the official Redmine image on PostgreSQL, keeps attachments on a volume, and loads Redmine's default trackers, statuses, priorities and roles (in English) on the first deploy, so you can file an issue the moment you sign in.",
  replaces: [
    {
      name: "Jira Standard",
      url: "https://www.atlassian.com/software/jira/pricing",
      price: "$8.48 per user a month, billed monthly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Redmine and PostgreSQL together use about 500 MB for a small team.",
  },
  firstSteps: [
    "Open your Redmine address, shown on the redmine service in the dashboard, once the deploy finishes, and choose **Sign in** in the top right.",
    "Sign in as `admin` with the password `admin`. Redmine makes you choose a new password straight away, before it shows anything else.",
    "Open **My account** in the top right, set your own name and email, and choose **Save**.",
    "Choose **Projects** → **New project**, give it a name and an **Identifier** (lower-case letters, numbers, dashes and underscores, used in its URL). New projects are **Public** unless you untick it, which lets anyone read them. Choose **Create**. In the project, choose **New issue**, write a subject and description, attach a file under **Files**, and choose **Create**.",
    "Add your team under **Administration** → **Users** → **New user**, then add them to the project under its **Settings** → **Members**. Redmine has no mail server set up, so give each person their password yourself.",
  ],
  faqs: [
    {
      q: "Is self-hosted Redmine free?",
      a: "Yes. Redmine is open source under the GNU GPL v2 (or later), with no paid edition and no limit on users or projects. You pay your hosting provider for the server.",
    },
    {
      q: "What is the default Redmine login?",
      a: "`admin` with the password `admin`, as on every new Redmine. Redmine makes you change the password the first time you sign in, so sign in right after the deploy finishes. Then set your own email under **My account**.",
    },
    {
      q: "Who can open my Redmine?",
      a: "Anyone with the address sees Redmine's sign-in page and every public project, with its issues, wiki and files. New projects are public unless you untick **Public** when you create them or later under the project's **Settings**. Everything else needs a Redmine account. Visitors can ask for one with **Register**, but it stays locked until an admin activates it under **Administration** → **Users**; to remove **Register**, set **Self-registration** to disabled under **Administration** → **Settings** → **Authentication**. To make every page need a sign-in, tick **Authentication required** under **Administration** → **Settings** → **Authentication**. Redmine keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Why are Bug, Feature and Support already there?",
      a: "The template loads Redmine's default configuration in English on the first deploy: the Bug, Feature and Support trackers, the New to Closed statuses and their workflows, priorities and the Manager, Developer and Reporter roles. Without them, Redmine can't create an issue until an admin loads them. Rename or change them under **Administration**. Later deploys leave them alone.",
    },
    {
      q: "Where does Redmine keep my issues and files?",
      a: "Projects, issues, wiki pages, users and settings are in the postgres service. Attachments are files on the redmine service's 10 GB volume. Resize the volume in the dashboard if your team attaches a lot of large files. The template generates `REDMINE_SECRET_KEY_BASE`, which signs sessions; keep it.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email, and without it Redmine sends nothing: no notifications, no account invitations and no password resets, and nothing about them goes to the logs. **Administration** → **Settings** → **Email notifications** says email delivery isn't configured. To send mail, add a config file to the redmine service named `configuration.yml`, mounted at `/usr/src/redmine/config/configuration.yml`, with an `email_delivery` section for your SMTP server, as in Redmine's [email configuration](https://www.redmine.org/projects/redmine/wiki/EmailConfiguration) guide, then deploy.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the redmine service in the dashboard and point its DNS at your server. Then set **Host name and path** under **Administration** → **Settings** → **General** to the new domain, so links in emails use it. The template fills that setting with your generated address on the first deploy and doesn't change it after.",
    },
    {
      q: "How do I back up Redmine?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the volumes of the postgres and redmine services to it, hourly when they change: see [Back up volumes](/docs/services/backups). The postgres volume has your projects and issues and the redmine volume has attachments; restore both together.",
    },
    {
      q: "Can I add Redmine plugins or themes?",
      a: "Not from the Redmine UI: plugins and themes are code installed into the image, and the redmine service keeps only attachments on its volume. To run plugins, build your own image from `redmine:7` with them copied into `plugins/`, and set it on the redmine service. The image migrates plugins on start when `REDMINE_PLUGINS_MIGRATE` is set.",
    },
  ],
  pairsWith: ["bookstack", "gitea", "mattermost"],
  license: "GPL-2.0-or-later",
  verified: "2026-12-17",
};

const version = 1;

const db = postgres("postgres", { database: "redmine" });

const firstRun = [
  'Redmine::DefaultData::Loader.load("en") if Redmine::DefaultData::Loader.no_data?',
  'unless Setting.where(name: "host_name").exists?',
  '  Setting.host_name = ENV.fetch("REDMINE_HOST_NAME")',
  '  Setting.protocol = "https"',
  "end",
].join("\n");

const app = service("redmine", {
  image: "redmine:7",
  template: { id: "redmine", version },
  preDeployCommand: ["/docker-entrypoint.sh", "rails", "runner", firstRun],
  preDeployTimeout: 600,
  healthcheck: { path: "/up", port: 3000, timeoutSeconds: 180 },
  public: { port: 3000 },
  env: {
    REDMINE_DB_POSTGRES: db.env.PGHOST,
    REDMINE_DB_PORT: db.env.PGPORT,
    REDMINE_DB_USERNAME: db.env.PGUSER,
    REDMINE_DB_PASSWORD: db.env.PGPASSWORD,
    REDMINE_DB_DATABASE: db.env.PGDATABASE,
    REDMINE_SECRET_KEY_BASE: hex(64),
    REDMINE_HOST_NAME: "${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "redmine",
  version,
  requires: ["healthcheck_port"],
  appVersion: "7",
  name: "Redmine",
  description: "Project management and issue tracking with Gantt charts, wikis, time tracking and file attachments, backed by PostgreSQL.",
  category: "productivity",
  icon: "redmine",
  services: [app, db.service],
  volumes: [volume("redmine-files", [{ service: "redmine", path: "/usr/src/redmine/files" }], { sizeGb: 10 }), ...db.volumes],
  groups: [group("Redmine", ["redmine", "postgres"])],
});
