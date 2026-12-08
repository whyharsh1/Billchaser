import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("sponsor_slots")
      .select("slot_number, sponsor_name, tagline, website_url, logo_url, is_active")
      .order("slot_number", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ slots: data || [] });
  } catch (error) {
    console.error("Sponsor slots error:", error);
    return NextResponse.json(
      { error: "Sponsor placements are temporarily unavailable." },
      { status: 503 }
    );
  }
}
