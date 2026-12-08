import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

// Returns the aggregate number of anonymous page views recorded by BillChaser.
export async function GET() {
  try {
    const { count, error } = await supabaseAdmin
      .from("site_page_views")
      .select("id", { count: "exact", head: true });

    if (error) throw error;

    return NextResponse.json(
      { pageViews: count ?? 0, metric: "page_views" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Page-view count error:", error);
    return NextResponse.json(
      { error: "Unable to load page views right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

// Records one page load. No cookie, visitor ID, IP address, referrer, or user ID
// is written to the page-view table.
export async function POST() {
  try {
    const { error: insertError } = await supabaseAdmin
      .from("site_page_views")
      .insert({ viewed_at: new Date().toISOString() });

    if (insertError) throw insertError;

    const { count, error: countError } = await supabaseAdmin
      .from("site_page_views")
      .select("id", { count: "exact", head: true });

    if (countError) throw countError;

    return NextResponse.json(
      { pageViews: count ?? 0, metric: "page_views" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Page-view recording error:", error);
    return NextResponse.json(
      { error: "Unable to record this page view right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
