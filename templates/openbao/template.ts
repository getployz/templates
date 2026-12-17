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
 * uninitialized OpenBao as healthy, because that's how it waits for its first run; a sealed one fails.
 */
const app = service("openbao", {
  image: "openbao/openbao:2.7",
  template: { id: "openbao", version },
  startCommand: ["server", "-config=/etc/openbao"],
  healthcheck: { path: "/v1/sys/health?uninitcode=200", timeoutSeconds: 120 },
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
  tags: ["openbao", "vault", "hashicorp vault alternative", "secrets management", "pki", "security", "postgres"],
  website: "https://openbao.org",
  repository: "https://github.com/openbao/openbao",
  docs: "https://openbao.org/docs/",
  author: "getployz",
  primaryKeyword: "openbao self hosted",
  secondaryKeywords: ["openbao docker", "self host openbao", "open source vault", "hashicorp vault alternative", "self hosted secrets manager"],
  title: "Self-host OpenBao, the open-source fork of HashiCorp Vault",
  summary: "TODO",
  about: "TODO",
  license: "MPL-2.0",
};
