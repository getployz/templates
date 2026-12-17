# Hasura GraphQL Engine

Hasura GraphQL Engine serves an instant GraphQL API over your PostgreSQL tables, with role-based permissions, subscriptions and event triggers. This template self-hosts the open-source GraphQL Engine v2 and its console on PostgreSQL.

## What gets deployed

- **hasura** (`hasura/graphql-engine:v2.51.10-ce`, the Community Edition image with only the open-source parts) on port `8080`, public, with its web console on. Its health check is Hasura's `/healthz`. Your tables, permissions and the rest of Hasura's metadata live in PostgreSQL, so it has no volume.
- **postgres** (PostgreSQL), the database Hasura serves as **default** and keeps its metadata in.

## Install inputs

- **Admin secret** (Sealed): opens the console, and admin tools send it as the `x-hasura-admin-secret` header. Requests without it are refused until you set up JWT or webhook sign-in.

## First sign-in

Open your Hasura address from the hasura service in the Ployz dashboard and enter the admin secret. Hasura keeps its own access control and your apps call the same address, so there's no Ployz login in front of it.

## Connect an app

Send GraphQL requests to your Hasura address plus `/v1/graphql`. Give apps a JWT from your auth provider (set `HASURA_GRAPHQL_JWT_SECRET` on the hasura service) or a webhook (`HASURA_GRAPHQL_AUTH_HOOK`), and permissions per role under each table's **Permissions** tab. Keep the admin secret on servers you control.

## Links

- [Hasura v2 documentation](https://hasura.io/docs/2.0/index/)
- [Hasura on GitHub](https://github.com/hasura/graphql-engine)
- [Hasura Docker image](https://hub.docker.com/r/hasura/graphql-engine)
