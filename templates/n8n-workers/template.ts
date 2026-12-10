import type { TemplateMeta } from "../../src/meta.ts";
import { n8n } from "../n8n/n8n.ts";

export const meta: TemplateMeta = {
  tags: ["n8n", "automation", "workflows", "queue", "workers", "redis"],
  website: "https://n8n.io",
  repository: "https://github.com/n8n-io/n8n",
  docs: "https://docs.n8n.io/hosting/scaling/queue-mode/",
  author: "getployz",
  primaryKeyword: "n8n queue mode",
  secondaryKeywords: [
    "n8n workers",
    "n8n scaling",
    "n8n redis",
    "self host n8n workers",
    "n8n queue mode docker",
  ],
  title: "Self-host n8n in queue mode with workers",
  summary: "Run n8n with workers, Redis and PostgreSQL on servers you rent. Workers run your workflows, so the editor stays quick, and you add workers as load grows.",
  about: "n8n is a workflow automation tool. You connect apps, APIs and AI models on a canvas, and n8n runs the workflow on a schedule, from a webhook or when you click.\n\nIn queue mode the main n8n process serves the editor and receives webhooks, then puts each execution on a Redis queue. Workers take executions off the queue and run them, so a burst of webhooks or one heavy workflow doesn't slow the editor, and you scale by adding workers. This template starts two workers, with PostgreSQL for workflows and run history.",
  replaces: [
    {
      name: "n8n Cloud Pro",
      url: "https://n8n.io/pricing/",
      price: "$50 a month, billed annually, with no queue mode",
    },
    {
      name: "n8n Business",
      url: "https://n8n.io/pricing/",
      price: "$800 a month, billed annually, the first plan that lists queue mode",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your n8n address, shown on the **n8n** service in the dashboard.",
    "Create the n8n owner account. The first person to sign up becomes the owner.",
    "Build a workflow with a Webhook trigger and **Publish** it. Its production URL uses your https address, so you can paste it into the service that calls it.",
    "Call the webhook, then open **Executions** in n8n. Each run was picked up by a worker; the **n8n-worker** service's logs in the dashboard show which one.",
  ],
  faqs: [
    {
      q: "When do I need workers instead of plain n8n?",
      a: "When executions pile up or a heavy workflow makes the editor slow. Workers run executions in their own processes, so the editor and webhook intake stay quick. For a few light workflows, the plain n8n template is simpler and uses less memory.",
    },
    {
      q: "How do I add more workers?",
      a: "Raise the replica count on the **n8n-worker** service in the dashboard and deploy. Every worker reads the same Redis queue and PostgreSQL database, so they share the load with no other setup.",
    },
    {
      q: "Do manual test runs use the workers too?",
      a: "Yes. The template sets `OFFLOAD_MANUAL_EXECUTIONS_TO_WORKERS`, so runs you start from the editor go through the queue like production runs, which is how n8n 3 always behaves.",
    },
    {
      q: "Who can open my n8n?",
      a: "Anyone can reach the address, and n8n's own login protects the editor: the owner account you create on first visit, plus anyone you invite. Webhooks, forms and MCP triggers are public so other services can call them. Workers have no public address.",
    },
    {
      q: "Is self-hosted n8n free?",
      a: "Yes, for your own use, including queue mode. n8n's Sustainable Use License lets you run it for your own business or personal workflows without paying n8n. Read the [license](https://docs.n8n.io/sustainable-use-license/) before you sell n8n as a service to others.",
    },
  ],
  pairsWith: [
    "n8n",
    "grafana",
  ],
};

export default n8n({
  id: "n8n-workers",
  version: 1,
  workers: 2,
  ployzLogin: false,
  name: "n8n with workers",
  description: "n8n in queue mode: the editor and webhooks on one service, executions on workers, with Redis and PostgreSQL.",
});
