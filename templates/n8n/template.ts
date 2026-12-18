import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["n8n", "automation", "workflows", "ai"],
  website: "https://n8n.io",
  repository: "https://github.com/n8n-io/n8n",
  docs: "https://docs.n8n.io",
  author: "getployz",
  primaryKeyword: "n8n self hosted",
  secondaryKeywords: [
    "self host n8n",
    "n8n hosting",
    "n8n docker",
    "n8n vps",
    "deploy n8n",
    "n8n queue mode",
    "n8n workers",
  ],
  title: "Self-host n8n on your own server",
  summary: "Run n8n with PostgreSQL on a server you rent, with an https address for webhooks. No execution limits, and Ployz is free on your own servers.",
  about: "n8n is a workflow automation tool. You connect apps, APIs and AI models on a canvas, and n8n runs the workflow on a schedule, from a webhook or when you click.\n\nSelf-hosting suits you if you run many workflows or long ones, since a self-hosted n8n has no execution limit and the server is the whole bill. This template stores workflows and run history in PostgreSQL and gives n8n an https address, which services like Stripe and GitHub need before they'll send webhooks.",
  replaces: [
    {
      name: "n8n Cloud Starter",
      url: "https://n8n.io/pricing/",
      price: "€20 a month, billed yearly, for 2,500 executions",
    },
    {
      name: "n8n Cloud Pro",
      url: "https://n8n.io/pricing/",
      price: "€50 a month, billed yearly",
    },
    {
      name: "Zapier Professional",
      url: "https://zapier.com/pricing",
      price: "From $19.99 a month for 750 tasks",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your n8n address, shown on the service in the dashboard, and create the owner account. The first person to sign up becomes the owner.",
    "Add credentials for the apps your workflows use. n8n encrypts them with a key the template generated for you.",
    "Build a workflow with a Webhook trigger. Its production URL uses your https address, so you can paste it into the service that calls it.",
  ],
  faqs: [
    {
      q: "Is self-hosted n8n free?",
      a: "Yes, for your own use. n8n's Sustainable Use License lets you run it for your own business or personal workflows without paying n8n. Read the [license](https://docs.n8n.io/sustainable-use-license/) before you sell n8n as a service to others. Your hosting provider bills you for the server.",
    },
    {
      q: "Do n8n webhooks work with this template?",
      a: "Yes. The template gives n8n an https address and sets `WEBHOOK_URL` to it, so webhook triggers show a URL other services can reach.",
    },
    {
      q: "How do I set the timezone for scheduled workflows?",
      a: "Pass it when you install, as in `ployz template install n8n --set TIMEZONE=Europe/Berlin`. It sets n8n's default timezone, which Schedule triggers use.",
    },
    {
      q: "When should I pick Queue with workers instead of Single?",
      a: "When executions pile up or a heavy workflow makes the editor slow. In queue mode the n8n service serves the editor and receives webhooks, puts each execution on a Redis queue, and the **n8n-worker** service runs them on two replicas, so the editor stays quick. For a few light workflows, Single is simpler and uses less memory. Pick it under **Customize** when you add the template.",
    },
    {
      q: "How do I add more workers?",
      a: "In queue mode, raise the replica count on the **n8n-worker** service in the dashboard and deploy. Every worker reads the same Redis queue and PostgreSQL database, and shares the generated encryption key, so they split the load with no other setup.",
    },
    {
      q: "Is there a limit on executions?",
      a: "n8n sets none when you host it yourself. How many workflows you can run at once depends on your server's CPU and memory.",
    },
  ],
  license: "SUL-1.0",
  licenseNote: "n8n is fair-code under the Sustainable Use License: its source is public and free for your own internal use, but it isn't OSI open source.",
  verified: "2026-12-16",
  pairsWith: [
    "n8n-mcp",
    "umami",
    "ghost",
    "grafana",
    "kokoro-fastapi",
    "whisper-asr-webservice",
    "lago",
  ],
};

import { variants } from "../../src/helpers.ts";
import { n8n } from "./n8n.ts";

export default variants({
  default: "single",
  variants: {
    single: {
      name: "Single",
      description: "One n8n service runs the editor, webhooks and every execution. Simplest, for a few light workflows.",
      spec: n8n({ workers: 0 }),
    },
    queue: {
      name: "Queue with workers",
      description: "Two workers run executions from a Redis queue, so heavy workflows don't slow the editor. Add workers as load grows.",
      spec: n8n({ workers: 2 }),
    },
  },
});
