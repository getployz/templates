import { group, postgres, service, template, temporal } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "temporal" });
const server = temporal("temporal", { db, adminKey: "admin", retentionDays: 7 });

const ui = service("ui", {
  image: "temporalio/ui:2.61.0",
  healthcheck: { path: "/healthz", port: 8080, timeoutSeconds: 60 },
  public: {
    port: 8080,
    login: true,
    appAuthOff: "Temporal's Web UI has no accounts of its own; it asks for a sign-in only when `TEMPORAL_AUTH_ENABLED` points it at an OIDC provider, which the template leaves off, so the Ployz login is its only sign-in.",
  },
  env: {
    TEMPORAL_ADDRESS: server.env.TEMPORAL_ADDRESS,
    TEMPORAL_DEFAULT_NAMESPACE: "default",
  },
});

export default template({
  id: "temporal",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.32",
  name: "Temporal",
  description: "Durable workflow engine for long-running jobs, retries and schedules, with its Web UI, backed by PostgreSQL.",
  category: "development",
  icon: "temporal",
  services: [server.service, server.setup, ui, db.service],
  volumes: db.volumes,
  configs: server.configs,
  groups: [group("Temporal", ["temporal", "admin", "ui", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["temporal", "workflow engine", "durable execution", "orchestration", "background jobs", "postgres"],
  website: "https://temporal.io",
  repository: "https://github.com/temporalio/temporal",
  docs: "https://docs.temporal.io/self-hosted-guide",
  author: "getployz",
  primaryKeyword: "temporal self hosted",
  secondaryKeywords: [
    "self host temporal",
    "temporal docker",
    "temporal docker compose",
    "temporal server postgres",
    "deploy temporal",
    "temporal web ui",
  ],
  title: "Self-host Temporal with PostgreSQL and the Web UI",
  summary: "Run a Temporal server on PostgreSQL with its Web UI behind your login, on a server you rent. Workers in the same project connect over the private network.",
  about:
    "Temporal is a durable execution engine. You write workflows as ordinary code in Go, Java, TypeScript, Python, .NET, PHP, Ruby or Rust, and Temporal records every step, so a workflow survives crashes, deploys and server restarts and carries on where it stopped. Retries, timeouts, timers that sleep for months and cron-style schedules come built in.\n\nIt suits teams with background jobs, payment flows, data pipelines or AI agents that must not be lost halfway. This template runs the Temporal server on PostgreSQL, a small admin service that creates and upgrades Temporal's schema, and the Temporal Web UI behind the Ployz login. Temporal's gRPC frontend stays on the private network, where your own worker services in the same project reach it.",
  replaces: [
    {
      name: "Temporal Cloud Pay-As-You-Go",
      url: "https://temporal.io/pricing",
      price: "From $50 per million actions, plus storage",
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
    "Open the Temporal UI address, shown on the temporal-ui service in the dashboard, once the deploy finishes. The first start creates Temporal's schema and the `default` namespace, which takes about a minute.",
    "Choose **Continue with Ployz** and sign in. The Web UI opens on the **Workflows** list of the `default` namespace.",
    "Add your worker to the same project as a service from your repository or image, and set its `TEMPORAL_ADDRESS` variable to `${{ temporal.TEMPORAL_ADDRESS }}`, which is the Temporal server's private gRPC address, and its namespace to `default`.",
    "Start a workflow from your worker or app. It shows up in the **Workflows** list, where you can open its event history, see each activity and retry, and cancel or terminate it.",
  ],
  faqs: [
    {
      q: "Is self-hosted Temporal free?",
      a: "Yes. Temporal's server, SDKs and Web UI are open source under the MIT license, with no limit on workflows, actions or namespaces when you run them yourself. You pay only for the server. Temporal Cloud is the paid, hosted version.",
    },
    {
      q: "How do my workers connect to Temporal?",
      a: "Over the project's private network. Deploy each worker as a service in the same project and set its Temporal address to `${{ temporal.TEMPORAL_ADDRESS }}`, which Ployz fills in with the server's private address and port 7233. If the template's service got another name, such as `temporal-2`, use that name in the reference. Connect without TLS or an API key, with namespace `default`. Every Temporal SDK reads this address in its client options, and the Go, Python and TypeScript samples also read the `TEMPORAL_ADDRESS` variable directly.",
    },
    {
      q: "Can I reach Temporal's gRPC port from my laptop?",
      a: "Not through the dashboard. Ployz publishes HTTP services on https addresses, and Temporal's frontend speaks gRPC on port 7233, so the template keeps it private. Run your workers and the apps that start workflows as services in the same project, where they reach it directly. That also keeps Temporal, which has no sign-in of its own on that port, off the internet.",
    },
    {
      q: "Who can open the Temporal Web UI?",
      a: "Only people who can sign in to your Ployz organization. The Web UI has no accounts of its own, so the template puts the Ployz login in front of it, and anyone signed in can see, signal, cancel and terminate workflows. Services running on your Servers can still reach Temporal's private address without a login, as they can for any private service, so only run code you trust in the same Cluster.",
    },
    {
      q: "How long does Temporal keep finished workflows?",
      a: "Seven days. The template creates the `default` namespace with a seven-day retention period, after which Temporal deletes a closed workflow's history. To keep history longer, create another namespace with a longer retention from your own code through the SDK's namespace API and point your workers at it.",
    },
    {
      q: "Does this template include Elasticsearch?",
      a: "No. Temporal's visibility store runs on PostgreSQL in its own `temporal_visibility` database, which supports listing and filtering workflows, custom search attributes and the Web UI's queries. Upstream's larger Docker Compose adds Elasticsearch for very high visibility volume; most self-hosted installs don't need it, and leaving it out saves about 1 GB of memory.",
    },
    {
      q: "How do I upgrade Temporal?",
      a: "Temporal is on the 1.32 line, and each deploy picks up its latest patch release. To move to a newer line, change the container image of both the temporal and temporal-admin services to the same new version, such as `temporalio/server:1.33` and `temporalio/admin-tools:1.33`, and deploy. The temporal-admin service upgrades the schema before the server starts. Temporal supports upgrading one minor version at a time, so step through each line in turn.",
    },
  ],
  license: "MIT",
  verified: "2026-12-17",
  pairsWith: ["n8n", "postiz", "grafana"],
};
