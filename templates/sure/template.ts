import { group, hex, postgres, redis, ref, rustfs, secret, service, template } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["sure", "maybe finance", "personal finance", "budgeting", "net worth", "money manager", "postgres", "redis"],
  website: "https://sure.am",
  repository: "https://github.com/we-promise/sure",
  docs: "https://github.com/we-promise/sure/blob/main/docs/hosting/docker.md",
  author: "getployz",
  primaryKeyword: "sure finance self hosted",
  secondaryKeywords: [
    "self host sure finance",
    "sure finance docker",
    "maybe finance self hosted",
    "maybe finance alternative",
    "self hosted personal finance",
    "open source net worth tracker",
  ],
  title: "Self-host Sure, the open-source personal finance app",
  summary: "Run Sure, the community fork of Maybe Finance, on a server you rent: accounts, net worth, budgets and investments, with your money data on your own server.",
  about:
    "Sure is an open-source personal finance app, the community fork of Maybe Finance. You add your bank accounts, credit cards, investments, loans and property, and Sure shows your net worth over time, where your money goes by category and merchant, budgets for each month, cash flow, and how your holdings perform, with prices and exchange rates fetched for you. Transactions come in by CSV import, by hand, or from bank connections such as SimpleFIN, Enable Banking or TrueLayer. Rules sort new transactions into categories, and an optional AI assistant answers questions about your finances with your own OpenAI-compatible or Anthropic key.\n\nIt suits a household that wants a Monarch or Copilot style overview without handing its bank history to a subscription service. This template runs Sure's web app and its Sidekiq worker, about 1 GB of memory together, on PostgreSQL, Redis for jobs and cache, and an S3 store for imports, statements and attachments, so neither Sure service keeps a volume. Prices and exchange rates come from Yahoo Finance, which needs no key. The first person to sign up becomes the admin.",
  replaces: [
    {
      name: "Monarch Money",
      url: "https://www.monarchmoney.com/pricing",
      price: "$14.99 a month or $99.99 a year",
    },
    {
      name: "YNAB",
      url: "https://www.ynab.com/pricing",
      price: "$14.99 a month or $109 a year",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Sure address, shown on the sure service in the dashboard, once the deploy finishes. The first deploy sets up the database before Sure starts, which takes a minute or two.",
    "A new Sure opens on **Welcome to Self Hosted Sure!**. Enter your email and a password (at least 8 characters, with upper and lower case letters, a number and a symbol such as `!` or `?`) and choose **Create account**. This first account is the admin, so make it right after the deploy. Enter your name and household and choose **Continue**, check your currency and date format and choose **Complete**, then choose **Next** to start without AI.",
    "Open **Settings** from the account menu at the bottom left, then **Self-Hosting**, and under **Invite Codes** set **Onboarding** to **Closed**, so nobody else who finds the address can sign up. Pick **Invite-only** instead when you want to add family members with invite codes.",
    "On the home page, choose **Add account** → **Cash** → **Enter account balance**, name it, enter its current balance, pick **Checking** as the account type and choose **Create Account**. On the account, choose **New** → **New transaction**, enter a description and an amount, and choose **Add transaction**. The balance and net worth now show the spending.",
    "To bring in your history, open **Settings** → **Imports**, choose **New import**, upload your bank's CSV export, match its columns, and publish the import. Sure adds each row to the account you pick.",
  ],
  faqs: [
    {
      q: "Is self-hosted Sure free?",
      a: "Yes. Sure is open source under the AGPL-3.0, with no paid tier and no limit on accounts, transactions or household members. You pay your hosting provider for the server, and any AI or bank connection provider you add bills you directly.",
    },
    {
      q: "What's the difference between Sure and Maybe Finance?",
      a: "Maybe Finance's team stopped working on their open-source app in 2025, and Sure is the community fork that carries it on, with new features such as bank connections, rules, an AI assistant and dated releases. Sure isn't affiliated with Maybe Finance Inc.",
    },
    {
      q: "What is the default Sure login?",
      a: "There isn't one. A new install opens on its sign-up form, and the first account you make there becomes the admin, who sees **Self-Hosting** under **Settings**. Sign-ups stay open after that, so set **Onboarding** to **Closed** or **Invite-only** under **Settings** → **Self-Hosting** right after you make your account.",
    },
    {
      q: "Who can open my Sure?",
      a: "Only people with a Sure account. Anyone with the address sees the sign-in page, and while **Onboarding** is **Open**, anyone can make their own empty household there; they never see yours. Sure keeps its own accounts, and its mobile app and API sign in with Sure's own tokens, so there's no Ployz login in front of it. Turn on two-factor authentication under **Settings** → **Security**.",
    },
    {
      q: "Can Sure connect to my bank?",
      a: "Yes, through a provider you sign up for. Under **Settings** → **Bank sync**, add the credentials of a provider you signed up for, such as SimpleFIN Bridge, Enable Banking, TrueLayer or Wise, then choose **Add account** and link your accounts. Sure stores those credentials encrypted with keys this template generates. Without a provider, import your bank's CSV exports under **Settings** → **Imports**.",
    },
    {
      q: "Does Sure send email?",
      a: "Not with this template: there's no mail server, so invites and **Forgot your password?** send nothing, and the services log only warnings and errors so a failed reset link never lands in the logs. Changing your email works without a confirmation mail. Keep your password in a password manager, or ask your admin to reset it. To send mail, set `SMTP_ADDRESS`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` (as a Sealed variable), `SMTP_TLS_ENABLED` (`true` only for port 465) and `EMAIL_SENDER` on both the sure and sure-worker services, then deploy.",
    },
    {
      q: "Can I use Sure's AI assistant?",
      a: "Yes, with your own key. As the admin, open **Settings** → **Self-Hosting**, pick **OpenAI** or **Anthropic (Claude)** under **AI Provider**, and enter your key, plus a base URL and model for any OpenAI-compatible service such as OpenRouter or an Ollama on your Server. Sure keeps these in its database, so they survive a redeploy. Each person then turns the assistant on in the chat panel, where it answers questions about their finances, and it can categorize transactions. Providers charge you for what it uses.",
    },
    {
      q: "Where does Sure keep my data?",
      a: "Accounts, transactions, budgets, users, CSV imports and settings, including what you change under **Settings** → **Self-Hosting**, are in the postgres service. Statements, PDF imports, exports, attachments and profile photos are in the `sure` bucket of the s3 service. Redis holds the job queue and cache. The template generates `SECRET_KEY_BASE` and three `ACTIVE_RECORD_ENCRYPTION_*` keys, which sign sessions and encrypt bank credentials and API keys in the database; keep them, or saved credentials stop working.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the sure service in the dashboard and point its DNS at your server. `APP_DOMAIN` follows the first domain on the service, so links Sure makes move with it on the next deploy. Files are served from the s3 service's own address, which you can leave as it is.",
    },
    {
      q: "How do I back up Sure?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `sure-postgres-data` and `sure-s3-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together. Sure can also export all your data under **Settings** → **Exports**.",
    },
  ],
  pairsWith: ["ghostfolio", "firefly-iii", "actual", "paperless-ngx", "wallos"],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 971,
    services: {
      sure: 451,
      worker: 415,
      postgres: 41,
      redis: 5,
      s3: 59,
    },
    diskMb: 19,
  },
};

const version = 1;

const db = postgres("postgres", { database: "sure" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: "sure", public: true });

/** Sure publishes only dated release tags (2026.12.9), older full versions, nightlies, stable and latest. */
const image = "ghcr.io/we-promise/sure:2026.12.9";

/**
 * Without SMTP every mail job fails, and both the web app (ActiveJob's enqueue line) and Sidekiq (its failed-job line)
 * log the job's arguments at info, password-reset tokens included. So the web app logs warnings and up, and the worker
 * starts Sidekiq with its own logger at error, which the CLI has no flag or variable for.
 */
const sidekiq = 'require "sidekiq/cli"; Sidekiq.default_configuration.logger.level = Logger::ERROR; cli = Sidekiq::CLI.instance; cli.parse; cli.run';

/** Sidekiq keeps a `<hostname>:<pid>:…` entry in Redis' `processes` set, and a key under that name that expires a minute after its last heartbeat. */
const sidekiqAlive =
  'require "bundler/setup"; require "redis-client"; require "socket"; r = RedisClient.new(url: ENV.fetch("REDIS_URL")); exit(r.call("SMEMBERS", "processes").any? { |p| p.start_with?("#{Socket.gethostname}:") && r.call("EXISTS", p) == 1 } ? 0 : 1)';

const shared: Record<string, EnvInput> = {
  SELF_HOSTED: "true",
  RAILS_FORCE_SSL: "false",
  RAILS_ASSUME_SSL: "true",
  APP_DOMAIN: ref("sure", "PLOYZ_PUBLIC_DOMAIN"),
  DB_HOST: db.env.PGHOST,
  DB_PORT: db.env.PGPORT,
  POSTGRES_USER: db.env.PGUSER,
  POSTGRES_PASSWORD: db.env.PGPASSWORD,
  POSTGRES_DB: db.env.PGDATABASE,
  REDIS_URL: cache.env.REDIS_URL,
  ACTIVE_STORAGE_SERVICE: "generic_s3",
  GENERIC_S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
  GENERIC_S3_REGION: s3.env.S3_REGION,
  GENERIC_S3_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  GENERIC_S3_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  GENERIC_S3_BUCKET: "sure",
  GENERIC_S3_FORCE_PATH_STYLE: "true",
  EXCHANGE_RATE_PROVIDER: "yahoo_finance",
  SECURITIES_PROVIDER: "yahoo_finance",
  REQUIRE_EMAIL_CONFIRMATION: "false",
};

const app = service("sure", {
  image,
  template: { id: "sure", version },
  preDeployCommand: ["./bin/rails", "db:prepare"],
  preDeployTimeout: 600,
  healthcheck: { path: "/up", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    RAILS_LOG_LEVEL: "warn",
    SECRET_KEY_BASE: { value: hex(64), exported: true },
    ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY: { value: secret(32), exported: true },
    ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY: { value: secret(32), exported: true },
    ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT: { value: secret(32), exported: true },
    ...shared,
  },
});

const worker = service("worker", {
  image,
  startCommand: ["bundle", "exec", "ruby", "-e", sidekiq],
  healthcheck: { command: ["ruby", "-e", sidekiqAlive], timeoutSeconds: 300 },
  after: ["sure"],
  env: {
    RAILS_LOG_LEVEL: "error",
    SECRET_KEY_BASE: ref("sure", "SECRET_KEY_BASE"),
    ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY: ref("sure", "ACTIVE_RECORD_ENCRYPTION_PRIMARY_KEY"),
    ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY: ref("sure", "ACTIVE_RECORD_ENCRYPTION_DETERMINISTIC_KEY"),
    ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT: ref("sure", "ACTIVE_RECORD_ENCRYPTION_KEY_DERIVATION_SALT"),
    ...shared,
  },
});

export default template({
  id: "sure",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2026.12",
  name: "Sure",
  description: "An open-source personal finance app for accounts, net worth, budgets and investments, the community fork of Maybe Finance, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "sure",
  services: [app, worker, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Sure", ["sure", "worker", "postgres", "redis", "s3"])],
});
