# Etherpad

[Etherpad](https://etherpad.org) is a real-time collaborative text editor. Everyone on a pad types into the same document at once, each in their own author colour, with a chat beside the text, a timeslider that replays the pad's history, and import and export to Word, PDF, HTML and text. This template self-hosts it for your team, with its pads in PostgreSQL.

## What gets deployed

- **etherpad** (`etherpad/etherpad:3`) on port `9001`, public behind the Ployz login, with a health check on Etherpad's own `/health`. It has no volume: pads, their history, chat and Etherpad's session keys live in PostgreSQL.
- **postgres** (`postgres()`), private, with its data on a volume.

## Install input

- **Admin password** (at least 12 characters): the password of the `admin` user on Etherpad's admin page, `/admin`. It's stored Sealed, and you can change it from the etherpad service's variables and deploy.

## First visit

Open your Etherpad address from the etherpad service in the Ployz dashboard and choose **Continue with Ployz**. Etherpad has no accounts of its own, so its home page opens straight away. Choose **Generate random pad name** and start writing, then send the pad's address to a colleague in your Ployz organization to write together.

The admin page is at `/admin` on the same address: sign in as `admin` with your admin password to list, search and delete pads, or send a message to everyone on every open pad.

## Who can reach it

Only members of your Ployz organization. Etherpad's pads have no accounts: whoever reaches Etherpad can create pads and open any pad by name. So the template puts the Ployz login on the address, and leaves Etherpad's own `REQUIRE_AUTHENTICATION` off so nobody signs in twice. Only `/admin` asks for Etherpad's admin password as well. The login is set per domain, so turn on **Require Ployz login** on any custom domain you add.

## What the template changes

- `TRUST_PROXY` is on, because Ployz's proxy terminates https in front of Etherpad, and `PUBLIC_URL` is the service's public address, for link previews.
- `SSO_ISSUER` and the admin redirect use the service's public address, so the admin sign-in works on it. Etherpad's sign-in client secrets are generated at install.
- The admin page's settings editor and plugin catalogue are off (`SHOW_SETTINGS_IN_ADMIN_PAGE`, `PRIVACY_PLUGIN_CATALOG`). Both write files inside the container, which the next deploy resets. Change settings through the etherpad service's variables instead; Etherpad's [Docker documentation](https://github.com/ether/etherpad/blob/develop/doc/docker.md) lists them.

## Links

- [Etherpad on GitHub](https://github.com/ether/etherpad)
- [Etherpad documentation](https://docs.etherpad.org)
- [Docker image settings](https://github.com/ether/etherpad/blob/develop/doc/docker.md)
