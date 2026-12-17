# OpenSearch

OpenSearch is an open-source search and analytics engine with a REST API, and OpenSearch Dashboards is its web interface for exploring data, building dashboards and running queries. This template runs one OpenSearch node with the security plugin on and the admin password you choose at install, plus OpenSearch Dashboards.

## What gets deployed

- **opensearch** (`opensearchproject/opensearch:3`) on port `9200` with a public address for the REST API. Its health check asks `/_cluster/health` for at least yellow. New indexes get no replicas by default (`cluster.default_number_of_replicas=0`), since a single node has nowhere to put them, so the cluster stays green.
- **opensearch-dashboards** (`opensearchproject/opensearch-dashboards:3`) on port `5601` with a public address. It connects to OpenSearch as the `kibanaserver` user with a generated, sealed password, and checks `/api/status`.
- **opensearch-data** persistent volume (20 GB) for indexes, users, roles and saved objects.

## Install

In the Ployz dashboard, choose **Create**, pick OpenSearch from the templates, fill in the **Admin password**, then **Stage template** and **Deploy**. OpenSearch refuses a password that's easy to guess: use at least 12 characters mixing uppercase and lowercase letters, digits and symbols.

## First run

1. Open the address on the **opensearch-dashboards** service and sign in as `admin` with your admin password.
2. Dismiss the notice about the enhanced Discover experience, then pick a tenant: **Global** shares saved objects with every user, **Private** keeps them to you.
3. In **Dev Tools**, run `PUT books/_doc/1` with `{"title": "Dune"}`, then `GET books/_search?q=dune`.

## Security

- The security plugin is on, so every REST request needs a user and password, sent with basic auth over the https address.
- OpenSearch's demo setup adds users with well-known passwords (`kibanaserver`, `readall`, `logstash` and others). The template replaces that user list before the first start, so only `admin` and Dashboards' own `kibanaserver` user, whose password is generated, exist. Add users for your apps under **Security** in Dashboards.
- Ployz's https address terminates TLS in front of each service. Inside the private network OpenSearch serves plain HTTP on port 9200. Its node-to-node port, which trusts OpenSearch's public demo certificates, listens only inside the container (`transport.host=127.0.0.1`), since a single node talks to no other.
- OpenSearch reads the admin password only on its very first start. Change it later in Dashboards (user menu, **Reset password**), and leave the install input as it is: OpenSearch still checks its strength on every deploy.

OpenSearch keeps its own sign-in instead of the Ployz login, because apps call its REST API with their own users.

## Connect your app

In the same project, add `OPENSEARCH_URL` with `${{ opensearch.OPENSEARCH_URL }}` (its private address) and a user you created for the app. From outside, use the https address on port 443.

## Links

- [OpenSearch documentation](https://docs.opensearch.org/latest/)
- [OpenSearch Docker guide](https://docs.opensearch.org/latest/install-and-configure/install-opensearch/docker/)
- [OpenSearch on GitHub](https://github.com/opensearch-project/OpenSearch)
