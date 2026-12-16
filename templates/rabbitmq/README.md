# RabbitMQ

RabbitMQ is an open-source message broker. This template runs RabbitMQ 4.4 with the management plugin: the management UI on an https address, AMQP on your private network, and queues, messages and users on a volume.

## What gets deployed

- **rabbitmq** (`rabbitmq:4.4-management`) with the management UI (port `15672`) on a public address and the `rabbitmq-diagnostics check_port_connectivity` health check. AMQP (port `5672`) stays on the private network.
- **rabbitmq-data** persistent volume (10 GB) at `/var/lib/rabbitmq`.

## Sign in

Open the address on the rabbitmq service and sign in with the **Username** and **Password** you chose at install. RabbitMQ keeps its own users instead of the Ployz login, since the management UI and its HTTP API sign in with them.

RabbitMQ creates this user only on its first start, from `RABBITMQ_DEFAULT_USER` and `RABBITMQ_DEFAULT_PASS` on the rabbitmq service. Change passwords and add users in the management UI under **Admin** → **Users**. If you change your own password there, set the same value in `RABBITMQ_DEFAULT_PASS` and deploy, so apps reading it keep connecting.

## Connect your app

Apps in the same project add a variable such as `AMQP_URL` with `amqp://${{ rabbitmq.RABBITMQ_DEFAULT_USER }}:${{ rabbitmq.RABBITMQ_DEFAULT_PASS }}@${{ rabbitmq.RABBITMQ_HOST }}:5672`, which points at RabbitMQ's private address with your username and password. It works as is when both use only letters and numbers; otherwise percent-encode `#`, `/`, `?`, `@` and `:`, or give your client the parts separately. Clients that take them separately read `${{ rabbitmq.RABBITMQ_HOST }}`, `${{ rabbitmq.RABBITMQ_PORT }}`, `${{ rabbitmq.RABBITMQ_DEFAULT_USER }}` and `${{ rabbitmq.RABBITMQ_DEFAULT_PASS }}`.

AMQP has no public address, because Ployz serves https, not raw TCP ports. From outside your servers, publish through the management HTTP API, such as `POST /api/exchanges/%2F/amq.default/publish`, with your username and password.

## Install via CLI

```bash
ployz template install rabbitmq
ployz deploy
```
