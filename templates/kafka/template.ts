import { group, kafka, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const broker = kafka("kafka", { sizeGb: 20 });

const ui = service("ui", {
  image: "kafbat/kafka-ui:v1.5.1",
  healthcheck: { path: "/actuator/health", port: 8080, timeoutSeconds: 180 },
  public: {
    port: 8080,
    login: true,
    appAuthOff: "Kafka UI's own sign-in is off (AUTH_TYPE=DISABLED, its default), so the Ployz login is what keeps it, and the topics and messages it can read and write, yours.",
  },
  env: {
    AUTH_TYPE: "DISABLED",
    DYNAMIC_CONFIG_ENABLED: "false",
    KAFKA_CLUSTERS_0_NAME: "kafka",
    KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS: broker.env.KAFKA_BROKERS,
    LOGGING_LEVEL_IO_KAFBAT_UI: "INFO",
  },
});

export default template({
  id: "kafka",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "4.4",
  name: "Apache Kafka",
  description: "A single-node Apache Kafka broker in KRaft mode for your apps' event streams, with Kafka UI behind your Ployz login.",
  category: "development",
  icon: "kafka",
  services: [broker.service, ui],
  volumes: broker.volumes,
  groups: [group("Apache Kafka", ["kafka", "ui"])],
});

export const meta: TemplateMeta = {
  tags: ["kafka", "apache kafka", "kraft", "event streaming", "message broker", "queue", "pub/sub", "kafka ui"],
  website: "https://kafka.apache.org",
  repository: "https://github.com/apache/kafka",
  docs: "https://kafka.apache.org/documentation/",
  author: "getployz",
  primaryKeyword: "kafka docker",
  secondaryKeywords: [
    "self host kafka",
    "kafka kraft docker",
    "kafka hosting",
    "kafka ui",
    "confluent cloud alternative",
  ],
  title: "Self-host Apache Kafka in KRaft mode, with Kafka UI",
  summary: "Run Apache Kafka on a server you rent: a KRaft broker your apps stream events through over the private network, and Kafka UI behind your Ployz login.",
  about: "Apache Kafka is a distributed event log. Apps write events, such as orders, clicks or log lines, to topics, and Kafka keeps them on disk in order, so any number of consumers can read them at their own pace, replay them from the start, or share the work in consumer groups. It backs event-driven services, change data capture, stream processing and analytics pipelines, and every major language has a client.\n\nHosting it yourself suits you once a hosted Kafka costs more than the server it could share with your apps. This template runs Kafka 4.4 as one broker in KRaft mode, with no ZooKeeper, its topics on a volume so they survive a redeploy. Apps in the same project connect over the private network with one variable. Kafka UI sits beside it on an https address behind your Ployz login, where you create topics, send and read messages, and watch consumer groups.",
  replaces: [
    {
      name: "Confluent Cloud, Standard",
      url: "https://www.confluent.io/pricing/",
      price: "From about $385 a month, Confluent's estimated starting cost",
    },
    {
      name: "Amazon MSK, kafka.t3.small brokers",
      url: "https://aws.amazon.com/msk/pricing/",
      price: "About $33 a month per broker before storage",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Kafka UI's address is on the kafka-ui service in the dashboard. Open it and choose **Continue with Ployz**. Kafka UI opens on its **Dashboard**, where the **kafka** cluster shows Online with one broker.",
    "Open **Topics**, choose **Add a Topic**, name it `orders`, leave one partition and choose **Create topic**.",
    "In the `orders` topic, choose **Produce Message**, type a value such as `{\"id\": 1, \"total\": 42}` and choose **Produce Message**. Open the **Messages** tab: your message is there, at offset 0, and stays until the topic's retention (7 days) passes.",
    "Connect your app. Apps in the same project add a variable such as `KAFKA_BROKERS` with the value `${{ kafka.KAFKA_BROKERS }}`, Kafka's private address and port, give it to their client as the bootstrap servers, then deploy.",
  ],
  faqs: [
    {
      q: "Is self-hosted Kafka free?",
      a: "Yes. Apache Kafka and Kafka UI are open source under the Apache License 2.0, with no limits on topics, partitions or throughput when you host them yourself. You pay only for the server.",
    },
    {
      q: "Who can reach my Kafka?",
      a: "Only services on your private network. The broker has no public address and no passwords: any service on your Servers can connect to port 9092, so run only services you trust there. Kafka UI is on the internet, behind your Ployz login.",
    },
    {
      q: "Why is Kafka UI behind the Ployz login?",
      a: "Kafka UI can read and write every topic, and the template turns its own sign-in off, so the Ployz login is what stops anyone else from opening it. People in your Ployz organization sign in with **Continue with Ployz**. The login is set per domain: if you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "How does my app connect?",
      a: "Give your app a variable whose value is `${{ kafka.KAFKA_BROKERS }}`, under whatever name it reads, such as `KAFKA_BROKERS` or `KAFKA_BOOTSTRAP_SERVERS`. It's `<private address>:9092`, plain text with no SASL, which is what Kafka clients use as the bootstrap servers. Topics are created on first use, or ahead of time in Kafka UI.",
    },
    {
      q: "Can I connect from outside my servers?",
      a: "Not with this template. Kafka speaks its own TCP protocol, and Ployz gives services an https address, not a raw TCP port. Run your producers and consumers as services in the same project, or send and read messages by hand in Kafka UI.",
    },
    {
      q: "Do messages survive a restart?",
      a: "Yes. Topics, messages and consumer offsets live on the `kafka-data` volume (20 GB), and Kafka keeps each message for 7 days by default. Change a topic's retention in Kafka UI under the topic's **Settings**, or for every topic without a retention of its own with a `KAFKA_LOG_RETENTION_HOURS` variable on the kafka service.",
    },
    {
      q: "Can I change Kafka's settings?",
      a: "Yes. The kafka service turns each `KAFKA_` variable into a broker setting: `KAFKA_LOG_RETENTION_HOURS=24` sets `log.retention.hours`, and `KAFKA_MESSAGE_MAX_BYTES` sets `message.max.bytes`. Add one on the kafka service in the dashboard and deploy.",
    },
    {
      q: "Is it highly available?",
      a: "No. It's one broker that's also its own KRaft controller, so topics have one replica and Kafka is down while it redeploys. That suits most apps on one server. A cluster needs three brokers with their own controller quorum.",
    },
    {
      q: "Which version does it run?",
      a: "Kafka 4.4.0, the newest release. Apache publishes only full version tags, so the template moves to a new release in a new template version. Kafka 4 runs only in KRaft mode, without ZooKeeper.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 407,
    services: {
      kafka: 265,
      ui: 142,
    },
    diskMb: 1,
  },
  pairsWith: [
    "rabbitmq",
    "nats",
    "clickhouse",
    "postgres",
  ],
};
