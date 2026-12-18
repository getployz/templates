import { group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;
const packages = "/home/appuser/.local/lib/marimo-packages";

const app = service("marimo", {
  image: "ghcr.io/marimo-team/marimo:0.26.1-sql",
  template: { id: "marimo", version },
  healthcheck: { path: "/health", port: 8080, timeoutSeconds: 120 },
  public: {
    port: 8080,
    login: true,
    appAuthOff: "`marimo edit --no-token` turns marimo's own access token off.",
  },
  startCommand: [
    "sh",
    "-c",
    "mkdir -p /home/appuser/notebooks \"$PIP_TARGET\" && for d in /opt/venv/lib/python3*/site-packages; do echo \"$PIP_TARGET\" > \"$d/ployz-packages.pth\"; done && exec marimo edit --headless --no-token --host 0.0.0.0 -p 8080 --allow-origins \"$PUBLIC_URL\" /home/appuser/notebooks",
  ],
  env: {
    PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PIP_TARGET: packages,
    MARIMO_UV_TARGET: packages,
  },
});

export default template({
  id: "marimo",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.26",
  name: "marimo",
  description: "Reactive Python notebooks stored as plain .py files, with SQL cells and the data stack installed, behind your Ployz login.",
  category: "analytics",
  icon: "marimo",
  services: [app],
  volumes: [volume("marimo-data", [{ service: "marimo", path: "/home/appuser" }], { sizeGb: 5 })],
  groups: [group("marimo", ["marimo"])],
});

export const meta: TemplateMeta = {
  tags: ["marimo", "notebook", "python", "reactive notebook", "data science", "sql", "duckdb", "jupyter alternative"],
  website: "https://marimo.io",
  repository: "https://github.com/marimo-team/marimo",
  docs: "https://docs.marimo.io",
  author: "getployz",
  primaryKeyword: "marimo self hosted",
  secondaryKeywords: [
    "marimo notebook docker",
    "self host marimo",
    "deploy marimo",
    "reactive python notebook",
    "jupyter alternative self hosted",
    "marimo server",
  ],
  title: "Self-host marimo, the reactive Python notebook",
  summary: "Run marimo on a server you rent: reactive Python notebooks saved as plain .py files, with SQL cells, pandas and polars ready, behind your Ployz login.",
  about:
    "marimo is a Python notebook that keeps itself consistent. When you run a cell, marimo reruns every cell that depends on it, and deleting a cell removes its variables, so there's no hidden state and no running cells in the wrong order. Notebooks are saved as plain `.py` files that read well in Git, run as scripts, and turn into small web apps with sliders, tables and charts.\n\nThis template runs marimo's official image with its SQL extras: pandas, polars, NumPy, Altair, DuckDB and SQL cells come installed. Your notebooks, marimo's settings and the packages you add are kept in a home folder on a volume, and the editor sits behind your Ployz login instead of marimo's token.",
  replaces: [
    {
      name: "Hex Professional",
      url: "https://hex.tech/pricing/",
      price: "$36 per editor a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Pick a server with more memory for large datasets.",
  },
  firstSteps: [
    "Open your marimo address, shown on the marimo service in the Ployz dashboard, and choose **Continue with Ployz**. marimo opens on **Your notebooks**, the notebooks folder on the volume; its own token is off.",
    "Choose **New notebook**. In the first cell, type `import marimo as mo` and `slider = mo.ui.slider(1, 10)` then `slider`, and run it with **Ctrl+Enter**. Add a cell with `mo.md(f\"{'🌱' * slider.value}\")` and drag the slider: the second cell reruns by itself.",
    "Choose **SQL** under the last cell to add a SQL cell, run `SELECT 42 AS answer` to query with DuckDB, then name the notebook from the top of the page. marimo saves it as a `.py` file in your notebooks folder on the volume.",
  ],
  faqs: [
    {
      q: "Is self-hosted marimo free?",
      a: "Yes. marimo is open source under the Apache-2.0 license, so you pay only for the server.",
    },
    {
      q: "Who can open my marimo?",
      a: "Only members of your Ployz organization. Every path of its public address asks for your Ployz login, and marimo's own token is off. Anyone who gets in can run Python on the server, so treat access like access to the server. Any service on your Servers, in any project, can reach marimo on its private address without a login, so run only services you trust there.",
    },
    {
      q: "How is marimo different from Jupyter?",
      a: "A marimo notebook is a graph, not a list: running a cell reruns the cells that read its variables, so what you see always matches the code. Notebooks are `.py` files instead of JSON, so diffs are clean and you can run them with `python`. Jupyter has the bigger ecosystem of extensions and kernels for other languages; marimo is Python only.",
    },
    {
      q: "Which packages are installed?",
      a: "marimo's SQL image: pandas, polars, NumPy, Altair, DuckDB, SQLGlot and PyArrow, plus marimo's recommended extras and its language server, on Python 3.13.",
    },
    {
      q: "Do packages I install survive a redeploy?",
      a: "Yes. When a notebook imports a package that isn't installed, marimo offers to install it, and the **Packages** panel adds more. The template points those installs, with pip or uv, at a folder in the home directory on the volume, so they're still there after a redeploy. The image's own packages always come first, so an install adds what's missing but can't replace pandas, NumPy or marimo's own libraries with other versions. A package that needs a newer version of one of those may install but fail to import until a newer version of this template.",
    },
    {
      q: "Do my notebooks survive a redeploy?",
      a: "Yes. The home folder `/home/appuser` is on a 5 GB volume. Notebooks live in `notebooks` inside it, next to marimo's settings and the packages you added. Running notebooks stop on a redeploy; when you open one again, marimo shows its last outputs, and **Restart** runs it fresh.",
    },
    {
      q: "How do I update marimo?",
      a: "marimo publishes only full version tags, so the template names one release. A newer version of this template moves to a newer marimo; your notebooks are plain Python files that newer versions open.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the marimo service in the dashboard and point its DNS at your server, then redeploy. marimo accepts notebook connections only from the address in its `PUBLIC_URL` variable, which follows the service's first custom domain, so after that redeploy notebooks open on the new domain and no longer on the generated one. The Ployz login covers the new domain too.",
    },
  ],
  pairsWith: ["jupyterlab", "postgres", "code-server", "clickhouse"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 204,
    services: {
      marimo: 204,
    },
    diskMb: 2,
  },
};
