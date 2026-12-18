# Apache Kafka

Apache Kafka is an open-source event log. Apps write events to topics, and Kafka keeps them on disk in order, so consumers can read them at their own pace, replay them, or share the work in consumer groups. This template runs one Kafka broker in KRaft mode for the apps in your project, and Kafka UI on an https address behind your Ployz login.

## What gets deployed

- **kafka** (`apache/kafka:4.4.0`), one broker that is also its own KRaft controller, with no ZooKeeper. It listens on port 9092 on the private network only, in plain text with no passwords. Each install generates its own cluster ID.
- **kafka-data**, a 20 GB volume holding topics, messages and consumer offsets. Messages are kept for 7 days by default.
- **kafka-ui** ([Kafka UI](https://github.com/kafbat/kafka-ui), `kafbat/kafka-ui`) on the service's public address, behind your Ployz login. Its own sign-in is off, and its cluster settings come from the service's variables, so they can't be changed from the UI.

## Install

In the Ployz dashboard, choose **Create**, pick Apache Kafka from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First run

Open the address on the kafka-ui service and choose **Continue with Ployz**. Kafka UI opens on its **Dashboard**, with the **kafka** cluster Online and one broker. Under **Topics**, add a topic, then use **Produce Message** to send one and the **Messages** tab to read it back.

## Connect your app

In the app that uses it, add a variable under the name your client reads, such as `KAFKA_BROKERS` or `KAFKA_BOOTSTRAP_SERVERS`, with the value `${{ kafka.KAFKA_BROKERS }}`. It's Kafka's private address and port, `<address>:9092`, with no TLS or SASL.

Any service on your Servers can reach the broker, since it has no passwords. Kafka has no public address: Ployz gives services https addresses, not raw TCP ports, so producers and consumers run as services in the same project.

## Settings

The kafka service turns each `KAFKA_` variable into a broker setting, so `KAFKA_LOG_RETENTION_HOURS=24` sets `log.retention.hours`. Add one in the dashboard and deploy. A topic's own settings, such as its retention, are under the topic's **Settings** in Kafka UI.

## Links

- [Kafka documentation](https://kafka.apache.org/documentation/)
- [Kafka quickstart](https://kafka.apache.org/quickstart)
- [Kafka UI](https://ui.docs.kafbat.io)
