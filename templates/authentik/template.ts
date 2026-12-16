import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["authentik", "sso", "oidc", "oauth2", "saml", "ldap", "identity", "authentication", "postgres", "s3"],
  website: "https://goauthentik.io",
  repository: "https://github.com/goauthentik/authentik",
  docs: "https://docs.goauthentik.io",
  author: "getployz",
  primaryKeyword: "authentik docker compose",
  secondaryKeywords: [
    "authentik docker",
    "authentik self hosted",
    "self host authentik",
    "authentik hosting",
    "deploy authentik",
    "self hosted okta alternative",
  ],
  title: "Self-host authentik with Docker: open-source SSO and identity",
  summary: "Self-host authentik, the open-source identity provider, on PostgreSQL and S3 storage behind HTTPS, with your admin account created on the first deploy.",
  about: "authentik is an open-source identity provider, a self-hosted alternative to Okta, Auth0 or Microsoft Entra ID. Your apps hand sign-in to it over OpenID Connect, OAuth 2.0 or SAML (LDAP and RADIUS need an extra outpost), and it gives them single sign-on, user accounts and groups, passkeys and two-factor login, social and enterprise logins, and a self-service page where each user sees their apps. Its proxy provider can also put a login in front of apps that have none.\n\nThis template follows authentik's own Docker Compose setup: a server and a worker on PostgreSQL, with no Redis, which authentik no longer needs. Uploaded icons and branding go to an S3 store (SeaweedFS) instead of a shared folder, so neither authentik service keeps anything on disk. Instead of leaving authentik's open initial-setup page waiting for whoever finds it first, the first deploy creates the `akadmin` account from the email and password you type at install.",
  replaces: [
    {
      name: "Okta Workforce Identity Starter",
      url: "https://www.okta.com/pricing/",
      price: "$6 per user a month",
    },
    {
      name: "Auth0 Essentials",
      url: "https://auth0.com/pricing",
      price: "from $35 a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your authentik address, shown on the authentik service in the dashboard, once the deploy finishes. It opens authentik's sign-in page.",
    "Sign in as `akadmin` with the admin password you chose when you installed the template, then choose **Admin interface**.",
    "Under **Applications** → **Applications**, choose **New Application**, pick **OAuth2/OpenID Provider**, and add your app's redirect URI. Copy the client ID, client secret and the **OpenID Configuration Issuer** into your app.",
    "Add the people who should sign in under **Directory** → **Users** → **New User** (an **Internal User**), then open each one and choose **Set password**.",
  ],
  faqs: [
    {
      q: "How is this different from authentik's docker compose file?",
      a: "It runs the same services: the authentik server and worker on PostgreSQL, with no Redis. Three things change. Uploaded files (application icons, brand logos) go to an S3 store instead of a `./data` folder shared by both containers, so neither keeps anything on disk. The first deploy creates `akadmin` from your install inputs instead of leaving the initial-setup page open. And authentik trusts proxy headers only from your Servers' private network, where HTTPS ends, rather than from every private address range.",
    },
    {
      q: "What is the admin login?",
      a: "`akadmin`, with the email and password you typed when you installed the template. authentik creates it on the first start only, so changing the variables later doesn't change the account: change your password under **Settings** in the user interface. The `/if/flow/initial-setup/` page used in other installs is closed from the first deploy, so nobody else can claim your authentik: the authentik service only passes its health check once `akadmin` exists. If the first deploy fails that check and the logs say `Blueprint invalid`, fix `AUTHENTIK_BOOTSTRAP_EMAIL` on the authentik and worker services and deploy again.",
    },
    {
      q: "How do I connect my app to authentik with OpenID Connect?",
      a: "In the admin interface, open **Applications** → **Applications** → **New Application**, pick **OAuth2/OpenID Provider**, choose an authorization flow (explicit consent asks the user to approve the app, implicit doesn't), and add your app's redirect URI. Keep **Confidential** for a server-side app, which gets a client secret; pick **Public** for a single-page or mobile app. The provider page shows the issuer, `https://<your authentik address>/application/o/<app slug>/`, and most OIDC libraries read the rest from `.well-known/openid-configuration` under it.",
    },
    {
      q: "Does authentik still need Redis?",
      a: "No. Since 2025.10 authentik keeps its cache, sessions, task queue and websocket messages in PostgreSQL, and its compose file no longer has Redis. This template runs PostgreSQL only.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the authentik service and deploy. authentik answers on any address and builds its OIDC issuer and redirect URLs from the address a visitor used, so update the issuer in your apps. It saves its **Base URL**, used for links in emails, on the first start only, so change it under **System** → **Settings** too.",
    },
    {
      q: "Why can't users reset their password by email?",
      a: "authentik ships without a recovery flow, and the template doesn't set up email, so the sign-in page has no reset link and nothing is mailed or logged. To add self-service resets, set `AUTHENTIK_EMAIL__HOST`, `AUTHENTIK_EMAIL__PORT`, `AUTHENTIK_EMAIL__USERNAME`, `AUTHENTIK_EMAIL__PASSWORD`, `AUTHENTIK_EMAIL__USE_TLS` and `AUTHENTIK_EMAIL__FROM` on both the authentik and worker services and deploy. Then, under **Customization** → **Blueprints**, apply the *Example - Recovery with email verification* blueprint, and pick its flow as the recovery flow under **System** → **Brands**. Until then, an admin resets a password with **Set password** on the user's page under **Directory** → **Users**.",
    },
    {
      q: "Who can reach the admin interface?",
      a: "Anyone with the address reaches authentik's sign-in pages, which is what your users need. The admin interface needs an account in the `authentik Admins` group, or a role you grant admin access to. There's no Ployz login in front, because authentik is the sign-in for your apps. Use a long password for `akadmin` and add a passkey or authenticator app under **Settings** → **MFA Devices**.",
    },
    {
      q: "Is self-hosted authentik free?",
      a: "Yes. authentik's open-source edition is MIT-licensed, with no limit on users or applications, so you pay only for the server. authentik Enterprise adds the features marked *Enterprise* in the admin interface, such as access requests, lifecycle reviews and the WS-Federation provider, plus paid support; you turn it on with a license key under **Enterprise** → **Licenses**.",
    },
    {
      q: "authentik or Keycloak: which should I pick?",
      a: "Both are open-source identity providers that give your apps single sign-on over OpenID Connect and SAML. authentik is the younger of the two, with a friendlier admin interface, visual login flows you edit in the browser, and a proxy that puts a login in front of apps that have none. [Keycloak](/templates/keycloak) is the long-established Java server, a CNCF project with roots at Red Hat, with deep standards support and LDAP and Active Directory federation, and it's the identity provider many apps document first. Pick authentik when you also want to put a login in front of apps that have no SSO of their own, and Keycloak for standards-heavy or enterprise setups.",
    },
    {
      q: "authentik or Authelia: which should I pick?",
      a: "Authelia is a lightweight login portal for your reverse proxy: it adds two-factor sign-in in front of your apps and can act as an OpenID Connect provider, configured in YAML, with users kept in a file or LDAP. authentik is a full identity provider with an admin interface, user and group management, self-service enrollment, SAML and LDAP as well as OpenID Connect, and it can proxy apps too. Pick Authelia for a small, config-file setup, and authentik when you want to manage users and apps in a web UI.",
    },
  ],
  verified: "2026-12-11",
  license: "MIT",
  pairsWith: [
    "grafana",
    "gitea",
    "nextcloud",
  ],
};

import { group, input, inputRef, postgres, ref, secret, seaweedfs, service, template } from "../../src/helpers.ts";
import type { EnvInput } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "authentik" });
const s3 = seaweedfs("s3", { buckets: "authentik", public: true });

const image = "ghcr.io/goauthentik/server:2026.11";

const shared: Record<string, EnvInput> = {
  PORT: "9000",
  AUTHENTIK_POSTGRESQL__HOST: db.env.PGHOST,
  AUTHENTIK_POSTGRESQL__PORT: db.env.PGPORT,
  AUTHENTIK_POSTGRESQL__NAME: db.env.PGDATABASE,
  AUTHENTIK_POSTGRESQL__USER: db.env.PGUSER,
  AUTHENTIK_POSTGRESQL__PASSWORD: db.env.PGPASSWORD,
  AUTHENTIK_WEB__BASE_URL: `https://${ref("authentik", "PLOYZ_PUBLIC_DOMAIN")}`,
  AUTHENTIK_LISTEN__TRUSTED_PROXY_CIDRS: "10.210.0.0/16,fdcd::/16",
  AUTHENTIK_BOOTSTRAP_EMAIL: inputRef("ADMIN_EMAIL"),
  AUTHENTIK_BOOTSTRAP_PASSWORD: inputRef("ADMIN_PASSWORD"),
  AUTHENTIK_STORAGE__BACKEND: "s3",
  AUTHENTIK_STORAGE__S3__ENDPOINT: s3.env.S3_ENDPOINT,
  AUTHENTIK_STORAGE__S3__REGION: s3.env.S3_REGION,
  AUTHENTIK_STORAGE__S3__ACCESS_KEY: s3.env.S3_ACCESS_KEY_ID,
  AUTHENTIK_STORAGE__S3__SECRET_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  AUTHENTIK_STORAGE__S3__BUCKET_NAME: "authentik",
  AUTHENTIK_STORAGE__S3__ADDRESSING_STYLE: "path",
  AUTHENTIK_STORAGE__S3__CUSTOM_DOMAIN: `${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/authentik`,
};

const app = service("authentik", {
  image,
  template: { id: "authentik", version: 2 },
  startCommand: ["server"],
  healthcheck: {
    command: [
      "python3",
      "-c",
      [
        "import http.client as h",
        "def get(p):",
        "    c = h.HTTPConnection('localhost', 9000, timeout=4)",
        "    c.request('GET', p)",
        "    return c.getresponse()",
        "assert get('/-/health/ready/').status == 200",
        "r = get('/setup')",
        "assert r.status == 302 and r.getheader('Location') == '/', 'akadmin was not created; check AUTHENTIK_BOOTSTRAP_EMAIL'",
      ].join("\n"),
    ],
    timeoutSeconds: 300,
  },
  public: { port: 9000 },
  env: {
    AUTHENTIK_SECRET_KEY: { value: secret(60, "a-zA-Z0-9"), exported: true },
    ...shared,
  },
});

const worker = service("worker", {
  image,
  startCommand: ["worker"],
  healthcheck: { path: "/-/health/ready/", timeoutSeconds: 300 },
  env: {
    AUTHENTIK_SECRET_KEY: ref("authentik", "AUTHENTIK_SECRET_KEY"),
    ...shared,
  },
});

export default template({
  id: "authentik",
  version: 2,
  requires: [],
  appVersion: "2026.11",
  name: "authentik",
  description: "Open-source identity provider and single sign-on, a self-hosted Okta alternative, on PostgreSQL with S3 file storage.",
  category: "security",
  icon: "authentik",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "The email address on the akadmin account. Use your own, as a valid address: authentik won't finish setting up with an invalid one.",
      required: true,
      default: "admin@example.com",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to authentik as akadmin with this password. Use at least 12 characters.",
    }),
  ],
  services: [app, worker, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("authentik", ["authentik", "worker", "postgres", "s3"])],
});
