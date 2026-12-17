# Jenkins

Jenkins is the open-source automation server for CI/CD: describe a build in a `Jenkinsfile` and Jenkins checks out your code, runs the steps and keeps the history. This template runs Jenkins LTS with your admin account and the Pipeline and Git plugins set up at install.

## What gets deployed

- **jenkins** (`jenkins/jenkins:2.580.3`) exposed on port `8080`, with its own sign-in.
- **jenkins-home** volume for `/var/jenkins_home`: jobs, build history, workspaces, plugins and credentials.
- **jenkins-casc** config with `jenkins.yaml`, read by Jenkins Configuration as Code.

## First sign-in

Open your Jenkins address from the service in the Ployz dashboard once the deploy finishes. The first start downloads Jenkins's plugins, so it takes a minute or two. Sign in as `admin` with the admin password you chose at install.

There's no unlock key and no setup wizard: the template turns the wizard off and creates `admin` with Jenkins Configuration as Code from the `ADMIN_PASSWORD` variable, so Jenkins never prints an unlock key in its logs. Jenkins applies `jenkins.yaml` on every start, so the admin password always matches that variable. To change it, delete the sealed `ADMIN_PASSWORD` variable on the jenkins service, add it again with the new password and **Sealed** ticked, and deploy. `jenkins.yaml` also sets Jenkins's own user list with sign-up off, lets signed-in users do everything and hides Jenkins from anonymous visitors.

Jenkins keeps its own accounts instead of the Ployz login, because webhooks from GitHub and other services must reach it.

## Builds

Builds run on Jenkins's built-in node, in the jenkins container, with two executors. They can use the tools in the Jenkins image, such as `git`, `curl` and Java 21. There's no Docker socket, so `docker build` and `agent { docker … }` don't work; connect an agent machine for those, with **Use WebSocket** ticked, since Jenkins's agent port isn't published. A build on the built-in node can read everything Jenkins holds, including stored credentials and the `ADMIN_PASSWORD` variable, so build only repositories you trust there. Workspaces share the 10 GB volume; `cleanWs()` frees them.

## Plugins

The first start installs Configuration as Code, Pipeline, Git, GitHub Branch Source, Pipeline: GitHub Groovy Libraries, Pipeline Graph View, Credentials Binding, Folders, Timestamper, Workspace Cleanup, Build Timeout and OWASP Markup Formatter onto the volume. Later starts keep what's there, so plugins you add or update under **Manage Jenkins** → **Plugins** stay. Because later starts skip the download, update your plugins there after a template update brings a newer Jenkins.

## Install via CLI

```bash
ployz template install jenkins
ployz deploy
```
