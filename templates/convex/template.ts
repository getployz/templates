import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, postgres, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const version = 3;
const revision = "fa68909b90cbb3d19f59ba9155bc9b86dbc54008";
const buckets = {
  S3_STORAGE_EXPORTS_BUCKET: "convex-exports",
  S3_STORAGE_SNAPSHOT_IMPORTS_BUCKET: "convex-imports",
  S3_STORAGE_MODULES_BUCKET: "convex-modules",
  S3_STORAGE_FILES_BUCKET: "convex-files",
  S3_STORAGE_SEARCH_BUCKET: "convex-search",
};

const db = postgres("postgres", { database: "convex_self_hosted" });
const s3 = seaweedfs("s3", { buckets: Object.values(buckets).join(",") });

const backend = service("convex", {
  image: `ghcr.io/convex/convex-backend:${revision}`,
  template: { id: "convex", version },
  healthcheck: { path: "/version", timeoutSeconds: 120 },
  public: { port: 3210 },
  stopSignal: "SIGINT",
  env: {
    PORT: "3210",
    INSTANCE_NAME: { value: "convex-self-hosted", exported: true },
    INSTANCE_SECRET: { value: hex(32), exported: true },
    CONVEX_CLOUD_ORIGIN: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    CONVEX_SITE_ORIGIN: `https://${ref("site", "PLOYZ_PUBLIC_DOMAIN")}`,
    POSTGRES_URL: `postgresql://${db.env.PGUSER}:${db.env.PGPASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}?sslmode=disable`,
    DO_NOT_REQUIRE_SSL: "1",
    AWS_REGION: s3.env.S3_REGION,
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    S3_ENDPOINT_URL: s3.env.S3_ENDPOINT,
    AWS_S3_FORCE_PATH_STYLE: "true",
    ...buckets,
    DOCUMENT_RETENTION_DELAY: "172800",
  },
});

const site = service("site", {
  image: "caddy:2",
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:2019/config/"], timeoutSeconds: 60 },
  public: { port: 3211 },
  env: {
    CONVEX_SITE_PROXY: `${ref("convex", "PLOYZ_PRIVATE_DOMAIN")}:3211`,
  },
});

const adminKey = service("admin-key", {
  image: `ghcr.io/convex/convex-backend:${revision}`,
  replaceEntrypoint: true,
  startCommand: [
    "node",
    "-e",
    "process.on('SIGTERM', () => process.exit(0)); require('http').createServer((req, res) => require('child_process').execFile('./generate_key', [process.env.INSTANCE_NAME, process.env.INSTANCE_SECRET], (err, out) => res.writeHead(err ? 500 : 200).end(err ? '' : out.trim()))).listen(3212)",
  ],
  healthcheck: { command: ["curl", "-fsS", "-o", "/dev/null", "http://127.0.0.1:3212/"] },
  env: {
    INSTANCE_NAME: ref("convex", "INSTANCE_NAME"),
    INSTANCE_SECRET: ref("convex", "INSTANCE_SECRET"),
  },
});

const dashboard = service("dashboard", {
  image: `ghcr.io/convex/convex-dashboard:${revision}`,
  startCommand: [
    "sh",
    "-c",
    'NEXT_PUBLIC_ADMIN_KEY="$(curl -fsS --retry 30 --retry-delay 2 --retry-all-errors "$CONVEX_ADMIN_KEY_URL")" || exit 1; export NEXT_PUBLIC_ADMIN_KEY; exec node ./server.js',
  ],
  healthcheck: { path: "/", timeoutSeconds: 120 },
  public: {
    port: 6791,
    login: true,
    appAuthOff:
      "The dashboard's sign-in form asks only for the admin key, and the template fills it in from `generate_key` at start (`NEXT_PUBLIC_ADMIN_KEY`), so the form no longer guards anything and the Ployz login is its only sign-in.",
  },
  after: ["admin-key"],
  env: {
    PORT: "6791",
    NEXT_PUBLIC_DEPLOYMENT_URL: `https://${ref("convex", "PLOYZ_PUBLIC_DOMAIN")}`,
    CONVEX_ADMIN_KEY_URL: `http://${ref("admin-key", "PLOYZ_PRIVATE_DOMAIN")}:3212`,
  },
});

export default template({
  id: "convex",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: revision.slice(0, 7),
  name: "Convex",
  description: "The open-source reactive backend: a realtime database, server functions and file storage, with its dashboard behind your Ployz login.",
  category: "development",
  icon: "convex",
  services: [backend, site, dashboard, adminKey, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  configs: [
    config("site-config", [{ name: "Caddyfile", content: ":3211 {\n\treverse_proxy {$CONVEX_SITE_PROXY}\n}\n" }], [{ service: "site", path: "/etc/caddy" }]),
    ...s3.configs,
  ],
  groups: [group("Convex", ["convex", "site", "dashboard", "admin-key", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["convex", "backend", "realtime", "database", "serverless functions", "firebase alternative", "baas", "postgres"],
  website: "https://www.convex.dev",
  repository: "https://github.com/get-convex/convex-backend",
  docs: "https://github.com/get-convex/convex-backend/tree/main/self-hosted",
  author: "getployz",
  primaryKeyword: "convex self hosted",
  secondaryKeywords: ["self host convex", "convex docker", "convex self hosting", "convex backend docker", "open source firebase alternative"],
  title: "Self-host Convex, the open-source reactive backend",
  summary: "Run the self-hosted Convex backend on your own server, on PostgreSQL and S3 storage, with the Convex dashboard behind your Ployz login.",
  about:
    "Convex is a backend for web and mobile apps that you write in TypeScript. Your queries, mutations and actions live next to your frontend code in a `convex/` folder, and `npx convex deploy` pushes them to the backend. The database is reactive: a page that reads a query over a websocket updates the moment the data changes, with no polling or cache to manage. You also get file storage, scheduled functions and crons, text and vector search, and HTTP actions for webhooks.\n\nThis template runs Convex's official self-hosted backend and dashboard images. The backend stores its data in PostgreSQL and its files, search indexes and code in an S3 store (SeaweedFS), so the backend itself keeps nothing on disk. The client API and HTTP actions each get their own https address, as on Convex Cloud, and the dashboard sits behind the Ployz login with your admin key filled in.",
  replaces: [
    { name: "Convex Professional", url: "https://www.convex.dev/pricing", price: "$25 per developer a month, plus usage" },
    { name: "Firebase Blaze", url: "https://firebase.google.com/pricing", price: "Pay as you go" },
  ],
  minServer: { cpus: 2, memoryGb: 4, diskGb: 40 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Add memory for busy apps.",
  },
  firstSteps: [
    "Once the deploy finishes, open the **dashboard** service in the Ployz dashboard and open its address. The **convex** service's address is your deployment URL, which your app and the Convex CLI talk to, and the **site** service's address serves your HTTP actions.",
    "The dashboard is behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. Convex's sign-in form opens with your deployment URL and admin key already filled in. Choose the eye icon to show the admin key and copy it, then choose **Log In**.",
    "In your Convex project, put the two values in `.env.local`: `CONVEX_SELF_HOSTED_URL` set to the convex service's address and `CONVEX_SELF_HOSTED_ADMIN_KEY` set to the admin key. Then run `npx convex deploy` to push your functions and schema.",
    "Point your app's `ConvexReactClient` at the convex service's address and call a query or a mutation. Your tables appear under **Data** in the Convex dashboard, function calls under **Logs**, and HTTP actions answer on the site service's address.",
  ],
  faqs: [
    {
      q: "Is self-hosted Convex free?",
      a: "Yes. The Convex backend and dashboard are free to self-host, with no limits on developers, functions, documents or storage. You pay only for the server. Convex's code is under the Functional Source License (FSL-1.1-Apache-2.0): you can use it for any purpose except offering a competing commercial service, and each release turns Apache 2.0 two years later.",
    },
    {
      q: "Are all Convex features available when self-hosted?",
      a: "Convex says self-hosting supports all the features of its free cloud plan: the reactive database, queries, mutations and actions (including Node.js actions), file storage, scheduled functions and crons, text and vector search, HTTP actions and the dashboard. Cloud-only features such as preview deployments, several deployments per project, daily backups, log streaming and the team and access controls of the paid plans aren't part of it, and it runs one deployment on one server rather than Convex's scaled-out service.",
    },
    {
      q: "Where do I find my admin key?",
      a: "Open the dashboard service's address and choose **Continue with Ployz**. Convex's sign-in form shows your deployment URL and admin key already filled in; the eye icon shows the key so you can copy it. Convex shows the form each time you open the dashboard; while you're signed in, choose the gear icon at the top right, then **Log Out**, to see it again. The key is made from the backend's instance secret, which is generated at install and sealed, so every key the dashboard shows stays valid until you change that secret.",
    },
    {
      q: "How do I deploy my Convex functions?",
      a: "In your project, set `CONVEX_SELF_HOSTED_URL` to the convex service's address and `CONVEX_SELF_HOSTED_ADMIN_KEY` to the admin key, in `.env.local` or your CI's secrets, then run `npx convex deploy`. `npx convex dev` works the same way and keeps pushing as you edit. In a hosted frontend such as Vercel or Netlify, set these two instead of `CONVEX_DEPLOY_KEY`, and set your app's `CONVEX_URL` (or `VITE_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_URL`) to the convex service's address.",
    },
    {
      q: "Who can reach my Convex backend?",
      a: "The convex service's address is public, like a Convex Cloud deployment, because your app's users call your functions there. They can call only the public queries, mutations and actions you deploy, so check the user in each function with `ctx.auth`. Deploying code, reading every table and changing settings need the admin key. HTTP actions on the site service's address are public too and check their callers themselves. The dashboard is behind the Ployz login, so only members of your Ployz organization reach it. Any service on your servers can reach the dashboard's private address without that login, so only run services you trust on them.",
    },
    {
      q: "What are the three addresses for?",
      a: "The convex service's address is the deployment URL (`CONVEX_CLOUD_ORIGIN`): clients connect to it over a websocket, and the CLI deploys to it. The site service's address (`CONVEX_SITE_ORIGIN`) serves your HTTP actions, so a route `/hello` in `convex/http.ts` answers at `https://<site address>/hello`; inside your functions it's `process.env.CONVEX_SITE_URL`. The dashboard service's address is the Convex dashboard. If you add a custom domain to the convex or site service, deploy again so the backend picks up the new address.",
    },
    {
      q: "Where is my data stored?",
      a: "Documents and indexes live in PostgreSQL on the postgres service's volume. Uploaded files, search indexes, exports and your deployed code live in the S3 store (the s3 service, on its own volume), which isn't on the internet: Convex serves files through the convex service's address. The backend keeps nothing on disk, so it can move between servers. Ployz snapshots both volumes on the server before each deploy and hourly when they change. To keep copies off the server, add your own S3 bucket in **Organization** → **Backups**, or take a snapshot export with `npx convex export --path backup.zip`.",
    },
    {
      q: "How do I update Convex?",
      a: "New template versions move the backend and dashboard to a newer Convex release together, since Convex asks for both on the same version. The backend migrates its database in place when it starts. Convex recommends a snapshot export before you update: run `npx convex export --path backup.zip` with your self-hosted URL and admin key.",
    },
    {
      q: "Can I move from Convex Cloud to self-hosted?",
      a: "Yes. Export a snapshot from your cloud deployment with `npx convex export --path backup.zip`, deploy your functions to this backend with `npx convex deploy`, then import the data with `npx convex import --replace-all backup.zip` using the self-hosted URL and admin key. Copy your environment variables across under **Settings** → **Environment Variables**. The same steps move a self-hosted deployment back to the cloud.",
    },
  ],
  license: "FSL-1.1-Apache-2.0",
  licenseNote: "Convex is source-available under the Functional Source License: you can run and change it for any purpose except a competing commercial service, and each release becomes Apache 2.0 two years after it ships.",
  verified: "2026-12-17",
  pairsWith: ["postgres", "seaweedfs"],
};
