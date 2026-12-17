# Apache Airflow

Apache Airflow schedules and monitors data pipelines written in Python. This template runs Airflow 3 with the CeleryExecutor, split into services the way upstream's Docker Compose runs it, on PostgreSQL and Redis.

## What gets deployed

- **airflow** (`apache/airflow:3.4.1`): the API server, which serves the web UI and REST API on port `8080`. Its pre-deploy step migrates the database and creates the admin account from your install inputs.
- **airflow-scheduler**, **airflow-dag-processor**, **airflow-triggerer** and **airflow-worker**: the rest of Airflow on the same image. The worker is a Celery worker; raise its replicas to run more tasks at once.
- **airflow-files** (FileBrowser Quantum): a file manager for the DAGs folder, behind the Ployz login.
- **airflow-dags** volume: the DAGs folder, shared by the file manager, the DAG processor and the workers.
- **airflow-postgres** with its volume: Airflow's metadata database and Celery's results.
- **airflow-redis** with its volume: the Celery task queue.
- **airflow-s3** (SeaweedFS) with its volume: task logs, so they stay readable after a worker is replaced.

## First run

Open the address on the airflow service and sign in with the admin username and password you chose at install. Airflow's own example DAGs are loaded; switch one on and trigger it to see a run.

## Add DAGs

Open the address on the files service, choose **Continue with Ployz**, and upload your `.py` files. The DAG processor scans the folder every minute and picks them up. To read DAGs from Git instead, use Airflow 3's Git DAG bundle (see the FAQ on the template page).

## Email

Airflow sends no email until you add an SMTP connection, and it has no password-reset mail. Admins reset passwords under **Security** → **Users**.

## Links

- [Apache Airflow](https://airflow.apache.org)
- [Docker Compose setup](https://airflow.apache.org/docs/apache-airflow/stable/howto/docker-compose/index.html)
- [Source](https://github.com/apache/airflow)
