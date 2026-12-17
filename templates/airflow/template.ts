import type { TemplateMeta } from "../../src/meta.ts";
import { airflow } from "./airflow.ts";

export default airflow({ workers: 1 });

export const meta: TemplateMeta = {
  tags: ["airflow", "apache airflow", "data pipelines", "etl", "orchestration", "scheduler", "python", "celery", "postgres"],
  website: "https://airflow.apache.org",
  repository: "https://github.com/apache/airflow",
  docs: "https://airflow.apache.org/docs/apache-airflow/stable/",
  author: "getployz",
  primaryKeyword: "airflow self hosted",
  secondaryKeywords: [
    "self host airflow",
    "apache airflow docker",
    "airflow docker compose",
    "airflow 3 docker",
    "deploy airflow",
    "airflow celery executor",
  ],
  title: "Self-host Apache Airflow 3 on your own server",
  summary: "Run Apache Airflow 3 with Celery workers, PostgreSQL and Redis on a server you rent, and upload DAGs from your browser. No per-task or per-hour fees.",
  about:
    "Apache Airflow is the most widely used open-source tool for scheduling data pipelines. You write each pipeline as a DAG, a Python file that lists tasks and the order they run in, and Airflow runs it on a schedule or when data arrives, retries what fails and shows every run, its logs and its timing in a web UI.\n\nSelf-hosting suits data and platform teams that want Airflow without a managed service's per-environment bill. This template runs Airflow 3 the way its Docker Compose does, split into services: the API server with the UI, the scheduler, the DAG processor, the triggerer and a Celery worker, on PostgreSQL with Redis as the task queue. Task logs go to S3 storage in the project, so they outlive a worker. DAG files live on a volume you manage from your browser with FileBrowser, behind your Ployz login.",
  replaces: [
    {
      name: "Astro (Astronomer) Developer",
      url: "https://www.astronomer.io/pricing/",
      price: "From $0.35 an hour per Deployment, about $250 a month running all the time",
    },
    {
      name: "Amazon MWAA",
      url: "https://aws.amazon.com/managed-workflows-for-apache-airflow/pricing/",
      price: "From $0.49 an hour for a small environment, about $360 a month",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 14,
    note: "A Netcup VPS 1000 (4 vCPU, 8 GB memory, 128 GB disk) is €12.18 a month before VAT on a 12-month term, as listed on 17 December 2026. Hetzner's CX33 (€8.99) is cheaper when it's in stock; on 17 December it was listed as not available. Airflow's services use about 3 GB of memory together.",
  },
  firstSteps: [
    "Open your Airflow address, shown on the airflow service in the dashboard, once the deploy finishes. The first start sets up the database, which takes a minute or two.",
    "Sign in with the admin username and password you chose when you added the template.",
    "Try a DAG Airflow ships with: open **Dags**, find `example_bash_operator`, switch it on with its toggle and choose **Trigger**. Each task turns green as the worker runs it, and you can open a task to read its log.",
    "Open the address on the files service, choose **Continue with Ployz**, and upload your own DAG `.py` files. Airflow picks them up within a minute or two, paused, under **Dags**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Airflow free?",
      a: "Yes. Apache Airflow is open source under the Apache License 2.0, with no limit on DAGs, tasks or users. You pay only for the server it runs on.",
    },
    {
      q: "How do I add my DAGs?",
      a: "Upload them with the file manager. Open the address on the files service in the dashboard, choose **Continue with Ployz**, and drop your `.py` files (and any helper modules next to them) into the DAGs folder. The DAG processor scans the folder every minute, so a new file appears under **Dags** in Airflow within a minute or two, paused until you switch it on. To change a DAG, upload the new version over the old one.",
    },
    {
      q: "Can Airflow read my DAGs from a Git repository instead?",
      a: "Yes, with Airflow 3's Git DAG bundle, which this image includes. In Airflow, open **Admin** → **Connections** and add a **Git** connection with your repository URL (and an access token for a private repository). Then, in the dashboard, set `AIRFLOW__DAG_PROCESSOR__DAG_BUNDLE_CONFIG_LIST` on the airflow, scheduler, dag-processor, triggerer and worker services to a list naming a `GitDagBundle` with that connection, as [Airflow's DAG bundle docs](https://airflow.apache.org/docs/apache-airflow/stable/administration-and-deployment/dag-bundles.html) show, and deploy. Each worker then fetches the commit a run started from.",
    },
    {
      q: "Who can sign in to Airflow?",
      a: "People with an Airflow account. The template creates the admin account you named when you added it; add more people under **Security** → **Users** with the role they need (Viewer, User, Op or Admin). The files service, which can change your DAGs, is behind the Ployz login, so only people in your Ployz organization can open it.",
    },
    {
      q: "How do I install Python packages my DAGs need?",
      a: "Airflow's image already includes the providers for Amazon, Google, Postgres, HTTP, Slack, SSH, Docker and many more. For anything else, build your own image `FROM apache/airflow:3.4.1` with a `pip install` line, push it to a registry, and set it as the image of the airflow, scheduler, dag-processor, triggerer and worker services, so every part of Airflow runs the same code.",
    },
    {
      q: "How do I run more tasks at once?",
      a: "Raise the replica count of the worker service in the dashboard and deploy. Each Celery worker runs up to 16 tasks at a time and takes them from the same Redis queue. Workers keep no state of their own: task logs go to the S3 storage in the project.",
    },
    {
      q: "How do I hide the example DAGs?",
      a: "Set `AIRFLOW__CORE__LOAD_EXAMPLES` to `false` on the airflow, scheduler, dag-processor, triggerer and worker services and deploy. Airflow then removes the examples from the **Dags** list; your own DAGs and their history stay.",
    },
    {
      q: "Does Airflow send email?",
      a: "Not until you set it up. Airflow sends email only from tasks and failure alerts that you configure with an SMTP connection, and it has no password-reset email, so nothing is lost without it. To send alerts, add an SMTP connection under **Admin** → **Connections** and use it in your DAGs.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-17",
  pairsWith: ["metabase", "clickhouse", "grafana"],
};
