import type { TemplateMeta } from "../../src/meta.ts";
import { group, postgres, secret, service, template } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["healthchecks", "cron monitoring", "heartbeat monitoring", "dead man's switch", "cronitor-alternative", "alerts"],
  website: "https://healthchecks.io",
  repository: "https://github.com/healthchecks/healthchecks",
  docs: "https://healthchecks.io/docs/self_hosted/",
  author: "getployz",
  primaryKeyword: "healthchecks self hosted",
  secondaryKeywords: [
    "self host healthchecks",
    "healthchecks docker",
    "healthchecks.io self hosted",
    "cron job monitoring",
    "self hosted cron monitoring",
    "dead man's switch monitoring",
  ],
  title: "Self-host Healthchecks: know when your cron jobs stop running",
  summary: "Run Healthchecks, the open-source cron job monitor, on your own server: each job pings a URL when it runs, and you get an alert when a ping doesn't arrive.",
  about: "Healthchecks watches the jobs that run on their own: cron jobs, backups, scheduled scripts, queue workers and IoT devices. Each job gets its own ping URL. The job calls it when it finishes, usually with one `curl` at the end of the line, and Healthchecks expects the next ping on a schedule you set, as a period or a cron expression. When a ping is late or a job reports a failure, it alerts you on Slack, ntfy, Microsoft Teams, Mattermost, PagerDuty, webhooks and about 25 other channels (a few, such as Discord, Telegram and Pushover, need their own app keys on the service first). It keeps a log of every ping, with the job's exit status, run time and output.\n\nIt's the open-source code behind the hosted healthchecks.io, and suits anyone with jobs whose silent failure would hurt: a backup that stopped a month ago is the classic case.\n\nThis template runs the official Healthchecks image with PostgreSQL. You sign in with your Ployz account, which signs you in to Healthchecks by your email, while the ping URLs, the API and status badges stay open to your jobs and scripts.",
  replaces: [
    {
      name: "Healthchecks.io Business",
      url: "https://healthchecks.io/pricing/",
      price: "$20 a month for 100 jobs",
    },
    {
      name: "Cronitor Business",
      url: "https://cronitor.io/pricing",
      price: "$2 per monitor a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "Healthchecks and its PostgreSQL use about 400 MB of memory between them. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Healthchecks address, shown on the healthchecks service in the dashboard.",
    "Choose **Continue with Ployz** and sign in. Healthchecks makes your account from your Ployz email and opens **My Projects**. Open your project, named after your email, where **My First Check** waits for its first ping.",
    "Copy the check's ping URL and call it from any computer: `curl -fsS -m 10 --retry 5 https://<your Healthchecks address>/ping/<uuid>`. The check turns green and the ping shows in its log.",
    "Open **Integrations** and remove the **Email** integration your project starts with: the template sets up no mail server, and a failing email stops the alerts after it. Then add where alerts should go, such as Slack, ntfy, Microsoft Teams, Mattermost or a webhook.",
    "Open the check's details with the **⋯** at the end of its row, choose **Change Schedule…**, set how often the job runs and the grace time, then add the same `curl` to the end of your job, such as `0 3 * * * /usr/local/bin/backup.sh && curl -fsS -m 10 --retry 5 <ping URL>` in your crontab.",
  ],
  faqs: [
    {
      q: "Is self-hosted Healthchecks free?",
      a: "Yes. Healthchecks is open source under the BSD 3-Clause license, the same code that runs healthchecks.io, and self-hosted it has no check or log limits. You pay only for the server.",
    },
    {
      q: "How do I sign in?",
      a: "With your Ployz account. Healthchecks' address asks for your Ployz login, and Healthchecks then signs you in by the email of your Ployz account, through its `REMOTE_USER_HEADER` setting. The first visit makes your Healthchecks account and a first project. There's no Healthchecks password to set or reset.",
    },
    {
      q: "Who can open my Healthchecks?",
      a: "The dashboard is for members of your Ployz organization, and each gets their own Healthchecks account and projects the first time they open it. To share a project, invite a teammate's email under the project's **Settings** → **Team Access** after they've opened Healthchecks once. Four paths stay open without a login, because jobs and tools call them: `/ping/` for pings, `/api/` for the management API (which needs a project's API key), and `/badge/` and `/b/` for status badges. Healthchecks trusts the user header from your servers' private network, so any service on your servers could reach its private address and send it: run only services you trust there.",
    },
    {
      q: "How do my jobs send pings?",
      a: "Call the check's ping URL when the job finishes: `curl -fsS -m 10 --retry 5 <ping URL>`. Append `/start` when the job starts to measure its run time, `/fail` or a non-zero exit code such as `/1` to report a failure, and send the job's output as the request body to keep it in the log. Healthchecks' [docs](https://healthchecks.io/docs/) have examples for Bash, Python, PowerShell, Node.js and more. Jobs on other servers use your public address; services on Ployz can too.",
    },
    {
      q: "Does Healthchecks send email?",
      a: "Not until you set up a mail server. The template sets none, so Healthchecks sends no email. Your first project starts with an email integration to your address, which shows **Ready to deliver** but fails, and Healthchecks stops at a failing integration, so the alerts after it never go out. Remove it under **Integrations** and add Slack, ntfy, Microsoft Teams, Mattermost, a webhook or another integration instead. Also turn off monthly reports under **Account Settings** → **Email Reports**: without a mail server the report can't be sent, and Healthchecks restarts when it tries, on the 1st of each month. To send mail, add `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, a Sealed `EMAIL_HOST_PASSWORD` and `DEFAULT_FROM_EMAIL` to the healthchecks service and deploy, plus `EMAIL_USE_TLS=False` and `EMAIL_USE_SSL=True` for a server on port 465.",
    },
    {
      q: "Can I use the API or Terraform?",
      a: "Yes. Create an API key under the project's **Settings** → **API Access**. The API is at `https://<your Healthchecks address>/api/v3/` and stays open to anyone with a key, and tools such as the Terraform provider take that address. The Prometheus metrics link on the same page sits behind the Ployz login, so a Prometheus server can't scrape it.",
    },
    {
      q: "Where is my data stored?",
      a: "In the template's PostgreSQL database, on the `healthchecks-postgres-data` volume, which Ployz snapshots every hour: accounts, projects, checks, the ping log and integrations. The healthchecks service keeps nothing on disk, so a redeploy keeps everything.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the healthchecks service in the dashboard and deploy. Healthchecks' site address follows the service's main public address, so ping URLs and badges switch to your domain and the old ping URLs stop working, so update your jobs. A new domain starts with the same Ployz login, open paths and user header as the generated one; keep them as they are, or Healthchecks can't sign you in.",
    },
    {
      q: "How is this different from running Healthchecks with Docker Compose?",
      a: "It runs the same official `healthchecks/healthchecks` image and PostgreSQL as upstream's `docker-compose.yml`, which runs the web app, alerts and reports in one container. Ployz adds the https address and certificate, the `SECRET_KEY` and database password, health checks and volume snapshots. Instead of `manage.py createsuperuser`, you sign in with your Ployz account.",
    },
    {
      q: "How do I update Healthchecks?",
      a: "This template pins a Healthchecks release, because each Healthchecks image tag is one release and never moves to the next. Updates arrive as new versions of the template. Healthchecks migrates its database itself when a new version starts.",
    },
    {
      q: "Healthchecks or Gatus?",
      a: "They watch from opposite sides. Healthchecks waits for your jobs to ping it, so it catches a cron job or backup that silently stopped. Gatus calls your sites and APIs on a schedule and shows a public status page. Many setups run both.",
    },
  ],
  license: "BSD-3-Clause",
  verified: "2026-12-17",
  pairsWith: ["gatus", "ntfy", "uptime-kuma"],
};

const version = 1;

const db = postgres("postgres", { database: "healthchecks" });

const app = service("healthchecks", {
  image: "healthchecks/healthchecks:v5.1",
  template: { id: "healthchecks", version },
  healthcheck: { path: "/health", port: 8000, timeoutSeconds: 120 },
  public: {
    port: 8000,
    login: { userHeader: "X-Hc-User", open: ["/ping/*", "/api/*", "/badge/*", "/b/*"] },
  },
  env: {
    SITE_ROOT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SITE_NAME: "Healthchecks",
    SECRET_KEY: secret(50),
    DEBUG: "False",
    REGISTRATION_OPEN: "False",
    REMOTE_USER_HEADER: "HTTP_X_HC_USER",
    DB: "postgres",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_NAME: db.env.PGDATABASE,
    DB_USER: db.env.PGUSER,
    DB_PASSWORD: db.env.PGPASSWORD,
  },
});

export default template({
  id: "healthchecks",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "5.1",
  name: "Healthchecks",
  description: "Cron job monitoring: your jobs ping a URL when they run, and you get an alert when one goes quiet, backed by PostgreSQL.",
  category: "observability",
  icon: "healthchecks",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Healthchecks", ["healthchecks", "postgres"])],
});
