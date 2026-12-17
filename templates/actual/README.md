# Actual Budget

Actual Budget is a local-first personal finance app built on envelope budgeting, an open-source alternative to YNAB. Each device keeps its own copy of the budget and works offline, and the Actual server keeps every device in sync. This template self-hosts the Actual server, which also serves the app.

## What gets deployed

- **actual** (`actualbudget/actual-server:26.12.0`) on port `5006`, public, with Actual's `/health` check. Budgets and the server's account data are on a 2 GB volume.

Actual needs an https address before a browser will run it, which Ployz gives the service. Actual publishes only full monthly release tags, so the template pins one and a new template version moves it forward.

## Install

In the Ployz dashboard, choose **Create**, pick Actual Budget from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your Actual address from the actual service in the Ployz dashboard right after the deploy, and set the server password. The first person to open a fresh install sets it. Every device, browser and app signs in with that password.

Actual keeps its own password, so there's no Ployz login in front of it. For a budget the server can't read, turn on end-to-end encryption in the budget's **Settings**.

## Links

- [Actual documentation](https://actualbudget.org/docs/)
- [Actual on GitHub](https://github.com/actualbudget/actual)
