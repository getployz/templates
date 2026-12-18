import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("jupyterlab", {
  image: "quay.io/jupyter/scipy-notebook:python-3.14",
  template: { id: "jupyterlab", version },
  healthcheck: { path: "/api", port: 8888, timeoutSeconds: 180 },
  public: {
    port: 8888,
    login: true,
    appAuthOff: "`--IdentityProvider.token=` starts Jupyter Server with no token, and the image sets no password.",
  },
  startCommand: ["start-notebook.py", "--IdentityProvider.token="],
  env: {
    PIP_USER: "1",
  },
});

export default template({
  id: "jupyterlab",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "4",
  name: "JupyterLab",
  description: "Jupyter notebooks in your browser, with Python's data science stack installed and your work kept on a volume.",
  category: "analytics",
  icon: "jupyterlab",
  services: [app],
  volumes: [volume("jupyterlab-data", [{ service: "jupyterlab", path: "/home/jovyan" }], { sizeGb: 10 })],
  groups: [group("JupyterLab", ["jupyterlab"])],
});

export const meta: TemplateMeta = {
  tags: ["jupyterlab", "jupyter", "notebook", "python", "data science", "pandas", "machine learning", "ipython"],
  website: "https://jupyter.org",
  repository: "https://github.com/jupyterlab/jupyterlab",
  docs: "https://jupyterlab.readthedocs.io",
  author: "getployz",
  primaryKeyword: "jupyterlab self hosted",
  secondaryKeywords: [
    "self host jupyter notebook",
    "jupyterlab docker",
    "jupyter server on vps",
    "google colab alternative",
    "remote jupyter notebook",
    "deploy jupyterlab",
  ],
  title: "Self-host JupyterLab, Jupyter notebooks on your own server",
  summary: "Run JupyterLab on a server you rent: Python notebooks with pandas, scikit-learn and matplotlib ready, behind your Ployz login, with your work on a volume.",
  about:
    "JupyterLab is the notebook editor of Project Jupyter. You write Python in cells, run them one at a time, and see tables, charts and text right under the code, which makes it the everyday tool for data analysis, teaching, research and machine learning experiments. It also has a file browser, a terminal, a text editor and a CSV viewer, all in the browser.\n\nThis template runs the Jupyter Docker Stacks' SciPy image: JupyterLab 4 on Python 3.14 with pandas, NumPy, SciPy, scikit-learn, matplotlib, seaborn, SymPy and more already installed. Your home folder, with notebooks, data, settings and the packages you add, is on a volume, and the notebook server sits behind your Ployz login instead of a token, so a notebook that keeps running is yours alone, on hardware you pick.",
  replaces: [
    {
      name: "Google Colab Pro",
      url: "https://colab.research.google.com/signup",
      price: "$9.99 a month for 100 compute units",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Pick a server with more memory for large datasets; there is no GPU in this template.",
  },
  firstSteps: [
    "Open your JupyterLab address, shown on the jupyterlab service in the Ployz dashboard, and choose **Continue with Ployz**. JupyterLab opens on its Launcher right away; its own token is off.",
    "Under **Notebook**, choose **Python 3 (ipykernel)**. Type `import pandas as pd` and `pd.DataFrame({\"city\": [\"Paris\", \"Tokyo\"], \"people_m\": [2.1, 14.0]})` in the first cell and press **Shift+Enter** to see the table.",
    "Drag a CSV file from your computer onto the file browser on the left to upload it, then read it with `pd.read_csv(\"yourfile.csv\")` and plot a column with `.plot()`. Notebooks and files you keep in your home folder are on the volume.",
  ],
  faqs: [
    {
      q: "Is self-hosted JupyterLab free?",
      a: "Yes. JupyterLab and the Jupyter Docker Stacks images are open source under the BSD-3-Clause license, so you pay only for the server.",
    },
    {
      q: "Who can open my JupyterLab?",
      a: "Only members of your Ployz organization. Every path of its public address asks for your Ployz login, and Jupyter's own token is off. Anyone who gets in can run code and open a terminal as the notebook user, so treat access like access to the server. Any service on your Servers, in any project, can reach JupyterLab on its private address without a login, so run only services you trust there.",
    },
    {
      q: "Which packages are installed?",
      a: "Everything in the Jupyter Docker Stacks SciPy image: pandas, NumPy, SciPy, scikit-learn, scikit-image, matplotlib, seaborn, Bokeh, Altair, SymPy, statsmodels, SQLAlchemy, Numba, Dask, ipywidgets, openpyxl and more, on Python 3.14, plus JupyterLab's Git extension.",
    },
    {
      q: "Do packages I install survive a redeploy?",
      a: "Yes, when you install them with pip. The template sets `PIP_USER=1`, so `%pip install <package>` in a notebook, or `pip install` in the terminal, puts the package in your home folder on the volume, and it's still there after a redeploy. Packages installed with `mamba` or `conda` go into the image instead and are gone after a redeploy.",
    },
    {
      q: "Do my notebooks survive a redeploy?",
      a: "Yes. The home folder `/home/jovyan`, with your notebooks, data files, JupyterLab settings and pip packages, is on a 10 GB volume. Running kernels restart on a redeploy, so rerun a notebook to get its variables back.",
    },
    {
      q: "Can I use a GPU?",
      a: "Not with this template: it runs the CPU image. It suits data analysis, teaching and small models. For GPU training, rent a GPU machine for that job.",
    },
    {
      q: "How do I update JupyterLab?",
      a: "The template follows the image's `python-3.14` tag, which Jupyter rebuilds every week with the newest JupyterLab and packages while Python 3.14 is its default, so each deploy picks up the latest build. When Jupyter moves to the next Python, a new version of this template moves with it. Packages you added with pip are built for one Python line, so reinstall them after that move.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the jupyterlab service in the dashboard and point its DNS at your server. JupyterLab doesn't need to know its address, and the Ployz login covers the new domain too.",
    },
  ],
  pairsWith: ["postgres", "code-server", "superset", "clickhouse"],
  license: "BSD-3-Clause",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 124,
    services: {
      jupyterlab: 124,
    },
    diskMb: 2,
  },
};
