# CouchDB

Apache CouchDB is a JSON document database you use over HTTP, with Mango queries, map/reduce views and two-way replication with other CouchDB servers and PouchDB. This template runs a single CouchDB node and serves its HTTP API and the Fauxton admin UI (at `/_utils/`) on an https address.

## What gets deployed

- **couchdb** (`couchdb:3`), single-node, signed in as `admin` with the password you choose at install. It answers its health check at `/_up`.
- **couchdb-data**, a 5 GB volume mounted at `/opt/couchdb/data` for the databases and `settings.ini`.
- **couchdb-settings**, a config with `single_node = true` and `n = 1`, so CouchDB creates its `_users` and `_replicator` databases on first start and keeps one copy of each shard.

Apps in the same project connect over the private network with `COUCHDB_URL` (with the admin credentials in it), or `COUCHDB_USER` and `COUCHDB_PASSWORD`. Apps and devices elsewhere use the https address on port 443.

## Access

CouchDB keeps its own users, so there's no Ployz login in front of it. Every new database is admin-only until you add members on its **Permissions** page. Create users for apps and devices in the `_users` database rather than sharing the admin password.

## Settings

Changes you make in Fauxton's **Configuration** and **Your Account**, such as CORS for a web page running PouchDB or a new admin password, are written to `/opt/couchdb/data/settings.ini` on the volume and survive redeploys. That file comes last, so a value there wins over the template's own.

## Links

- [CouchDB documentation](https://docs.couchdb.org/en/stable/)
- [Official Docker image](https://hub.docker.com/_/couchdb)
