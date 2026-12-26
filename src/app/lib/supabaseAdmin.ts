import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

let cachedSupabaseAdmin: SupabaseClient | null = null;

function cleanEnvironmentValue(value: string | undefined) {
  return (value ?? "")
    .trim()
    .replace(/^=\s*/, "")
    .replace(/^["']|["']$/g, "")
    .trim();
}

function getRuntimeEnvironmentValue(name: string) {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    const value = env[name];
    if (typeof value === "string" && value.trim()) {
      return cleanEnvironmentValue(value);
    }
  } catch {
    // Fall back to process.env for local Node.js development.
  }

  return cleanEnvironmentValue(process.env[name]);
}

function getSupabaseAdmin() {
  if (cachedSupabaseAdmin) return cachedSupabaseAdmin;

  const supabaseUrl = getRuntimeEnvironmentValue("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseSecretKey = getRuntimeEnvironmentValue("SUPABASE_SECRET_KEY");

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("Supabase server environment variables are missing.");
  }

  if (!supabaseSecretKey.startsWith("sb_secret_")) {
    throw new Error(
      "Supabase server key is outdated. Set SUPABASE_SECRET_KEY to the new sb_secret_ key in Cloudflare Worker secrets."
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error("Supabase URL is invalid. Check NEXT_PUBLIC_SUPABASE_URL.");
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new Error("Supabase URL must use HTTP or HTTPS.");
  }

  cachedSupabaseAdmin = createClient(
    parsedUrl.toString().replace(/\/$/, ""),
    supabaseSecretKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  return cachedSupabaseAdmin;
}

// Defer client construction until an API handler actually uses Supabase.
// Next.js imports route modules during build-time page-data collection.
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, property) {
    const client = getSupabaseAdmin();
    const value = Reflect.get(client, property, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  },
});
