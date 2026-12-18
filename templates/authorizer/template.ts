import type { TemplateMeta } from "../../src/meta.ts";
import { group, hex, input, inputRef, postgres, redis, secret, service, template, uuid } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "authorizer" });
const cache = redis("redis");

/**
 * Authorizer 2 takes its settings only as flags, so a shell turns the variables into flags. ALLOWED_ORIGINS and the SMTP
 * flags are added only when their variable is set, so apps and email can be added from the dashboard.
 */
const start = [
  "exec ./authorizer",
  "--database-type=postgres",
  '--database-url="$DATABASE_URL"',
  '--redis-url="$REDIS_URL"',
  '--url="$AUTHORIZER_URL"',
  '--allowed-origins="$AUTHORIZER_URL${ALLOWED_ORIGINS:+,$ALLOWED_ORIGINS}"',
  '--admin-secret="$ADMIN_SECRET"',
  '--client-id="$CLIENT_ID"',
  '--client-secret="$CLIENT_SECRET"',
  "--jwt-type=HS256",
  '--jwt-secret="$JWT_SECRET"',
  '--encryption-key="$ENCRYPTION_KEY"',
  "--trusted-proxies=10.0.0.0/8,172.16.0.0/12,192.168.0.0/16",
  "--log-level=info",
  ...["host", "port", "username", "password", "sender-email", "sender-name"].map((flag) => {
    const name = `SMTP_${flag.replace("-", "_").toUpperCase()}`;
    return `\${${name}:+"--smtp-${flag}=$${name}"}`;
  }),
].join(" ");

const app = service("authorizer", {
  image: "lakhansamani/authorizer:2.5.3",
  template: { id: "authorizer", version },
  replaceEntrypoint: true,
  startCommand: ["sh", "-c", start],
  healthcheck: { path: "/healthz", timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    GIN_MODE: "release",
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    AUTHORIZER_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ADMIN_SECRET: inputRef("ADMIN_SECRET"),
    CLIENT_ID: uuid(),
    CLIENT_SECRET: secret(48, "a-zA-Z0-9"),
    JWT_SECRET: hex(32),
    ENCRYPTION_KEY: hex(32),
  },
});

export default template({
  id: "authorizer",
  version,
  requires: ["uuid"],
  appVersion: "2.5",
  name: "Authorizer",
  description: "Open-source auth for your apps: sign-up, login, social sign-in, MFA, roles and OAuth 2.0 / OpenID Connect, on PostgreSQL and Redis.",
  category: "security",
  icon: "authorizer",
  inputs: [
    input.secret("ADMIN_SECRET", {
      label: "Admin secret",
      hint: "The password for Authorizer's admin dashboard. The dashboard is on a public address, so pick a long one: 12 to 100 characters, letters, digits and symbols all fine. Change it later on the authorizer service's variables.",
      minLength: 12,
      maxLength: 100,
    }),
  ],
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Authorizer", ["authorizer", "postgres", "redis"])],
});

export const meta: TemplateMeta = {
  tags: ["authorizer", "auth", "authentication", "oauth", "oidc", "sso", "mfa", "postgres", "redis"],
  website: "https://authorizer.dev",
  repository: "https://github.com/authorizerdev/authorizer",
  docs: "https://docs.authorizer.dev",
  author: "getployz",
  primaryKeyword: "authorizer self hosted",
  secondaryKeywords: ["authorizer docker", "self host authorizer", "deploy authorizer", "authorizer.dev", "open source auth0 alternative"],
  title: "Self-host Authorizer, open-source auth for your apps",
  summary: "Run Authorizer on your own server with PostgreSQL and Redis: sign-up, login, social sign-in, magic links, MFA and roles for your apps, with its admin dashboard.",
  about:
    "Authorizer is an open-source authentication and authorization server, a self-hosted alternative to Auth0, Clerk or Firebase Auth. Your apps sign people up and in through its GraphQL API and SDKs for React, JavaScript, Go and more, or through its ready-made login page and OAuth 2.0 / OpenID Connect. It gives them email and password, magic links, social sign-in (Google, GitHub, Apple, Microsoft and others), passkeys, two-factor login, roles, webhooks and fine-grained permissions, with users and settings managed in its admin dashboard.\n\nThis template runs Authorizer's official image on PostgreSQL, with Redis keeping sessions so the Authorizer service keeps nothing on disk and can move between servers. Its public address, signing keys and client credentials are set at install, and the admin dashboard's password is the admin secret you choose.",
  replaces: [
    { name: "Auth0 Essentials", url: "https://auth0.com/pricing", price: "from $35 a month" },
    { name: "Clerk Pro", url: "https://clerk.com/pricing", price: "from $25 a month" },
  ],
  minServer: { memoryGb: 1, diskGb: 10 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the **authorizer** service in the dashboard. It opens Authorizer's admin dashboard.",
    "Sign in with the admin secret you chose when you installed the template; the username is always `admin`. The **Overview** page shows your **Default Client ID**, which your apps use.",
    "Open `https://<your Authorizer address>/app` in another tab. That's the login page your users see: choose **Sign Up**, enter a name, email and password, and choose **Sign Up**. Authorizer offers to set up two-factor login; set it up or choose **Skip for now**, and you're signed in.",
    "Back in the admin dashboard, open **Users**: your new user is there, where you can give it roles, verify its email or turn on two-factor login.",
    "To connect your app, add `ALLOWED_ORIGINS` = `https://<your app's address>` to the authorizer service's variables and deploy, so Authorizer accepts sign-ins from it and redirects back to it. Then use an Authorizer SDK in your app with your Authorizer address and the client ID.",
  ],
  faqs: [
    {
      q: "What is the admin login?",
      a: "The admin dashboard's username is always `admin`, and its password is the admin secret you chose when you installed the template. It's sealed, so the dashboard can't show it again. To change it, set a new value on the authorizer service's `ADMIN_SECRET` variable and deploy.",
    },
    {
      q: "How do I connect my app?",
      a: "First tell Authorizer about your app: add `ALLOWED_ORIGINS` to the authorizer service's variables with your app's address, such as `https://app.example.com` (several go comma-separated, with no spaces), and deploy. Until then Authorizer refuses sign-ins from other sites and redirects only to itself. Then use Authorizer's SDK for your framework, such as `@authorizerdev/authorizer-react` or `authorizer-js`, with `authorizerURL` set to your Authorizer address, `redirectURL` to your app, and `clientID` from the dashboard's **Overview** page. Any OAuth 2.0 or OpenID Connect library works too: point it at `https://<your Authorizer address>`, which serves `/.well-known/openid-configuration`, with that client ID. To give an app its own client ID and secret, open **Identity** → **Clients** in the dashboard.",
    },
    {
      q: "Can anyone sign up?",
      a: "Yes, by default: the login page at `/app` and the API both let anyone create an account with an email and password. To make sign-up invite-only, add `--enable-signup=false` to the start command under the authorizer service's settings and deploy; then invite people from the dashboard under **Users** → **Invite Members**, which needs email set up first (see below).",
    },
    {
      q: "How do I send emails such as password resets and magic links?",
      a: "Add these variables to the authorizer service and deploy: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` (mark it secret) and `SMTP_SENDER_EMAIL`, and `SMTP_SENDER_NAME` if you like. The template passes each one to Authorizer only when it's set, and **Forgot Password?** then sends a reset link. To also sign people in with magic links or make them verify their email, add `--enable-magic-link-login` or `--enable-email-verification` to the start command under the authorizer service's settings. Until email is set up, **Forgot Password?** answers as usual but sends nothing, and no reset link is written to the logs.",
    },
    {
      q: "How do I add Google, GitHub or other social sign-in?",
      a: "Make an OAuth app with the provider, with the callback URL `https://<your Authorizer address>/oauth_callback/google` (or `github`, `apple` and so on). Then add its flags, such as `--google-client-id=…` and `--google-client-secret=…`, to the start command under the authorizer service's settings and deploy. The button appears on the login page once a provider is set.",
    },
    {
      q: "How are tokens signed?",
      a: "With HS256 and a secret the template made at install, which is what Authorizer's docs use. Your apps check a token by asking Authorizer, which the SDKs do for you. If another service has to check tokens on its own against `/.well-known/jwks.json`, switch to RS256 or ES256: make a key pair, add `--jwt-type`, `--jwt-private-key` and `--jwt-public-key` to the start command, and deploy. People then sign in again.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the authorizer service and deploy: the template sets Authorizer's address from the service's public address. Tokens name that address as their issuer, so update the address in your apps at the same time.",
    },
    {
      q: "Where is my data stored, and how do updates work?",
      a: "Users, roles, clients, webhooks and settings live in PostgreSQL on the postgres service's volume; Redis holds sessions on its own volume. Authorizer updates its database tables itself when a newer version starts. Ployz snapshots both volumes before each deploy and hourly when they change; add your own S3 bucket under **Organization** → **Backups** to keep copies off the server.",
    },
    {
      q: "Is Authorizer free?",
      a: "Yes. Authorizer is open source under the Apache 2.0 license, with no paid edition and no limit on users, so you pay only for the server.",
    },
    {
      q: "Authorizer, Logto or ZITADEL: which should I pick?",
      a: "All three are open-source sign-in servers for apps you build. Authorizer is one small Go service with a GraphQL API, SDKs and a simple dashboard, and works with your own sign-in screens or its login page. [Logto](/templates/logto) has the most polished sign-in screens and organizations for B2B apps. [ZITADEL](/templates/zitadel) adds SAML, deep multi-tenancy and an audit trail of every change. For signing in to self-hosted apps with passkeys, [Pocket ID](/templates/pocket-id) is simpler.",
    },
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 86,
    services: {
      authorizer: 28,
      postgres: 50,
      redis: 8,
    },
    diskMb: 14,
  },
  license: "Apache-2.0",
  pairsWith: ["postgres", "redis", "logto", "zitadel"],
};
