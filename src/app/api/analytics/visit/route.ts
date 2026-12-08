import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

// Returns the aggregate number of recorded browser-tab visits.
export async function GET() {
  try {
    const { count, error } = await supabaseAdmin
      .from("site_visits")
      .select("id", { count: "exact", head: true });

    if (error) throw error;

    return NextResponse.json(
      { visits: count ?? 0, metric: "visits" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Visit count error:", error);
    return NextResponse.json(
      { error: "Unable to load visits right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

// The client sends this once per browser tab session. The server stores only
// an aggregate timestamp, not a visitor ID, IP address, referrer, or user ID.
export async function POST() {
  try {
    const { error: insertError } = await supabaseAdmin
      .from("site_visits")
      .insert({ visited_at: new Date().toISOString() });

    if (insertError) throw insertError;

    const { count, error: countError } = await supabaseAdmin
      .from("site_visits")
      .select("id", { count: "exact", head: true });

    if (countError) throw countError;

    return NextResponse.json(
      { visits: count ?? 0, metric: "visits" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Visit recording error:", error);
    return NextResponse.json(
      { error: "Unable to record this visit right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
