import {
  readFileSync,
  readdirSync,
  renameSync,
  mkdirSync,
  rmdirSync,
  existsSync
} from "node:fs";

import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

const root = process.cwd();

const source = parseEnv(
  readFileSync(resolve(root, ".env.cloudflare"), "utf8")
);

const config = JSON.parse(
  readFileSync(resolve(root, "wrangler.jsonc"), "utf8")
);

const productionUrl =
  "https://vrqsgicrnndibpwcxfbs.supabase.co";

if (source.NEXT_PUBLIC_SUPABASE_URL !== productionUrl) {
  throw new Error("Incorrect production Supabase URL.");
}

if (!source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_")) {
  throw new Error("Production publishable key missing or invalid.");
}

const expected = {
  BILLCHASER_ENV: "production",
  BILLCHASER_LIVE_CHECKOUT_ENABLED: "false",
  DODO_PAYMENTS_ENVIRONMENT: "live_mode",
  DODO_PRODUCT_ID_MONTHLY: "pdt_0Nuzo1P7VBw72Z6fsD3Ca",
  DODO_PRODUCT_ID_ANNUAL: "pdt_0NuzoFOF4rlwgGWlBRksV"
};

if (config.name !== "bill-chaser") {
  throw new Error("Incorrect production Worker.");
}

for (const [key, value] of Object.entries(expected)) {
  if (config.vars?.[key] !== value) {
    throw new Error("Incorrect production config: " + key);
  }
}

const env = { ...process.env };

for (const key of Object.keys(env)) {
  if (/^(NEXT_PUBLIC_|SUPABASE_|DODO_|BILLCHASER_|RESEND_|BILLING_|PAYMENT_GATEWAY_|CRON_SECRET|TEST_INVOICE_ID|NEXTJS_ENV|CLOUDFLARE_ENV)/i.test(key)) {
    delete env[key];
  }
}

Object.assign(env, expected, {
  NEXT_PUBLIC_SUPABASE_URL: productionUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_APP_URL: "https://www.billchaser.net",
  NODE_ENV: "production",
  NEXTJS_ENV: "production",
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false"
});

const isolation = resolve(root, ".production-env-isolation");

if (existsSync(isolation)) {
  throw new Error("Previous isolation folder exists. Recover it before continuing.");
}

const localFiles = readdirSync(root).filter(
  name => /^(\.env($|\.)|\.dev\.vars($|\.))/.test(name)
);

const moved = [];

mkdirSync(isolation);

try {
  for (const file of localFiles) {
    renameSync(
      resolve(root, file),
      resolve(isolation, file)
    );

    moved.push(file);
  }

  console.log("Production build environment validated.");
  console.log("Staging environment files isolated.");
  console.log("Live checkout disabled.");
  console.log("No private application credentials passed to build.");

  const cli = resolve(
    root,
    "node_modules",
    "@opennextjs/cloudflare",
    "dist/cli/index.js"
  );

  const result = spawnSync(
    process.execPath,
    [cli, "build"],
    {
      env,
      stdio: "inherit",
      shell: false
    }
  );

  if (result.error) throw result.error;

  if (result.status !== 0) {
    throw new Error("Production build failed.");
  }

  console.log("PRODUCTION BUILD PASSED");
  console.log("No deployment performed.");

} finally {
  for (const file of moved.reverse()) {
    renameSync(
      resolve(isolation, file),
      resolve(root, file)
    );
  }

  rmdirSync(isolation);

  console.log("Local environment files restored.");
}