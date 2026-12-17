import type { TemplateMeta } from "../../src/meta.ts";
import { base64, group, hex, postgres, redis, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "infisical" });
const cache = redis();

const app = service("infisical", {
  image: "infisical/infisical:v0.167.23",
  template: { id: "infisical", version: 3 },
  healthcheck: { path: "/api/status", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    SITE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ENCRYPTION_KEY: hex(16),
    AUTH_SECRET: base64(33),
    DB_CONNECTION_URI: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    PINO_LOG_LEVEL: "warn",
  },
});

export const meta: TemplateMeta = {
  tags: ["infisical", "secrets-management", "secrets-manager", "vault-alternative", "doppler-alternative", "env-vars", "postgres", "redis"],
  website: "https://infisical.com",
  repository: "https://github.com/Infisical/infisical",
  docs: "https://infisical.com/docs/self-hosting/overview",
  author: "getployz",
  primaryKeyword: "infisical self hosted",
  secondaryKeywords: [
    "self host infisical",
    "infisical docker compose",
    "infisical docker",
    "infisical hosting",
    "deploy infisical",
  ],
  title: "Self-host Infisical, the open-source secrets manager",
  summary: "Self-host Infisical, the open-source Doppler and Vault alternative, with PostgreSQL and Redis, so your team, CI and apps read secrets from your own server.",
  about: "Infisical is an open-source secrets manager. It keeps your API keys, database passwords and other environment variables in one place, per project and environment (development, staging, production), with version history and access control. Developers pull secrets with the Infisical CLI (`infisical run -- npm start`), apps and CI read them with SDKs or machine identities, and Kubernetes, GitHub Actions, Vercel, AWS and others can receive them through native integrations and secret syncs. It's the self-hosted alternative to Doppler, HashiCorp Vault and AWS Secrets Manager.\n\nThis template runs Infisical the way its Docker Compose guide does, with PostgreSQL and Redis, behind your Server's HTTPS. The Infisical service keeps nothing on disk, so it can move between Servers. The keys that encrypt your secrets are generated at install and stay the same on every deploy.",
  replaces: [
    {
      name: "Doppler Team",
      url: "https://www.doppler.com/pricing",
      price: "$21 per user a month",
    },
    {
      name: "Infisical Cloud Pro",
      url: "https://infisical.com/pricing",
      price: "from $20 per identity a month",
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
    "Open your Infisical address, shown on the infisical service in the dashboard, once the deploy finishes. The first start sets up the database and takes a minute or two.",
    "Infisical opens on **Create your Super Admin account**. Enter your name, email and a password, then name your organization. This first account becomes the instance admin, so do it right after the deploy.",
    "Under **Who can create accounts?**, keep **Invite-only** so strangers can't sign up, then **Continue** and **Finish setup**.",
    "Choose **Go to dashboard**, open **Secrets Management**, create a project and add your first secret to the **Development** environment.",
  ],
  faqs: [
    {
      q: "How is this different from Infisical's docker compose file?",
      a: "It runs the same image, PostgreSQL and Redis as `docker-compose.prod.yml`, without the sample keys and passwords from `.env.example`. `ENCRYPTION_KEY`, `AUTH_SECRET` and the database and Redis passwords are generated at install, `SITE_URL` follows your public address, and your Server's HTTPS sits in front. Infisical runs its database migrations itself each time it starts.",
    },
    {
      q: "What happens if I lose ENCRYPTION_KEY?",
      a: "Every secret you stored becomes unreadable, and a database backup can't bring them back without the same key. The template generates `ENCRYPTION_KEY` once at install and keeps it Sealed on the infisical service; deploys and updates never change it. Don't delete or edit it, and don't remove the infisical service to reinstall it, because a new install generates a new key. Keep Ployz backups of the postgres volume so you can restore on the same install. The dashboard can't show a Sealed value, so if you want your own copy of the key, rotate it once: in **Server Console** → **Encryption**, choose **Generate New Key**, store the key Infisical shows, set it as `ENCRYPTION_KEY` on the infisical service, and deploy, following Infisical's key rotation guide. Once the new key shows as **Active**, take a fresh backup of the postgres volume and keep it with that key: backups from before the rotation still need the old one. `AUTH_SECRET` only signs sign-in tokens; changing it signs everyone out but loses no data.",
    },
    {
      q: "Who can sign up to my Infisical?",
      a: "Until someone finishes the first-run setup, anyone who opens the address can create the admin account, so do it right after the deploy. Setup then asks **Who can create accounts?**: keep **Invite-only** and only people you invite can join. To change it later, choose **Server Console** at the top of Infisical, then under **General** set **Allow User Signups** to **Disabled**, or to **Anyone** with a list of your email domains.",
    },
    {
      q: "Why is there no Ployz login in front of Infisical?",
      a: "Infisical has its own accounts, and its CLI, SDKs, Kubernetes operator and CI integrations have to reach the API at your public address with machine identities or tokens. A Ployz login would stop them. Use a long password, keep sign-up invite-only, and turn on two-factor login with an authenticator app under **Personal Settings** → **Authentication**.",
    },
    {
      q: "How do I read secrets from the CLI, CI or an app?",
      a: "On your laptop, run `infisical login --domain https://<your Infisical address>`, then `infisical init` in your project folder to link it to a project, and `infisical run -- <your command>` injects that project's secrets as environment variables. For CI and apps, create a machine identity under **Access Control** → **Machine Identities** → **Create**. It comes with **Universal Auth**: open it, copy the client ID and choose **Add Client Secret**. In your project, open **Access Control** → **Machine Identities** → **Add Machine Identity to Project** with a role such as **Viewer**. In CI, set `INFISICAL_API_URL=https://<your Infisical address>/api`, get a token with `infisical login --method=universal-auth --client-id=<id> --client-secret=<secret> --plain --silent`, then run `infisical run --token <token> --projectId <project id> --env dev -- <your command>`. The project ID is under the project's **Settings**.",
    },
    {
      q: "How do I invite people without email?",
      a: "The template doesn't set up email, so when you invite someone under **Access Control** → **Invite**, Infisical shows their invite link instead. Copy it and send it to them yourself. Password reset emails aren't sent either; to turn on email, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM_ADDRESS` to the infisical service, then deploy.",
    },
    {
      q: "Why are Infisical's logs set to warn?",
      a: "Without SMTP, Infisical writes every email it would have sent, password reset and sign-up codes included, to its logs at info level. The template sets `PINO_LOG_LEVEL=warn` so those never reach the logs, and errors still do. Once you set up SMTP you can set `PINO_LOG_LEVEL` to `info` for fuller logs.",
    },
    {
      q: "How do I update Infisical?",
      a: "Infisical publishes only full version tags such as `v0.167.23` and `latest`, so the template pins a release. To update, set the infisical service's **Container image** to the newer `infisical/infisical:vX.Y.Z` tag and deploy. Infisical migrates its database when it starts. Check the release notes for upgrade steps first, and keep a backup of the postgres volume.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add the domain to the infisical service in the dashboard and point its DNS at your Server, then deploy again so `SITE_URL` follows it. Update the address in your CLI logins, CI and SDK settings, and in any OAuth or SSO app you've set up.",
    },
    {
      q: "Is self-hosted Infisical free?",
      a: "The core is open source under the MIT license: projects, environments, secret versions, the CLI, SDKs, integrations and machine identities, with no limit on users or secrets. Audit logs, SAML SSO, SCIM, secret rotation, approval workflows and MFA enforcement are paid features, which need an Infisical Enterprise license key on a self-hosted instance.",
    },
    {
      q: "Infisical or HashiCorp Vault: which should I pick?",
      a: "Vault is a broad secrets engine for infrastructure teams, with dynamic credentials, encryption as a service and its own policy language, run and unsealed by operators, and it has been under the Business Source License since 2023. Infisical is built for app developers: a dashboard of secrets per project and environment, a CLI that injects them when you run your app, CI integrations and SDKs, with secret rotation and dynamic secrets too, and its core is MIT licensed. Pick Infisical when your team wants one simple place for its environment variables.",
    },
  ],
  verified: "2026-12-11",
  license: "MIT",
  pairsWith: [
    "postgres",
    "n8n",
    "keycloak",
  ],
};

export default template({
  id: "infisical",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "0.167",
  name: "Infisical",
  description: "An open-source secrets manager, the self-hosted Doppler and HashiCorp Vault alternative, with PostgreSQL and Redis.",
  category: "security",
  icon: "infisical",
  services: [app, db.service, cache.service],
  volumes: [...db.volumes, ...cache.volumes],
  groups: [group("Infisical", ["infisical", "postgres", "redis"])],
});
