import { group, input, inputRef, postgres, redis, rustfs, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "3.263.1";

const db = postgres("postgres", { database: "tolgee" });
const cache = redis("redis");
const s3 = rustfs("s3", { buckets: "tolgee" });

const app = service("tolgee", {
  image: `tolgee/tolgee:v${VERSION}`,
  template: { id: "tolgee", version },
  healthcheck: { path: "/actuator/health", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    TOLGEE_FRONT_END_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    TOLGEE_POSTGRES_AUTOSTART_ENABLED: "false",
    SPRING_DATASOURCE_URL: `jdbc:postgresql://${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    SPRING_DATASOURCE_USERNAME: db.env.PGUSER,
    SPRING_DATASOURCE_PASSWORD: db.env.PGPASSWORD,
    TOLGEE_AUTHENTICATION_ENABLED: "true",
    TOLGEE_AUTHENTICATION_INITIAL_USERNAME: inputRef("ADMIN_EMAIL"),
    TOLGEE_AUTHENTICATION_INITIAL_PASSWORD: inputRef("ADMIN_PASSWORD"),
    TOLGEE_AUTHENTICATION_JWT_SECRET: secret(64),
    TOLGEE_CACHE_USE_REDIS: "true",
    TOLGEE_WEBSOCKET_USE_REDIS: "true",
    SPRING_DATA_REDIS_HOST: cache.env.REDISHOST,
    SPRING_DATA_REDIS_PORT: cache.env.REDISPORT,
    SPRING_DATA_REDIS_PASSWORD: cache.env.REDISPASSWORD,
    TOLGEE_FILE_STORAGE_S3_ENABLED: "true",
    TOLGEE_FILE_STORAGE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    TOLGEE_FILE_STORAGE_S3_SIGNING_REGION: s3.env.S3_REGION,
    TOLGEE_FILE_STORAGE_S3_ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
    TOLGEE_FILE_STORAGE_S3_SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    TOLGEE_FILE_STORAGE_S3_BUCKET_NAME: "tolgee",
    TOLGEE_TELEMETRY_ENABLED: "false",
  },
});

export default template({
  id: "tolgee",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Tolgee",
  description: "A localization platform for web and mobile apps: translate in context inside your running app, with machine translation, screenshots and a CLI and SDKs, on PostgreSQL, Redis and S3 storage.",
  category: "development",
  icon: "tolgee",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Tolgee with this email.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 50 characters. You sign in to Tolgee with it; change it later in Tolgee.",
      minLength: 8,
      maxLength: 50,
    }),
  ],
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("Tolgee", ["tolgee", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["tolgee", "localization", "translation", "i18n", "l10n", "in-context translation"],
  website: "https://tolgee.io",
  repository: "https://github.com/tolgee/tolgee-platform",
  docs: "https://docs.tolgee.io",
  author: "getployz",
  primaryKeyword: "tolgee self hosted",
  secondaryKeywords: [
    "tolgee docker",
    "self host tolgee",
    "self hosted localization platform",
    "open source translation management",
    "in-context translation",
    "lokalise alternative",
  ],
  title: "Self-host Tolgee, a localization platform for web and mobile apps",
  summary: "Run Tolgee with PostgreSQL, Redis and S3 storage on a server you rent: manage your app's translation keys and let people translate in context.",
  about:
    "Tolgee keeps the strings of your web or mobile app in one place. Each key holds its text in every language, with screenshots, tags, comments and a history of changes, and translators work in a fast editor with translation memory and machine translation. Import and export JSON, PO, XLIFF, Android, iOS, Flutter and other formats, or sync them with the Tolgee CLI in your build.\n\nTolgee's SDKs for React, Angular, Vue, Svelte, Next.js, plain JavaScript, Android, iOS and Flutter add in-context translation: in your running app, hold Alt and click a text to translate it right there. This template runs Tolgee on PostgreSQL, keeps its cache and live updates in Redis and its screenshots and images in an S3 bucket on RustFS, so the Tolgee service keeps nothing on disk.",
  replaces: [
    {
      name: "Tolgee Cloud Optimise",
      url: "https://tolgee.io/pricing",
      price: "€139 a month, billed yearly",
    },
    {
      name: "Lokalise",
      url: "https://lokalise.com/pricing",
      price: "From $149 a month, billed yearly",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Tolgee, PostgreSQL, Redis and RustFS use about 800 MB of memory at rest, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your Tolgee address, shown on the tolgee service in the dashboard, once the deploy finishes.",
    "Sign in with the admin email and password you chose at install. Tolgee opens on your projects, with a demo project to look around in.",
    "Choose **+ Project**, give it a name and the languages you translate into, and choose **Save**. Then choose **+ Key**, enter a key such as `welcome.title` and its text, and choose **Save**. Click the key's cell in another language, type the translation and choose **Save**.",
    "To connect your app, open the project's **Integrate** page, pick your framework, and under **Select API key** choose **Create new**. Paste the key and your Tolgee address into the SDK setup it shows, then hold Alt and click a text in your running app to translate it in place.",
  ],
  faqs: [
    {
      q: "Is self-hosted Tolgee free?",
      a: "Yes. Tolgee's platform is open source under Apache 2.0, and the official image is free on your own server, also for commercial use, for up to 10 user accounts, with no limit on projects, keys or languages. Every enabled account counts, translators included; more than 10 needs a paid license key. Some features, such as tasks, granular permissions, glossaries, branching, webhooks and SSO, are enterprise features: their code ships in the same image under Tolgee's own license and they stay off until you add a paid license key.",
    },
    {
      q: "How do I add translators and developers?",
      a: "Tolgee keeps its own accounts, so there's no Ployz login in front of it, and sign-up is closed. Open a project's **Members** → **Invite user**, choose **Link**, give the invitation a name and a role, and choose **Create link**. Send the link: the person signs up with it and joins the project. Each account counts toward the free image's 10 user accounts. Choose **Email** instead to have Tolgee email the invitation, once email is set up.",
    },
    {
      q: "How do I set up email?",
      a: "Tolgee emails invitations, password resets and notifications. Add `TOLGEE_SMTP_HOST`, `TOLGEE_SMTP_PORT`, `TOLGEE_SMTP_USERNAME`, `TOLGEE_SMTP_PASSWORD` (as a Sealed variable), `TOLGEE_SMTP_AUTH` = `true` and `TOLGEE_SMTP_FROM`, such as `Tolgee <tolgee@example.com>`, to the tolgee service and deploy; add `TOLGEE_SMTP_SSL_ENABLED` = `true` for port 465 or `TOLGEE_SMTP_TLS_ENABLED` = `true` for 587. Until then, **Forgot your password?** shows an error and sends nothing, and nothing is written to the logs but that error.",
    },
    {
      q: "How does in-context translation work?",
      a: "Install Tolgee's SDK for your framework and give it your Tolgee address and a project API key; the project's **Integrate** page writes both into the setup it shows. While your app runs in development mode, hold Alt (Option on a Mac) and click any text to open it in Tolgee, edit every language there and attach screenshots for translators. In production builds the SDK only loads translations, and you can serve them from exported files instead of the API.",
    },
    {
      q: "Can I use machine translation?",
      a: "Yes, with your own provider key. Add `TOLGEE_MACHINE_TRANSLATION_GOOGLE_API_KEY`, `TOLGEE_MACHINE_TRANSLATION_DEEPL_AUTH_KEY`, or the AWS or Azure settings from Tolgee's [configuration reference](https://docs.tolgee.io/platform/self_hosting/configuration) to the tolgee service as Sealed variables and deploy. Tolgee then suggests translations in the editor and can translate whole languages, and you choose the providers per project under **Languages** → **Machine translation**.",
    },
    {
      q: "How do I get translations into my app?",
      a: "Use the Tolgee CLI or the **Export** page to download files in your app's format (JSON, PO, XLIFF, Android, iOS, Flutter and others), or let the SDK fetch them from the API with a project API key. Tolgee's REST API is at `https://<your address>/v2/…`, documented in its [API reference](https://docs.tolgee.io/api).",
    },
    {
      q: "Where are my keys and screenshots stored?",
      a: "Keys, translations, users and history are in the PostgreSQL service. Screenshots, uploaded images and avatars go to the `tolgee` bucket on the s3 service (RustFS), which Tolgee reads and serves itself, so the bucket stays private. Redis holds the cache and the live updates the editor shows, so the tolgee service keeps nothing on disk.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the tolgee service in the dashboard and point its DNS at your server. `TOLGEE_FRONT_END_URL` follows the first domain on the service, so invitation links and the **Integrate** page use it after you deploy. Update the address in apps you already connected.",
    },
    {
      q: "How do I back up Tolgee?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `tolgee-postgres-data`, `tolgee-s3-data` and `tolgee-redis-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore PostgreSQL and the bucket together, since keys in the database point at screenshots in the bucket. A project's **Export** page also downloads all its translations.",
    },
  ],
  license: "Apache-2.0",
  pairsWith: ["languagetool", "gitea", "forgejo", "weblate"],
  licenseNote: "Tolgee's core is Apache 2.0; its enterprise features are under Tolgee's own license and stay off without a paid key, and the official image is free, also commercially, for up to 10 user accounts.",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 781,
    services: {
      tolgee: 683,
      postgres: 56,
      redis: 5,
      s3: 37,
    },
    diskMb: 20,
  },
};
