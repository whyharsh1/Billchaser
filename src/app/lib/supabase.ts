import { createBrowserClient } from "@supabase/ssr";

function cleanEnvironmentValue(value: string | undefined) {
  return (value ?? "")
    .trim()
    .replace(/^=\s*/, "")
    .replace(/^["']|["']$/g, "")
    .trim();
}

// Cloudflare must rebuild Preview after NEXT_PUBLIC_ build variables change.
export function createClient() {
  const supabaseUrl = cleanEnvironmentValue(
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  const supabasePublishableKey = cleanEnvironmentValue(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase browser environment variables are missing.");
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

  return createBrowserClient(
    parsedUrl.toString().replace(/\/$/, ""),
    supabasePublishableKey
  );
}
