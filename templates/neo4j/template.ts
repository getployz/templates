import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["neo4j", "graph-database", "cypher", "database", "knowledge-graph", "graphrag"],
  website: "https://neo4j.com",
  repository: "https://github.com/neo4j/neo4j",
  docs: "https://neo4j.com/docs/operations-manual/current/docker/",
  author: "getployz",
  primaryKeyword: "neo4j self hosted",
  secondaryKeywords: [
    "self host neo4j",
    "neo4j docker",
    "neo4j community edition",
    "neo4j hosting",
    "neo4j browser",
  ],
  title: "Self-host Neo4j Community Edition on your own server",
  summary: "Run Neo4j, the graph database, on a server you rent, with Neo4j Browser and its HTTPS query API on one address, signed in with the password you pick.",
  about: "Neo4j is a graph database. It stores your data as nodes and the relationships between them, and you query it with Cypher, a language built for following those relationships: friends of friends, the shortest route, what links two accounts. It's used for recommendations, fraud detection, network and IT maps, and knowledge graphs for GraphRAG and AI agents.\n\nThis template runs Neo4j Community Edition with its data on a volume, and puts Neo4j Browser on an https address. Browser connects to the database over that same address, using Bolt over a secure WebSocket, and your apps and scripts can run Cypher over HTTPS with Neo4j's query API. You pick the password for the `neo4j` user at install.",
  replaces: [
    {
      name: "Neo4j AuraDB Professional",
      url: "https://neo4j.com/pricing/",
      price: "$0.09 per GB of memory an hour, about $66 a month for the smallest 1 GB instance",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Neo4j uses about 2 GB of memory as set up here.",
  },
  firstSteps: [
    "Open the address shown on the neo4j-browser service in the dashboard once the deploy finishes. Neo4j Browser opens on **Connect to instance**, with your address filled in.",
    "Pick **neo4j+s://** as the protocol, enter the password you chose at install for the user `neo4j`, and choose **Connect**.",
    "Type `CREATE (a:Person {name: 'Ada'})-[:KNOWS]->(b:Person {name: 'Grace'}) RETURN a, b` in the editor and press Ctrl+Enter (Cmd+Enter on a Mac). Browser draws the two nodes and their relationship.",
    "Query it from anywhere over HTTPS: send `POST /db/neo4j/query/v2` to your address with the user `neo4j` and your password, the header `Content-Type: application/json`, and a body such as `{\"statement\": \"MATCH (p:Person) RETURN p.name\"}`.",
  ],
  faqs: [
    {
      q: "Is self-hosted Neo4j free?",
      a: "Yes. Neo4j Community Edition is open source under the GPLv3, with no limit on nodes, relationships or queries, so you pay only for the server. Clustering, role-based access, hot backups and more than one user database are in Neo4j's paid Enterprise Edition.",
    },
    {
      q: "Can my app connect with a Neo4j driver?",
      a: "It depends on the driver. Ployz serves this Neo4j on https port 443, and Bolt travels there over a secure WebSocket. Neo4j Browser and the JavaScript driver running in a web page use that, with `neo4j+s://<your address>` (or `bolt+s://`), and work. The Python, Java, .NET, Go and Node.js drivers open a raw TCP connection on port 7687 instead, which Ployz doesn't route to the internet, so they fail with \"Unable to retrieve routing information\". Call the HTTPS query API from those apps, or run the app on your Servers in the same environment and connect to `bolt://<neo4j service's private address>:7687` over the private network.",
    },
    {
      q: "How do I run Cypher over HTTP?",
      a: "Send `POST https://<your address>/db/neo4j/query/v2` with basic auth for `neo4j` and your password, the header `Content-Type: application/json`, and a body like `{\"statement\": \"MATCH (n) RETURN count(n)\", \"parameters\": {}}`. Neo4j answers with the columns and rows in JSON. Without the password it answers 401.",
    },
    {
      q: "Who can open my Neo4j?",
      a: "Anyone with the address reaches Neo4j Browser, but it shows nothing until they sign in with a Neo4j user and password, and the query API refuses requests without them. Neo4j keeps its own users, so there's no Ployz login in front of it: drivers and scripts sign in with Neo4j credentials.",
    },
    {
      q: "How do I change the password?",
      a: "Run `ALTER CURRENT USER SET PASSWORD FROM 'old' TO 'new'` in Neo4j Browser, connected to the `system` database. The password input only sets the first password, when the database is created; changing it afterwards doesn't change the user.",
    },
    {
      q: "How much memory does Neo4j use?",
      a: "The template gives Neo4j 512 MB to 1 GB of heap and a 512 MB page cache, about 2 GB in all, so it fits a 4 GB server beside other apps. For a bigger graph, raise `NEO4J_server_memory_heap_max__size` and `NEO4J_server_memory_pagecache_size` on the neo4j service and deploy. Neo4j runs fastest when the page cache holds the whole store.",
    },
    {
      q: "Where does Neo4j keep my data?",
      a: "In the neo4j-data volume on your Server, mounted at `/data`. The neo4j-browser service only forwards requests and keeps nothing.",
    },
  ],
  license: "GPL-3.0-only",
  verified: "2026-12-17",
  pairsWith: ["n8n", "dify", "langflow"],
};

import { config, group, input, inputRef, ref, service, template, volume } from "../../src/helpers.ts";

const version = 2;

const neo4j = service("neo4j", {
  image: "neo4j:2026-community",
  template: { id: "neo4j", version },
  startCommand: ["sh", "-c", 'NEO4J_AUTH="neo4j/$INITIAL_PASSWORD" exec /startup/docker-entrypoint.sh neo4j'],
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:7474/"], timeoutSeconds: 180 },
  env: {
    INITIAL_PASSWORD: inputRef("PASSWORD"),
    NEO4J_server_bolt_advertised__address: `${ref("browser", "PLOYZ_PUBLIC_DOMAIN")}:443`,
    NEO4J_server_memory_heap_initial__size: "512m",
    NEO4J_server_memory_heap_max__size: "1g",
    NEO4J_server_memory_pagecache_size: "512m",
  },
});

const browser = service("browser", {
  image: "caddy:2",
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:2019/config/"], timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    NEO4J_HTTP: `${ref("neo4j", "PLOYZ_PRIVATE_DOMAIN")}:7474`,
    NEO4J_BOLT: `${ref("neo4j", "PLOYZ_PRIVATE_DOMAIN")}:7687`,
  },
});

const caddyfile = `:8080 {
\t@bolt header_regexp Upgrade (?i)^websocket$
\treverse_proxy @bolt {$NEO4J_BOLT}
\treverse_proxy {$NEO4J_HTTP} {
\t\theader_up X-Forwarded-Proto https
\t\theader_up X-Forwarded-Port 443
\t}
}
`;

export default template({
  id: "neo4j",
  version,
  appVersion: "2026",
  name: "Neo4j",
  description: "Neo4j Community Edition, the graph database, with Neo4j Browser and its query API on one https address.",
  kind: "database",
  category: "database",
  icon: "neo4j",
  inputs: [
    input.secret("PASSWORD", {
      label: "Password for the neo4j user",
      hint: "At least 8 characters, any except a slash (/). You sign in to Neo4j Browser and connect your apps as neo4j with this password.",
      minLength: 8,
      pattern: "[^/]+",
    }),
  ],
  services: [neo4j, browser],
  volumes: [volume("neo4j-data", [{ service: "neo4j", path: "/data" }], { sizeGb: 10 })],
  configs: [config("browser-config", [{ name: "Caddyfile", content: caddyfile }], [{ service: "browser", path: "/etc/caddy" }])],
  groups: [group("Neo4j", ["neo4j", "browser"])],
});
