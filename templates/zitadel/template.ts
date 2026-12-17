import type { TemplateMeta } from "../../src/meta.ts";
import { group, input, inputRef, postgres, secret, service, template } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "zitadel" });

const classes = ["[A-Z]", "[a-z]", "[0-9]", "[^A-Za-z0-9]"];
const orders = (rest: string[]): string[][] =>
  rest.length === 0 ? [[]] : rest.flatMap((first, i) => orders(rest.filter((_, j) => j !== i)).map((tail) => [first, ...tail]));
const strongPassword = orders(classes)
  .map((order) => `.*${order.join(".*")}.*`)
  .join("|");

const app = service("zitadel", {
  image: "ghcr.io/zitadel/zitadel:v4.22.1",
  template: { id: "zitadel", version },
  startCommand: ["start-from-init", "--masterkeyFromEnv", "--tlsMode", "external"],
  healthcheck: { path: "/debug/ready", timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    ZITADEL_MASTERKEY: secret(32, "a-zA-Z0-9"),
    ZITADEL_PORT: "8080",
    ZITADEL_EXTERNALDOMAIN: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    ZITADEL_EXTERNALPORT: "443",
    ZITADEL_EXTERNALSECURE: "true",
    ZITADEL_TLS_ENABLED: "false",
    ZITADEL_DATABASE_POSTGRES_DSN: db.env.DATABASE_URL,
    ZITADEL_DEFAULTINSTANCE_FEATURES_LOGINV2_REQUIRED: "false",
    ZITADEL_DEFAULTINSTANCE_LOGINPOLICY_ALLOWREGISTER: "false",
    ZITADEL_FIRSTINSTANCE_ORG_HUMAN_USERNAME: inputRef("ADMIN_EMAIL"),
    ZITADEL_FIRSTINSTANCE_ORG_HUMAN_EMAIL_ADDRESS: inputRef("ADMIN_EMAIL"),
    ZITADEL_FIRSTINSTANCE_ORG_HUMAN_EMAIL_VERIFIED: "true",
    ZITADEL_FIRSTINSTANCE_ORG_HUMAN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    ZITADEL_FIRSTINSTANCE_ORG_HUMAN_PASSWORDCHANGEREQUIRED: "false",
  },
});

export default template({
  id: "zitadel",
  version,
  appVersion: "4.22",
  name: "ZITADEL",
  description: "Open-source identity and access management with OpenID Connect, SAML, passkeys and multi-tenancy, on PostgreSQL.",
  category: "security",
  icon: "zitadel",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to the ZITADEL console with this email address. Use your own.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 8 characters, with an uppercase letter, a lowercase letter, a digit and a symbol such as ! or #.",
      minLength: 8,
      pattern: strongPassword,
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("ZITADEL", ["zitadel", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["zitadel", "sso", "oidc", "saml", "identity", "authentication", "passkeys", "postgres"],
  website: "https://zitadel.com",
  repository: "https://github.com/zitadel/zitadel",
  docs: "https://zitadel.com/docs",
  author: "getployz",
  primaryKeyword: "zitadel self hosted",
  secondaryKeywords: ["zitadel docker", "zitadel docker compose", "self host zitadel", "deploy zitadel", "open source auth0 alternative"],
  title: "Self-host ZITADEL, the open-source identity platform",
  summary: "Run ZITADEL on your own server with PostgreSQL behind HTTPS: single sign-on, OpenID Connect, SAML and passkeys for your apps, with the admin you choose.",
  about:
    "ZITADEL is an open-source identity and access management platform, a self-hosted alternative to Auth0, Okta or Firebase Auth. Your apps hand sign-in to it over OpenID Connect, OAuth 2.0 or SAML, and it gives them a hosted login page, passwords, passkeys and two-factor login, social and enterprise sign-in (Google, GitHub, Microsoft, any OIDC or SAML provider, LDAP), roles per project, and self-service for users. It's built for multi-tenancy: organizations keep their own users, branding and login settings, and a project can be granted to other organizations, which suits B2B apps.\n\nThis template runs the ZITADEL server, which serves the console, the login pages and every API on one https address, on PostgreSQL. It sets ZITADEL's external domain, port and TLS mode from your Ployz address, as ZITADEL needs, and creates the first admin from the email and password you choose when you install. The ZITADEL service keeps nothing on disk, so it can move between servers.",
  replaces: [
    { name: "Auth0 Essentials", url: "https://auth0.com/pricing", price: "from $35 a month" },
    { name: "ZITADEL Cloud Pro", url: "https://zitadel.com/pricing", price: "from $100 a month" },
  ],
  minServer: { memoryGb: 2, diskGb: 20 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the **zitadel** service in the dashboard. It opens ZITADEL's sign-in page.",
    "Sign in with the admin email and password you chose when you installed the template. ZITADEL offers to set up two-factor login; set it up now or choose **Skip**. You land in the ZITADEL console.",
    "Choose **Projects** → **Create New Project**, name it after your app, then under **Applications** choose **New**. Pick **Web**, **User Agent** or **Native** for your kind of app, choose an authentication method and add your app's redirect URI.",
    "Copy the client ID (and client secret for a server-side app) into your app with the issuer `https://<your ZITADEL address>`, and sign in to your app through ZITADEL. Add the people who should sign in under **Users**.",
  ],
  faqs: [
    {
      q: "What is the admin login?",
      a: "The email address and password you typed when you installed the template. ZITADEL creates that admin on its first start only, with the email already verified, in the default organization. Changing the inputs later doesn't change the account; change the password in the console under your user's **Password and Security**. The password must have at least 8 characters, with an uppercase letter, a lowercase letter, a digit and a symbol, because that's ZITADEL's default password policy.",
    },
    {
      q: "How do I connect my app with OpenID Connect?",
      a: "Create a project and an application in it. A server-side web app uses **Web** with **Code**, which gives you a client ID and secret; a single-page app uses **User Agent** with **PKCE** and a mobile app **Native**. Add your redirect URI, or turn on **Development Mode** to allow `http://localhost` URIs while you build. Your app's issuer is your ZITADEL address, and most OIDC libraries read everything else from `https://<your ZITADEL address>/.well-known/openid-configuration`.",
    },
    {
      q: "Can people sign up on their own?",
      a: "Not at first: the template turns off self-registration, so only accounts you create under **Users**, or people you invite, can sign in. To let your app's users register, open **Default settings** → **Login Behavior and Security** and turn on **User Registration allowed**, or turn it on for one organization under **Organization** → **Settings**.",
    },
    {
      q: "Why don't password reset and verification emails arrive?",
      a: "ZITADEL sends email only through an SMTP server you add, and the template doesn't set one up. Until you do, **Reset Password** says a link was sent but nothing is sent, and ZITADEL doesn't put the code in its logs. Add your SMTP server under **Default settings** → **SMTP Provider**, then send a test email from there.",
    },
    {
      q: "Do ZITADEL's APIs work through Ployz?",
      a: "The console, the login pages, OpenID Connect and SAML, the REST APIs (such as `/management/v1/…` and `/v2/…`), and gRPC-Web and Connect calls all work over your https address. Clients that speak plain gRPC over HTTP/2, such as `grpcurl` or SDKs and tools set to gRPC transport, don't work yet: Ployz's proxy talks HTTP/1.1 to the service, and plain gRPC needs HTTP/2 all the way. Use ZITADEL's REST or Connect API for automation until then.",
    },
    {
      q: "Which login UI does this template use?",
      a: "ZITADEL's built-in login, which the ZITADEL server serves itself at `/ui/login`. ZITADEL 4 also has a newer login, Login V2, which runs as a separate Next.js service and shares a login-client token with the server through a shared file. The built-in login is supported throughout ZITADEL 4 and works with every feature the console sets up, so the template keeps one service. You can customize its branding per organization under **Branding**.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the zitadel service and deploy: the template sets ZITADEL's external domain from the service's public address, and ZITADEL adds the new domain to the instance when it starts. The issuer URL changes with it, so update the issuer and redirect URIs in your apps at the same time.",
    },
    {
      q: "Where is my data stored, and what is the master key?",
      a: "Users, projects, sessions and every change event live in PostgreSQL on the postgres service's volume. ZITADEL encrypts secrets in it, such as client secrets and signing keys, with a 32-character master key the template generates at install and seals; ZITADEL can't read that data without it, so never change `ZITADEL_MASTERKEY`. Ployz snapshots the database volume before each deploy and hourly when it changes; add your own S3 bucket under **Organization** → **Backups** to keep copies off the server.",
    },
    {
      q: "Is self-hosted ZITADEL free?",
      a: "Yes. ZITADEL is open source under the AGPL-3.0 license, with no limit on users, organizations, projects or apps, so you pay only for the server. If you change ZITADEL's own code and offer it to others over a network, the AGPL asks you to publish your changes; using it as the sign-in for your apps doesn't.",
    },
    {
      q: "ZITADEL, Keycloak or Logto: which should I pick?",
      a: "All three are open-source identity providers with OpenID Connect. ZITADEL is a single Go server with multi-tenancy built in, an event-sourced audit trail, and organizations that can be granted projects, which suits B2B SaaS. [Keycloak](/templates/keycloak) is the long-established Java server with the deepest SAML, LDAP and Active Directory support. [Logto](/templates/logto) is lighter and focused on app developers, with polished sign-in screens and SDKs.",
    },
  ],
  verified: "2026-12-17",
  license: "AGPL-3.0-only",
  pairsWith: ["postgres", "keycloak", "grafana"],
};
