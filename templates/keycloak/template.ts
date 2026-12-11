import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["keycloak", "sso", "oidc", "saml", "identity", "authentication", "postgres"],
  website: "https://www.keycloak.org",
  repository: "https://github.com/keycloak/keycloak",
  docs: "https://www.keycloak.org/documentation",
  author: "getployz",
  primaryKeyword: "keycloak docker",
  secondaryKeywords: [
    "keycloak docker compose",
    "keycloak self hosted",
    "keycloak hosting",
    "deploy keycloak",
    "self hosted auth0 alternative",
  ],
  title: "Self-host Keycloak with Docker in production mode",
  summary: "Self-host Keycloak, the open-source single sign-on server, in production mode on PostgreSQL behind HTTPS, on a server you rent.",
  about: "Keycloak is an open-source identity and access management server, a self-hosted alternative to Auth0, Okta or Microsoft Entra ID. Your apps hand sign-in to it over OpenID Connect, OAuth 2.0 or SAML, and it gives them single sign-on, user accounts, passkeys and two-factor login, social and enterprise logins (Google, GitHub, LDAP, Active Directory, other SAML or OIDC providers), roles and groups, and a self-service account page for each user.\n\nMost Keycloak Docker guides run `start-dev`, which keeps data in a local file database and serves plain HTTP. This template runs `start`, Keycloak's production mode, on PostgreSQL behind your Server's HTTPS, with the hostname set from your address and health checks on Keycloak's private management port. The Keycloak service keeps nothing on disk, so it can move between Servers.",
  replaces: [
    {
      name: "Auth0 Essentials",
      url: "https://auth0.com/pricing",
      price: "from $35 a month",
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
    "Open your Keycloak address, shown on the keycloak service in the dashboard, once the deploy finishes. It opens the admin console's sign-in.",
    "Sign in as `admin` with the admin password you chose when you installed the template. Keycloak marks this account as temporary: in the **master** realm, open **Users** → **Add user**, set a password under **Credentials**, then under **Role mapping** choose **Assign role** → **Realm roles** and assign `admin`. Sign in as that user and delete `admin`.",
    "Choose **Manage realms** → **Create realm** and make a realm for your apps' users. Keep **master** for Keycloak's own admins.",
    "In your new realm, add your app under **Clients** → **Create client** with its redirect URI, and add people under **Users**. Your app's issuer URL is `https://<your Keycloak address>/realms/<realm>`.",
  ],
  faqs: [
    {
      q: "How is this different from the usual Keycloak docker compose file?",
      a: "Most compose examples run `start-dev`, which uses an embedded H2 database, plain HTTP and relaxed hostname checks, and Keycloak says not to use it in production. This template runs `start`: PostgreSQL for data, your Server's HTTPS in front with `KC_PROXY_HEADERS=xforwarded`, `KC_HOSTNAME` set to your public address, and the health and metrics endpoints on the private management port 9000, where Ployz checks `/health/ready`.",
    },
    {
      q: "What is the admin login?",
      a: "`admin`, with the password you typed when you installed the template. Keycloak creates it on its first start only and marks it as a temporary admin, so create your own admin user in the **master** realm, give it the `admin` role, and delete `admin`. Changing the password variable later doesn't change the account; change passwords in the admin console.",
    },
    {
      q: "How do I connect my app to Keycloak with OpenID Connect?",
      a: "Create a realm and a client in it, with your app's redirect URI under **Valid redirect URIs**. Turn on **Client authentication** for a server-side app, which gives you a client secret under **Credentials**; leave it off for a single-page or mobile app, which uses PKCE. Give your app the issuer `https://<your Keycloak address>/realms/<realm>`; most OIDC libraries read the rest from `/.well-known/openid-configuration` under it.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the keycloak service and deploy: `KC_HOSTNAME` follows the service's public address, so Keycloak serves and signs tokens for the new domain. The issuer URL changes with it, so update the issuer in your apps at the same time.",
    },
    {
      q: "Why can't users reset their password or verify their email?",
      a: "Keycloak sends email per realm, and the template doesn't set any up. Add your SMTP server in the realm under **Realm settings** → **Email**, then turn on **Forgot password** and **Verify email** under **Realm settings** → **Login**. Until then Keycloak sends no mail and puts no reset links in its logs.",
    },
    {
      q: "Who can reach the admin console?",
      a: "Anyone with the address reaches Keycloak's sign-in pages, which is what your users need. The admin console at `/admin` asks for a Keycloak admin account. There's no Ployz login in front, because Keycloak is the sign-in for your apps. Use a long admin password, add two-factor login for admins, and turn on **Brute force detection** under **Realm settings** → **Security defenses**.",
    },
    {
      q: "Is self-hosted Keycloak free?",
      a: "Yes. Keycloak is open source under the Apache 2.0 license and a Cloud Native Computing Foundation project, with no limit on users, realms or clients, so you pay only for the server. Plan on about 1 GB of memory for Keycloak and more for PostgreSQL as users grow.",
    },
    {
      q: "Keycloak or authentik: which should I pick?",
      a: "Both are open-source identity providers that give your apps single sign-on over OpenID Connect and SAML. Keycloak is the long-established Java server, a CNCF project with roots at Red Hat, with deep standards support, fine-grained admin and LDAP and Active Directory federation, and it's the identity provider many apps document first. [authentik](/templates/authentik) is younger and written in Python, with a friendlier admin UI, visual login flows and a proxy that puts a login in front of apps that have none. Pick Keycloak for standards-heavy or enterprise setups.",
    },
  ],
  verified: "2026-12-10",
  license: "Apache-2.0",
  pairsWith: [
    "grafana",
    "postgres",
    "n8n",
  ],
};

import { group, input, inputRef, postgres, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "keycloak" });

const app = service("keycloak", {
  image: "quay.io/keycloak/keycloak:26.8",
  template: { id: "keycloak", version: 1 },
  startCommand: ["start"],
  healthcheck: {
    command: [
      "bash",
      "-c",
      "exec 3<>/dev/tcp/127.0.0.1/9000 && printf 'GET /health/ready HTTP/1.1\\r\\nHost: localhost\\r\\nConnection: close\\r\\n\\r\\n' >&3 && head -n 1 <&3 | grep -q ' 200 '",
    ],
    timeoutSeconds: 300,
  },
  public: { port: 8080 },
  env: {
    KC_DB: "postgres",
    KC_DB_URL_HOST: db.env.PGHOST,
    KC_DB_URL_PORT: db.env.PGPORT,
    KC_DB_URL_DATABASE: db.env.PGDATABASE,
    KC_DB_USERNAME: db.env.PGUSER,
    KC_DB_PASSWORD: db.env.PGPASSWORD,
    KC_HOSTNAME: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    KC_HTTP_ENABLED: "true",
    KC_PROXY_HEADERS: "xforwarded",
    KC_HEALTH_ENABLED: "true",
    KC_METRICS_ENABLED: "true",
    KC_BOOTSTRAP_ADMIN_USERNAME: "admin",
    KCRAW_BOOTSTRAP_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "keycloak",
  version: 1,
  requires: [],
  appVersion: "26.8",
  name: "Keycloak",
  description: "Open-source single sign-on and identity management, a self-hosted Auth0 alternative, in production mode on PostgreSQL.",
  category: "security",
  icon: "keycloak",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You first sign in to the Keycloak admin console as admin with this password, then replace that temporary admin with your own. Use at least 12 characters.",
    }),
  ],
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Keycloak", ["keycloak", "postgres"])],
});
