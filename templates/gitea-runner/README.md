# Gitea Runner

[Gitea Runner](https://gitea.com/gitea/runner) (formerly `act_runner`) runs the Actions workflows of a [Forgejo](https://forgejo.org) or [Gitea](https://about.gitea.com) forge: GitHub Actions-style files in `.forgejo/workflows` or `.gitea/workflows` that run on every push and pull request. The forge schedules the jobs; this runner fetches them, runs their steps and sends the logs back.

## What it deploys

- **gitea-runner** (`gitea/runner:6`), private, with its settings in the `gitea-runner-settings` config: the label `alpine`, two jobs at once, and a health endpoint on port `9101`.
- **gitea-runner-data**, a 1 GB volume holding the runner's registration (`.runner`), so a redeploy keeps the same runner.

## Inputs

- **Forge address**: your Forgejo or Gitea's address, as in its `ROOT_URL`.
- **Registration token**: from **Site administration** → **Actions** → **Runners** in your forge, under **Show registration token** on Forgejo or **Create new Runner** on Gitea, or the same page in an organization's, user's or repository's settings. The runner uses it once, on its first start, to register.

## How jobs run

Ployz gives containers no Docker socket and no privileged mode, so the runner can't start a container per job. It runs every job in **host mode**, directly inside its own Alpine Linux container, as root:

- `run:` steps are shell commands. Install what you need with `apk add --no-cache …`.
- JavaScript actions such as `actions/checkout` and `actions/cache` work; the runner downloads its own Node.js for them.
- Job `container:` images, `services:`, `uses: docker://…` and Dockerfile actions don't work. Actions that download Ubuntu builds of a tool, such as `actions/setup-node`, fail on Alpine.
- Jobs aren't isolated from each other or from the runner's credentials, so use it for your own repositories, not untrusted ones.

The runner uses Gitea's image for Forgejo too, because Forgejo's own runner image runs jobs as an unprivileged user that can't install tools.

## First run

1. Once deployed, the runner shows up as **Idle** with the label `alpine` on the runners page where you made the token.
2. Push a workflow with `runs-on: alpine`, such as:

   ```yaml
   on: [push]
   jobs:
     test:
       runs-on: alpine
       steps:
         - uses: actions/checkout@v4
         - run: apk add --no-cache nodejs npm && npm ci && npm test
   ```

3. Open the repository's **Actions** tab to watch it run.

## Links

- [Gitea Actions](https://docs.gitea.com/usage/actions/overview)
- [Forgejo Actions](https://forgejo.org/docs/latest/user/actions/overview/)
- [Runner registration](https://docs.gitea.com/runner/2/registration/)
- [Source](https://gitea.com/gitea/runner)
