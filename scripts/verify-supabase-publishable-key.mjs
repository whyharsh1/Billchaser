import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const publishableKey = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""
).trim();

if (!supabaseUrl) {
  console.error(
    "Deployment blocked: NEXT_PUBLIC_SUPABASE_URL is missing from the local build environment."
  );
  process.exit(1);
}

try {
  const parsed = new URL(supabaseUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Unsupported protocol");
  }
} catch {
  console.error(
    "Deployment blocked: NEXT_PUBLIC_SUPABASE_URL must be a valid HTTP or HTTPS URL."
  );
  process.exit(1);
}

if (!publishableKey) {
  console.error(
    "Deployment blocked: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing. Add the Supabase publishable key to .env.local before building."
  );
  process.exit(1);
}

if (!publishableKey.startsWith("sb_publishable_")) {
  const detectedType = publishableKey.startsWith("eyJ")
    ? "a legacy JWT-based key"
    : "an unrecognised key type";

  console.error(
    [
      "Deployment blocked: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not a Supabase publishable key.",
      `Detected ${detectedType}.`,
      "Use the key beginning with sb_publishable_ from Supabase Dashboard → Settings → API Keys → Publishable and secret API keys.",
      "Do not re-enable or reuse the disabled anon key.",
      "Update .env.local, then run the deployment again. The key value is intentionally not printed."
    ].join("\n")
  );
  process.exit(1);
}

console.log(
  "Supabase browser configuration verified: URL is valid and the new publishable-key format is present."
);
