import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const providerError = requestUrl.searchParams.get("error");

  const loginUrl = new URL("/login?error=confirmation_failed", requestUrl.origin);

  // Supabase sends error details to the redirect URL for expired or invalid links.
  if (providerError || (!code && !(tokenHash && otpType))) {
    return NextResponse.redirect(loginUrl);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase public environment variables are missing in the auth callback.");
    return NextResponse.redirect(loginUrl);
  }

  try {
    const cookieStore = await cookies();

    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    });

    // PKCE redirects provide a code; custom Supabase email templates may provide a token hash.
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({
          token_hash: tokenHash!,
          type: otpType!,
        });

    if (error) {
      console.error("Supabase email confirmation failed:", error.message);
      return NextResponse.redirect(loginUrl);
    }

    // The exchanged session is saved in secure auth cookies before the redirect.
    const requestedNext = requestUrl.searchParams.get("next");
    const safeNext =
      requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
        ? requestedNext
        : "/dashboard";
    return NextResponse.redirect(new URL(safeNext, requestUrl.origin));
  } catch (error) {
    console.error("Unexpected Supabase auth callback error:", error);
    return NextResponse.redirect(loginUrl);
  }
}
