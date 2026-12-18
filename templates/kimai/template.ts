import { group, hex, input, inputRef, mysql, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";
import { line } from "../../src/tracks.ts";

const version = 1;

const db = mysql("mysql", { database: "kimai" });

/**
 * The login page is Kimai's cheapest page that needs PHP and the database. Each visit without a cookie stores a new
 * session row for a week, so the probe keeps one cookie instead of adding a row every 10 seconds.
 */
const loginPage = "curl -fsS -o /dev/null -b /tmp/healthcheck-cookie -c /tmp/healthcheck-cookie http://127.0.0.1:8001/en/login";

const app = service("kimai", {
  image: "kimai/kimai2:2",
  template: { id: "kimai", version },
  healthcheck: { command: loginPage, timeoutSeconds: 300 },
  public: { port: 8001 },
  env: {
    DATABASE_URL: `${db.env.MYSQL_URL}?charset=utf8mb4&serverVersion=${line("mysql").version}.0`,
    APP_SECRET: hex(32),
    TRUSTED_PROXIES: "10.210.0.0/16,fdcd::/16",
    ADMINMAIL: inputRef("ADMIN_EMAIL"),
    ADMINPASS: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "kimai",
  version,
  appVersion: "2",
  name: "Kimai",
  description: "Time tracking for freelancers and teams, with customers, projects, timesheets, reports and invoices, on MySQL.",
  category: "productivity",
  icon: "kimai",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email of Kimai's admin account. Put your own.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters. Only used to create the admin account; change it later in Kimai.",
      minLength: 8,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("kimai-data", [{ service: "kimai", path: "/opt/kimai/var/data" }], { sizeGb: 1 }), ...db.volumes],
  groups: [group("Kimai", ["kimai", "mysql"])],
});

export const meta: TemplateMeta = {
  tags: ["kimai", "time tracking", "timesheet", "invoicing", "freelancer", "mysql"],
  website: "https://www.kimai.org",
  repository: "https://github.com/kimai/kimai",
  docs: "https://www.kimai.org/documentation/",
  author: "getployz",
  primaryKeyword: "kimai docker",
  secondaryKeywords: [
    "self host kimai",
    "kimai docker compose",
    "kimai hosting",
    "self hosted time tracking",
    "open source time tracking",
    "toggl alternative self hosted",
  ],
  title: "Self-host Kimai with Docker, open-source time tracking",
  summary: "Run Kimai on MySQL on a server you rent: track hours per customer, project and activity, run reports and create invoices, with no per-user bill.",
  about:
    "Kimai is an open-source time tracker for freelancers, agencies and teams. You set up customers, their projects and the activities you bill for, then track time with a running timer or by filling in a timesheet, on the web or from a phone's browser. Hourly and fixed rates, budgets, tags, a weekly hours view, a calendar, team permissions and exports to Excel, CSV and PDF are built in, and invoices are made straight from tracked time with your own templates.\n\nIt suits anyone who bills by the hour or needs to know where a team's time goes, without paying per seat. This template runs Kimai's official image on MySQL and saves generated invoices on a small volume. You choose the admin email and password when you install, so there's no default login and no console step.",
  replaces: [
    {
      name: "Toggl Track Starter",
      url: "https://toggl.com/track/pricing/",
      price: "$9 per user a month, billed yearly",
    },
    {
      name: "Harvest Teams",
      url: "https://www.getharvest.com/pricing",
      price: "$9 per seat a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Kimai and MySQL together use about 400 MB of memory for a small team.",
  },
  firstSteps: [
    "Open your Kimai address, shown on the kimai service in the dashboard, once the deploy finishes. The first start sets up the database, which takes about a minute.",
    "Sign in with the admin email and password you chose at install, then step through the welcome wizard to pick your language, date format and timezone.",
    "Under **Administration** → **Customers**, choose **Create**, name a customer and choose **Save**. On the customer's page, create a project under **Projects**, and on the project's page an activity under **Activities**.",
    "Choose the green play button at the top, pick the project and activity, add a description and choose **Save** to start the timer. Choose the button again to stop it; the entry shows under **Time Tracking** → **My times**.",
    "To bill it, create a template under **Invoices** → **Invoice template**, then open **Invoices** → **Create invoice**, choose **Search** and **Save** to make the invoice.",
  ],
  faqs: [
    {
      q: "Is self-hosted Kimai free?",
      a: "Yes. Kimai is open source under the AGPL-3.0, with no limit on users, customers or projects. You pay your hosting provider for the server. Kimai's marketplace also sells optional plugins, such as expenses or a task list; this template doesn't include them, since a plugin is copied into Kimai's files on the server.",
    },
    {
      q: "What is the default Kimai login?",
      a: "There isn't one. Kimai's image has no built-in account, and this template creates the admin, with the username `admin`, from the email and password you enter at install, on Kimai's first start. Sign in with that email (or `admin`) and the password. Change them later under your name in the top right, in **Edit** and **Password**; the install values are used only while there's no `admin` user.",
    },
    {
      q: "Who can open my Kimai?",
      a: "Only people with a Kimai account. Anyone with the address sees the sign-in page, and sign-up is off, so the admin adds everyone under **System** → **Users** → **Create**, with a role such as User or Teamlead. Kimai keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Does Kimai send email?",
      a: "Not with this template: mail goes to Kimai's null mailer and is dropped. Password reset is also switched off, because Kimai only allows it once `TRUSTED_HOSTS` is set, so **I forgot my password** on the sign-in page shows an error. Turn that link off under **System** → **Settings** → **Authentication** by clearing **Forgot password** and choosing **Save**. When someone forgets their password, the admin sets a new one under **System** → **Users**. To send mail, set `MAILER_URL` (an SMTP address such as `smtp://user:pass@host:587`, as a Sealed variable), `MAILER_FROM`, and `TRUSTED_HOSTS` as `127.0.0.1|` followed by your domain, on the kimai service and deploy. Kimai then refuses other host names, and `127.0.0.1` keeps Ployz's health check passing.",
    },
    {
      q: "Can I track time from my phone or another app?",
      a: "Kimai works in a phone's browser. For scripts and apps, create an API token under your name → **API Access**, and send it as `Authorization: Bearer <token>` to your address under `/api`, such as `GET /api/timesheets`. The interactive API docs are at `/api/doc` once you're signed in. Community apps and integrations use the same API.",
    },
    {
      q: "Where does Kimai keep my data?",
      a: "Customers, projects, timesheets, users and settings are in the MySQL service. Generated invoices and uploaded invoice templates are saved on the `kimai-data` volume of the kimai service. The template generates `APP_SECRET`, which signs Kimai's security tokens and remember-me cookies; keep it.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the kimai service in the dashboard and point its DNS at your server. Kimai takes its links from each request, so it works on the new domain as soon as the domain is live.",
    },
    {
      q: "How do I back up Kimai?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `kimai-mysql-data` and `kimai-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). The MySQL volume has your timesheets and the kimai volume has generated invoices; restore both together. **Time Tracking** → **Export** also exports timesheets to Excel, CSV or PDF.",
    },
  ],
  pairsWith: ["invoiceninja", "dolibarr", "vikunja", "n8n"],
  license: "AGPL-3.0-or-later",
  verified: "2026-12-17",
};
