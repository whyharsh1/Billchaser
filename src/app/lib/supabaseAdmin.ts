import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedSupabaseAdmin: SupabaseClient | null = null;

function cleanEnvironmentValue(value: string | undefined) {
  return (value ?? "")
    .trim()
    .replace(/^=\s*/, "")
    .replace(/^["']|["']$/g, "")
    .trim();
}

function getSupabaseAdmin() {
  if (cachedSupabaseAdmin) return cachedSupabaseAdmin;

  const supabaseUrl = cleanEnvironmentValue(
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  const supabaseSecretKey = cleanEnvironmentValue(
    process.env.SUPABASE_SECRET_KEY
  );

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("Supabase server environment variables are missing.");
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
