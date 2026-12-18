import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["plane", "project-management", "issue-tracker", "jira-alternative", "linear-alternative", "kanban", "postgres", "redis", "s3"],
  website: "https://plane.so",
  repository: "https://github.com/makeplane/plane",
  docs: "https://developers.plane.so/self-hosting/overview",
  author: "getployz",
  primaryKeyword: "plane self hosted",
  secondaryKeywords: [
    "self host plane",
    "plane docker",
    "jira alternative self hosted",
    "linear alternative open source",
    "open source project management",
  ],
  title: "Self-host Plane, the open-source Jira and Linear alternative",
  summary: "Run Plane on PostgreSQL, Redis and S3 storage on a server you rent: projects, work items, cycles and docs for your whole team, with no per-seat bill.",
  about: "Plane is an open-source project management app in the spirit of Jira and Linear. Teams plan work as work items in projects, with states, priorities, labels and assignees, and see them as a list, a board, a calendar, a spreadsheet or a timeline. Cycles timebox work into sprints, modules group it into features, and pages keep specs and notes next to the work, edited together in real time.\n\nIt suits a team that wants its tracker and its data on a server it owns. This template follows Plane's own Docker setup, with the web app, the API, a background worker and a scheduler on PostgreSQL, but runs the job queue on Redis instead of RabbitMQ and keeps uploads in an S3 store, so none of Plane's own services keeps anything on disk.",
  replaces: [
    {
      name: "Jira Standard",
      url: "https://www.atlassian.com/software/jira/pricing",
      price: "$8.48 per user a month",
    },
    {
      name: "Linear Basic",
      url: "https://linear.app/pricing",
      price: "$10 per user a month billed yearly",
    },
    {
      name: "Plane Cloud Pro",
      url: "https://plane.so/pricing",
      price: "$6 per seat a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Plane address, shown on the plane service in the Ployz dashboard. The first deploy sets up the database and takes about five minutes.",
    "Plane opens on **Welcome to Plane**. Choose **Get started**, then enter your name, email, company name and a password, and choose **Continue**. This account is the instance admin, so do it right after the deploy.",
    "Choose **Redirect to Plane** and sign in with the same email and password. Plane asks for your profile, then a workspace name and how many people will use it; choose **Create workspace**, then **I’ll do it later** for invites.",
    "Open **Projects**, choose **Add Project**, give it a name and choose **Create project**, then **Open project**. Choose **Create your first work item**, give it a title and choose **Save**. It shows in the project's list of work items.",
  ],
  faqs: [
    {
      q: "Is self-hosted Plane free?",
      a: "Yes. Plane's Community Edition is open source under the AGPLv3, with no limit on users, workspaces, projects or work items. Projects, work items, cycles, modules, views, pages, intake and analytics all work without paying Plane. Features such as the workspace wiki, time tracking, dashboards and SSO are in Plane's paid Commercial Edition, which this template doesn't run. Your hosting provider bills you for the server.",
    },
    {
      q: "Who can open my Plane?",
      a: "Anyone with the address reaches Plane's own sign-in. Plane keeps its own accounts, so there's no Ployz login in front of it. The first person to finish the **Welcome to Plane** form becomes the instance admin. After that, Plane lets anyone sign up and create their own workspace. To allow only people you invite, open the instance admin at `/god-mode/`, go to **Authentication** and turn off **Allow anyone to sign up even without an invite**.",
    },
    {
      q: "Where does Plane keep my data?",
      a: "Workspaces, projects, work items, pages and users live in the PostgreSQL service. Uploaded images and attachments go to the S3 store in the template, and Redis holds Plane's cache and background job queue. The services that run Plane keep nothing on disk. The template generates `SECRET_KEY`, which signs sessions and password-reset links, and `LIVE_SERVER_SECRET_KEY`, which the live editing service uses to talk to the API; keep both.",
    },
    {
      q: "Does Plane need RabbitMQ?",
      a: "No. Plane's own Docker setup runs RabbitMQ for its background jobs, but its worker is Celery, which also takes Redis as a queue. This template points the worker and the scheduler at the Redis service, on a separate Redis database from Plane's cache, so there's one fewer service to run.",
    },
    {
      q: "Why is there a plane service in front of the others?",
      a: "Plane is several apps that share one address: the web app at `/`, the instance admin at `/god-mode/`, public project pages at `/spaces/`, the API at `/api/`, live editing at `/live/` and uploads at `/uploads/`. The plane service is Plane's own proxy image, which sends each path to the right service on the private network. It's the only public service, and the S3 store stays private: uploads reach it through the proxy.",
    },
    {
      q: "Why don't invites or password reset emails arrive?",
      a: "The template doesn't set up email. Plane can't send invites, sign-in codes or reset links without it, and it doesn't put them in its logs. Add your SMTP server in the instance admin at `/god-mode/`, under **Email**; Plane keeps it in the database, so it stays across deploys. Until then, people you invite can sign up with their invited email at your Plane address.",
    },
    {
      q: "Does Plane send usage data?",
      a: "Plane's instance setup form has a box, ticked by default, that lets Plane collect anonymous usage data. Untick it when you create the admin, or turn off **Let Plane collect anonymous usage data** later under **General** in the instance admin at `/god-mode/`.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 1729,
    services: {
      plane: 19,
      web: 19,
      space: 92,
      admin: 16,
      live: 124,
      api: 155,
      worker: 1076,
      beat: 144,
      postgres: 48,
      redis: 5,
      s3: 31,
    },
    diskMb: 19,
  },
  pairsWith: ["outline", "gitea", "mattermost", "fider"],
};

import { config, group, hex, postgres, redis, ref, rustfs, service, template } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "plane" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: "uploads" });

const release = "v1.5.2";
const backend = `makeplane/plane-backend:${release}`;
const fileSizeLimit = "5242880";
const host = (key: string) => ref(key, "PLOYZ_PRIVATE_DOMAIN");

const caddyfile = `{
	admin off
	servers {
		client_ip_headers X-Forwarded-For X-Real-IP
		trusted_proxies static private_ranges
	}
}

:80 {
	request_body {
		max_size {$FILE_SIZE_LIMIT}
	}

	redir /spaces /spaces/ permanent
	reverse_proxy /spaces/* {$SPACE_HOST}:3000

	redir /god-mode /god-mode/ permanent
	reverse_proxy /god-mode/* {$ADMIN_HOST}:3000

	reverse_proxy /live/* {$LIVE_HOST}:3000

	reverse_proxy /api/* {$API_HOST}:8000
	reverse_proxy /auth/* {$API_HOST}:8000
	reverse_proxy /static/* {$API_HOST}:8000

	reverse_proxy /uploads/* {$S3_HOST}:8333
	reverse_proxy /uploads {$S3_HOST}:8333

	reverse_proxy /* {$WEB_HOST}:3000
}
`;

const shared: Record<string, EnvInput> = {
  WEB_URL: `https://${ref("plane", "PLOYZ_PUBLIC_DOMAIN")}`,
  DEBUG: "0",
  GUNICORN_WORKERS: "1",
  DATABASE_URL: db.env.DATABASE_URL,
  REDIS_URL: cache.env.REDIS_URL,
  AMQP_URL: `${cache.env.REDIS_URL}/1`,
  SECRET_KEY: ref("api", "SECRET_KEY"),
  LIVE_SERVER_SECRET_KEY: ref("api", "LIVE_SERVER_SECRET_KEY"),
  USE_MINIO: "1",
  MINIO_ENDPOINT_SSL: "1",
  AWS_S3_ENDPOINT_URL: s3.env.S3_ENDPOINT,
  AWS_REGION: s3.env.S3_REGION,
  AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  AWS_S3_BUCKET_NAME: "uploads",
  FILE_SIZE_LIMIT: fileSizeLimit,
  NUM_PROXIES: "2",
};

const proxy = service("plane", {
  image: `makeplane/plane-proxy:${release}`,
  template: { id: "plane", version: 3 },
  healthcheck: { path: "/api/instances/", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    FILE_SIZE_LIMIT: fileSizeLimit,
    WEB_HOST: host("web"),
    SPACE_HOST: host("space"),
    ADMIN_HOST: host("admin"),
    LIVE_HOST: host("live"),
    API_HOST: host("api"),
    S3_HOST: host("s3"),
  },
});

const web = service("web", {
  image: `makeplane/plane-frontend:${release}`,
  healthcheck: { path: "/", port: 3000, timeoutSeconds: 120 },
});

const space = service("space", {
  image: `makeplane/plane-space:${release}`,
  healthcheck: { path: "/spaces/", port: 3000, timeoutSeconds: 120 },
});

const admin = service("admin", {
  image: `makeplane/plane-admin:${release}`,
  healthcheck: { path: "/god-mode/", port: 3000, timeoutSeconds: 120 },
});

const live = service("live", {
  image: `makeplane/plane-live:${release}`,
  healthcheck: { path: "/live/health", port: 3000, timeoutSeconds: 120 },
  env: {
    API_BASE_URL: `http://${host("api")}:8000`,
    LIVE_SERVER_SECRET_KEY: ref("api", "LIVE_SERVER_SECRET_KEY"),
    REDIS_URL: cache.env.REDIS_URL,
  },
});

const api = service("api", {
  image: backend,
  preDeployCommand: ["./bin/docker-entrypoint-migrator.sh"],
  preDeployTimeout: 900,
  healthcheck: {
    command: ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/', timeout=4)"],
    timeoutSeconds: 300,
  },
  env: {
    ...shared,
    PORT: "8000",
    SECRET_KEY: { value: hex(32), exported: true },
    LIVE_SERVER_SECRET_KEY: { value: hex(32), exported: true },
  },
});

const worker = service("worker", {
  image: backend,
  startCommand: ["./bin/docker-entrypoint-worker.sh"],
  healthcheck: {
    command: ["sh", "-c", "celery -A plane inspect ping -d celery@$(hostname) --timeout 2 | grep -q pong"],
    timeoutSeconds: 300,
  },
  after: ["api"],
  env: shared,
});

const beat = service("beat", {
  image: backend,
  startCommand: ["./bin/docker-entrypoint-beat.sh"],
  healthcheck: { command: ["pgrep", "-f", "celery -A plane beat"], timeoutSeconds: 300 },
  after: ["api"],
  env: shared,
});

export default template({
  id: "plane",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "1.5",
  name: "Plane",
  description: "Open-source project management, a self-hosted Jira and Linear alternative, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "plane",
  services: [proxy, web, space, admin, live, api, worker, beat, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [config("plane-proxy", [{ name: "Caddyfile", content: caddyfile }], [{ service: "plane", path: "/etc/caddy" }])],
  groups: [group("Plane", ["plane", "web", "space", "admin", "live", "api", "worker", "beat", "postgres", "redis", "s3"])],
});
