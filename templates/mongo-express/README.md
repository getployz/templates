# mongo-express

mongo-express is a lightweight web admin for MongoDB. You browse databases and collections, page through and edit documents as JSON, manage indexes, and import or export collections from your browser. This template runs mongo-express from its official Docker image, behind your Ployz login.

## What gets deployed

- **mongo-express** (`mongo-express:1.0`), public on port `8081`, checked at `/status`. It has no volume.
- **settings** config, mounted at `/etc/mongo-express-ployz`: `config.js`, copied into the app at each start. It turns your `DATABASE_URL_<NAME>` variables into mongo-express's connections.

There's no database in this template: mongo-express connects to the MongoDB services you already run, such as the mongodb template or the database of an app template.

## Signing in

mongo-express sits behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. Its own basic-auth password is off, so every member of your Ployz organization can open it.

mongo-express signs in to each database with the user and password in its URL, and it connects only to the URLs you hand it, so nobody can point it at another host on your private network.

The Ployz login guards mongo-express's public address. mongo-express's private address is reachable from every service on your Servers, and through it they can open each listed database without its password, so run only services you trust there.

## Connecting to your databases

A database's generated password is sealed: the dashboard never shows it, so you can't type it into a form. Instead, each variable on the mongo-express service named `DATABASE_URL_<NAME>` holding a `mongodb://` or `mongodb+srv://` URL becomes a connection, signed in with that URL's user and password.

| Database | Variable on the mongo-express service |
| --- | --- |
| MongoDB service `mongodb` | `DATABASE_URL_MONGODB` = `${{ mongodb.MONGO_URL }}` |
| A MongoDB outside the environment | `DATABASE_URL_SHOP` = `mongodb://user:password@host:27017/shop?authSource=admin` |

Names use capital letters, digits and underscores. A URL with no database, like the mongodb template's `MONGO_URL`, shows every database on that server and its server stats; a URL that names one shows only that database. With more than one variable, each database is listed as `<name>_<database>`, with `<name>` in lower case.

Until there's a variable, mongo-express's address shows a page saying how to add one. mongo-express connects to every URL when it starts, so a URL it can't reach keeps it from starting: check the service's logs if a deploy doesn't come up after you add one.

Every member of your organization can open every database you add, with that database's user, so add only databases everyone may open.

## First run

1. Add mongo-express to the environment that runs your MongoDB, from **Create** → **Template** on its canvas, and deploy.
2. On the mongo-express service's **Variables**, choose **New Variable**: key `DATABASE_URL_MONGODB`, value `${{ mongodb.MONGO_URL }}` (with your MongoDB service's name in place of `mongodb`). Deploy, and confirm that mongo-express may read the database's password.
3. Open the mongo-express service's address in the Ployz dashboard and choose **Continue with Ployz**.
4. Create a database, open it, create a collection, and choose **New Document** to add a document.

## Data

mongo-express keeps nothing of its own; your MongoDB holds the data. Exports download to your browser.

## Mail

mongo-express sends no mail.

## Links

- [mongo-express on GitHub](https://github.com/mongo-express/mongo-express)
- [The mongo-express Docker image](https://hub.docker.com/_/mongo-express)
