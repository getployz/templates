# Redmine

Redmine is an open-source project management and issue tracking tool. Each project gets an issue tracker, roadmap, Gantt chart, calendar, wiki, forums and files, with time tracking, custom fields and per-project roles and workflows. This template self-hosts Redmine on PostgreSQL, with attachments on a volume.

## What gets deployed

- **redmine** (`redmine:7`, the official image) on port `3000`, public, with Rails' `/up` check. Before each deploy it migrates the database. On the first deploy it also loads Redmine's default configuration in English (trackers, statuses, workflows, priorities and roles) and sets **Host name and path** to your generated address. Attachments live on the 10 GB `redmine-files` volume.
- **postgres** (PostgreSQL) for projects, issues, wiki pages, users and settings.

The template generates `REDMINE_SECRET_KEY_BASE`, which signs sessions; keep it.

## First sign-in

Open your Redmine address from the redmine service in the Ployz dashboard, choose **Sign in**, and sign in as `admin` with the password `admin`. Redmine makes you choose a new password before it shows anything else, so do this right after the deploy finishes. Then set your name and email under **My account**.

Redmine keeps its own accounts, so there's no Ployz login in front of it. Visitors can ask for an account with **Register**, but it stays locked until an admin activates it under **Administration** → **Users**. New projects are **Public** by default, so anyone with the address can read them; untick **Public** when you create a project, or tick **Authentication required** under **Administration** → **Settings** → **Authentication**.

## Email

The template doesn't set up email. Without an `email_delivery` setting Redmine turns mail off: it sends no notifications, invitations or password resets, and logs nothing about them. Give new users their password yourself. To send mail, add a config file named `configuration.yml` to the redmine service, mounted at `/usr/src/redmine/config/configuration.yml`, with an `email_delivery` section for your SMTP server (see [Email configuration](https://www.redmine.org/projects/redmine/wiki/EmailConfiguration)), and deploy.

## Links

- [Redmine guide](https://www.redmine.org/guide)
- [Redmine on GitHub](https://github.com/redmine/redmine)
- [Official Docker image](https://hub.docker.com/_/redmine)
