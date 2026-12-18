# Mage AI

Mage is an open-source tool for building data pipelines: you write Python, SQL or R blocks that load, transform and export data in a notebook-style editor, see each block's output as you go, and run the pipeline on a schedule, from an API call or once. This template runs Mage's open-source edition with PostgreSQL.

## What gets deployed

- **mage-ai** (`mageai/mageai:0.9.81`) on port `6789`, public, with the `/api/status` check. It serves the editor and the API and runs the scheduler that starts triggered pipelines. Its **mage-ai-data** volume (5 GB) at `/home/src` holds the project, `default_repo` (pipelines, blocks, `io_config.yaml`, `requirements.txt`), and Mage's data directory: block outputs, run logs and the key that encrypts the secrets you save in Mage.
- **postgres** (`postgres()`): runs, schedules, triggers, users and Mage's secrets metadata.

The JWT secret that signs Mage's sessions is generated at install.

## Install

In the Ployz dashboard, choose **Create**, pick Mage AI from the templates and fill in:

- **Admin email**: the owner account you sign in with.
- **Admin password**: at least 12 characters.

Then choose **Stage template** and **Deploy**. Mage creates the owner from these on its first start, so there's no open sign-up page. Mage keeps its own accounts, so there's no Ployz login in front of it.

## First pipeline

Open the address shown on the **mage-ai** service and sign in. Choose **New pipeline** → **Standard (batch)**, then add a **Data loader** → **Python** → **API** block, put a CSV address in `url` and run the block with its play button. Open **Triggers** → **Run@once** → **Run now** to run the whole pipeline, or **New trigger** → **Schedule** to run it on a schedule.

## Packages and connections

List extra Python packages in `requirements.txt` at the top of the project; Mage installs them each time it starts, so redeploy after you change it. Database and warehouse connections go in `io_config.yaml`, which reads variables with `{{ env_var('NAME') }}`, so you can keep passwords as Sealed variables on the mage-ai service or in Mage's **Secrets**.

## Users and email

Add people under **Settings** → **Users** → **Add new user**. Mage sends no email, so there are no invite or reset links; everyone changes their own password under **Settings** → **Profile**. `DEFAULT_OWNER_PASSWORD` is read only when Mage creates the owner on the first start, so changing it later does nothing.

## License

Mage's open-source edition is under the [Apache 2.0 license](https://github.com/mage-ai/mage-ai/blob/master/LICENSE).

## Links

- [Mage docs](https://docs.mage.ai)
- [Mage on GitHub](https://github.com/mage-ai/mage-ai)
- [Docker setup](https://docs.mage.ai/getting-started/setup)
