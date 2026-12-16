import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["rabbitmq", "message broker", "amqp", "queue", "messaging"],
  website: "https://www.rabbitmq.com",
  repository: "https://github.com/rabbitmq/rabbitmq-server",
  docs: "https://www.rabbitmq.com/docs",
  author: "getployz",
  primaryKeyword: "rabbitmq docker",
  secondaryKeywords: [
    "self host rabbitmq",
    "rabbitmq hosting",
    "rabbitmq management ui",
    "deploy rabbitmq",
    "cloudamqp alternative",
  ],
  title: "Self-host RabbitMQ with the management UI",
  summary: "Run RabbitMQ, the open-source message broker, on a server you rent. AMQP queues for your apps and the management UI on an https address, with no broker bill.",
  about: "RabbitMQ is a message broker. Your apps publish messages to it and other apps consume them from queues, so work such as sending email, resizing images or processing orders happens in the background and survives a busy spike or a worker restart. It speaks AMQP 0-9-1 and 1.0, which every major language has a client for, and Celery, Symfony Messenger, MassTransit and Spring AMQP use it out of the box.\n\nHosting it yourself suits you once a hosted broker costs more than the server it could share with your apps. This template runs RabbitMQ 4.4 with the management plugin: the management UI is on an https address, where you sign in with the username and password you choose at install, and AMQP stays on your private network, where apps in the same project connect with one variable. Queues and messages are on a volume, so they survive a redeploy.",
  replaces: [
    {
      name: "CloudAMQP Sassy Squirrel (dedicated RabbitMQ)",
      url: "https://www.cloudamqp.com/plans.html",
      price: "$50 a month",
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
    "Your management UI address is on the rabbitmq service in the dashboard. Open it and sign in with the username and password you chose at install.",
    "Open **Queues and Streams**, enter a name such as `jobs` under **Add a new queue**, and choose **Add queue**.",
    "Open the `jobs` queue, type a message under **Publish message** and choose **Publish message**. Then, under **Get messages**, set **Ack Mode** to **Automatic ack** and choose **Get Message(s)**: the message comes back and leaves the queue, as it would for a consumer.",
    "Connect your app. Apps in the same project add a variable such as `AMQP_URL` with the value `amqp://${{ rabbitmq.RABBITMQ_DEFAULT_USER }}:${{ rabbitmq.RABBITMQ_DEFAULT_PASS }}@${{ rabbitmq.RABBITMQ_HOST }}:5672`, which reads RabbitMQ's private address, username and password, then deploy. If your password has characters such as `#`, `/`, `?` or `@`, give your client the parts separately instead, or percent-encode them in the URL.",
  ],
  faqs: [
    {
      q: "Is self-hosted RabbitMQ free?",
      a: "Yes. RabbitMQ is open source under the Mozilla Public License 2.0, with no message, queue or connection limits when you host it yourself. You pay only for the server.",
    },
    {
      q: "Who can reach my RabbitMQ?",
      a: "Only the management UI is on the internet, and it needs your username and password for every page and API call. AMQP (port 5672) has no public address, so only services on your private network can open AMQP connections. Signed-in users of the management UI and its HTTP API can still publish and read messages. Pick a long password, since the management UI's address is public.",
    },
    {
      q: "Why isn't the Ployz login in front of the management UI?",
      a: "RabbitMQ has its own users, and the management UI and its HTTP API sign in with them. A Ployz sign-in page on top would make you sign in twice and block scripts that use the HTTP API.",
    },
    {
      q: "How does my app connect?",
      a: "Give your app a variable such as `AMQP_URL` whose value is `amqp://${{ rabbitmq.RABBITMQ_DEFAULT_USER }}:${{ rabbitmq.RABBITMQ_DEFAULT_PASS }}@${{ rabbitmq.RABBITMQ_HOST }}:5672`. It points at RabbitMQ's private address with your username and password; it works as is when both use only letters and numbers, and otherwise needs `#`, `/`, `?`, `@` and `:` percent-encoded. Clients that take them separately read `${{ rabbitmq.RABBITMQ_HOST }}`, `${{ rabbitmq.RABBITMQ_PORT }}`, `${{ rabbitmq.RABBITMQ_DEFAULT_USER }}` and `${{ rabbitmq.RABBITMQ_DEFAULT_PASS }}`.",
    },
    {
      q: "Can I reach AMQP from outside my servers?",
      a: "Not with this template. AMQP is a TCP protocol, and Ployz gives services an https address, not a raw TCP port. Run the publishers and consumers as services in the same project, or publish over the management UI's HTTP API (`POST /api/exchanges/%2F/amq.default/publish`) with your username and password.",
    },
    {
      q: "How do I change my password or add users?",
      a: "In the management UI under **Admin** → **Users**. RabbitMQ creates your first user from the install inputs only on its first start, so changing `RABBITMQ_DEFAULT_PASS` in the dashboard later changes nothing in RabbitMQ. If you change your password in the UI, set the same value in `RABBITMQ_DEFAULT_PASS` and deploy, so apps that read `${{ rabbitmq.RABBITMQ_DEFAULT_PASS }}` keep connecting. Better, add a user for each app under **Admin** and give it its own credentials.",
    },
    {
      q: "Do messages survive a restart?",
      a: "Durable queues and persistent messages do. They live on the `rabbitmq-data` volume, along with users, virtual hosts and permissions. Quorum queues, the kind RabbitMQ recommends for important work, are always durable. A transient message in a classic queue is lost on restart, as on any RabbitMQ.",
    },
    {
      q: "Which version does it run?",
      a: "RabbitMQ 4.4, the newest release line, which RabbitMQ fixes for free until 31 July 2027. The template follows 4.4's patch releases on every deploy. RabbitMQ upgrades its data in place one minor version at a time, but can't go back.",
    },
  ],
  license: "MPL-2.0",
  verified: "2026-12-16",
  pairsWith: [
    "postgres",
    "redis",
    "n8n",
  ],
};

import { group, input, inputRef, rabbitmq, template } from "../../src/helpers.ts";

const broker = rabbitmq("rabbitmq", {
  user: inputRef("USERNAME"),
  password: inputRef("PASSWORD"),
  public: true,
  sizeGb: 10,
});

export default template({
  id: "rabbitmq",
  version: 1,
  requires: [],
  appVersion: "4.4",
  name: "RabbitMQ",
  description: "An open-source message broker for AMQP queues, with the management UI on an https address.",
  category: "development",
  icon: "rabbitmq",
  inputs: [
    input.string("USERNAME", {
      label: "Username",
      hint: "You sign in to the management UI with it, and apps connect with it.",
      required: true,
      default: "admin",
    }),
    input.secret("PASSWORD", {
      label: "Password",
      hint: "The management UI is on a public address, so pick a long one. Letters and numbers keep the AMQP URL simple. RabbitMQ sets it on its first start; change it later in the management UI.",
    }),
  ],
  services: [broker.service],
  volumes: broker.volumes,
  groups: [group("RabbitMQ", ["rabbitmq"])],
});
