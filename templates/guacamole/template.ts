import { readFileSync } from "node:fs";
import { config, group, postgres, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const VERSION = "1.6.0";
const filesDir = "/etc/guacamole-ployz";

const db = postgres("postgres", { database: "guacamole" });

/**
 * guacd speaks only the Guacamole protocol. The health check asks it to join a connection that doesn't exist, which
 * it answers with an error instruction without starting a client process. Logging stays at warning because each probe
 * logs two lines at info.
 */
const guacd = service("guacd", {
  image: `guacamole/guacd:${VERSION}`,
  healthcheck: { command: "printf '6.select,1.$;' | nc -w 2 127.0.0.1 4822 | grep -q 'No such connection'", timeoutSeconds: 60 },
  env: {
    LOG_LEVEL: "warning",
  },
});

/**
 * Guacamole doesn't create its tables, so `Init.java` applies the schema shipped in the image before the first
 * deploy and marks the default guacadmin password expired, which makes Guacamole ask for a new one at first sign-in.
 */
const app = service("guacamole", {
  image: `guacamole/guacamole:${VERSION}`,
  template: { id: "guacamole", version },
  preDeployCommand: ["java", "-cp", "/opt/guacamole/environment/POSTGRESQL_/lib/*", `${filesDir}/Init.java`],
  healthcheck: { path: "/api/languages", port: 8080, timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    WEBAPP_CONTEXT: "ROOT",
    GUACD_HOSTNAME: ref("guacd", "PLOYZ_PRIVATE_DOMAIN"),
    GUACD_PORT: "4822",
    POSTGRESQL_HOSTNAME: db.env.PGHOST,
    POSTGRESQL_PORT: db.env.PGPORT,
    POSTGRESQL_DATABASE: db.env.PGDATABASE,
    POSTGRESQL_USERNAME: db.env.PGUSER,
    POSTGRESQL_PASSWORD: db.env.PGPASSWORD,
    POSTGRESQL_USER_PASSWORD_MIN_LENGTH: "12",
    REMOTE_IP_VALVE_ENABLED: "true",
  },
});

export default template({
  id: "guacamole",
  version,
  requires: ["healthcheck_port"],
  appVersion: VERSION,
  name: "Apache Guacamole",
  description: "Clientless remote desktop gateway: reach your machines over RDP, VNC and SSH from a browser, with users and connections in PostgreSQL.",
  category: "security",
  icon: "guacamole",
  services: [app, guacd, db.service],
  volumes: db.volumes,
  configs: [config("setup", [{ name: "Init.java", content: readFileSync(new URL("./files/Init.java", import.meta.url), "utf8") }], [{ service: "guacamole", path: filesDir }])],
  groups: [group("Apache Guacamole", ["guacamole", "guacd", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["guacamole", "apache guacamole", "remote desktop", "rdp", "vnc", "ssh", "remote access", "bastion", "postgres"],
  website: "https://guacamole.apache.org",
  repository: "https://github.com/apache/guacamole-client",
  docs: "https://guacamole.apache.org/doc/gug/",
  author: "getployz",
  primaryKeyword: "apache guacamole self hosted",
  secondaryKeywords: [
    "guacamole docker",
    "self hosted remote desktop gateway",
    "rdp in browser",
    "web based ssh client",
    "clientless remote desktop",
    "teamviewer alternative self hosted",
  ],
  title: "Self-host Apache Guacamole, the clientless remote desktop gateway",
  summary: "Run Apache Guacamole with PostgreSQL on a server you rent: open RDP, VNC and SSH sessions to your machines from any browser, users and history in one place.",
  about:
    "Apache Guacamole is a remote desktop gateway that works in the browser. You add your machines once as connections, over RDP for Windows, VNC for Linux and Mac desktops, or SSH and telnet for terminals, and then open any of them from a web page, with no client or plugin on the computer you sit at. Guacamole keeps the clipboard in sync, transfers files over SFTP or an RDP drive, lets you share a live session by link, and records who connected to what and when. Users and groups decide who sees which connection, and you can add two-factor sign-in, LDAP, OpenID Connect or SAML.\n\nIt suits admins who look after a handful of servers and desktops, teams that want one audited door to their machines instead of open RDP ports, and anyone who needs a desktop from a locked-down or borrowed computer. This template runs Apache's official images: the **guacamole** web app, **guacd**, the proxy that speaks RDP, VNC and SSH to your machines, and PostgreSQL for users, connections and history. Neither app service keeps anything on disk.",
  replaces: [
    { name: "Splashtop Remote Access Pro", url: "https://www.splashtop.com/pricing/remote-access", price: "$99 per user a year" },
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
    "Open your Guacamole address, shown on the guacamole service in the Ployz dashboard, once the deploy finishes.",
    "Sign in as `guacadmin` with the password `guacadmin`. Guacamole makes you choose a new password, of at least 12 characters, before it lets you in. Do this right after the deploy, because until then anyone who finds the address can do it first.",
    "Open the menu under your name in the top right, choose **Settings** → **Connections** → **New Connection**, give it a name, pick the protocol (RDP, VNC or SSH), and fill in the machine's hostname, port, username and password under **Parameters**. Choose **Save**.",
    "Go back **Home** and click the connection. Guacamole opens the remote desktop or terminal in your browser tab. Press Ctrl+Alt+Shift for the side menu with the clipboard, file transfer and sharing.",
    "Under **Settings** → **Users**, add an account for each person, and tick the connections they may use.",
  ],
  faqs: [
    {
      q: "Is Apache Guacamole free?",
      a: "Yes. Guacamole is an Apache Software Foundation project, open source under the Apache 2.0 license, with no paid edition and no limit on users, connections or sessions. You pay your hosting provider for the server.",
    },
    {
      q: "Which machines can I connect to?",
      a: "Any machine the server running Guacamole can reach over RDP, VNC, SSH or telnet. guacd makes the connection from your server, not from your browser, so the machine needs an address your server can reach: a public IP, or a service in the same Ployz project by its private address. Don't leave RDP or VNC open to the whole internet: allow only your server's IP address in the machine's firewall. Windows needs Remote Desktop turned on, and a Linux desktop needs a VNC or RDP server such as xrdp.",
    },
    {
      q: "How do I keep Guacamole secure?",
      a: "Change the guacadmin password right after the deploy, which Guacamole forces at the first sign-in, and give each person their own account. Guacamole bans an address for 5 minutes after 5 failed sign-ins, and the template makes new passwords at least 12 characters long. For two-factor sign-in, add the variable `TOTP_ENABLED` with the value `true` to the guacamole service and deploy: at their next sign-in, everyone scans a QR code with an authenticator app. Guacamole keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "Can people sign in with Google, Microsoft or our company login?",
      a: "Yes, Guacamole supports OpenID Connect, SAML and LDAP, set up with variables from the [Guacamole manual](https://guacamole.apache.org/doc/gug/openid-auth.html) on the guacamole service. Prepare first: once single sign-on is on, Guacamole sends every visitor straight to your identity provider, so the `guacadmin` form disappears, and people it signs in see only the connections granted to a Guacamole user with the same username. Create those users, or add `POSTGRESQL_AUTO_CREATE_ACCOUNTS` with the value `true`, give one of them administrator rights, and add `EXTENSION_PRIORITY` with the value `*, openid` to keep the password form next to the single sign-on link. Guacamole 1.6 signs in with OpenID Connect's implicit flow, which the Authentik and Keycloak templates allow.",
    },
    {
      q: "Does Guacamole record sessions?",
      a: "It records who connected to which machine, from where and for how long, under **Settings** → **History**. Screen recordings of sessions need disk space shared between guacd and the web app, which this template doesn't set up, so it keeps none.",
    },
    {
      q: "Where is my data stored?",
      a: "Users, groups, connections, their saved passwords and the connection history live in PostgreSQL on the postgres service's volume. The guacamole and guacd services keep nothing on disk, so they can move between servers. Ployz snapshots volumes before each deploy and every hour, but those snapshots stay on the server, so back up important data elsewhere too.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 332,
    services: {
      guacamole: 237,
      guacd: 49,
      postgres: 46,
    },
    diskMb: 14,
  },
  pairsWith: ["authentik", "keycloak", "vaultwarden", "code-server"],
};
