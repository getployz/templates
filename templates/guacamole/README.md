# Apache Guacamole

Apache Guacamole is a clientless remote desktop gateway: add your machines once, then open RDP, VNC, SSH and telnet sessions to them from any browser, with no client to install. This template runs Guacamole with PostgreSQL.

## What gets deployed

- **guacamole** (`guacamole/guacamole`) on port `8080`, public: the web app you sign in to, with Guacamole's `/api/languages` health check. Before each deploy it creates Guacamole's tables in PostgreSQL if they don't exist yet, from the schema in the image. It keeps nothing on disk.
- **guacd** (`guacamole/guacd`), private: the proxy that makes the RDP, VNC, SSH and telnet connections to your machines and streams them to the web app. Its health check asks guacd itself for an answer over the Guacamole protocol. It logs at `warning`; set its `LOG_LEVEL` variable to `info` or `debug` and deploy while you troubleshoot a connection.
- **postgres** for users, groups, connections and connection history.

Guacamole's brute-force protection bans an address for 5 minutes after 5 failed sign-ins; the template passes it each visitor's real address, and asks for passwords of at least 12 characters.

## First sign-in

Open your Guacamole address from the guacamole service in the Ployz dashboard and sign in as `guacadmin` with the password `guacadmin`. Guacamole makes you choose a new password before it lets you in. Do it right after the deploy: until you do, anyone who finds the address can.

Guacamole keeps its own accounts, so there's no Ployz login in front of it. Give each person their own account under **Settings** → **Users**. For two-factor sign-in, add `TOTP_ENABLED` with the value `true` to the guacamole service and deploy; everyone then enrolls an authenticator app at their next sign-in.

## Your first connection

1. Open the menu under your name, choose **Settings** → **Connections** → **New Connection**.
2. Name it, pick the protocol, and under **Parameters** fill in the hostname, port, username and password of the machine. Choose **Save**.
3. Go back **Home** and click the connection. Press Ctrl+Alt+Shift inside a session for the clipboard, file transfer and sharing menu.

guacd connects from your server, so the machine must be reachable from it: a public address (allow only your server's IP in the machine's firewall), or a service in the same Ployz project by its private address.

## Good to know

- Guacamole sends no email, so a forgotten password is reset by another administrator under **Settings** → **Users**.
- OpenID Connect, SAML and LDAP sign-in are turned on by adding their variables, from the [Guacamole manual](https://guacamole.apache.org/doc/gug/), to the guacamole service. Before you do, create a Guacamole administrator with the username your identity provider sends, or set `POSTGRESQL_AUTO_CREATE_ACCOUNTS` to `true`, because single sign-on replaces the `guacadmin` form. `EXTENSION_PRIORITY` set to `*, openid` keeps the password form next to it.
- Screen recordings of sessions aren't set up. Connection history is under **Settings** → **History**.

## Links

- [Guacamole manual](https://guacamole.apache.org/doc/gug/)
- [Guacamole with Docker](https://guacamole.apache.org/doc/gug/guacamole-docker.html)
- [guacamole-client on GitHub](https://github.com/apache/guacamole-client)
