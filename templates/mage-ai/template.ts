import { group, hex, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

/**
 * Mage's open-source edition as one service: the editor, the API and the scheduler that runs triggered pipelines. Runs,
 * schedules, users and secrets metadata are in PostgreSQL. The project's code (pipelines, blocks, `io_config.yaml`) and
 * Mage's data directory (block outputs, run logs and the key that encrypts saved secrets) live under /home/src, which is
 * the volume. The owner account comes from the install inputs the first time Mage starts.
 */
const db = postgres("postgres", { database: "mage" });

const app = service("mage-ai", {
  image: "mageai/mageai:0.9.81",
  template: { id: "mage-ai", version },
  healthcheck: { path: "/api/status", port: 6789, timeoutSeconds: 300 },
  public: { port: 6789 },
  env: {
    MAGE_DATABASE_CONNECTION_URL: db.env.DATABASE_URL,
    MAGE_PUBLIC_HOST: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    JWT_SECRET: hex(32),
    DEFAULT_OWNER_EMAIL: inputRef("ADMIN_EMAIL"),
    DEFAULT_OWNER_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "mage-ai",
  version,
  requires: ["healthcheck_port"],
  appVersion: "0.9.81",
  name: "Mage AI",
  description: "Build, run and schedule data pipelines in Python, SQL and R from a notebook-style editor, with PostgreSQL for runs and schedules.",
  category: "automation",
  icon: "mage-ai",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Mage with this email.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters. You sign in to Mage with it, and can change it in Mage later.",
      minLength: 12,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("mage-ai-data", [{ service: "mage-ai", path: "/home/src" }], { sizeGb: 5 }), ...db.volumes],
  groups: [group("Mage AI", ["mage-ai", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["mage", "mage ai", "data pipelines", "etl", "elt", "orchestration", "python", "dbt", "postgres"],
  website: "https://www.mage.ai",
  repository: "https://github.com/mage-ai/mage-ai",
  docs: "https://docs.mage.ai",
  author: "getployz",
  primaryKeyword: "mage ai self hosted",
  secondaryKeywords: [
    "self host mage ai",
    "mage ai docker",
    "mage data pipeline",
    "open source etl tool",
    "airflow alternative",
    "python data pipelines",
  ],
  title: "Self-host Mage AI data pipelines on your own server",
  summary: "Run Mage AI on a server you rent: build, test and schedule data pipelines in Python, SQL and R from a notebook-style editor, with PostgreSQL.",
  about:
    "Mage is an open-source tool for building data pipelines. Each pipeline is a chain of blocks, Python, SQL or R files that load, transform and export data, and you write and run them one at a time in a notebook-style editor that shows each block's output as a table or chart. Templates cover common sources and destinations such as PostgreSQL, MySQL, BigQuery, Snowflake, S3 and APIs, and dbt models run as blocks too. Triggers run a pipeline on a schedule, from an API call or once.\n\nSelf-hosting suits data teams and solo engineers who want Airflow-style scheduling with a faster way to write and debug each step, without a per-seat or per-minute bill. This template runs Mage's open-source edition with its scheduler in the same service, PostgreSQL for runs, schedules and users, and a volume for your project's code, block outputs and logs. You choose the owner's email and password at install.",
  replaces: [
    {
      name: "Mage Pro Starter",
      url: "https://www.mage.ai/pricing",
      price: "$29 a month for 1 developer, plus $0.0167 per execution minute",
    },
    {
      name: "Mage Pro Team",
      url: "https://www.mage.ai/pricing",
      price: "$100 a month for up to 10 developers, plus $0.0167 per execution minute",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 18 December 2026. Pick more memory if your pipelines load large tables into pandas.",
  },
  firstSteps: [
    "Open your Mage address, shown on the mage-ai service in the dashboard, once the deploy finishes. The first start sets up the database, which takes a minute or two.",
    "Sign in with the admin email and password you chose when you added the template.",
    "Choose **New pipeline** → **Standard (batch)**, name it and choose **Create**. Add a block with **Data loader** → **Python** → **API**, put a CSV address in its `url` (such as `https://raw.githubusercontent.com/datasciencedojo/datasets/master/titanic.csv`) and run the block with its play button: the rows show under it as a table.",
    "Open **Triggers** on the pipeline and choose **Run@once** → **Run now**. The run shows as completed within seconds. Choose **New trigger** → **Schedule** to run it every hour or day.",
  ],
  faqs: [
    {
      q: "Is self-hosted Mage free?",
      a: "Yes. Mage's open-source edition is under the Apache 2.0 license, with no limit on pipelines, runs or users, so you pay only for the server. Mage Pro, Mage's paid cloud, adds AI assistance, autoscaling, lineage, RBAC and more, and this template doesn't run it.",
    },
    {
      q: "Where does Mage keep my pipelines?",
      a: "Pipelines and blocks are files in Mage's project, `default_repo`, on the mage-ai service's 5 GB volume, along with block outputs, run logs and the key that encrypts the secrets you save in Mage. Runs, schedules, triggers and users are in PostgreSQL. To keep your pipelines in Git, set up a repository under **Settings** → **Git settings** and push from Mage's version control panel.",
    },
    {
      q: "How do I connect a database?",
      a: "Add its connection details to `io_config.yaml` in the file browser, then pick the database's template when you add a data loader or exporter block. To read the database in the same environment as Mage, use its private address, such as `${{ postgres.PLOYZ_PRIVATE_DOMAIN }}` in a variable on the mage-ai service, which `io_config.yaml` reads with `{{ env_var('NAME') }}`. Keep passwords in Mage's **Secrets** or as Sealed variables, not in the file.",
    },
    {
      q: "How do I install Python packages?",
      a: "List them in `requirements.txt` at the top of the project in Mage's file browser, then redeploy the mage-ai service: Mage installs them each time it starts. The image already ships pandas, SQLAlchemy, dbt and the drivers for Mage's own templates.",
    },
    {
      q: "Who can open my Mage?",
      a: "Anyone with the address reaches Mage's own sign-in. The owner account comes from your install inputs, so there's no open sign-up, and everyone else needs an account the owner makes. Mage keeps its own accounts, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add teammates?",
      a: "Open **Settings** → **Users** → **Add new user** and give them an email, a password and a role. Mage doesn't send invites by email, so share the password with them; they can change it under **Settings** → **Profile**.",
    },
    {
      q: "How do I change my password?",
      a: "Under **Settings** → **Profile**, enter the current password and the new one. Changing `DEFAULT_OWNER_PASSWORD` on the service later does nothing, since Mage reads it only when it creates the owner on the first start.",
    },
    {
      q: "Mage or Airflow, Dagster and Prefect?",
      a: "Mage puts the editor first: you write each step in the browser and see its output before you schedule the pipeline. Airflow, Dagster and Prefect expect you to write pipelines as code in your own editor and deploy them. Pick Mage for exploratory ETL and smaller teams, and one of the others for large codebases that live in Git.",
    },
  ],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 783,
    services: {
      "mage-ai": 745,
      postgres: 38,
    },
    diskMb: 15,
  },
  license: "Apache-2.0",
  pairsWith: ["postgres", "clickhouse", "metabase", "superset"],
};
