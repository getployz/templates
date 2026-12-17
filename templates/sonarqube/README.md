# SonarQube

SonarQube Community Build checks your code for bugs, security vulnerabilities, code smells, duplication and coverage in more than 20 languages. Your CI runs a scanner after each build, and SonarQube keeps the history and the quality gate. This template runs it on PostgreSQL.

## What gets deployed

- **sonarqube** (`sonarqube:26.12.0.136340-community`) exposed on port `9000`, with its own sign-in.
- **sonarqube-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for SonarQube's data, wired over private networking.
- **sonarqube-data** volume for SonarQube's search index, which it rebuilds from PostgreSQL when it's missing.
- **sonarqube-extensions** volume for plugins you add.
- **sonarqube-postgres-data** persistent volume.

The volumes also keep SonarQube to one copy at a time, which it needs: two SonarQube servers on one database corrupt it.

## First sign-in

Open your SonarQube address from the service in the Ployz dashboard once the deploy finishes. The first start takes two or three minutes. Sign in as `admin` with the password `admin`; SonarQube makes you choose a new password straight away. Do that before you share the address.

SonarQube keeps its own accounts instead of the Ployz login, because scanners in your CI reach the same address with SonarQube tokens.

## vm.max_map_count

SonarQube's embedded Elasticsearch normally refuses to start unless the host's `vm.max_map_count` is at least 262144, and a container can't raise it. The template sets `SONAR_SEARCH_JAVAADDITIONALOPTS=-Dnode.store.allow_mmap=false`, so Elasticsearch doesn't use memory-mapped files and starts with the host's default. If you raise `vm.max_map_count` on your Server, you can delete that variable.

## Mail

The template sets up no SMTP server. SonarQube then sends no notifications and puts nothing about mail in its logs. Add your SMTP server under **Administration** → **Configuration** → **General Settings** → **Email Notification** to get notifications.

## Upgrades

A new SonarQube version arrives as a new template version. After deploying one, SonarQube may ask for a database upgrade: open `/setup` on your address and choose **Upgrade**. Ployz snapshots the volumes before each deploy, so the PostgreSQL data from before the upgrade can be restored from the postgres volume's snapshots.

## Install via CLI

```bash
ployz template install sonarqube
ployz deploy
```
