import { readFileSync } from "node:fs";
import { config, group, input, inputRef, postgres, ref, service, template, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "ghcr.io/windmill-labs/windmill:1.911";
const caddyfile = readFileSync(new URL("./files/Caddyfile", import.meta.url), "utf8");
const start = readFileSync(new URL("./files/start.sh", import.meta.url), "utf8");

const db = postgres("postgres", { database: "windmill" });

/** A worker is healthy while it pings the database, which Windmill's own Workers page reads the same way. */
const workerPing = [
  "sh",
  "-c",
  `psql "$DATABASE_URL" -tAc "select 1 from worker_ping where worker_instance = '$HOSTNAME' and ping_at > now() - interval '1 minute' limit 1" | grep -q 1`,
];

const shared: Record<string, EnvInput> = {
  DATABASE_URL: db.env.DATABASE_URL,
  BASE_URL: `https://${ref("windmill", "PLOYZ_PUBLIC_DOMAIN")}`,
};

/**
 * Windmill's server runs the API, the web app and the migrations. Its start script waits for the API, then replaces the
 * default admin@windmill.dev / changeme superadmin with the install's admin through Windmill's own API, as the
 * first-run setup wizard does, and reports healthy only after that.
 */
const server = service("server", {
  image,
  startCommand: ["sh", "-c", start],
  healthcheck: { command: ["sh", "-c", "test -f /tmp/admin-ready && curl -fs -o /dev/null http://127.0.0.1:8000/api/version"], timeoutSeconds: 300 },
  env: {
    ...shared,
    MODE: "server",
    PORT: "8000",
    SYNC_CACHED_RT: "true",
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

const worker = service("worker", {
  image,
  healthcheck: { command: workerPing, timeoutSeconds: 300 },
  env: {
    ...shared,
    MODE: "worker",
    WORKER_GROUP: "default",
  },
});

const native = service("native", {
  image,
  healthcheck: { command: workerPing, timeoutSeconds: 300 },
  env: {
    ...shared,
    MODE: "worker",
    WORKER_GROUP: "native",
    NATIVE_MODE: "true",
    SLEEP_QUEUE: "200",
  },
});

const lsp = service("lsp", {
  image: "ghcr.io/windmill-labs/windmill-extra:1.911",
  healthcheck: { command: ["curl", "-fs", "-o", "/dev/null", "http://127.0.0.1:3000/health"], timeoutSeconds: 120 },
  env: {
    ENABLE_LSP: "true",
    ENABLE_MULTIPLAYER: "false",
    ENABLE_DEBUGGER: "false",
    WINDMILL_BASE_URL: `http://${ref("server", "PLOYZ_PRIVATE_DOMAIN")}:8000`,
  },
});

const front = service("windmill", {
  image: "caddy:2",
  template: { id: "windmill", version },
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:2019/config/"], timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    SERVER: `${ref("server", "PLOYZ_PRIVATE_DOMAIN")}:8000`,
    EXTRA: `${ref("lsp", "PLOYZ_PRIVATE_DOMAIN")}:3000`,
  },
});

export default template({
  id: "windmill",
  version,
  appVersion: "1.911",
  name: "Windmill",
  description: "A developer platform for scripts, flows and internal apps in Python, TypeScript, SQL and more, with workers and webhooks, on PostgreSQL.",
  category: "automation",
  icon: "windmill",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Windmill as its superadmin with this email. It doesn't need to receive mail.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters. You sign in to Windmill with it, and can change it there later. Changing it here later doesn't change it in Windmill.",
      minLength: 12,
    }),
  ],
  services: [front, server, worker, native, lsp, db.service],
  volumes: db.volumes,
  configs: [config("proxy", [{ name: "Caddyfile", content: caddyfile }], [{ service: "windmill", path: "/etc/caddy" }])],
  groups: [group("Windmill", ["windmill", "server", "worker", "native", "lsp", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["windmill", "automation", "workflows", "scripts", "internal-tools", "python", "typescript", "postgres"],
  website: "https://www.windmill.dev",
  repository: "https://github.com/windmill-labs/windmill",
  docs: "https://www.windmill.dev/docs/intro",
  author: "getployz",
  primaryKeyword: "windmill self hosted",
  secondaryKeywords: [
    "self host windmill",
    "windmill docker",
    "windmill docker compose",
    "open source retool alternative",
    "airflow alternative",
    "self hosted workflow engine",
  ],
  title: "Self-host Windmill on your own server",
  summary: "Run Windmill with its workers, code completion and PostgreSQL on a server you rent: scripts, flows, schedules and webhooks in Python, TypeScript and SQL.",
  about: "Windmill turns scripts into tools. You write a Python, TypeScript, Go, Bash or SQL function in its web editor, and Windmill makes a form, an API endpoint, a webhook and a schedule for it. You chain scripts into flows with branches, loops, retries and approval steps, and build internal apps on top of them with a drag-and-drop editor.\n\nIt suits developers who want the speed of a low-code tool without leaving code, and teams who'd rather not pay per seat for Retool or per task for Zapier. This template runs Windmill's server, a worker for scripts and flows, a worker for SQL and HTTP jobs, the code-completion service and PostgreSQL. Scripts run inside the workers, with no Docker socket.",
  replaces: [
    {
      name: "Retool Team",
      url: "https://retool.com/pricing",
      price: "$10 per builder a month, billed yearly, plus $5 per internal user",
    },
    {
      name: "Zapier Professional",
      url: "https://zapier.com/pricing",
      price: "From $19.99 a month for 750 tasks",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Windmill address, shown on the windmill service in the Ployz dashboard, once the deploy finishes. The first start sets up the database and takes a few minutes.",
    "Sign in with the admin email and password you chose when you installed the template. The template already replaced Windmill's default admin@windmill.dev / changeme account with yours, so that login no longer works.",
    "Windmill opens on **Select a workspace**. Choose **+ Create a new workspace**, give it a name and choose **Create workspace**.",
    "Choose **New** → **Script**, pick **Python** in the settings panel, and write a `main` function in the editor. Its arguments become a form. Choose **Test** to run it on the worker, then **Deploy**.",
    "On the deployed script, open **Triggers** → **Webhook**, choose **Create a Webhook-specific Token** and copy the URL. A `POST` to it with the header `Authorization: Bearer <token>` and the arguments as JSON runs the script from anywhere.",
    "Choose **New** → **Flow** to chain your script with more steps, then **Test flow** and **Deploy**. **Schedules** runs a script or flow on a cron.",
  ],
  faqs: [
    {
      q: "What happened to the admin@windmill.dev / changeme login?",
      a: "Upstream Windmill starts with that well-known superadmin and offers a setup wizard to replace it, which you can skip. This template doesn't leave it open: on the first start it creates a superadmin with the email and password you entered at install, deletes admin@windmill.dev, and only then reports the server healthy. Windmill reads the password input only that once. To change your password later, choose **Settings** → your email → **Profile** in Windmill.",
    },
    {
      q: "Do scripts need Docker on the server?",
      a: "No. Python, TypeScript (Bun and Deno), Go, Bash, SQL and Windmill's other languages run inside the worker containers, which install each script's dependencies themselves. Only Windmill's optional `# docker` mode needs the host's Docker socket, and this template doesn't give it one.",
    },
    {
      q: "What do the two workers do?",
      a: "The **worker** service runs scripts in Python, TypeScript, Go, Bash and the other languages, plus flows and dependency installs. The **native** service runs light jobs in-process: PostgreSQL, MySQL and GraphQL queries and native TypeScript. To run more jobs at once, raise the replica count on **worker** in the dashboard and deploy. Every replica takes jobs from the same queue in PostgreSQL, and Windmill's **Workers** page lists them.",
    },
    {
      q: "Why does a long job log start with \"Previous logs have been saved to disk\"?",
      a: "Windmill keeps the last 9 KB or so of a job's log in PostgreSQL and moves the earlier lines to the worker's own disk, where the server can't read them, so the run page shows only the end of a long log. Windmill's Enterprise edition can keep whole logs in object storage. Return the data you need as the script's result instead of printing it.",
    },
    {
      q: "Who can open my Windmill?",
      a: "Anyone with the address reaches Windmill's sign-in page, and webhooks must be reachable by the services that call them, so there's no Ployz login in front of it. Windmill keeps its own accounts and nobody can sign up on their own: add people under **Settings** → **Instance settings** → **Users** → **Add new user**, then add them to a workspace. Every webhook call needs a token, and a webhook-specific token can only run the one script or flow it was made for.",
    },
    {
      q: "Does Windmill send email?",
      a: "Not until you add an SMTP server under **Settings** → **Instance settings** → **SMTP**. Without it, add people with a password you share with them yourself.",
    },
    {
      q: "Is self-hosted Windmill free?",
      a: "Yes. The Community Edition runs without a license key and has no limit on executions, with caps: at most 3 workspaces and 50 users, at most 10 of them signing in with SSO, and Git sync for 2 users. Audit logs, SAML, worker group settings and other Enterprise features need a paid license from Windmill. Your hosting provider bills you for the server.",
    },
  ],
  license: "LicenseRef-Windmill-Community-Edition",
  licenseNote: "Windmill's source is AGPLv3, but the Community Edition image also holds proprietary code: it's free to use, but you may not sell it or run it as a managed service.",
  verified: "2026-12-17",
  pairsWith: ["postgres", "metabase", "gitea"],
};
