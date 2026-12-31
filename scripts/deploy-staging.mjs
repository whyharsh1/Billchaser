import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const envFile = resolve(process.cwd(), ".env.staging");
let source;
try {
  source = readFileSync(envFile, "utf8");
} catch {
  console.error("Missing .env.staging. Copy .env.staging.example to .env.staging and fill in the staging project and Dodo TEST values.");
  process.exit(1);
}

const env = { ...process.env };
for (const rawLine of source.split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith("#")) continue;
  const separator = line.indexOf("=");
  if (separator < 1) continue;
  const key = line.slice(0, separator).trim();
  let value = line.slice(separator + 1).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  env[key] = value;
}

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "DODO_PAYMENTS_API_KEY",
  "DODO_PAYMENTS_WEBHOOK_KEY",
  "DODO_PRODUCT_ID_MONTHLY",
  "DODO_PRODUCT_ID_ANNUAL",
];
const missing = required.filter((key) => !env[key] || env[key].startsWith("YOUR_"));
if (missing.length) {
  console.error("Missing staging values in .env.staging: " + missing.join(", "));
  process.exit(1);
}
if (env.DODO_PAYMENTS_ENVIRONMENT !== "test_mode") {
  console.error("Refusing staging deploy: DODO_PAYMENTS_ENVIRONMENT must be test_mode.");
  process.exit(1);
}
if (env.NEXT_PUBLIC_APP_URL !== "https://staging.billchaser.net") {
  console.error("Refusing staging deploy: NEXT_PUBLIC_APP_URL must be https://staging.billchaser.net.");
  process.exit(1);
}
if (env.NEXT_PUBLIC_SUPABASE_URL !== "https://tdgnetetjbylcqrzgqvw.supabase.co") {
  console.error("Check NEXT_PUBLIC_SUPABASE_URL; staging must use a dedicated Supabase project.");
  process.exit(1);
}

const commands = [
  ["opennextjs/cloudflare", "dist/cli/index.js", "build"],
  ["wrangler", "bin/wrangler.js", "deploy", "--env", "staging"],
];

for (const [packageName, entryPoint, ...args] of commands) {
  const cliPath = resolve(
    process.cwd(),
    "node_modules",
    packageName === "opennextjs/cloudflare"
      ? "@opennextjs/cloudflare"
      : packageName,
    entryPoint
  );

  const result = spawnSync(
    process.execPath,
    [cliPath, ...args],
    {
      stdio: "inherit",
      env,
      shell: false,
    }
  );

  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}