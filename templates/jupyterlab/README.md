# JupyterLab

JupyterLab is the notebook editor of Project Jupyter: Python in cells, with tables and charts under the code, plus a file browser and a terminal in your browser. This template runs the Jupyter Docker Stacks' SciPy image, with pandas, scikit-learn, matplotlib and the rest of Python's data stack installed, behind your Ployz login.

## What gets deployed

- **jupyterlab** (`quay.io/jupyter/scipy-notebook:python-3.14`) exposed on port `8888` behind your Ployz login on every path, with Jupyter Server's `/api` health check.
- **jupyterlab-data** persistent volume (10 GB) mounted at `/home/jovyan`, the notebook user's home folder.

Jupyter's own token is off (`--IdentityProvider.token=`). On its public address the Ployz login is the only way in, and only members of your Ployz organization pass it. Whoever gets in can run code and open a terminal, so treat it like access to the server. Any service on your Servers, in any project, can reach it on its private address without a login, so run only services you trust there.

`PIP_USER=1` makes `%pip install` and `pip install` put packages in the home folder, so they survive a redeploy. Packages installed with `mamba` or `conda` go into the image and don't.

## Install

In the Ployz dashboard, choose **Create**, pick JupyterLab from the templates, then **Stage template** and **Deploy**. The image is over a gigabyte, so the first deploy takes a minute or two to pull it.

## First sign-in

Open your JupyterLab address from the service in the Ployz dashboard and choose **Continue with Ployz**. The Launcher opens; choose **Python 3 (ipykernel)** under **Notebook** to start a notebook, or drag a CSV onto the file browser to upload it.

## Links

- [JupyterLab documentation](https://jupyterlab.readthedocs.io)
- [Jupyter Docker Stacks](https://jupyter-docker-stacks.readthedocs.io)

## Install via CLI

```bash
ployz template install jupyterlab
ployz deploy
```
