import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

const COOKIE_NAME = "bc_reach";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function signVisitorId(visitorId: string, secret: string) {
  return createHmac("sha256", secret).update(visitorId).digest("hex");
}

function readSignedVisitorId(value: string | undefined, secret: string) {
  if (!value) return null;

  const [visitorId, signature] = value.split(".");
  if (
    !visitorId ||
    !signature ||
    !/^[0-9a-f-]{36}$/i.test(visitorId) ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return null;
  }

  const expected = Buffer.from(signVisitorId(visitorId, secret), "hex");
  const supplied = Buffer.from(signature, "hex");

  return expected.length === supplied.length &&
    timingSafeEqual(expected, supplied)
    ? visitorId
    : null;
}

// Return only an aggregate count; no individual visitor identifiers are exposed.
export async function GET() {
  try {
    const { count, error } = await supabaseAdmin
      .from("site_unique_visitors")
      .select("visitor_id", { count: "exact", head: true });

    if (error) throw error;

    return NextResponse.json(
      { uniqueBrowsers: count ?? 0, metric: "unique_browsers" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Reach count error:", error);
    return NextResponse.json(
      { error: "Unable to load reach right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

// Counts distinct first-party browser IDs. It does not collect names, emails, or IP addresses.
export async function POST(request: NextRequest) {
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!secret) {
    return NextResponse.json(
      { error: "Reach analytics are not configured." },
      { status: 503 }
    );
  }

  try {
    const existingValue = request.cookies.get(COOKIE_NAME)?.value;
    const existingId = readSignedVisitorId(existingValue, secret);
    const visitorId = existingId || randomUUID();

    const { error: insertError } = await supabaseAdmin
      .from("site_unique_visitors")
      .upsert(
        { visitor_id: visitorId },
        { onConflict: "visitor_id", ignoreDuplicates: true }
      );

    if (insertError) throw insertError;

    const { count, error: countError } = await supabaseAdmin
      .from("site_unique_visitors")
      .select("visitor_id", { count: "exact", head: true });

    if (countError) throw countError;

    const response = NextResponse.json({
      uniqueBrowsers: count ?? 0,
      metric: "unique_browsers",
    });

    if (!existingId) {
      response.cookies.set({
        name: COOKIE_NAME,
        value: `${visitorId}.${signVisitorId(visitorId, secret)}`,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      });
    }

    return response;
  } catch (error) {
    console.error("Reach analytics error:", error);
    return NextResponse.json(
      { error: "Unable to record reach right now." },
      { status: 503 }
    );
  }
}
