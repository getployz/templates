import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, input, inputRef, ref, rustfs, secret, service, template, volume } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["supabase", "firebase-alternative", "backend", "postgres", "auth", "realtime", "storage", "edge-functions", "baas"],
  website: "https://supabase.com",
  repository: "https://github.com/supabase/supabase",
  docs: "https://supabase.com/docs/guides/self-hosting/docker",
  author: "getployz",
  primaryKeyword: "supabase self hosted",
  secondaryKeywords: ["self host supabase", "supabase docker", "supabase docker compose", "supabase hosting", "open source firebase alternative"],
  title: "Self-host Supabase, the open-source Firebase alternative",
  summary: "Run self-hosted Supabase on your own server: Postgres, Auth, an instant REST API, Realtime, Storage and Edge Functions, with Studio behind your Ployz login.",
  about: "Supabase is an open-source backend for web and mobile apps, often called the open-source Firebase alternative. You get a full Postgres database, user sign-up and sign-in, an instant REST API over your tables (GraphQL too, once you turn on the `pg_graphql` extension), realtime subscriptions, file storage with image resizing, and Deno edge functions, all reached from the same `supabase-js` client you'd use with Supabase Cloud.\n\nThis template follows Supabase's official self-hosting Docker Compose setup and runs each part as its own service: the `supabase/postgres` database, Kong as the API gateway, Auth (GoTrue), PostgREST, Realtime, Storage on an S3 store (RustFS), imgproxy, postgres-meta, Edge Functions, the Supavisor connection pooler and the Studio dashboard. The API keys are generated for you at install. Studio sits behind the Ployz login, while the API is public and protected by those keys, as on Supabase Cloud.",
  replaces: [
    { name: "Supabase Pro", url: "https://supabase.com/pricing", price: "From $25 a month per organization, plus usage" },
    { name: "Firebase Blaze", url: "https://firebase.google.com/pricing", price: "Pay as you go" },
  ],
  minServer: { cpus: 2, memoryGb: 4, diskGb: 40 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Add memory for busy projects.",
  },
  firstSteps: [
    "Once the deploy finishes, open **supabase-studio** in the dashboard and open its address: that's Supabase Studio. Your API address is the one on the **supabase** service; that's the URL your apps talk to.",
    "Studio is behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. Studio opens on the Default Project with no sign-up of its own.",
    "In Studio, choose **Connect** → **Server**. It lists your `SUPABASE_URL`, the anon key as `SUPABASE_PUBLISHABLE_KEY`, which is safe in a browser app, and the service_role key as `SUPABASE_SECRET_KEY`, which bypasses Row Level Security, so keep it on your server.",
    "Open **Table Editor**, choose **New table**, add a column or two and save; Row Level Security is on by default. Add rows, then a policy that lets `anon` read, such as `create policy anon_read on todos for select to anon using (true);` in the **SQL Editor**.",
    "Point `supabase-js` at your API address with the anon key: `createClient('https://<API address>', '<anon key>')`, then read your table, sign up a user with `auth.signUp`, or create a bucket under **Storage** and upload a file with `storage.from('bucket').upload`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Supabase free?",
      a: "Yes. Supabase is open source under the Apache 2.0 license, and self-hosting has no project, user or row limits. You pay only for the server it runs on. Some Supabase Cloud features aren't in the self-hosted stack, such as multiple projects in one Studio, branching, the built-in log explorer and managed backups.",
    },
    {
      q: "Are all Supabase features available when self-hosted?",
      a: "The core ones are. Self-hosted Supabase runs the same open-source services as Supabase Cloud: Postgres, Auth, the REST and GraphQL APIs, Realtime, Storage, Edge Functions and Studio, and the same `supabase-js` client talks to it. It isn't full parity: Supabase says new features can reach self-hosting later than the cloud, Studio here manages one project, and platform features such as branching and Supabase's support plans are Cloud-only. Supabase's features page marks what each one supports.",
    },
    {
      q: "Supabase or Firebase: which should I pick?",
      a: "Supabase is built on PostgreSQL, so your data is relational and you query it with SQL, joins and row-level security policies. Firebase's main database is Firestore, a document database; it also offers managed PostgreSQL through SQL Connect, and all of Firebase runs only on Google's cloud. Supabase is open source, so you can run it on your own server, as this template does, and move between self-hosting and Supabase Cloud. Firebase still has more built-in app services, such as Cloud Messaging push notifications, Crashlytics and Remote Config.",
    },
    {
      q: "What server do I need to self-host Supabase?",
      a: "2 vCPUs, 4 GB of memory and 40 GB of disk is enough to start. The twelve services use well under 1 GB of memory at rest, but the images take about 11 GB of disk, and Ployz reserves each volume's full size up front: 8 GB for the database, 8 GB for uploaded files and 1 GB for Studio's snippets. You can grow a volume later from the dashboard.",
    },
    {
      q: "How is this different from Supabase's docker compose setup?",
      a: "It runs the same images and settings as the official `docker-compose.yml`, with Kong as the gateway (an upstream option) and Storage on S3 instead of a local folder. The secrets that compose asks you to edit in `.env` (database password, JWT secret, API keys, encryption keys) are generated at install, so there's nothing to fill in. Studio is behind the Ployz login instead of Kong's basic-auth password. Logflare and Vector, upstream's optional logs stack, aren't included because Vector reads the Docker socket of the host; use each service's **Logs** in Ployz instead.",
    },
    {
      q: "Where do I find my anon key, service_role key and API URL?",
      a: "The API URL is the address of the supabase service. In Studio, choose **Connect** → **Server**: `SUPABASE_PUBLISHABLE_KEY` there is the anon key and `SUPABASE_SECRET_KEY` the service_role key (the eye icon shows it). Both are JWTs signed with the JWT secret generated at install, and they stay the same across deploys. The newer `sb_publishable_` and `sb_secret_` keys aren't set up: they need an ES256 signing key that Ployz can't generate yet. Every Supabase client accepts the JWT keys.",
    },
    {
      q: "Who can reach my Supabase?",
      a: "The API on the supabase service's address is public, like Supabase Cloud. The database, Auth and Realtime APIs need the anon or service_role key. A few paths are open by design, as upstream: Auth's email-link, OAuth callback and JWKS endpoints, files in buckets you mark public, and Edge Functions, which don't check keys, so a function must check the caller itself. What the anon key can read is up to your Row Level Security policies, so turn RLS on for every table you expose. Studio has no accounts of its own, so it's behind the Ployz login: only members of your Ployz organization get in.",
    },
    {
      q: "Do sign-ups need email confirmation?",
      a: "Not at first. No mail server is set up at install, so Auth confirms new users right away (`GOTRUE_MAILER_AUTOCONFIRM`), and password-reset and magic-link emails aren't sent. To send them, add your SMTP server to the auth service's variables (`GOTRUE_SMTP_HOST`, `GOTRUE_SMTP_PORT`, `GOTRUE_SMTP_USER`, `GOTRUE_SMTP_PASS`, `GOTRUE_SMTP_ADMIN_EMAIL`), set `GOTRUE_MAILER_AUTOCONFIRM` to `false` and deploy. Set the **Site URL** to your app's address so links send people back there.",
    },
    {
      q: "Where is my data stored?",
      a: "Tables, users and file metadata live in Postgres on the supabase-db service's volume. Uploaded files live in the S3 store (supabase-s3, on its own volume), not on Storage itself, so the API services have no volumes and can move between servers. Ployz snapshots volumes on the server before each deploy and hourly when they change. To keep copies off the server, add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up both volumes to it: see [Back up volumes](/docs/services/backups).",
    },
    {
      q: "How do I connect to the database directly?",
      a: "Other services in the same Ployz project can use `DATABASE_URL` on supabase-db (direct) or `POOLER_URL` on supabase-supavisor (pooled, transaction mode, port 6543) as variable references. The database isn't exposed to the internet. For one-off SQL, use Studio's **SQL Editor**.",
    },
    {
      q: "How do I add my own Edge Functions?",
      a: "Functions live in the `supabase-edge-functions` config. In the dashboard, open it, choose **Add file**, name it `my-function/index.ts`, paste your function, save and deploy. It's then served at `/functions/v1/my-function` on your API address, and Studio lists it under **Edge Functions**. Anyone can call a function without a key, so check the `Authorization` header in your function before doing anything private. The `hello` function is an example; supabase-functions also uses it as its health check, so keep it.",
    },
    {
      q: "How do I update Supabase?",
      a: "Each service follows the image versions of Supabase's official self-hosting setup. New template versions bring newer images; back up your database before a major Postgres change, as Supabase's own update guide says.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 1925,
    services: {
      supabase: 778,
      studio: 237,
      db: 96,
      auth: 17,
      rest: 24,
      realtime: 242,
      storage: 92,
      imgproxy: 23,
      meta: 104,
      functions: 66,
      supavisor: 230,
      s3: 16,
    },
    diskMb: 16,
  },
  pairsWith: ["n8n", "metabase", "postgres"],
};

const file = (path: string) => readFileSync(new URL(`./files/${path}`, import.meta.url), "utf8");
const host = (key: string) => ref(key, "PLOYZ_PRIVATE_DOMAIN");
const password = ref("db", "POSTGRES_PASSWORD");
const jwtSecret = ref("auth", "JWT_SECRET");
const publicUrl = `https://${ref("supabase", "PLOYZ_PUBLIC_DOMAIN")}`;
const dbUrl = (user: string, scheme = "postgres") => `${scheme}://${user}:${password}@${host("db")}:5432/postgres`;
const withKeys = (command: string) => ["sh", "-c", `. /etc/supabase/jwt.sh && exec ${command}`];

const s3 = rustfs("s3", { sizeGb: 8, buckets: "stub" });

const db = service("db", {
  image: "supabase/postgres:17.6.1.136",
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    'printf %s "$PGSODIUM_ROOT_KEY" > /etc/postgresql-custom/pgsodium_root.key && chown postgres:postgres /etc/postgresql-custom/pgsodium_root.key && chmod 600 /etc/postgresql-custom/pgsodium_root.key && exec docker-entrypoint.sh postgres -c config_file=/etc/postgresql/postgresql.conf -c log_min_messages=fatal',
  ],
  healthcheck: { command: ["pg_isready", "-U", "postgres", "-h", "localhost"] },
  env: {
    POSTGRES_HOST: "/var/run/postgresql",
    PGPORT: "5432",
    POSTGRES_PORT: "5432",
    POSTGRES_DB: "postgres",
    PGDATABASE: "postgres",
    POSTGRES_PASSWORD: { value: secret(32, "a-zA-Z0-9"), exported: true },
    PGPASSWORD: "${{ POSTGRES_PASSWORD }}",
    PGSODIUM_ROOT_KEY: hex(32),
    JWT_EXP: "3600",
    DATABASE_URL: { value: "postgresql://postgres:${{ POSTGRES_PASSWORD }}@${{ PLOYZ_PRIVATE_DOMAIN }}:5432/postgres", exported: true },
  },
});

const auth = service("auth", {
  image: "supabase/gotrue:v2.199.0",
  healthcheck: { path: "/health", port: 9999, timeoutSeconds: 120 },
  env: {
    GOTRUE_API_HOST: "0.0.0.0",
    GOTRUE_API_PORT: "9999",
    API_EXTERNAL_URL: `${publicUrl}/auth/v1`,
    GOTRUE_DB_DRIVER: "postgres",
    GOTRUE_DB_DATABASE_URL: dbUrl("supabase_auth_admin"),
    GOTRUE_DB_MAX_POOL_SIZE: "10",
    GOTRUE_DB_MAX_IDLE_POOL_SIZE: "10",
    GOTRUE_SITE_URL: inputRef("SITE_URL"),
    GOTRUE_DISABLE_SIGNUP: "false",
    GOTRUE_JWT_ADMIN_ROLES: "service_role",
    GOTRUE_JWT_AUD: "authenticated",
    GOTRUE_JWT_DEFAULT_GROUP_NAME: "authenticated",
    GOTRUE_JWT_EXP: "3600",
    JWT_SECRET: { value: secret(40, "a-zA-Z0-9"), exported: true },
    GOTRUE_JWT_SECRET: "${{ JWT_SECRET }}",
    GOTRUE_JWT_ISSUER: `${publicUrl}/auth/v1`,
    GOTRUE_EXTERNAL_EMAIL_ENABLED: "true",
    GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED: "false",
    GOTRUE_MAILER_AUTOCONFIRM: "true",
    GOTRUE_MAILER_URLPATHS_INVITE: "/auth/v1/verify",
    GOTRUE_MAILER_URLPATHS_CONFIRMATION: "/auth/v1/verify",
    GOTRUE_MAILER_URLPATHS_RECOVERY: "/auth/v1/verify",
    GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE: "/auth/v1/verify",
    GOTRUE_EXTERNAL_PHONE_ENABLED: "false",
    GOTRUE_SMS_AUTOCONFIRM: "false",
  },
});

const rest = service("rest", {
  image: "postgrest/postgrest:v14.18",
  healthcheck: { command: ["/bin/postgrest", "--ready"], timeoutSeconds: 120 },
  env: {
    PGRST_DB_URI: dbUrl("authenticator"),
    PGRST_DB_SCHEMAS: "public,graphql_public",
    PGRST_DB_MAX_ROWS: "1000",
    PGRST_DB_EXTRA_SEARCH_PATH: "public",
    PGRST_DB_ANON_ROLE: "anon",
    PGRST_ADMIN_SERVER_PORT: "3001",
    PGRST_ADMIN_SERVER_HOST: "localhost",
    PGRST_JWT_SECRET: jwtSecret,
    PGRST_APP_SETTINGS_JWT_EXP: "3600",
  },
});

const realtime = service("realtime", {
  image: "supabase/realtime:v2.177.1",
  healthcheck: { path: "/healthcheck", port: 4000, timeoutSeconds: 180 },
  env: {
    DB_HOST: host("db"),
    DB_PORT: "5432",
    DB_USER: "supabase_admin",
    DB_PASSWORD: password,
    DB_NAME: "postgres",
    DB_AFTER_CONNECT_QUERY: "SET search_path TO _realtime",
    DB_ENC_KEY: secret(16, "a-zA-Z0-9"),
    API_JWT_SECRET: jwtSecret,
    METRICS_JWT_SECRET: jwtSecret,
    SECRET_KEY_BASE: secret(64, "a-zA-Z0-9"),
    RELEASE_COOKIE: hex(28),
    SELF_HOST_TENANT_NAME: "${{ PLOYZ_SERVICE_NAME }}",
    ERL_AFLAGS: "-proto_dist inet_tcp",
    GEN_RPC_SOCKET_IP: "127.0.0.1",
    CLUSTER_STRATEGIES: "",
    RLIMIT_NOFILE: "10000",
    APP_NAME: "realtime",
    SEED_SELF_HOST: "true",
    RUN_JANITOR: "true",
    DISABLE_HEALTHCHECK_LOGGING: "true",
  },
});

const imgproxy = service("imgproxy", {
  image: "ghcr.io/imgproxy/imgproxy:v4",
  healthcheck: { command: ["imgproxy", "health"] },
  env: {
    PORT: "5001",
    IMGPROXY_BIND: ":5001",
    IMGPROXY_USE_ETAG: "false",
    IMGPROXY_AUTO_WEBP: "true",
    IMGPROXY_JPEG_PROGRESSIVE: "true",
    IMGPROXY_FORMAT_QUALITY: "jpeg=80,avif=62,webp=80",
    IMGPROXY_MAX_SRC_RESOLUTION: "16.8",
    IMGPROXY_MAX_SRC_FILE_SIZE: "52428800",
    IMGPROXY_MAX_ANIMATION_FRAMES: "150",
  },
});

const storage = service("storage", {
  image: "supabase/storage-api:v1.98.7",
  healthcheck: { path: "/status", port: 5000, timeoutSeconds: 180 },
  env: {
    SERVER_PORT: "5000",
    AUTH_JWT_SECRET: jwtSecret,
    DATABASE_URL: dbUrl("supabase_storage_admin"),
    STORAGE_PUBLIC_URL: publicUrl,
    REQUEST_ALLOW_X_FORWARDED_PATH: "true",
    FILE_SIZE_LIMIT: "52428800",
    UPLOAD_SIGNED_URL_EXPIRATION_TIME: "7200",
    STORAGE_BACKEND: "s3",
    GLOBAL_S3_BUCKET: "stub",
    GLOBAL_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    GLOBAL_S3_FORCE_PATH_STYLE: "true",
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    REGION: s3.env.S3_REGION,
    TENANT_ID: "stub",
    ENABLE_IMAGE_TRANSFORMATION: "true",
    IMGPROXY_URL: `http://${host("imgproxy")}:5001`,
  },
});

const pgMeta = service("meta", {
  image: "supabase/postgres-meta:v0.100.1",
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 120 },
  env: {
    PG_META_PORT: "8080",
    PG_META_DB_HOST: host("db"),
    PG_META_DB_PORT: "5432",
    PG_META_DB_NAME: "postgres",
    PG_META_DB_USER: "postgres",
    PG_META_DB_PASSWORD: password,
    CRYPTO_KEY: { value: secret(32, "a-zA-Z0-9"), exported: true },
  },
});

const functions = service("functions", {
  image: "supabase/edge-runtime:v1.79.2",
  replaceEntrypoint: true,
  startCommand: withKeys(
    "edge-runtime start --user-worker-request-idle-timeout 150000 --event-worker /home/deno/functions/main/events --main-service /home/deno/functions/main",
  ),
  healthcheck: { path: "/hello", port: 9000, timeoutSeconds: 180 },
  env: {
    JWT_SECRET: jwtSecret,
    SUPABASE_URL: `http://${host("supabase")}:8000`,
    SUPABASE_PUBLIC_URL: publicUrl,
    SUPABASE_DB_URL: dbUrl("postgres", "postgresql"),
    VERIFY_JWT: "false",
  },
});

const api = service("supabase", {
  image: "kong/kong:3.9",
  template: { id: "supabase", version: 5 },
  replaceEntrypoint: true,
  startCommand: withKeys("sh /home/kong/supabase/kong-entrypoint.sh"),
  healthcheck: { command: ["kong", "health"], timeoutSeconds: 120 },
  public: { port: 8000 },
  env: {
    JWT_SECRET: jwtSecret,
    KONG_DATABASE: "off",
    KONG_DECLARATIVE_CONFIG: "/usr/local/kong/kong.yml",
    KONG_ROUTER_FLAVOR: "expressions",
    KONG_DNS_ORDER: "LAST,A,CNAME",
    KONG_DNS_NOT_FOUND_TTL: "1",
    KONG_DNS_VALID_TTL: "5",
    KONG_PLUGINS: "request-transformer,cors,key-auth,acl,basic-auth,request-termination,ip-restriction,post-function",
    KONG_NGINX_PROXY_PROXY_BUFFER_SIZE: "160k",
    KONG_NGINX_PROXY_PROXY_BUFFERS: "64 160k",
    KONG_PROXY_ACCESS_LOG: "off",
    KONG_PROXY_ERROR_LOG: "/dev/null",
  },
});

const studio = service("studio", {
  image: "supabase/studio:2026.11.30-sha-2135b29",
  replaceEntrypoint: true,
  startCommand: withKeys("docker-entrypoint.sh node apps/studio/server.js"),
  healthcheck: { path: "/api/platform/profile", port: 3000, timeoutSeconds: 180 },
  public: {
    port: 3000,
    login: true,
    appAuthOff: "Studio has no accounts of its own; upstream puts it behind Kong basic auth, which this template drops so Studio is reached only through the Ployz login.",
  },
  env: {
    HOSTNAME: "0.0.0.0",
    STUDIO_PG_META_URL: `http://${host("meta")}:8080`,
    POSTGRES_HOST: host("db"),
    POSTGRES_PORT: "5432",
    POSTGRES_DB: "postgres",
    POSTGRES_PASSWORD: password,
    POSTGRES_USER_READ_WRITE: "postgres",
    PG_META_CRYPTO_KEY: ref("meta", "CRYPTO_KEY"),
    PGRST_DB_SCHEMAS: "public,graphql_public",
    PGRST_DB_MAX_ROWS: "1000",
    PGRST_DB_EXTRA_SEARCH_PATH: "public",
    DEFAULT_ORGANIZATION_NAME: "Default Organization",
    DEFAULT_PROJECT_NAME: "Default Project",
    SUPABASE_URL: `http://${host("supabase")}:8000`,
    SUPABASE_PUBLIC_URL: publicUrl,
    JWT_SECRET: jwtSecret,
    AUTH_JWT_SECRET: jwtSecret,
    ENABLED_FEATURES_LOGS_ALL: "false",
    SNIPPETS_MANAGEMENT_FOLDER: "/app/snippets",
    EDGE_FUNCTIONS_MANAGEMENT_FOLDER: "/app/edge-functions",
  },
});

const supavisor = service("supavisor", {
  image: "supabase/supavisor:2.10.2",
  startCommand: ["sh", "-c", '/app/bin/migrate && /app/bin/supavisor eval "$(cat /etc/pooler/pooler.exs)" && exec /app/bin/server'],
  replaceEntrypoint: false,
  healthcheck: { path: "/api/health", port: 4000, timeoutSeconds: 180 },
  env: {
    POSTGRES_HOST: host("db"),
    POSTGRES_PORT: "5432",
    POSTGRES_DB: "postgres",
    POSTGRES_PASSWORD: password,
    DATABASE_URL: dbUrl("supabase_admin", "ecto").replace(":5432/postgres", ":5432/_supabase"),
    CLUSTER_POSTGRES: "true",
    SECRET_KEY_BASE: secret(64, "a-zA-Z0-9"),
    VAULT_ENC_KEY: secret(32, "a-zA-Z0-9"),
    API_JWT_SECRET: jwtSecret,
    METRICS_JWT_SECRET: jwtSecret,
    REGION: "local",
    ERL_AFLAGS: "-proto_dist inet_tcp",
    POOLER_TENANT_ID: "supabase",
    POOLER_DEFAULT_POOL_SIZE: "20",
    POOLER_MAX_CLIENT_CONN: "100",
    POOLER_POOL_MODE: "transaction",
    DB_POOL_SIZE: "5",
    POOLER_URL: {
      value: `postgresql://postgres.supabase:${password}@\${{ PLOYZ_PRIVATE_DOMAIN }}:6543/postgres`,
      exported: true,
    },
  },
});

const functionFiles = [
  "main/index.ts",
  "main/logging.ts",
  "main/memory-pressure.ts",
  "main/events/index.ts",
  "hello/index.ts",
  "deno.jsonc",
].map((name) => ({ name, content: file(`functions/${name}`) }));

export default template({
  id: "supabase",
  version: 5,
  requires: ["login", "healthcheck_port"],
  appVersion: "2026.11",
  name: "Supabase",
  description: "Self-hosted Supabase, the open-source Firebase alternative: Postgres with Auth, a REST API, Realtime, Storage on S3, Edge Functions and Studio.",
  category: "development",
  icon: "supabase",
  inputs: [
    input.string("SITE_URL", {
      label: "Site URL",
      hint: "Your app's address. Auth sends people back here from sign-in and confirmation links.",
      default: "http://localhost:3000",
    }),
  ],
  services: [api, studio, db, auth, rest, realtime, storage, imgproxy, pgMeta, functions, supavisor, s3.service],
  volumes: [
    volume("db-data", [{ service: "db", path: "/var/lib/postgresql/data" }], { sizeGb: 8 }),
    volume("snippets", [{ service: "studio", path: "/app/snippets" }], { sizeGb: 1 }),
    ...s3.volumes,
  ],
  configs: [
    config(
      "db-init",
      [
        { name: "98-webhooks.sql", content: file("db/webhooks.sql") },
        { name: "99-roles.sql", content: file("db/roles.sql") },
        { name: "99-jwt.sql", content: file("db/jwt.sql") },
      ],
      [{ service: "db", path: "/docker-entrypoint-initdb.d/init-scripts" }],
    ),
    config(
      "db-migrations",
      [
        { name: "97-_supabase.sql", content: file("db/_supabase.sql") },
        { name: "99-realtime.sql", content: file("db/realtime.sql") },
        { name: "99-pooler.sql", content: file("db/pooler.sql") },
      ],
      [{ service: "db", path: "/docker-entrypoint-initdb.d/migrations" }],
    ),
    config(
      "kong",
      [
        { name: "kong.yml", content: file("api/kong.yml") },
        { name: "kong-entrypoint.sh", content: file("api/kong-entrypoint.sh") },
      ],
      [{ service: "supabase", path: "/home/kong/supabase" }],
    ),
    config("jwt", [{ name: "jwt.sh", content: file("jwt.sh") }], [
      { service: "supabase", path: "/etc/supabase" },
      { service: "studio", path: "/etc/supabase" },
      { service: "functions", path: "/etc/supabase" },
    ]),
    config("edge-functions", functionFiles, [
      { service: "functions", path: "/home/deno/functions" },
      { service: "studio", path: "/app/edge-functions" },
    ]),
    config("pooler", [{ name: "pooler.exs", content: file("pooler/pooler.exs") }], [{ service: "supavisor", path: "/etc/pooler" }]),
  ],
  groups: [group("Supabase", ["supabase", "studio", "db", "auth", "rest", "realtime", "storage", "imgproxy", "meta", "functions", "supavisor", "s3"])],
});
