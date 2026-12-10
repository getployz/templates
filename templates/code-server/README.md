# code-server

code-server is VS Code in your browser, running on your own server. This template keeps your home folder, with projects, settings and extensions, on a volume and puts the editor behind your Ployz login.

## What gets deployed

- **code-server** (`codercom/code-server:4.149.1`) exposed on port `8080` behind your Ployz login on every path, with `/healthz` healthcheck.
- **code-server-data** persistent volume (5 GB) mounted at `/home/coder`.

code-server's own password is off (`--auth none`). On its public address the Ployz login is the only way in, and only members of your Ployz organization pass it. Other services in the same project can reach it on its private address without a login, so run only services you trust beside it.

## Install

In the Ployz dashboard, choose **Create**, pick code-server from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your code-server address from the service in the Ployz dashboard and choose **Continue with Ployz**. The editor opens on your home folder; open a terminal with **Terminal → New Terminal** and clone a repository to start.

## Install via CLI

```bash
ployz template install code-server
ployz deploy
```
