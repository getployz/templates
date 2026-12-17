# OpenBao

OpenBao is an open-source secrets store forked from HashiCorp Vault and run by the Linux Foundation. It keeps versioned secrets, issues short-lived database credentials, runs a private certificate authority and encrypts data for your apps, behind Vault's API. This template runs it with its web UI on PostgreSQL.

## What gets deployed

- **openbao** (`openbao/openbao:2.7`), exposed on port `8200` with the `/v1/sys/health` health check. It has no volume.
- **openbao-postgres**, the PostgreSQL database OpenBao stores its encrypted data in, wired over private networking, with its **openbao-postgres-data** volume.
- **openbao-settings**, the server config (`openbao.hcl`): the web UI, the listener behind your Server's HTTPS, PostgreSQL storage and the static seal.

## Install

In the Ployz dashboard, choose **Create**, pick OpenBao from the templates, then **Stage template** and **Deploy**. It asks for nothing.

## First run

Open your OpenBao address from the openbao service in the Ployz dashboard. It shows **Let's set up the initial set of root keys**: whoever submits it first holds the root token, so do it right after the deploy.

1. Enter **Key shares** and **Key threshold**, such as 3 and 2, and choose **Initialize**.
2. OpenBao shows the **Initial root token** and your recovery keys once. Choose **Download keys** and keep the file away from this server.
3. Choose **Continue to Authenticate**, sign in with **Token** and the root token, then enable a KV secrets engine and create your first secret.

OpenBao keeps its own sign-in instead of the Ployz login, because apps, CI jobs and the CLI reach its API with their own tokens.

## Auto-unseal

OpenBao starts sealed and normally needs a quorum of unseal keys typed in after every restart. This template turns on its static seal instead, with a 32-byte key generated at install as the Sealed `BAO_SEAL_KEY` variable, so OpenBao unseals itself on every start and can move between Servers. PostgreSQL also holds OpenBao's lock, so during a deploy the new copy waits as a standby until the old one stops. Keep the openbao service at one replica: a second copy would only stand by. The keys from the first run are recovery keys, used to generate a new root token or rotate keys.

Don't edit or delete `BAO_SEAL_KEY`, and don't remove the openbao service to reinstall it: the data in PostgreSQL can't be read without that key. Keep Ployz backups of the postgres volume; they're only useful with the same key, on this install.

## Install via CLI

```bash
ployz template install openbao
ployz deploy
```

Upstream: [openbao.org](https://openbao.org), [source](https://github.com/openbao/openbao), [docs](https://openbao.org/docs/).
