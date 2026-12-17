# Mealie

Mealie is a recipe manager and meal planner. Paste a recipe's address from any cooking site and Mealie imports the ingredients, steps and photo; plan the week, build a shopping list from the plan, and share it all with your household. This template self-hosts Mealie on PostgreSQL.

## What gets deployed

- **mealie** (`ghcr.io/mealie-recipes/mealie:v3.33.0`) on port `9000`, public, with Mealie's `/api/app/about` check. Before each deploy it migrates the database and, on the first one, sets up your admin account. Recipe photos and uploads are on a 5 GB volume.
- **postgres** (PostgreSQL) for recipes, meal plans, shopping lists and users.

Mealie publishes only full release tags, so the template pins one and a new template version moves it forward.

## Install

In the Ployz dashboard, choose **Create**, pick Mealie from the templates, and under **Customize** enter:

- **Admin email**: the email you sign in with.
- **Admin password**: 8 to 72 characters.

Then **Stage template** and **Deploy**.

## First sign-in

Open your Mealie address from the mealie service in the Ployz dashboard and sign in with the admin email and password you chose. A plain Mealie starts with the well-known `changeme@example.com` / `MyPassword` login, and its setup wizard, which asks you to change it, can be skipped; this template replaces that account before Mealie serves its first request. The install values are used once, so change your email or password later in Mealie, under your profile.

Mealie keeps its own accounts, so there's no Ployz login in front of it, and your household signs in without a Ployz account. Public sign-up is off; invite people with **Get Invite Link** on your profile page.

## Email

The template doesn't set up email, so Mealie sends no invitations or password resets, and it doesn't write reset links to its logs. Copy invitation links and send them yourself. To send mail, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM_EMAIL`, `SMTP_USER` and `SMTP_PASSWORD` (Sealed) on the mealie service and deploy.

## Links

- [Mealie documentation](https://docs.mealie.io)
- [Mealie on GitHub](https://github.com/mealie-recipes/mealie)
