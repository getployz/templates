# MongoDB

MongoDB is a document database for apps that store flexible, JSON-like data. This template turns on authentication and keeps your data on a persistent volume. Apps in the same project connect with `MONGO_URL` or the `MONGOHOST`, `MONGOPORT`, `MONGOUSER` and `MONGOPASSWORD` variables.

## Versions

Pick one under **Customize** when you install. Each runs that release series' newest patch release.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 9.0 (default) | `mongo:9.0` | 31 October 2031 |
| 8.0 | `mongo:8.0` | 31 October 2029 |
| 7.0 | `mongo:7.0` | 31 August 2027 |

Dates are from [MongoDB's lifecycle schedule](https://www.mongodb.com/legal/support-policy/lifecycles). The template offers major releases only, not the short-lived minor releases between them.

Don't move an existing database to another version by reinstalling over it. MongoDB upgrades data one major version at a time and can't move back once the new version's features are on. Dump the data, install the new version alongside, and restore it there.

Earlier versions of this template ran `mongo:8`, which is the 8.3 minor release today. Never switch such an install to 8.0 or 7.0, and follow MongoDB's upgrade notes before moving it to 9.0.

## What gets deployed

- **mongodb** with a generated root password and a `mongosh` ping health check.
- **mongodb-data** persistent volume mounted at `/data/db`.

## Install via CLI

```bash
ployz template install mongodb
ployz deploy
```
