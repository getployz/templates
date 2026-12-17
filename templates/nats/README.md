# NATS

NATS is an open-source messaging server. Services publish messages to subjects and any service subscribed to them gets them. JetStream, built in, keeps messages in streams on disk and adds key-value buckets and an object store. This template runs one NATS server with JetStream, a password you choose at install, and WebSocket access on an https address.

## What gets deployed

- **nats** (`nats:2.15`) with JetStream on and a health check on its monitoring endpoint. Clients sign in as `admin` with your password.
  - Port 4222 (NATS protocol) on the private network, for apps in the same project.
  - WebSocket on the service's public https address, for your laptop, browsers and code outside your servers.
  - Port 8222 (monitoring) on the private network only.
- **nats-data**, a 10 GB volume mounted at `/data`, holding JetStream's streams, key-value buckets and object stores.
- **nats-settings**, a config holding `nats.conf`. It reads the username and password from the service's variables.

## Install

In the Ployz dashboard, choose **Create**, pick NATS from the templates, enter a password, then **Stage template** and **Deploy**. The password needs at least 16 characters: letters, numbers, `-` and `_`, starting with a letter. NATS reads it through its config file, which fails to start on some other values, such as one made only of digits.

## Connect your app

In the app that uses it, add a variable under the name your app reads, usually `NATS_URL`, with the value `${{ nats.NATS_URL }}`. It's a `nats://` URL with the username, password and NATS's private address. `NATS_HOST`, `NATS_PORT`, `NATS_USER` and `NATS_PASSWORD` are there too for clients that take the parts separately.

## Connect from your laptop

Point any NATS client that speaks WebSocket at `wss://<your address>`, the address on the nats service in the dashboard, with the username `admin` and your password. With the [`nats` command-line tool](https://github.com/nats-io/natscli):

```bash
nats context save ployz --server wss://<your address> --user admin --password <your password> --select
nats stream add jobs --subjects 'jobs.*' --defaults
nats pub jobs.email 'hello'
nats stream get jobs --last-for jobs.email
```

## Links

- [NATS docs](https://docs.nats.io)
- [JetStream](https://docs.nats.io/nats-concepts/jetstream)
- [WebSocket configuration](https://docs.nats.io/running-a-nats-service/configuration/websocket)
