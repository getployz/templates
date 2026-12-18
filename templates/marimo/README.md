# marimo

marimo is a reactive Python notebook: running a cell reruns every cell that depends on it, and notebooks are saved as plain `.py` files you can version with Git, run as scripts or serve as apps. This template runs marimo's official image with its SQL extras (pandas, polars, NumPy, Altair, DuckDB) behind your Ployz login.

## What gets deployed

- **marimo** (`ghcr.io/marimo-team/marimo:0.26.1-sql`) exposed on port `8080` behind your Ployz login on every path, with marimo's `/health` health check. It runs `marimo edit` on the `notebooks` folder.
- **marimo-data** persistent volume (5 GB) mounted at `/home/appuser`, holding `notebooks`, marimo's settings and the packages you install.

marimo's own token is off (`--no-token`). On its public address the Ployz login is the only way in, and only members of your Ployz organization pass it. Whoever gets in can run Python on the server, so treat it like access to the server. Any service on your Servers, in any project, can reach it on its private address without a login, so run only services you trust there.

marimo accepts notebook connections only from `PUBLIC_URL` (`--allow-origins`), which is `https://` plus the service's public address. With a custom domain, that's the first custom domain, so notebooks then open there and not on the generated address.

Packages you install from marimo (its install prompt or the **Packages** panel) go to `/home/appuser/.local/lib/marimo-packages` through `PIP_TARGET` (and `MARIMO_UV_TARGET` if you switch marimo to uv), so they survive a redeploy. The start command adds that folder to Python's path after the image's own packages, with a `.pth` file, so an install can add packages but never replace the ones marimo itself runs on.

## Install

In the Ployz dashboard, choose **Create**, pick marimo from the templates, then **Stage template** and **Deploy**.

## First sign-in

Open your marimo address from the service in the Ployz dashboard and choose **Continue with Ployz**. marimo opens on its home page; choose **New notebook** to start.

## Links

- [marimo documentation](https://docs.marimo.io)
- [marimo on GitHub](https://github.com/marimo-team/marimo)

## Install via CLI

```bash
ployz template install marimo
ployz deploy
```
