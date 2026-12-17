import { config, group, postgres, ref, seaweedfs, service, template, volume, type EnvInput } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const image = "dagster/dagster-k8s:1.13.34";
const home = "/opt/dagster/home";
const project = "/opt/dagster/project";
const starterDir = "/etc/dagster-starter";

/**
 * Dagster's own instance settings: run, event and schedule storage in PostgreSQL, the daemon's run queue, and step
 * logs (stdout and stderr) in S3, so the webserver can read logs a run wrote on the code service. Every value that
 * differs per install comes from the environment.
 */
const instanceYaml = `storage:
  postgres:
    postgres_db:
      hostname: { env: DAGSTER_PG_HOST }
      port: { env: DAGSTER_PG_PORT }
      username: { env: DAGSTER_PG_USER }
      password: { env: DAGSTER_PG_PASSWORD }
      db_name: { env: DAGSTER_PG_DB }
run_coordinator:
  module: dagster.core.run_coordinator
  class: QueuedRunCoordinator
  config:
    max_concurrent_runs: 5
compute_logs:
  module: dagster_aws.s3.compute_log_manager
  class: S3ComputeLogManager
  config:
    bucket: { env: DAGSTER_S3_BUCKET }
    prefix: compute-logs
    endpoint_url: { env: DAGSTER_S3_ENDPOINT }
    region: { env: AWS_REGION }
    use_ssl: false
    local_dir: /tmp/dagster-compute-logs
    upload_interval: 5
telemetry:
  enabled: false
`;

const workspaceYaml = `load_from:
  - grpc_server:
      host: { env: DAGSTER_CODE_HOST }
      port: 4000
      location_name: project
`;

const starter = `import random

import dagster as dg
from dagster_aws.s3 import S3PickleIOManager, S3Resource


@dg.asset(description="Ten random numbers. Replace this with an asset that loads your own data.")
def numbers(context: dg.AssetExecutionContext) -> list[int]:
    values = [random.randint(1, 100) for _ in range(10)]
    context.log.info(f"Picked {values}")
    print(f"numbers: {values}")
    return values


@dg.asset(description="The total and average of the numbers asset.")
def summary(context: dg.AssetExecutionContext, numbers: list[int]) -> dict:
    result = {"total": sum(numbers), "average": sum(numbers) / len(numbers)}
    context.add_output_metadata(result)
    print(f"summary: {result}")
    return result


daily_refresh = dg.define_asset_job("daily_refresh", selection=dg.AssetSelection.all())

defs = dg.Definitions(
    assets=[numbers, summary],
    jobs=[daily_refresh],
    schedules=[dg.ScheduleDefinition(job=daily_refresh, cron_schedule="0 6 * * *")],
    resources={
        # Asset values go to the S3 storage in the project, so a later run (or a new code container) can read them.
        "io_manager": S3PickleIOManager(
            s3_resource=S3Resource(endpoint_url=dg.EnvVar("DAGSTER_S3_ENDPOINT")),
            s3_bucket=dg.EnvVar("DAGSTER_S3_BUCKET"),
            s3_prefix="assets",
        ),
    },
)
`;

const filesConfig = `http:
  port: 80
server:
  disableUpdateCheck: true
  sources:
    - path: /srv
      name: Project
      config:
        defaultEnabled: true
auth:
  methods:
    noauth: true
    password:
      enabled: false
`;

/**
 * The code service writes the starter project the first time (with `cat`, so the file doesn't keep the config mount's
 * read-only mode), hands the folder to FileBrowser's UID 1000, installs a
 * requirements.txt if there is one (held to the image's Dagster libraries, so the code location never runs a newer Dagster
 * than the webserver and daemon), and serves the project to the webserver and daemon over gRPC. A requirements
 * install that fails is logged and the project still loads, so one bad line doesn't take the code location down.
 */
const codeStart = `set -e
cd ${project}
if [ ! -e .ployz-starter ]; then cat ${starterDir}/definitions.py > definitions.py && touch .ployz-starter; fi
chown -R 1000:1000 ${project}
if [ -f requirements.txt ]; then pip freeze | grep -i "^dagster" > /tmp/dagster-pins.txt; pip install --no-cache-dir -c /tmp/dagster-pins.txt -r requirements.txt || echo "pip install -r requirements.txt failed; starting without it" >&2; fi
exec dagster code-server start -h 0.0.0.0 -p 4000 -f ${project}/definitions.py -d ${project} --location-name project`;

/**
 * Dagster OSS as upstream's Docker deployment splits it: the webserver (UI and GraphQL API), the daemon (schedules,
 * sensors and the run queue), and one gRPC code location that loads your project and runs each run in a subprocess
 * (the default run launcher), all on PostgreSQL. The project folder is a volume edited through FileBrowser behind the
 * Ployz login; step logs and the starter's asset values go to S3 on SeaweedFS.
 */
const db = postgres("postgres", { database: "dagster" });
const s3 = seaweedfs("s3", { buckets: "dagster" });

const shared: Record<string, EnvInput> = {
  DAGSTER_HOME: home,
  DAGSTER_PG_HOST: db.env.PGHOST,
  DAGSTER_PG_PORT: db.env.PGPORT,
  DAGSTER_PG_USER: db.env.PGUSER,
  DAGSTER_PG_PASSWORD: db.env.PGPASSWORD,
  DAGSTER_PG_DB: db.env.PGDATABASE,
  DAGSTER_S3_BUCKET: "dagster",
  DAGSTER_S3_ENDPOINT: s3.env.S3_ENDPOINT,
  AWS_REGION: s3.env.S3_REGION,
  AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
};
const withWorkspace: Record<string, EnvInput> = { ...shared, DAGSTER_CODE_HOST: ref("code", "PLOYZ_PRIVATE_DOMAIN") };

const webserver = service("dagster", {
  image,
  template: { id: "dagster", version },
  startCommand: ["dagster-webserver", "-h", "0.0.0.0", "-p", "3000", "-w", `${home}/workspace.yaml`],
  replaceEntrypoint: true,
  preDeployCommand: ["dagster", "instance", "migrate"],
  preDeployTimeout: 600,
  after: ["code"],
  healthcheck: { path: "/server_info", port: 3000, timeoutSeconds: 180 },
  public: {
    port: 3000,
    login: true,
    appAuthOff: "Dagster's open-source webserver has no accounts or sign-in of its own, so the Ployz login is the only thing between the internet and your pipelines.",
  },
  env: withWorkspace,
});

const daemon = service("daemon", {
  image,
  startCommand: ["dagster-daemon", "run", "-w", `${home}/workspace.yaml`],
  replaceEntrypoint: true,
  after: ["dagster"],
  healthcheck: { command: ["dagster-daemon", "liveness-check"], timeoutSeconds: 180 },
  env: withWorkspace,
});

const code = service("code", {
  image,
  startCommand: ["sh", "-c", codeStart],
  replaceEntrypoint: true,
  healthcheck: { command: ["dagster", "api", "grpc-health-check", "-p", "4000"], timeoutSeconds: 300 },
  env: { ...shared, PYTHONDONTWRITEBYTECODE: "1" },
});

const files = service("files", {
  image: "ghcr.io/gtsteffaniak/filebrowser:2-stable",
  after: ["code"],
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 60 },
  public: { port: 80, login: true, appAuthOff: "`auth.methods.noauth: true` in its config.yaml turns FileBrowser's own login off." },
  env: {
    FILEBROWSER_CONFIG: "/etc/filebrowser/config.yaml",
  },
});

export default template({
  id: "dagster",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "1.13",
  name: "Dagster",
  description: "Build, schedule and watch data pipelines as Python assets, with the webserver, daemon, a code location you edit in the browser, PostgreSQL and S3.",
  category: "automation",
  icon: "dagster",
  services: [webserver, daemon, code, files, db.service, s3.service],
  volumes: [
    volume("project", [{ service: "code", path: project }, { service: "files", path: "/srv" }], { sizeGb: 2, sharedWrites: true }),
    ...db.volumes,
    ...s3.volumes,
  ],
  configs: [
    config("settings", [{ name: "dagster.yaml", content: instanceYaml }, { name: "workspace.yaml", content: workspaceYaml }], [
      { service: "dagster", path: home },
      { service: "daemon", path: home },
      { service: "code", path: home },
    ]),
    config("starter", [{ name: "definitions.py", content: starter }], [{ service: "code", path: starterDir }]),
    config("files-config", [{ name: "config.yaml", content: filesConfig }], [{ service: "files", path: "/etc/filebrowser" }]),
  ],
  groups: [group("Dagster", ["dagster", "daemon", "code", "files", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["dagster", "data orchestration", "data pipelines", "etl", "elt", "assets", "scheduler", "python", "postgres"],
  website: "https://dagster.io",
  repository: "https://github.com/dagster-io/dagster",
  docs: "https://docs.dagster.io",
  author: "getployz",
  primaryKeyword: "dagster self hosted",
  secondaryKeywords: [
    "self host dagster",
    "dagster docker",
    "dagster docker compose",
    "deploy dagster",
    "dagster open source",
    "dagster plus alternative",
  ],
  title: "Self-host Dagster on your own server",
  summary: "Run Dagster's webserver, daemon and a code location on a server you rent, with PostgreSQL and S3. Edit your project in the browser, with no per-credit fees.",
  about:
    "Dagster is a data orchestrator built around assets: the tables, files and models your pipelines produce. You write each asset as a Python function, declare what it depends on, and Dagster draws the lineage graph, materializes assets on a schedule or when their inputs change, retries what fails and keeps the history, logs and metadata of every run.\n\nSelf-hosting suits data teams that want Dagster without Dagster+'s per-credit pricing. This template runs open-source Dagster the way upstream's Docker deployment splits it: the webserver with the UI, the daemon that runs schedules, sensors and the run queue, and a code location that loads your project and runs it, all on PostgreSQL. Step logs and asset values go to S3 storage in the project, so nothing is lost when a container is replaced. Your project starts with a small example you edit from the browser in FileBrowser, and both the UI and the file manager sit behind your Ployz login, because open-source Dagster has no sign-in of its own.",
  replaces: [
    {
      name: "Dagster+ Solo",
      url: "https://dagster.io/pricing",
      price: "$10 a month for 1 user and 1 code location, plus $0.04 per asset materialization or op",
    },
    {
      name: "Dagster+ Starter",
      url: "https://dagster.io/pricing",
      price: "$100 a month for up to 3 users, plus $0.035 per asset materialization or op",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Dagster's three services use about 1 GB of memory together before your own runs.",
  },
  firstSteps: [
    "Open your Dagster address, shown on the dagster service in the dashboard, once the deploy finishes, and choose **Continue with Ployz**.",
    "Open **Lineage**: the starter project has two assets, `numbers` and `summary`. Choose **Materialize all** to run them, then open the run from **Runs** to watch each step and read what it printed.",
    "To change the project, open the address on the dagster-files service, choose **Continue with Ployz**, and edit `definitions.py`, or upload your own Python files next to it.",
    "Back in Dagster, choose **Reload definitions** on the **Lineage** page. Your new assets, jobs and schedules appear, ready to materialize or switch on.",
  ],
  faqs: [
    {
      q: "Is self-hosted Dagster free?",
      a: "Yes. Dagster is open source under the Apache License 2.0, with no limit on assets, runs, code or users. You pay only for the server it runs on. Dagster+ adds hosted serverless compute, roles, single sign-on, catalog search and alerts, which aren't in the open-source version.",
    },
    {
      q: "Who can open Dagster?",
      a: "People in your Ployz organization. Open-source Dagster has no accounts or roles, so anyone who reaches the webserver can run, stop and wipe assets. Both the dagster and dagster-files services sit behind the Ployz login. Services running on your Servers can still reach Dagster's private address without a login, and your project runs with access to the database and S3 storage, so only run code you trust in the same Cluster.",
    },
    {
      q: "How do I add my own pipelines?",
      a: "Open the address on the dagster-files service, choose **Continue with Ployz**, and edit `definitions.py`, the file the code location loads. Put helper modules next to it and import them by name. Then in Dagster choose **Reload definitions** on the **Lineage** page. If the code has an error, Dagster shows it under **Deployment**, and the rest of Dagster keeps running.",
    },
    {
      q: "How do I install Python packages my code needs?",
      a: "Add a `requirements.txt` next to `definitions.py` with one package per line, such as `dagster-dbt` or `pandas`, then restart the dagster-code service: open it in the dashboard, click **⋮**, then **Restart**. It installs them each time it starts, before it loads your code, at the versions that match the Dagster in the image, and logs a failed install without stopping. The image already has Dagster 1.13 with its Postgres, AWS, GCP, Azure and Kubernetes libraries, on Python 3.11.",
    },
    {
      q: "Where do my assets' values and logs go?",
      a: "To the S3 storage in the project (the dagster-s3 service), in the `dagster` bucket: what each step prints under `compute-logs/`, and the values the starter's `io_manager` saves under `assets/`. Run history, events and schedules are in PostgreSQL. Nothing is kept only on the code service, so redeploying it loses nothing. Your own assets can write anywhere else, such as a warehouse, with Dagster's resources.",
    },
    {
      q: "How do I run my assets on a schedule?",
      a: "The starter has a `daily_refresh_schedule` that materializes every asset at 06:00 UTC. It starts off: open **Automation** and switch it on. The dagster-daemon service runs schedules and sensors, and queues runs so that at most five run at once.",
    },
    {
      q: "Can I load my code from a Git repository?",
      a: "Not from this template's code location, which loads the project folder you edit in FileBrowser. To deploy from Git, build an image from your repository `FROM dagster/dagster-k8s:1.13.34` with your code in it, so it has the same Dagster with its Postgres and AWS libraries. Add it in Ployz as a service that runs `dagster code-server start -h 0.0.0.0 -p 4000 -m <your_module>`, with the dagster-settings config mounted at `/opt/dagster/home` and the same `DAGSTER_`, `AWS_` and `DAGSTER_HOME` variables as dagster-code, because runs execute inside it and write to the same database and S3 storage. Then add a second `grpc_server` entry for it to `workspace.yaml` in the dagster-settings config.",
    },
    {
      q: "Does Dagster send email?",
      a: "No. Open-source Dagster has no email and no password resets, since it has no accounts. For alerts on failed runs, add a run failure sensor to your code that posts to Slack, Microsoft Teams or a webhook.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: ["airflow", "prefect", "metabase", "kestra"],
};
