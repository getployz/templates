import { group, input, inputRef, nats, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const server = nats("nats", { password: inputRef("PASSWORD"), public: true, sizeGb: 10, configKey: "settings" });

export default template({
  id: "nats",
  version: 1,
  requires: ["healthcheck_port"],
  appVersion: "2.15",
  name: "NATS",
  description: "A lightweight messaging server with JetStream streams, key-value buckets and WebSocket access over https.",
  category: "development",
  icon: "nats",
  inputs: [
    input.secret("PASSWORD", {
      label: "Password",
      hint: "At least 16 characters: letters, numbers, dashes (-) and underscores (_), starting with a letter. You and your apps sign in as admin with it, so save it in your password manager.",
      minLength: 16,
      maxLength: 128,
      pattern: "[A-Za-z][A-Za-z0-9_-]*",
    }),
  ],
  services: [server.service],
  volumes: server.volumes,
  configs: server.configs,
  groups: [group("NATS", ["nats"])],
});

export const meta: TemplateMeta = {
  tags: ["nats", "jetstream", "message broker", "pub/sub", "queue", "messaging", "key-value", "websocket"],
  website: "https://nats.io",
  repository: "https://github.com/nats-io/nats-server",
  docs: "https://docs.nats.io",
  author: "getployz",
  primaryKeyword: "nats docker",
  secondaryKeywords: [
    "nats jetstream docker",
    "self host nats",
    "nats server hosting",
    "synadia cloud alternative",
    "nats websocket",
  ],
  title: "Self-host NATS with JetStream",
  summary: "Run NATS, the open-source messaging server, with JetStream on a server you rent: pub/sub, durable streams and key-value buckets, with WebSocket over https.",
  about: "NATS is a messaging server. Services publish messages to subjects such as `orders.created`, and any service subscribed to that subject gets them, so parts of your system talk without knowing each other's addresses. JetStream, built into the same server, keeps messages in streams on disk, so consumers can read them later, replay them, or share the work as a queue. It also offers key-value buckets and an object store. Clients exist for Go, JavaScript, Python, Rust, Java, .NET and more.\n\nHosting it yourself suits you once a hosted message broker costs more than the server it could share with your apps. This template runs NATS 2.15 with JetStream on and a password you choose at install. Apps in the same project connect over the private network with one variable, and your laptop, browsers and code outside your servers connect over WebSocket on an https address. Streams and buckets are on a volume, so they survive a redeploy.",
  replaces: [
    {
      name: "Synadia Cloud, Starter",
      url: "https://www.synadia.com/cloud",
      price: "$49 a month",
    },
    {
      name: "CloudAMQP Sassy Squirrel (dedicated RabbitMQ)",
      url: "https://www.cloudamqp.com/plans.html",
      price: "$50 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "NATS shows Online on the nats service in the dashboard once it answers its health check. Its address on the service is for NATS clients over WebSocket, not a web page, so a browser shows only an error there.",
    "On your laptop, install the NATS command-line tool (`nats`, from [github.com/nats-io/natscli](https://github.com/nats-io/natscli)) and save your server: `nats context save ployz --server wss://<your address> --user admin --password <your password> --select`, with the address from the dashboard and the password you chose at install.",
    "Create a stream that keeps every message sent to `jobs.*`: `nats stream add jobs --subjects 'jobs.*' --defaults`. Publish one with `nats pub jobs.email 'hello'`, then read it back with `nats stream get jobs --last-for jobs.email`. The message stays in the stream until you delete it.",
    "Connect your app. Apps in the same project add a variable such as `NATS_URL` with the value `${{ nats.NATS_URL }}`, a `nats://` URL with the username, password and NATS's private address, then deploy.",
  ],
  faqs: [
    {
      q: "Is self-hosted NATS free?",
      a: "Yes. The NATS server is open source under the Apache License 2.0, a CNCF project, with no limits on messages, streams or connections when you host it yourself. You pay only for the server.",
    },
    {
      q: "Who can reach my NATS?",
      a: "Every connection needs the username `admin` and your password. Apps in your project connect over the private network on port 4222. The public https address carries NATS over WebSocket, so anyone on the internet can try to sign in there; pick a long password. NATS's monitoring endpoints on port 8222 stay private.",
    },
    {
      q: "Why isn't the Ployz login in front of NATS?",
      a: "NATS clients sign in with NATS's own username and password, and they aren't browsers that could pass a Ployz sign-in page. The Ployz login would block every client.",
    },
    {
      q: "How does my app connect?",
      a: "Give your app a variable whose value is `${{ nats.NATS_URL }}`, under whatever name it reads, usually `NATS_URL`. It's `nats://admin:<password>@<private address>:4222`. Clients that take the parts separately read `${{ nats.NATS_HOST }}`, `${{ nats.NATS_PORT }}`, `${{ nats.NATS_USER }}` and `${{ nats.NATS_PASSWORD }}`.",
    },
    {
      q: "Can I connect from outside my servers?",
      a: "Yes, over WebSocket. Point a NATS client at `wss://<your address>` with the username `admin` and your password. The `nats` command-line tool, the Go, Rust and .NET clients and nats.js in browsers and Node.js all speak WebSocket. Plain `nats://` on port 4222 isn't public, because Ployz gives services an https address, not a raw TCP port.",
    },
    {
      q: "Do messages survive a restart?",
      a: "Messages in a JetStream stream with file storage, the default, do, and so do key-value buckets and object stores. They live on the `nats-data` volume. Plain pub/sub messages outside a stream go only to subscribers connected at that moment, as on any NATS.",
    },
    {
      q: "How do I change the password?",
      a: "Set a new value for `NATS_PASSWORD` on the nats service in the dashboard and deploy. NATS reads it on every start, so the new password works at once, and apps that read `${{ nats.NATS_PASSWORD }}` or `${{ nats.NATS_URL }}` pick it up when they're redeployed. Keep to letters, numbers, `-` and `_`, starting with a letter: NATS reads the password through its config file and fails to start on some other values.",
    },
    {
      q: "Can I add more users or accounts?",
      a: "Not from the dashboard. The template has one user, `admin`, with full access. To add users with their own permissions or accounts, edit `nats.conf` in the template's settings config on the nats service and deploy; NATS's docs describe the `authorization` and `accounts` blocks.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: [
    "rabbitmq",
    "redis",
    "postgres",
    "dragonfly",
  ],
};
