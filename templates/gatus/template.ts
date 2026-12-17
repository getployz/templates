import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, postgres, service, template } from "../../src/helpers.ts";

export const meta: TemplateMeta = {
  tags: ["gatus", "status page", "uptime", "monitoring", "health checks", "alerts", "uptimerobot-alternative"],
  website: "https://gatus.io",
  repository: "https://github.com/TwiN/gatus",
  docs: "https://github.com/TwiN/gatus#readme",
  author: "getployz",
  primaryKeyword: "gatus docker",
  secondaryKeywords: [
    "self host gatus",
    "gatus status page",
    "gatus docker compose",
    "gatus postgres",
    "self hosted status page",
    "uptime monitoring as code",
  ],
  title: "Self-host Gatus: a status page and uptime checks from one YAML file",
  summary: "Run Gatus on your own server: check your sites, APIs, DNS and certificates on a schedule, get alerts, and publish a status page, all from one config file.",
  about: "Gatus checks that your websites, APIs, DNS records, TCP ports and TLS certificates work, on a schedule you set, and shows the results on a clean status page with uptime and response-time history. Each check is a few lines of YAML: a URL and the conditions that must hold, such as `[STATUS] == 200`, `[RESPONSE_TIME] < 500` or `[CERTIFICATE_EXPIRATION] > 168h`. When a condition fails, Gatus alerts you on Slack, Discord, Telegram, ntfy, email, PagerDuty and about 40 other channels.\n\nIt suits teams that keep their setup in config files: every check, alert and status-page setting lives in one `config.yaml`, so there's no admin UI to click through and nothing to forget when you rebuild. The page itself is public, so your users can see what's up without asking.\n\nThis template runs the official Gatus image with a starter `config.yaml` you edit in the dashboard, and keeps the check history in PostgreSQL, so the Gatus service holds no data of its own.",
  replaces: [
    {
      name: "UptimeRobot Solo",
      url: "https://uptimerobot.com/pricing/",
      price: "$12 a month, billed yearly, for 10 monitors",
    },
    {
      name: "UptimeRobot Team",
      url: "https://uptimerobot.com/pricing/",
      price: "$39 a month, billed yearly, for 100 monitors",
    },
    {
      name: "Atlassian Statuspage Hobby",
      url: "https://www.atlassian.com/software/statuspage/pricing",
      price: "$29 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "Gatus and its PostgreSQL use a few tens of MB of memory between them. A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and fits Gatus beside your other apps.",
  },
  firstSteps: [
    "Open your Gatus address, shown on the gatus service in the dashboard. The status page opens at once, with two example checks under **Examples**: a website and a DNS lookup.",
    "In the dashboard, open the **gatus-config** config, edit `config.yaml` and deploy. Replace the examples with your own site: a `name`, its `url`, and `conditions` such as `[STATUS] == 200` and `[RESPONSE_TIME] < 1000`.",
    "Reload the status page. Your check shows up and turns green within a minute, and its uptime and response-time history fill in as it runs.",
    "Add an alert: put your Slack, Discord, ntfy or email settings under `alerting:` in the same file, add `alerts:` to a check, and deploy. Gatus messages you when the check fails and again when it recovers.",
  ],
  faqs: [
    {
      q: "Is Gatus free to self-host?",
      a: "Yes. Gatus is open source under the Apache 2.0 license, with no paid tier and no limit on checks. You pay only for the server. Its author also runs a hosted version at gatus.io, which this template doesn't need.",
    },
    {
      q: "Who can see my status page?",
      a: "Anyone with the address, which is the point of a status page. Visitors see each check's name, group, results, conditions and history, and the hostname it checks. There's no Ployz login in front of Gatus, because the page is meant for your users. To hide a check's address, add `ui: { hide-hostname: true, hide-url: true }` to it. To make the whole page private, turn on **Require Ployz login** on the gatus service's domain in the dashboard and deploy, or add Gatus's own `security:` section with basic auth or OIDC.",
    },
    {
      q: "How do I add or change checks?",
      a: "Open the **gatus-config** config on the gatus service in the dashboard, edit `config.yaml` and deploy. Every endpoint type and condition is in [Gatus's README](https://github.com/TwiN/gatus#endpoints): HTTP, TCP, UDP, DNS, TLS, WebSocket, SSH and more. If the file has a mistake, Gatus won't start, so the deploy fails and the logs on the gatus service say what's wrong; the running Gatus keeps going until you fix it.",
    },
    {
      q: "Can Gatus check my other apps on Ployz?",
      a: "Yes, by their private address, without going through the internet. Add a variable such as `APP_HOST` to the gatus service with the value `${{ my-app.PLOYZ_PRIVATE_DOMAIN }}` (the app's service name instead of `my-app`), then check `http://${APP_HOST}:3000/health` in `config.yaml`, using the app's port. Gatus fills in variables written as `${NAME}` when it starts. Add `ui: { hide-hostname: true }` to keep the private address off the public page.",
    },
    {
      q: "How do I get alerts?",
      a: "Add an `alerting:` section to `config.yaml` with the channel's settings, such as a Slack or Discord webhook URL, an ntfy topic or SMTP details for email, then add `alerts: [{ type: slack }]` (or the channel's type) to each check that should alert. Keep webhook URLs and passwords out of the file: add each as a **Sealed** variable on the gatus service and write `${NAME}` in its place. [Gatus's alerting docs](https://github.com/TwiN/gatus#alerting) list every channel and option.",
    },
    {
      q: "Where is the check history stored?",
      a: "In the template's PostgreSQL database, on the `gatus-postgres-data` volume, which Ployz snapshots every hour. Results, uptime and events survive a redeploy, and the gatus service itself keeps nothing on disk.",
    },
    {
      q: "Can I put the status page on my own domain?",
      a: "Yes. Add the domain to the gatus service in the dashboard and deploy. Ployz gets the certificate, and the page answers on both addresses.",
    },
    {
      q: "How is this different from running Gatus with Docker Compose?",
      a: "It's the setup from Gatus's PostgreSQL example: the official image, your `config.yaml` mounted at `/config` and a PostgreSQL database for the history. Ployz adds the https address and certificate, the database password, health checks and volume snapshots, and you edit the config in the dashboard instead of on the server.",
    },
    {
      q: "Gatus or Uptime Kuma?",
      a: "Both check your sites and publish a status page. Uptime Kuma is set up by clicking through its web UI and keeps its own admin account. Gatus has no admin UI: every check lives in one YAML file, which suits teams that review changes and want the same setup every time. Gatus's conditions can also check response bodies, headers and certificate expiry in one check.",
    },
    {
      q: "How do I update Gatus?",
      a: "This template pins a Gatus release, because Gatus publishes no major or minor image tags. Updates arrive as new versions of the template.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["healthchecks", "uptime-kuma", "ntfy"],
};

const gatusYml = `# Gatus reads this file when it starts. Edit it in the dashboard and deploy.
# Every option: https://github.com/TwiN/gatus#configuration
# Gatus fills in variables on the gatus service written as \${NAME}.

storage:
  type: postgres
  path: "\${DATABASE_URL}"

ui:
  title: "Status"
  header: "Status"

endpoints:
  - name: Example website
    group: Examples
    url: "https://example.org"
    interval: 1m
    conditions:
      - "[STATUS] == 200"
      - "[RESPONSE_TIME] < 1000"
      - "[CERTIFICATE_EXPIRATION] > 168h"

  - name: Example DNS lookup
    group: Examples
    url: "1.1.1.1"
    interval: 5m
    dns:
      query-name: "example.org"
      query-type: "A"
    conditions:
      - "[DNS_RCODE] == NOERROR"

# To get alerts, add a channel here and \`alerts: [{ type: slack }]\` to a check:
# alerting:
#   slack:
#     webhook-url: "\${SLACK_WEBHOOK_URL}"
`;

const version = 1;

const db = postgres("postgres", { database: "gatus" });

const app = service("gatus", {
  image: "twinproduction/gatus:v5.38.0",
  template: { id: "gatus", version },
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    GATUS_CONFIG_PATH: "/config/config.yaml",
    DATABASE_URL: db.env.DATABASE_URL,
  },
});

export default template({
  id: "gatus",
  version,
  requires: ["healthcheck_port"],
  appVersion: "5.38.0",
  name: "Gatus",
  description: "A status page and uptime checks for your sites, APIs, DNS and certificates, set up in one YAML file, with alerts and history in PostgreSQL.",
  category: "observability",
  icon: "gatus",
  services: [app, db.service],
  volumes: db.volumes,
  configs: [config("config", [{ name: "config.yaml", content: gatusYml }], [{ service: "gatus", path: "/config" }])],
  groups: [group("Gatus", ["gatus", "postgres"])],
});
