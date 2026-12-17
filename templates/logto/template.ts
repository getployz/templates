import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, postgres, redis, ref, secret, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "logto" });
const cache = redis("redis");

const core = service("logto", {
  image: "svhd/logto:1.47",
  template: { id: "logto", version },
  preDeployCommand: "npm run cli db seed -- --swe && npm run alteration deploy latest",
  preDeployTimeout: 600,
  healthcheck: { path: "/api/status", timeoutSeconds: 120 },
  public: { port: 3001 },
  env: {
    CI: "true",
    DB_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    TRUST_PROXY_HEADER: "1",
    ENDPOINT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ADMIN_ENDPOINT: `https://${ref("admin", "PLOYZ_PUBLIC_DOMAIN")}`,
    SECRET_VAULT_KEK: secret(43, "A-Za-z0-9+/"),
  },
});

const admin = service("admin", {
  image: "caddy:2",
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:2019/config/"], timeoutSeconds: 60 },
  public: { port: 3002 },
  env: {
    LOGTO_ADMIN: `${ref("logto", "PLOYZ_PRIVATE_DOMAIN")}:3002`,
  },
});

export default template({
  id: "logto",
  version,
  appVersion: "1.47",
  name: "Logto",
  description: "Open-source authentication and identity for apps and AI agents, with OIDC, social sign-in, MFA and organizations, on PostgreSQL.",
  category: "security",
  icon: "logto",
  services: [core, admin, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  configs: [
    config(
      "admin-proxy",
      [{ name: "Caddyfile", content: "{\n\tservers {\n\t\ttrusted_proxies static private_ranges\n\t}\n}\n\n:3002 {\n\treverse_proxy {$LOGTO_ADMIN}\n}\n" }],
      [{ service: "admin", path: "/etc/caddy" }],
    ),
  ],
  groups: [group("Logto", ["logto", "admin", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["logto", "auth", "oidc", "sso", "identity", "authentication", "mfa", "postgres"],
  website: "https://logto.io",
  repository: "https://github.com/logto-io/logto",
  docs: "https://docs.logto.io",
  author: "getployz",
  primaryKeyword: "logto self hosted",
  secondaryKeywords: ["logto docker", "self host logto", "deploy logto", "logto docker compose", "open source auth0 alternative"],
  title: "Self-host Logto, open-source auth for your apps",
  summary: "Run Logto on your own server with PostgreSQL and Redis: sign-in, sign-up, social login, MFA and organizations for your apps over OIDC, with its admin console.",
  about:
    "Logto is an open-source identity platform for app developers, a self-hosted alternative to Auth0, Clerk or Firebase Auth. Your web, mobile and backend apps hand sign-in to it over OpenID Connect and OAuth 2.0 with Logto's SDKs, and it gives them ready-made sign-in and sign-up pages, passwords, passwordless codes, passkeys and two-factor login, social and enterprise sign-in (Google, GitHub, Apple, SAML and OIDC providers), roles and API permissions, and organizations for B2B apps. You set it all up in the Logto admin console.\n\nThis template runs Logto's official image on PostgreSQL, with Redis as its cache. Logto serves its two apps on two ports, so the template gives each its own https address, as Logto asks: the **logto** service is the sign-in endpoint your apps and users talk to, and the **admin** service is the admin console. The database is set up and upgraded before Logto starts, and the Logto service keeps nothing on disk, so it can move between servers.",
  replaces: [
    { name: "Auth0 Essentials", url: "https://auth0.com/pricing", price: "from $35 a month" },
    { name: "Logto Cloud Pro", url: "https://logto.io/pricing", price: "from $24 a month" },
  ],
  minServer: { memoryGb: 2, diskGb: 20 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the **admin** service in the dashboard. It opens Logto's admin console welcome page. The **logto** service's address is the sign-in endpoint your apps use.",
    "Choose **Create account** and pick a username and password. The first account becomes the admin, and the admin console closes sign-up after it, so do this right after the deploy.",
    "Under **Applications**, pick your app's framework or **Traditional web**, **Single page app** or **Native app**, give it a name, and add its redirect URI. Logto shows the endpoint, app ID and app secret to put in your app.",
    "Sign in to your app: it sends people to Logto's sign-in page on the logto service's address, where they can create an account or sign in. Add sign-in methods under **Sign-in & account** and people under **User management**.",
  ],
  faqs: [
    {
      q: "Who can create the admin account?",
      a: "Whoever opens the admin service's address first. Logto's admin console starts on a welcome page that creates the first admin, then closes sign-up, so later visitors only see a sign-in form. Create yours right after the deploy finishes. Self-hosted Logto has this one console admin; inviting more under **Tenant** → **Settings** → **Members** needs a paid Logto self-hosted license.",
    },
    {
      q: "What are the two addresses for?",
      a: "The **logto** service's address is your Logto endpoint (`ENDPOINT`): your apps send people there to sign in, and the OIDC issuer is `https://<logto address>/oidc`. The **admin** service's address is the admin console (`ADMIN_ENDPOINT`), where you set up apps, sign-in methods and users. Logto serves the two on different ports and needs a separate https address for each, so the admin service is a small Caddy proxy in front of the console's port.",
    },
    {
      q: "How do I connect my app?",
      a: "Under **Applications**, pick your framework's guide or an app type, add your redirect URI and save. Use the Logto SDK for your framework with the endpoint `https://<logto address>`, the app ID and, for a server-side app, the app secret. Any OIDC library works too: point it at `https://<logto address>/oidc`, and it reads the rest from `/oidc/.well-known/openid-configuration`.",
    },
    {
      q: "Can anyone sign up to my apps?",
      a: "Yes, by default: Logto's sign-in page offers **Create account** with a username and password. That's what most apps want, and it's separate from the admin console, whose sign-up closes after the first admin. To make sign-in invite-only, open **Sign-in & account** → **Sign-up and sign-in** and, under **Advanced options**, turn off **Enable user registration**; then add people under **User management**.",
    },
    {
      q: "How do I send email codes and password resets?",
      a: "Add an email connector under **Connectors** → **Email and SMS connectors**, such as SMTP, SendGrid or Mailgun, then turn on email sign-up, verification codes or forgot password under **Sign-in & account**. Until you add one, Logto offers only username and password, shows no forgot-password link, and writes no codes to its logs.",
    },
    {
      q: "Can I use my own domains?",
      a: "Yes. Add a domain to the logto service, the admin service, or both, and deploy: the template sets `ENDPOINT` and `ADMIN_ENDPOINT` from the services' public addresses. The issuer URL follows the logto service's address, so update the endpoint in your apps and the redirect URIs at the same time.",
    },
    {
      q: "Where is my data stored, and how do updates work?",
      a: "Users, apps, settings and Logto's signing keys live in PostgreSQL on the postgres service's volume; Redis holds only a cache. Each deploy first runs Logto's database seed, which skips an existing database, and its database alterations, so a newer Logto upgrades the schema before it starts. Ployz snapshots the database volume before each deploy and hourly when it changes; add your own S3 bucket under **Organization** → **Backups** to keep copies off the server.",
    },
    {
      q: "Is self-hosted Logto free?",
      a: "Yes. Logto is open source under the Mozilla Public License 2.0, with no limit on users or OIDC apps in the self-hosted version, so you pay only for the server. An optional paid self-hosted license adds more console admins, unlimited SAML apps and removes the Logto branding, and Logto Cloud offers hosted plans.",
    },
    {
      q: "Logto, ZITADEL or Keycloak: which should I pick?",
      a: "All three are open-source identity providers with OpenID Connect. Logto is built for app developers, with polished sign-in screens, SDKs for many frameworks and organizations for B2B apps. [ZITADEL](/templates/zitadel) is a single Go server with deep multi-tenancy, SAML and an audit trail of every change. [Keycloak](/templates/keycloak) is the long-established Java server with the widest SAML, LDAP and Active Directory support.",
    },
  ],
  verified: "2026-12-17",
  license: "MPL-2.0",
  pairsWith: ["postgres", "zitadel", "keycloak"],
};
