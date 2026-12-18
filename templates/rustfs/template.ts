import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, input, inputRef, ref, service, template, volume } from "../../src/helpers.ts";

const version = 1;
const caddyfile = readFileSync(new URL("./files/Caddyfile", import.meta.url), "utf8");

/**
 * RustFS serves the S3 API on 9000 and its console, with the admin API the console calls on its own origin, on 9001.
 * A service gets one address, so the console has a small proxy service of its own, which also sends a plain visit to
 * `/` on to `/rustfs/console/`. Both keep RustFS's own sign-in: S3 keys and the console's access key and secret key.
 */
const app = service("rustfs", {
  image: "rustfs/rustfs:1.0.7",
  template: { id: "rustfs", version },
  healthcheck: { path: "/health/ready", timeoutSeconds: 120 },
  public: { port: 9000 },
  env: {
    RUSTFS_ACCESS_KEY: { value: inputRef("ACCESS_KEY"), exported: true },
    RUSTFS_SECRET_KEY: { value: inputRef("SECRET_KEY"), exported: true },
    RUSTFS_CONSOLE_ENABLE: "true",
    RUSTFS_OBS_LOG_DIRECTORY: "",
    S3_ENDPOINT: { value: "http://${{ PLOYZ_PRIVATE_DOMAIN }}:9000", exported: true },
    S3_REGION: { value: "us-east-1", exported: true },
  },
});

const consoleProxy = service("console", {
  image: "caddy:2",
  startCommand: ["caddy", "run", "--config", "/etc/rustfs-console/Caddyfile", "--adapter", "caddyfile"],
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/health"], timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    RUSTFS_CONSOLE: `${ref("rustfs", "PLOYZ_PRIVATE_DOMAIN")}:9001`,
  },
});

export default template({
  id: "rustfs",
  version,
  requires: [],
  appVersion: "1.0",
  name: "RustFS",
  description: "An S3-compatible object store written in Rust, a MinIO replacement, with its web console on its own address.",
  category: "storage",
  icon: "rustfs",
  inputs: [
    input.string("ACCESS_KEY", {
      label: "Access key",
      hint: "Your admin username for the console and S3. 3 to 20 letters, digits, dots, hyphens or underscores.",
      required: true,
      default: "admin",
      pattern: "[A-Za-z0-9._-]{3,20}",
    }),
    input.secret("SECRET_KEY", {
      label: "Secret key",
      hint: "Your admin password for the console and S3. The console is on a public address, so pick a long one: 12 to 40 characters, letters, digits and symbols all fine. Change it later on the rustfs service's variables.",
      minLength: 12,
      maxLength: 40,
    }),
  ],
  services: [app, consoleProxy],
  volumes: [volume("rustfs-data", [{ service: "rustfs", path: "/data" }], { sizeGb: 10 })],
  configs: [config("caddyfile", [{ name: "Caddyfile", content: caddyfile }], [{ service: "console", path: "/etc/rustfs-console" }])],
  groups: [group("RustFS", ["rustfs", "console"])],
});

export const meta: TemplateMeta = {
  tags: ["rustfs", "s3", "object storage", "minio alternative", "minio replacement", "storage"],
  website: "https://rustfs.com",
  repository: "https://github.com/rustfs/rustfs",
  docs: "https://docs.rustfs.com",
  author: "getployz",
  primaryKeyword: "minio replacement",
  secondaryKeywords: [
    "rustfs",
    "rustfs docker",
    "minio alternative",
    "self hosted s3",
    "s3 compatible storage",
    "self hosted object storage",
  ],
  title: "RustFS: a self-hosted MinIO replacement for S3 storage",
  summary: "Run RustFS, an open-source S3-compatible object store written in Rust, on a server you rent. Buckets, access keys and a web console, like MinIO.",
  about:
    "RustFS is an Apache-licensed object store that speaks the S3 API, so the AWS SDKs, the aws CLI, rclone, restic and any app with an S3 setting connect to it with an endpoint, keys and path-style addressing. It was built to fill the place MinIO left: MinIO no longer publishes community Docker images and has archived its open-source repository, and RustFS keeps the same shape, a single binary with a console for buckets, users, access keys and policies.\n\nThis template serves the S3 API on its own https address, guarded by S3 keys, and the RustFS console on a second address, where you sign in with the access key and secret key you choose at install. Other services in the project reach S3 over the private network with one reference. Objects live on a volume, so they survive a redeploy.",
  replaces: [
    {
      name: "Amazon S3 Standard",
      url: "https://aws.amazon.com/s3/pricing/",
      price: "$0.023 per GB a month, plus requests and transfer",
    },
  ],
  minServer: { memoryGb: 1, diskGb: 40 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Storage grows with the volume you give RustFS.",
  },
  firstSteps: [
    "Your two addresses are in the dashboard: the S3 API on the rustfs service, and the console on the rustfs-console service.",
    "Open the console's address and sign in: your access key goes in **Account** and your secret key in **Key**, as you chose them at install.",
    "Choose **Create Bucket**, name it and choose **Create**. Open the bucket and use **Upload File/Folder** to upload your first file.",
    "Make a key for your app: **Access Keys** → **Add Access Key**, give it a name and **Submit**, then copy the access key and secret key it shows once. Point any S3 client at the rustfs address with those keys, region `us-east-1` and path-style addressing. Apps in the same project can use `${{ rustfs.S3_ENDPOINT }}`, `${{ rustfs.RUSTFS_ACCESS_KEY }}` and `${{ rustfs.RUSTFS_SECRET_KEY }}` instead.",
  ],
  faqs: [
    {
      q: "Is RustFS a good MinIO replacement?",
      a: "For S3 buckets, yes. It speaks the S3 API, so tools and apps built for MinIO or Amazon S3 connect with an endpoint, an access key and a secret key, and its console covers what MinIO's did: buckets, an object browser, users, access keys and policies. MinIO stopped publishing community images, while RustFS ships releases every couple of weeks under the Apache 2.0 license. It reached 1.0 in September 2026, so it's younger than MinIO or SeaweedFS.",
    },
    {
      q: "RustFS or SeaweedFS?",
      a: "Both are S3 stores you can run with a Ployz template. Pick RustFS if you want MinIO's shape: a console with its own login, MinIO-style users and policies, and the `mc`-like `rc` client. Pick SeaweedFS for the longer track record and a web admin behind your Ployz login.",
    },
    {
      q: "Who can reach my buckets?",
      a: "Anyone can reach the S3 address and the console address, but both need your keys: buckets are private by default, and without valid keys RustFS answers Access Denied. A presigned URL or a bucket policy you add yourself can open a file or bucket to others. Pick a long secret key, since the console is on a public address.",
    },
    {
      q: "Why isn't the Ployz login in front of RustFS?",
      a: "S3 clients sign each request with their own keys and can't pass a sign-in page, and the console has its own sign-in with your access key and secret key. A Ployz sign-in on top would make you sign in twice.",
    },
    {
      q: "How do I change my secret key?",
      a: "It's Sealed, so the dashboard never shows it. On the rustfs service's **Variables**, delete `RUSTFS_SECRET_KEY`, add it again with **New Variable** with your new key, **Sealed** and **Exported** ticked, and deploy. RustFS reads its admin keys on every start, so your old key stops working, and services that read `${{ rustfs.RUSTFS_SECRET_KEY }}` pick up the new one on their next deploy. Access keys you made in the console keep working.",
    },
    {
      q: "How much can I store?",
      a: "As much as the rustfs-data volume holds, 10 GB to start. Grow it in the volume's **Settings**; the service keeps running while it grows.",
    },
    {
      q: "Does it work with rclone, restic and the AWS SDKs?",
      a: "Yes. Use the rustfs address as the endpoint, region `us-east-1`, and turn on path-style addressing, which the template serves instead of bucket subdomains: `forcePathStyle: true` in the JavaScript SDK, `UsePathStyle` in Go, `addressing_style: path` in boto3 and `force_path_style = true` in rclone.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 53,
    services: {
      rustfs: 43,
      console: 10,
    },
    diskMb: 1,
  },
  pairsWith: ["databasus", "directus", "seaweedfs"],
};
