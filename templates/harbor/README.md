# Harbor

Harbor is an open-source container registry from the CNCF. You push and pull Docker and OCI images and Helm charts to your own server, organize them into projects with members and roles, and give CI robot accounts with scoped tokens. It also replicates images to and from other registries, caches Docker Hub as a pull-through proxy, enforces quotas and retention, and cleans up unused layers. This template self-hosts Harbor from its official images, with images stored in S3.

## What gets deployed

- **harbor** (`caddy:2`), public on port `8080`. It plays the part of the nginx in Harbor's own install: `/v2/`, `/api/`, `/service/` and `/c/` go to core, everything else to the portal. Its address is your registry's address, for both the web portal and `docker login`.
- **core** (`goharbor/harbor-core`), private, with Harbor's `/api/v2.0/ping` check. The API, the token service, logins and access control.
- **portal** (`goharbor/harbor-portal`), private. The web UI.
- **jobservice** (`goharbor/harbor-jobservice`), private. Runs replication, garbage collection, retention, quota and webhook jobs from a Redis queue.
- **registry** (`goharbor/registry-photon`), private. The Distribution registry that stores image layers and manifests.
- **registryctl** (`goharbor/harbor-registryctl`), private. Runs garbage collection against the registry's storage for jobservice.
- **postgres**: PostgreSQL from the shared `postgres()` block, with the `registry` database and a generated password.
- **redis**: Redis from the shared `redis()` block, for core's cache, the job queue and the registry's layer cache.
- **s3**: SeaweedFS from the shared `seaweedfs()` block, private, with a `harbor` bucket that holds every image layer. Its volume starts at 10 GB.

None of the Harbor services keeps anything on disk. Every secret Harbor's install generates (the core, jobservice and registry secrets, the CSRF key, the key that encrypts stored passwords, and the registry credential core uses) is generated at install and sealed.

Trivy image scanning is left out to keep the template small; until a scanner is added, artifacts show **Unsupported** under **Vulnerabilities**.

## First run

1. Enter a password for Harbor's `admin` user when you install the template. Harbor asks for 8 to 128 characters with at least one capital letter, one small letter and one digit.
2. Once the deploy finishes, open the harbor service's address in the Ployz dashboard and sign in as `admin` with that password.
3. Choose **New Project**, name it (for example `demo`) and choose **OK**.
4. On your computer, run `docker login <your Harbor address>` with the same user, then tag and push an image as `<your Harbor address>/demo/<image>:<tag>`. It shows up under the project's **Repositories**.

Harbor keeps its own accounts, which `docker login`, CI and robot accounts sign in with, so there's no Ployz login in front of it. The admin password is read only on the first start: change it later under **admin** → **Change Password** in Harbor, not in the dashboard. Add people under **Administration** → **Users**; self-registration is off.

## Storage and scaling

Image layers go to the S3 bucket, so the Harbor services carry no volume. Grow the s3 service's volume in the dashboard under its **Settings** → **Storage limit** → **Grow** as your images grow, and run **Administration** → **Clean Up** → **Garbage Collection** to free the space of deleted images.

Core signs registry tokens with a key it makes when it starts, so keep core at one replica. Portal, jobservice and registry can run more.

## Mail

Harbor sends no mail and needs no SMTP server: its backend has no password-reset mail. When someone forgets their password, the admin sets a new one under **Administration** → **Users** → **Reset Password**.

## Links

- [Harbor documentation](https://goharbor.io/docs/)
- [Harbor on GitHub](https://github.com/goharbor/harbor)
- [Pushing images to Harbor](https://goharbor.io/docs/main/working-with-projects/working-with-images/pulling-pushing-images/)
