import type { TemplateMeta } from "../../src/meta.ts";
import { group, input, inputRef, ref, secret, service, template, volume } from "../../src/helpers.ts";

const version = 2;

const start = `set -eo pipefail
tools=plugins/opensearch-security/tools
if ! bash $tools/install_demo_configuration.sh -y -i -s > /tmp/security-setup.log 2>&1; then
  if grep -q "failed validation" /tmp/security-setup.log; then
    echo "OpenSearch refused the admin password as too easy to guess. Set OPENSEARCH_INITIAL_ADMIN_PASSWORD to a longer one that mixes uppercase and lowercase letters, digits and symbols, then deploy again." >&2
  else
    echo "OpenSearch's security setup failed before the first start." >&2
  fi
  rm -f /tmp/security-setup.log
  exit 1
fi
rm -f /tmp/security-setup.log
admin=$($tools/hash.sh -env OPENSEARCH_INITIAL_ADMIN_PASSWORD | tail -n 1)
dashboards=$($tools/hash.sh -env DASHBOARDS_PASSWORD | tail -n 1)
cat > config/opensearch-security/internal_users.yml <<EOF
_meta:
  type: internalusers
  config_version: 2
admin:
  hash: "$admin"
  reserved: true
  backend_roles: [admin]
  description: Admin user
kibanaserver:
  hash: "$dashboards"
  reserved: true
  description: OpenSearch Dashboards server user
EOF
export DISABLE_INSTALL_DEMO_CONFIG=true
exec ./opensearch-docker-entrypoint.sh opensearch -Ediscovery.type=single-node -Eplugins.security.ssl.http.enabled=false -Ecluster.default_number_of_replicas=0 -Etransport.host=127.0.0.1
`;

const opensearch = service("opensearch", {
  image: "opensearchproject/opensearch:3",
  template: { id: "opensearch", version },
  replaceEntrypoint: true,
  startCommand: ["bash", "-c", start],
  healthcheck: {
    command: 'curl -fsS -o /dev/null -u "kibanaserver:$DASHBOARDS_PASSWORD" "http://127.0.0.1:9200/_cluster/health?wait_for_status=yellow&timeout=1s"',
    timeoutSeconds: 300,
  },
  public: { port: 9200 },
  env: {
    OPENSEARCH_INITIAL_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    DASHBOARDS_PASSWORD: { value: secret(32), exported: true },
    OPENSEARCH_URL: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:9200", exported: true },
    DISABLE_PERFORMANCE_ANALYZER_AGENT_CLI: "true",
  },
});

const dashboards = service("dashboards", {
  image: "opensearchproject/opensearch-dashboards:3",
  startCommand: ["opensearch-dashboards", "--opensearch_security.cookie.secure=true"],
  healthcheck: {
    command: 'curl -fsS -o /dev/null -u "kibanaserver:$OPENSEARCH_PASSWORD" http://127.0.0.1:5601/api/status',
    timeoutSeconds: 300,
  },
  public: { port: 5601 },
  env: {
    OPENSEARCH_HOSTS: `["${ref("opensearch", "OPENSEARCH_URL")}"]`,
    OPENSEARCH_USERNAME: "kibanaserver",
    OPENSEARCH_PASSWORD: ref("opensearch", "DASHBOARDS_PASSWORD"),
  },
});

export default template({
  id: "opensearch",
  version,
  appVersion: "3",
  name: "OpenSearch",
  description: "A search and analytics engine with a REST API, and OpenSearch Dashboards to explore your data, both behind the security plugin's own sign-in.",
  kind: "database",
  category: "search",
  icon: "opensearch",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to OpenSearch Dashboards and the REST API as admin with this. Use at least 12 characters with no spaces, mixing uppercase and lowercase letters, digits and symbols such as - ! or #. OpenSearch refuses a password that's easy to guess.",
      minLength: 12,
      maxLength: 128,
      pattern: "[!-~]+",
    }),
  ],
  services: [opensearch, dashboards],
  volumes: [volume("opensearch-data", [{ service: "opensearch", path: "/usr/share/opensearch/data" }], { sizeGb: 20 })],
  groups: [group("OpenSearch", ["opensearch", "dashboards"])],
});

export const meta: TemplateMeta = {
  tags: ["opensearch", "search", "full-text search", "analytics", "logs", "elasticsearch alternative", "kibana alternative"],
  website: "https://opensearch.org",
  repository: "https://github.com/opensearch-project/OpenSearch",
  docs: "https://docs.opensearch.org/latest/",
  author: "getployz",
  primaryKeyword: "opensearch self hosted",
  secondaryKeywords: [
    "self host opensearch",
    "opensearch docker",
    "opensearch dashboards docker",
    "opensearch hosting",
    "elasticsearch alternative",
  ],
  title: "Self-host OpenSearch and OpenSearch Dashboards",
  summary: "Run OpenSearch and OpenSearch Dashboards on a server you rent, with the security plugin on and your own admin password. Search and analytics, no cluster bill.",
  about: "OpenSearch is a search and analytics engine, the open-source fork of Elasticsearch that the Linux Foundation now runs. You send it JSON documents over a REST API, and it answers full-text searches, filters, aggregations and vector (k-NN) queries. OpenSearch Dashboards, the fork of Kibana, lets you explore that data, build charts and dashboards, and run queries from a Dev Tools console in the browser.\n\nHosting it yourself suits you when a managed search cluster bills you by the instance hour and your app already runs on a server. This template runs one OpenSearch node with the security plugin on, so every request needs a user and password, and you choose the admin password at install. Its index lives on a volume. OpenSearch Dashboards signs you in with the same admin user, and apps in the same project reach OpenSearch over the private network.",
  replaces: [
    {
      name: "Amazon OpenSearch Service, t3.medium.search",
      url: "https://aws.amazon.com/opensearch-service/pricing/",
      price: "$0.073 an hour (about $53 a month) per node, plus storage",
    },
    {
      name: "Elastic Cloud Hosted Standard",
      url: "https://www.elastic.co/pricing",
      price: "Usage-based, billed by the hour for each deployment",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026. OpenSearch takes a 1 GB Java heap and Dashboards about 500 MB, so a 4 GB server runs a small index, while 8 GB leaves room for it to grow.",
  },
  firstSteps: [
    "Your OpenSearch Dashboards address is on the **opensearch-dashboards** service in the Ployz dashboard, and the REST API's address is on the **opensearch** service.",
    "Open the Dashboards address and sign in with the username `admin` and the admin password you chose at install. Dismiss the notice about the enhanced Discover experience, then pick a tenant: **Global** shares saved objects with other users, **Private** keeps them to yourself.",
    "Open **Dev Tools** from the menu and index your first document: `PUT books/_doc/1` with `{\"title\": \"Dune\", \"author\": \"Frank Herbert\"}`, then search it with `GET books/_search?q=dune`.",
    "To search from your app, add the variable `OPENSEARCH_URL` with `${{ opensearch.OPENSEARCH_URL }}` and sign in as a user you made under **Security**, or call the opensearch service's https address with basic auth.",
  ],
  faqs: [
    {
      q: "Is self-hosted OpenSearch free?",
      a: "Yes. OpenSearch and OpenSearch Dashboards are open source under the Apache 2.0 license, including the security plugin and the other bundled plugins, so you pay only for the server.",
    },
    {
      q: "Who can reach my OpenSearch?",
      a: "Anyone can reach both addresses, but the security plugin answers every request without a valid user and password with 401, and Dashboards shows its own sign-in page. The template removes the demo users OpenSearch ships with (such as `kibanaserver` with the password `kibanaserver`) before the first start, so only `admin`, with your password, and the server user Dashboards connects with, whose password is generated and sealed, can sign in.",
    },
    {
      q: "Why isn't the Ployz login in front of it?",
      a: "OpenSearch has its own users, roles and sign-in page from the security plugin, and apps call its REST API with a user and password, so a second sign-in in front would only get in their way.",
    },
    {
      q: "How do I add users for my apps?",
      a: "In Dashboards, open **Security**, then **Internal users**, and create a user. Under **Roles**, map it to a role such as `readall` or a role of your own limited to the indexes the app needs, then give the app that user rather than admin.",
    },
    {
      q: "How do I change the admin password?",
      a: "Sign in to Dashboards as admin, open the user menu at the top right and choose **Reset password**. OpenSearch stores users in its security index, so the new password stays across redeploys. Leave the install input as it is: OpenSearch reads it only on its very first start, though it still checks the input's strength on every deploy.",
    },
    {
      q: "Do I need to set vm.max_map_count?",
      a: "No. The template runs OpenSearch as a single node, which skips the bootstrap check that refuses to start below 262144. Ubuntu 24.04 already sets it to 1048576. On an older distribution that keeps the kernel's 65530, a very large index may log map failures; raise it on the server with `sysctl -w vm.max_map_count=262144` if it does.",
    },
    {
      q: "Does my data survive a redeploy?",
      a: "Yes. Indexes, users, roles and saved dashboards all live in OpenSearch's data, which is on the opensearch-data volume.",
    },
    {
      q: "Can I connect Logstash, Fluent Bit or Data Prepper?",
      a: "Yes. They all have an OpenSearch output that takes a URL, a user and a password. Point it at the opensearch service's https address on port 443, or at `OPENSEARCH_URL` from a service in the same project, with a user that can write the indexes it sends.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: [
    "grafana",
    "n8n",
    "meilisearch",
  ],
};
