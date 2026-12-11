# GitLab

GitLab is a complete, self-hostable DevOps platform: Git repositories with a web IDE, merge requests and code review, issues and boards, wikis, built-in CI/CD, package and container registries, and groups with fine-grained permissions. This template self-hosts GitLab Community Edition (CE), the free open-source edition, from GitLab's official Omnibus Docker image, as an alternative to GitLab.com or GitHub that you run on your own server.

## What gets deployed

- **gitlab** (`gitlab/gitlab-ce:19.6.3-ce.0`) on port `80`, public, checked with GitLab's own readiness endpoint, `/-/readiness?all=1`, which also checks the database, Redis and Gitaly. GitLab's nginx listens on plain HTTP behind Ployz's HTTPS. `external_url` is your HTTPS address, so GitLab builds https links and passes `X-Forwarded-Proto: https` to Rails. Three volumes keep its state:
  - `gitlab-config` (1 GB) at `/etc/gitlab`: `gitlab.rb` and `gitlab-secrets.json`, the keys that decrypt CI variables, tokens and two-factor settings.
  - `gitlab-data` (30 GB) at `/var/opt/gitlab`: Git repositories, uploads, LFS objects, CI artifacts and packages.
  - `gitlab-logs` (5 GB) at `/var/log/gitlab`, rotated by GitLab.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, projects, issues and merge requests, with the database user `gitlab` and a generated password. GitLab 19 supports PostgreSQL 17 and 18.
- **redis** (`redis:8.2`) for GitLab's cache, sessions and background job queue, with a generated password.

GitLab reads its settings from `GITLAB_OMNIBUS_CONFIG` on the gitlab service, the same Ruby lines you'd put in `gitlab.rb`. Besides the address and the database and Redis connections, the template applies GitLab's [settings for memory-constrained environments](https://docs.gitlab.com/omnibus/settings/memory_constrained_envs/): Puma in single mode, Sidekiq concurrency 10, no bundled Prometheus monitoring or Kubernetes agent server, and Rails and Gitaly returning memory sooner. That brings GitLab to about 2.5 GB of memory, so it runs on a 4 GB server; 8 GB is comfortable.

## Install

In the Ployz dashboard, choose **Create**, pick GitLab from the templates, fill in the **Root email** and **Root password**, then **Stage template** and **Deploy**.

The root password needs at least 8 characters, and GitLab refuses common and predictable passwords, such as any that contain "gitlab", "root" or part of the root email. If it refuses yours, the deploy fails and the gitlab service's log says why ("Password must not contain commonly used combinations of words and letters"). Open the gitlab service's **Variables**, delete `GITLAB_ROOT_PASSWORD`, add it again with a new password and **Sealed** ticked, and deploy again.

The first deploy takes several minutes: before GitLab starts serving, it sets up the database, creates the `root` account with your password, turns sign-up off and switches Git access to HTTPS only. Later deploys see that this happened and leave it alone, so changing the install fields afterwards changes nothing in GitLab. Change your password in GitLab instead.

## First sign-in

Open your GitLab address from the gitlab service in the Ployz dashboard and sign in with the username **root** and your root password. GitLab then asks for your first project: enter a group name and a project name, choose **Continue**, and **Skip** the profile form. Later projects come from **+** → **New project/repository**.

Sign-up is off, so the sign-in page has no **Register** link. Add people from **Admin** → **Users** → **New user**. GitLab keeps its own accounts, so there's no Ployz login in front of it, and public projects stay readable by anyone with the address.

## Clone and push over HTTPS

Ployz gives GitLab an HTTPS address but no raw TCP port, so **SSH isn't available**: the template turns GitLab's SSH off, and project pages show only the HTTPS clone address. To push:

1. In GitLab, open your avatar → **Edit profile** → **Access** → **Personal access tokens** → **Generate token** → **Legacy token**, name it, tick **write_repository** and choose **Generate token**. Copy the token; GitLab shows it once.
2. Copy the HTTPS address under **Code** on the project page and push to it. When Git asks, give your GitLab username and the token as the password, or save it with your Git credential helper.

Git LFS works over the same address.

## CI/CD

Pipelines are on, but jobs run on a GitLab Runner, which this template doesn't include. Install a runner on any machine with Docker, create one under **Admin** → **CI/CD** → **Runners** → **Create instance runner**, and register it with the token and your GitLab address.

## Email

The template doesn't set up email, so GitLab sends no notifications, confirmations or password resets. Add your SMTP settings (`gitlab_rails['smtp_enable']`, `smtp_address`, `smtp_port`, `smtp_user_name`, `smtp_password`, `gitlab_email_from` and so on) as lines in `GITLAB_OMNIBUS_CONFIG` on the gitlab service and deploy.

## Updates

GitLab publishes only full version tags, so the template pins one release. To update, back up first and check GitLab's [upgrade path](https://docs.gitlab.com/update/upgrade_paths/) for the required stops between your version and the target; some fall inside a major version. Change the gitlab service's image to the next `gitlab/gitlab-ce` tag on that path and deploy. GitLab migrates the database as it starts. Wait for **Admin** → **Monitoring** → **Background migrations** to finish before the next stop.

## Why no S3 storage

GitLab can keep uploads, LFS objects and CI artifacts in S3, but its Git repositories still need the `gitlab-data` volume, so the gitlab service is tied to one server either way. The template keeps everything on the volume and leaves out an S3 service, which would cost memory on servers GitLab already fills.

## Links

- [GitLab Docker installation](https://docs.gitlab.com/install/docker/)
- [Running GitLab in a memory-constrained environment](https://docs.gitlab.com/omnibus/settings/memory_constrained_envs/)
- [Using a non-packaged PostgreSQL database](https://docs.gitlab.com/omnibus/settings/database/#using-a-non-packaged-postgresql-database-management-server)
- [GitLab on GitLab.com](https://gitlab.com/gitlab-org/gitlab)
