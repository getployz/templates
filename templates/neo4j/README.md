# Neo4j

Neo4j is a graph database: it stores nodes and the relationships between them, and you query them with Cypher. This template runs Neo4j Community Edition with Neo4j Browser and its HTTPS query API on one address.

## What gets deployed

- **neo4j** (`neo4j:2026-community`), private, with its data on the `neo4j-data` volume at `/data`. It serves Bolt on port `7687` and HTTP (Neo4j Browser and the query API) on `7474`, and starts with 512 MB to 1 GB of heap and a 512 MB page cache.
- **neo4j-browser** (`caddy:2`), public on port `8080`. Its address is your Neo4j address: it sends WebSocket requests to Bolt and everything else to HTTP, because a Ployz service has one public address and Neo4j Browser needs both.

The `neo4j` user's password is the one you enter at install: at least 8 characters, and no `/`, which Neo4j's image can't read in its first password. It is sealed and only sets the first password when the database is created.

## First run

1. Open the address shown on the neo4j-browser service once the deploy finishes. Neo4j Browser opens on **Connect to instance** with your address filled in.
2. Pick **neo4j+s://**, enter the password for `neo4j` and choose **Connect**.
3. Run `CREATE (a:Person {name: 'Ada'})-[:KNOWS]->(b:Person {name: 'Grace'}) RETURN a, b`.

## Connecting apps

Ployz serves Neo4j on https port 443 only, so what works depends on how a client speaks Bolt:

| Client | Works | How |
|---|---|---|
| Neo4j Browser | Yes | `neo4j+s://<your address>` or `bolt+s://<your address>`, Bolt over a secure WebSocket |
| JavaScript driver in a web page | Yes | the same URLs; the browser build of the driver uses WebSockets |
| Any HTTP client | Yes | `POST https://<your address>/db/neo4j/query/v2` with basic auth, `Content-Type: application/json` and `{"statement": "…"}` |
| Python, Java, .NET, Go and Node.js drivers from outside your Servers | No | they open raw TCP to port 7687, which Ployz doesn't route to the internet |
| Any driver on your Servers, in the same environment | Yes | `bolt://<neo4j service's private address>:7687` over the private network |

## Who can reach it

Anyone with the address reaches Neo4j Browser and the query API, which both need a Neo4j user and password. Neo4j keeps its own users, so there's no Ployz login in front of it.

## Changing the password

Run `ALTER CURRENT USER SET PASSWORD FROM 'old' TO 'new'` in Neo4j Browser against the `system` database. Changing the install input later doesn't change an existing user.

## Links

- [Neo4j Docker documentation](https://neo4j.com/docs/operations-manual/current/docker/)
- [Query API](https://neo4j.com/docs/query-api/current/)
- [Cypher manual](https://neo4j.com/docs/cypher-manual/current/)
