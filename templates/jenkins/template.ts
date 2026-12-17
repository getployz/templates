import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["jenkins", "ci", "cd", "pipelines", "automation", "devops"],
  website: "https://www.jenkins.io",
  repository: "https://github.com/jenkinsci/jenkins",
  docs: "https://www.jenkins.io/doc/",
  author: "getployz",
  primaryKeyword: "jenkins docker",
  secondaryKeywords: [
    "self host jenkins",
    "jenkins self hosted",
    "jenkins lts docker",
    "deploy jenkins",
    "jenkins configuration as code",
    "jenkins pipeline server",
  ],
  title: "Self-host Jenkins LTS with Docker, ready to sign in",
  summary: "Run Jenkins LTS on a server you rent, with your admin account and the Pipeline and Git plugins set up at install. No unlock key, no setup wizard.",
  about: "Jenkins is the open-source automation server behind a huge share of the world's CI/CD. You describe a build in a `Jenkinsfile`, and Jenkins checks out your code, runs your steps and keeps the history, with around two thousand plugins for every tool and service.\n\nThe usual Jenkins Docker install starts with an unlock key you copy out of the container's logs, then a setup wizard. This template skips both: Jenkins starts with the admin account you name at install, set up with Jenkins Configuration as Code, and with the Pipeline, Git and GitHub plugins already installed. Jobs run on Jenkins's own built-in node, and everything Jenkins keeps (jobs, build history, plugins, credentials) lives on one volume.",
  replaces: [
    {
      name: "GitHub Actions on private repositories",
      url: "https://github.com/pricing",
      price: "2,000 free minutes a month on Free, then billed per minute",
    },
    {
      name: "CircleCI Performance",
      url: "https://circleci.com/pricing/",
      price: "From $15 a month",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Give builds more CPU and memory if they compile large projects.",
  },
  firstSteps: [
    "Open your Jenkins address, shown on the jenkins service in the dashboard, once the deploy finishes. The first start installs Jenkins's plugins, so give it a minute or two.",
    "Sign in as `admin` with the admin password you chose when you installed the template. There's no unlock key or setup wizard to go through.",
    "Choose **New Item**, name it, pick **Pipeline**, and under **Pipeline** choose **Pipeline script from SCM** → **Git** with your repository's URL, or paste a script into **Pipeline script**. Save, then **Build Now**.",
    "Open the build and choose **Console Output** to follow it. Add a deploy key or token under **Manage Jenkins** → **Credentials** to build private repositories.",
  ],
  faqs: [
    {
      q: "Why don't I need the unlock key from the logs?",
      a: "A plain Jenkins install prints a one-time unlock key in its logs and opens a setup wizard. This template turns the wizard off and creates the `admin` account from the password you typed at install, using Jenkins Configuration as Code, so you sign in straight away. Jenkins never writes an unlock key.",
    },
    {
      q: "How do I change the admin password?",
      a: "Jenkins Configuration as Code sets the admin account from the sealed `ADMIN_PASSWORD` variable on every start, so a password changed only inside Jenkins goes back after the next restart. To change it, open the jenkins service's **Variables** in the Ployz dashboard, delete `ADMIN_PASSWORD`, add it again with the new password and **Sealed** ticked, and deploy. Other people's accounts, made under **Manage Jenkins** → **Users**, keep the passwords they set.",
    },
    {
      q: "Where do my builds run?",
      a: "On Jenkins's built-in node, inside the jenkins container, with two executors. Build steps can use what the Jenkins image has, such as `git`, `curl` and Java 21. There's no Docker socket, so `docker build` and the Docker Pipeline plugin's `agent { docker … }` don't work. For other tools, install them in a build step, or connect an agent machine under **Manage Jenkins** → **Nodes** with **Use WebSocket** ticked. A build on the built-in node can read everything Jenkins holds, including its stored credentials and the admin password, so build only repositories you trust there. Workspaces live on Jenkins's 10 GB volume; add `cleanWs()` at the end of a pipeline to free them.",
    },
    {
      q: "Which plugins come installed?",
      a: "Pipeline, Git, GitHub Branch Source, Pipeline: GitHub Groovy Libraries, Pipeline Graph View, Credentials Binding, Folders, Timestamper, Workspace Cleanup, Build Timeout, OWASP Markup Formatter and Configuration as Code. The first start downloads them into Jenkins's volume. Install or update others under **Manage Jenkins** → **Plugins**; they stay on the volume across deploys. Later starts don't download plugins again, so after a newer Jenkins version arrives, update your plugins there too.",
    },
    {
      q: "Why do the security settings go back after a restart?",
      a: "Jenkins Configuration as Code applies the template's `jenkins.yaml` on every start. It sets the sign-in (Jenkins's own user list, no self sign-up), lets every signed-in user do everything and hides Jenkins from anonymous visitors, sets two executors and the Jenkins URL. To change those, edit `jenkins.yaml` in the jenkins-casc config in the Ployz dashboard and deploy. Everything else, such as jobs, plugins and credentials, you change inside Jenkins.",
    },
    {
      q: "Who can reach my Jenkins?",
      a: "Anyone with the address reaches Jenkins's sign-in page, and nothing else until they sign in: anonymous visitors can't read jobs or builds, and nobody can sign themselves up. There's no Ployz login in front, because Jenkins keeps its own accounts and webhooks from GitHub and other services must reach it. Use a long admin password and give each person their own account.",
    },
    {
      q: "Is self-hosted Jenkins free?",
      a: "Yes. Jenkins is open source under the MIT license, and its plugins are open source too, with no limit on users, jobs or build minutes, so you pay only for the server.",
    },
  ],
  license: "MIT",
  verified: "2026-12-17",
  pairsWith: [
    "sonarqube",
    "gitea",
    "forgejo",
  ],
};

import { config, group, input, inputRef, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const plugins = [
  "configuration-as-code",
  "workflow-aggregator",
  "git",
  "github-branch-source",
  "pipeline-github-lib",
  "pipeline-graph-view",
  "credentials-binding",
  "cloudbees-folder",
  "timestamper",
  "ws-cleanup",
  "build-timeout",
  "antisamy-markup-formatter",
];

const casc = config(
  "casc",
  [
    {
      name: "jenkins.yaml",
      content: [
        "jenkins:",
        "  numExecutors: 2",
        "  securityRealm:",
        "    local:",
        "      allowsSignup: false",
        "      users:",
        "        - id: \"admin\"",
        "          password: \"${ADMIN_PASSWORD}\"",
        "  authorizationStrategy:",
        "    loggedInUsersCanDoAnything:",
        "      allowAnonymousRead: false",
        "unclassified:",
        "  location:",
        "    url: \"${JENKINS_URL}\"",
        "",
      ].join("\n"),
    },
  ],
  [{ service: "jenkins", path: "/etc/jenkins/casc" }],
);

const app = service("jenkins", {
  image: "jenkins/jenkins:2.580.3",
  template: { id: "jenkins", version },
  startCommand: [
    "sh",
    "-c",
    `marker="$JENKINS_HOME/plugins/.ployz-plugins"; if [ ! -f "$marker" ]; then jenkins-plugin-cli --plugin-download-directory "$JENKINS_HOME/plugins" --plugins ${plugins.join(" ")} && touch "$marker" || exit 1; fi; exec /usr/local/bin/jenkins.sh`,
  ],
  healthcheck: { path: "/login", timeoutSeconds: 300 },
  public: { port: 8080 },
  env: {
    JAVA_OPTS: "-Djenkins.install.runSetupWizard=false",
    CASC_JENKINS_CONFIG: "/etc/jenkins/casc/jenkins.yaml",
    JENKINS_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "jenkins",
  version,
  requires: [],
  appVersion: "2.580",
  name: "Jenkins",
  description: "The open-source automation server for CI/CD pipelines, with your admin account and the Pipeline and Git plugins set up at install.",
  category: "development",
  icon: "jenkins",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "You sign in to Jenkins as admin with this password. Jenkins sets admin back to it on every start; to change it later, replace the sealed ADMIN_PASSWORD variable on the jenkins service and deploy.",
      minLength: 12,
    }),
  ],
  services: [app],
  volumes: [volume("home", [{ service: "jenkins", path: "/var/jenkins_home" }], { sizeGb: 10 })],
  configs: [casc],
  groups: [group("Jenkins", ["jenkins"])],
});
