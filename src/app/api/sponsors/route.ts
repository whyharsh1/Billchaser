import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("sponsor_slots")
      .select("slot_number, sponsor_name, tagline, website_url, logo_url, is_active, starts_at, ends_at")
      .eq("is_active", true)
      .order("slot_number", { ascending: true });

    if (error) throw error;

    const now = Date.now();
    const activeSlots = (data || []).filter((slot) => {
      const startsAt = slot.starts_at ? new Date(slot.starts_at).getTime() : null;
      const endsAt = slot.ends_at ? new Date(slot.ends_at).getTime() : null;
      return (startsAt === null || startsAt <= now) && (endsAt === null || endsAt > now);
    });

    return NextResponse.json({ slots: activeSlots });
  } catch (error) {
    console.error("Sponsor slots error:", error);
    return NextResponse.json(
      { error: "Sponsor placements are temporarily unavailable." },
      { status: 503 }
    );
  }
}
