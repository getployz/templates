// Writes AFFiNE's private key and storage settings into ~/.affine/config before the server or its migrations start.
// AFFiNE reads its S3 settings only from config.json or its admin panel, and Ployz config files can't hold secrets, so
// this builds config.json from environment variables at each start. AFFiNE signs with a P-256 key in PEM form, which no
// Ployz generator makes, so it derives one from the generated AFFINE_KEY_SEED: the same key on every start and replica.
import { createECDH, createPrivateKey } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";

const env = (name) => {
  const value = process.env[name];
  if (!value) {
    console.error(`${name} is not set.`);
    process.exit(1);
  }
  return value;
};

const dir = `${homedir()}/.affine/config`;
mkdirSync(dir, { recursive: true });

const seed = Buffer.from(env("AFFINE_KEY_SEED"), "hex");
const ecdh = createECDH("prime256v1");
ecdh.setPrivateKey(seed);
const point = ecdh.getPublicKey();
const key = createPrivateKey({
  format: "jwk",
  key: {
    kty: "EC",
    crv: "P-256",
    d: seed.toString("base64url"),
    x: point.subarray(1, 33).toString("base64url"),
    y: point.subarray(33).toString("base64url"),
  },
});
writeFileSync(`${dir}/private.key`, key.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });

const s3 = (bucket) => ({
  provider: "aws-s3",
  bucket,
  config: {
    endpoint: env("S3_ENDPOINT"),
    region: env("S3_REGION"),
    forcePathStyle: true,
    credentials: { accessKeyId: env("S3_ACCESS_KEY_ID"), secretAccessKey: env("S3_SECRET_ACCESS_KEY") },
  },
});
const config = {
  $schema: "https://github.com/toeverything/affine/releases/latest/download/config.schema.json",
  storages: { "blob.storage": s3("affine-blobs"), "avatar.storage": s3("affine-avatars") },
  copilot: { storage: s3("affine-copilot") },
};
writeFileSync(`${dir}/config.json`, JSON.stringify(config, null, 2), { mode: 0o600 });
