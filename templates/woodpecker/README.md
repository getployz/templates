# Woodpecker CI

Woodpecker is a lightweight CI/CD engine, a community fork of Drone CI. A `.woodpecker.yaml` file in a repository says what to run, and Woodpecker runs it on every push, pull request, tag or schedule and reports the result to your forge. This template runs the Woodpecker server and one agent for the Forgejo or Gitea you already have, and signs you in with your forge account.

## What gets deployed

- **woodpecker** (`woodpeckerci/woodpecker-server:v3-alpine`) on port `8000`, public, with Woodpecker's own `/healthz` check. It keeps repositories, pipelines, logs, secrets and users in SQLite on the `woodpecker-data` volume (5 GB) at `/var/lib/woodpecker`. Agents reach it privately on port `9000` with a generated agent secret.
- **agent** (`woodpeckerci/woodpecker-agent:v3-alpine`), private, which runs up to two workflows at a time with Woodpecker's local backend. It installs `git` and `git-lfs` with `apk` when it starts, which the clone step needs, and keeps nothing.
- **woodpecker-start**, a config with the start script for the server, mounted at `/etc/woodpecker-start`.

## Install

You need a Forgejo or Gitea that your Servers can reach over the internet; the Forgejo and Gitea templates work. In your forge, open your avatar → **Settings** → **Applications** → **New access token**, set **user** to **Read and write**, and choose **Generate token**.

In the Ployz dashboard, choose **Create**, pick Woodpecker CI from the templates, pick your **Forge**, fill in its **Forge address** (such as `https://git.example.com`) and paste the **Forge access token**, then **Stage template** and **Deploy**.

On its first start the server uses the token to read your forge username and to create an OAuth app named **Woodpecker CI (https://…)** under your forge account, with Woodpecker's `/authorize` address as its redirect. It saves the app's ID and secret on its volume and starts from them after that, even when the forge is down or the token is revoked. Your forge user becomes Woodpecker's admin. If the app is deleted in your forge, or Woodpecker's address changes, the next start registers a new one, which needs the token to still work.

## First run

1. Open your Woodpecker address from the woodpecker service in the dashboard, choose **Sign in to Woodpecker with** your forge's address, then **Authorize Application** in your forge.
2. Choose **Add repository** and **Enable** a repository. Woodpecker adds a webhook to it.
3. Push a `.woodpecker.yaml`:

   ```yaml
   steps:
     - name: test
       image: sh
       commands:
         - apk add --no-cache nodejs npm
         - npm ci
         - npm test
   ```

Woodpecker keeps its own sessions and signs people in through your forge, and webhooks from the forge must reach it, so there's no Ployz login in front of it.

## How steps run

Woodpecker's usual Docker backend runs each step in its own container, which needs the Docker socket. Ployz doesn't give a container the Docker socket, so the agent uses the [local backend](https://woodpecker-ci.org/docs/administration/configuration/backends/local): steps are shell scripts run inside the agent's Alpine Linux container, `image:` names the shell (`sh`), and pipeline `services:` aren't supported. Tools you install with `apk` stay until the agent is redeployed. The clone step downloads Woodpecker's git plugin from GitHub, so the agent needs outbound internet access.

Steps aren't isolated from each other or from the agent, so a pipeline can read the agent's secret. Enable only repositories whose code you trust, and keep Woodpecker's approval for pipelines from forks.

## Who can sign in

Registration is off (`WOODPECKER_OPEN=false`), so only the admin and the users the admin adds under **Settings** (the gear at the top) → **Users** can sign in. Set `WOODPECKER_OPEN` to `true` on the woodpecker service to let every user of your forge in.

## Email

Woodpecker sends no email. Pipeline results show in Woodpecker and as commit statuses in your forge.

## Links

- [Woodpecker documentation](https://woodpecker-ci.org/docs/intro)
- [Workflow syntax](https://woodpecker-ci.org/docs/usage/workflow-syntax)
- [Forgejo forge settings](https://woodpecker-ci.org/docs/administration/configuration/forges/forgejo)
- [Woodpecker on GitHub](https://github.com/woodpecker-ci/woodpecker)
