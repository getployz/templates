import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, hex, postgres, service, template } from "../../src/helpers.ts";

const version = 1;
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "openbao" });

/**
 * OpenBao keeps its data in PostgreSQL, so the openbao service has no volume. Its `static` seal unseals it with a key
 * generated at install, so a restart or a move to another Server needs nobody to enter unseal keys. The first visitor
 * initializes it from the web UI and gets the recovery keys and root token there. The health check counts an
 * uninitialized OpenBao as healthy, because that's how it waits for its first run, and a standby as healthy, so a
 * new copy can wait for the old one's lock in PostgreSQL during a deploy; a sealed one fails.
 */
const app = service("openbao", {
  image: "openbao/openbao:2.7",
  template: { id: "openbao", version },
  startCommand: ["server", "-config=/etc/openbao"],
  healthcheck: { path: "/v1/sys/health?uninitcode=200&standbyok=true", timeoutSeconds: 120 },
  public: { port: 8200 },
  env: {
    BAO_API_ADDR: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    BAO_PG_CONNECTION_URL: db.env.DATABASE_URL,
    BAO_SEAL_KEY: hex(32),
  },
});

export default template({
  id: "openbao",
  version,
  appVersion: "2.7",
  name: "OpenBao",
  description: "An open-source secrets store forked from HashiCorp Vault, with a web UI and auto-unseal, on PostgreSQL.",
  category: "security",
  icon: "openbao",
  services: [app, db.service],
  volumes: db.volumes,
  configs: [config("settings", [{ name: "openbao.hcl", content: file("openbao.hcl") }], [{ service: "openbao", path: "/etc/openbao" }])],
  groups: [group("OpenBao", ["openbao", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["openbao", "vault", "hashicorp vault alternative", "secrets management", "pki", "encryption as a service", "security", "postgres"],
  website: "https://openbao.org",
  repository: "https://github.com/openbao/openbao",
  docs: "https://openbao.org/docs/",
  author: "getployz",
  primaryKeyword: "openbao self hosted",
  secondaryKeywords: ["openbao docker", "self host openbao", "open source vault", "hashicorp vault alternative", "self hosted secrets manager", "openbao postgresql"],
  title: "Self-host OpenBao, the open-source fork of HashiCorp Vault",
  summary: "Run OpenBao, the open-source fork of HashiCorp Vault, on PostgreSQL with auto-unseal, and keep your secrets, keys and certificates on your own server.",
  about:
    "OpenBao is a secrets store for apps and infrastructure, forked from HashiCorp Vault in 2023 when Vault moved to the Business Source License. It's run by the Linux Foundation under the MPL-2.0 license and speaks Vault's API, so the Vault CLI, Terraform provider, Kubernetes integrations and client libraries work with it. It keeps versioned key-value secrets, issues short-lived database credentials, runs a private certificate authority (PKI), signs SSH keys and encrypts data for your apps (Transit), with tokens, users, AppRole, OIDC and JWT sign-in and fine-grained policies.\n\nThis template runs OpenBao with its web UI on PostgreSQL, so the openbao service keeps nothing on disk. It unseals itself with a key generated at install, so a restart or a move to another Server needs nobody to type in unseal keys. You initialize it from the web UI, which gives you the root token and recovery keys once.",
  replaces: [
    {
      name: "IBM Vault Dedicated (Development)",
      url: "https://www.ibm.com/products/hashicorp/pricing",
      price: "$0.62 an hour, about $450 a month",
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
    "Open your OpenBao address, shown on the openbao service in the dashboard. It opens on **Let's set up the initial set of root keys**. Whoever submits this form first holds the root token, so do it right after the deploy.",
    "Enter **Key shares** and **Key threshold** (such as 3 and 2), then choose **Initialize**. OpenBao shows the **Initial root token** and your recovery keys once: choose **Download keys** and keep the file somewhere safe, away from this server.",
    "Choose **Continue to Authenticate** and sign in with **Token** and the root token.",
    "Choose **Enable new engine**, pick **KV** and **Enable Engine**, then **Create secret** and save your first secret.",
  ],
  faqs: [
    {
      q: "Do I have to unseal OpenBao after every restart?",
      a: "No. The template turns on OpenBao's static seal with a 32-byte key it generates at install, `BAO_SEAL_KEY`, Sealed on the openbao service. OpenBao unseals itself with it on every start, so restarts, deploys and moves to another Server need nobody. Don't edit or delete `BAO_SEAL_KEY`, and don't remove the openbao service to reinstall it: without that key the data in PostgreSQL can't be read. The keys the web UI gives you at setup are recovery keys: OpenBao asks for them to generate a new root token or to rotate keys, not to unseal.",
    },
    {
      q: "How safe is the auto-unseal key?",
      a: "It's as safe as your Ployz Sealed variables: it's encrypted to your Servers, the dashboard can't show it, and only the openbao container receives it. Someone who gets both a copy of the PostgreSQL data and that key can read your secrets, which is the same trade-off as any auto-unseal.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "Apps, CI jobs, Terraform and the CLI reach OpenBao's API at your public address with their own tokens, and a sign-in page would stop them. OpenBao has its own sign-in methods and policies. Use the root token only to set up: enable the userpass method under **Access** → **Authentication Methods**, give people their own logins with policies, then revoke the root token.",
    },
    {
      q: "How do apps read secrets?",
      a: "Point any Vault client at your address. With the Vault or OpenBao CLI, set `BAO_ADDR` (or `VAULT_ADDR`) to `https://<your OpenBao address>` and sign in with `bao login`, then `bao kv get kv/shop/stripe`. For an app or CI job, create an AppRole or a token with a policy that allows only its paths, and use any Vault client library or the HTTP API with the `X-Vault-Token` header.",
    },
    {
      q: "Where is my data stored?",
      a: "In PostgreSQL, encrypted by OpenBao before it's written, so the openbao service has no volume and can move between Servers. Keep Ployz backups of the postgres volume. A backup is only useful with the same `BAO_SEAL_KEY`, which stays on this install.",
    },
    {
      q: "Is OpenBao a drop-in for HashiCorp Vault?",
      a: "For most uses, yes: it forked Vault 1.14, keeps its API and paths, and the Vault CLI and libraries work with it. Vault Enterprise features such as replication and Sentinel aren't in it; OpenBao added namespaces, PostgreSQL high availability and its own features instead. To move data from an existing Vault, use the migration guide in OpenBao's docs.",
    },
    {
      q: "How do I update OpenBao?",
      a: "The template tracks the `2.7` minor line, so each deploy picks up 2.7 patch releases. To move to a newer minor line, set the openbao service's **Container image** to `openbao/openbao:<version>` and deploy, after reading its release notes and taking a backup of the postgres volume.",
    },
  ],
  license: "MPL-2.0",
  verified: "2026-12-18",
  pairsWith: ["keycloak", "postgres", "passbolt"],
};
