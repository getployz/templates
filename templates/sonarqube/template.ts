import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["sonarqube", "code quality", "static analysis", "security", "ci", "devops"],
  website: "https://www.sonarsource.com/open-source-editions/sonarqube-community-edition/",
  repository: "https://github.com/SonarSource/sonarqube",
  docs: "https://docs.sonarsource.com/sonarqube-community-build/",
  author: "getployz",
  primaryKeyword: "sonarqube docker",
  secondaryKeywords: [
    "sonarqube self hosted",
    "sonarqube community build",
    "sonarqube postgres",
    "deploy sonarqube",
    "sonarqube docker compose",
  ],
  title: "Self-host SonarQube Community Build with Docker and PostgreSQL",
  summary: "Run SonarQube Community Build on PostgreSQL on a server you rent, and check every branch for bugs, vulnerabilities and code smells from your CI.",
  about: "SonarQube reads your code and reports bugs, security vulnerabilities, code smells, duplication and test coverage, in more than 20 languages including Java, JavaScript, TypeScript, Python, C#, Go, PHP and Kotlin. Your CI runs a scanner after each build, and SonarQube keeps the history and fails a build that doesn't meet your quality gate.\n\nThis template runs SonarQube Community Build, the free edition, on PostgreSQL behind your Server's HTTPS. SonarQube's embedded Elasticsearch normally needs `vm.max_map_count` raised on the host, which a container can't do, so the template runs it without memory-mapped files instead. Nothing needs changing on your Server.",
  replaces: [
    {
      name: "SonarQube Cloud Team",
      url: "https://www.sonarsource.com/plans-and-pricing/",
      price: "From $32 a month for up to 100k lines of code",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026. SonarQube uses about 2.5 GB of memory with PostgreSQL.",
  },
  firstSteps: [
    "Open your SonarQube address, shown on the sonarqube service in the dashboard, once the deploy finishes. The first start sets up the database, so give it two or three minutes.",
    "Sign in as `admin` with the password `admin`. SonarQube makes you choose a new password straight away, so do this before you share the address.",
    "Choose **Create a local project**, give it a name and key, and pick **Locally** as the analysis method. Generate a token and pick your build tool to get the scanner command.",
    "Run that command from your project or your CI. When it finishes, the project page shows its bugs, vulnerabilities, code smells and quality gate.",
  ],
  faqs: [
    {
      q: "What is the default SonarQube login?",
      a: "`admin` with the password `admin`. SonarQube asks for a new password the first time you sign in and won't let you go on until you set one. Until then anyone who opens the address can sign in with it, so do it right after the deploy.",
    },
    {
      q: "Do I need to raise vm.max_map_count on my Server?",
      a: "No. SonarQube's search runs on an embedded Elasticsearch, which by default needs the host's `vm.max_map_count` set to at least 262144, and a container can't change that. The template starts Elasticsearch with memory-mapped files turned off (`node.store.allow_mmap=false`), which passes its checks with the host's default. Search is a little slower on very large instances; if you raise `vm.max_map_count` on the Server yourself, you can delete the `SONAR_SEARCH_JAVAADDITIONALOPTS` variable.",
    },
    {
      q: "How do I scan a project from CI?",
      a: "Create the project in SonarQube, then generate a token under **My Account** → **Security**. Give your CI the token as `SONAR_TOKEN` and your SonarQube address as `SONAR_HOST_URL`, and run the scanner for your build tool: the Maven or Gradle plugin, `dotnet sonarscanner`, or the `sonarsource/sonar-scanner-cli` image for everything else. SonarQube shows the exact command for your project under **Locally**.",
    },
    {
      q: "Can SonarQube check pull requests and branches?",
      a: "Community Build analyzes one branch per project, usually your main branch, and shows new issues since the last version. Pull request decoration and analysis of several branches need a paid SonarQube Server edition.",
    },
    {
      q: "What happens when SonarQube updates?",
      a: "A new SonarQube version arrives as a new version of this template. After you deploy one, SonarQube may need to upgrade its database: its address then shows a maintenance page, and you open `/setup` on your address and choose **Upgrade**. Ployz snapshots the volumes before each deploy, so if an upgrade goes wrong you can restore the PostgreSQL volume from the snapshot taken before it.",
    },
    {
      q: "Who can reach my SonarQube?",
      a: "Anyone with the address reaches SonarQube's sign-in. New installs require sign-in to see anything, and only an admin can create accounts. There's no Ployz login in front, because scanners in your CI send a SonarQube token to the same address.",
    },
    {
      q: "Is SonarQube Community Build free?",
      a: "Yes. The server is open source under the LGPL 3.0, with no limit on users, projects or lines of code, so you pay only for the server. The language analyzers inside it are free to use under Sonar's own source-available license. Branch and pull request analysis, more languages and security reports are in the paid editions.",
    },
  ],
  license: "LGPL-3.0-only",
  licenseNote: "The SonarQube server is LGPL-3.0, and the language analyzers bundled with Community Build are free to use under Sonar's source-available SSALv1, which isn't OSI open source.",
  verified: "2026-12-17",
  pairsWith: [
    "jenkins",
    "gitea",
    "gitlab",
  ],
};

import { group, postgres, service, template, volume } from "../../src/helpers.ts";

const version = 1;

const db = postgres("postgres", { database: "sonarqube" });

const app = service("sonarqube", {
  image: "sonarqube:26.12.0.136340-community",
  template: { id: "sonarqube", version },
  startCommand: ["sh", "-c", `exec /opt/sonarqube/docker/entrypoint.sh "-Dsonar.core.serverBaseURL=$SONAR_BASE_URL"`],
  healthcheck: {
    command: `curl -fsS http://127.0.0.1:9000/api/system/status | grep -Eq '"status":"(UP|DB_MIGRATION_NEEDED|DB_MIGRATION_RUNNING)"'`,
    timeoutSeconds: 600,
  },
  public: { port: 9000 },
  env: {
    SONAR_JDBC_URL: `jdbc:postgresql://${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    SONAR_JDBC_USERNAME: db.env.PGUSER,
    SONAR_JDBC_PASSWORD: db.env.PGPASSWORD,
    SONAR_SEARCH_JAVAADDITIONALOPTS: "-Dnode.store.allow_mmap=false",
    SONAR_BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
  },
});

export default template({
  id: "sonarqube",
  version,
  requires: ["long_healthcheck"],
  appVersion: "26.12",
  name: "SonarQube",
  description: "SonarQube Community Build: code quality and security checks for 20+ languages, fed by your CI, on PostgreSQL.",
  category: "development",
  icon: "sonarqube",
  services: [app, db.service],
  volumes: [
    volume("data", [{ service: "sonarqube", path: "/opt/sonarqube/data" }], { sizeGb: 5 }),
    volume("extensions", [{ service: "sonarqube", path: "/opt/sonarqube/extensions" }], { sizeGb: 1 }),
    ...db.volumes,
  ],
  groups: [group("SonarQube", ["sonarqube", "postgres"])],
});
