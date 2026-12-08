import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

type ApplicationBody = {
  companyName?: unknown;
  contactName?: unknown;
  contactEmail?: unknown;
  websiteUrl?: unknown;
  message?: unknown;
  faxNumber?: unknown;
};

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function validWebsite(value: string) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: ApplicationBody;

  try {
    body = (await request.json()) as ApplicationBody;
  } catch {
    return NextResponse.json({ error: "Invalid application." }, { status: 400 });
  }

  // Honeypot: silently accept bot submissions without storing them.
  if (cleanText(body.faxNumber, 100)) {
    return NextResponse.json({ success: true });
  }

  const companyName = cleanText(body.companyName, 120);
  const contactName = cleanText(body.contactName, 120);
  const contactEmail = cleanText(body.contactEmail, 254).toLowerCase();
  const websiteUrl = cleanText(body.websiteUrl, 500);
  const message = cleanText(body.message, 2000);

  if (companyName.length < 2 || contactName.length < 2) {
    return NextResponse.json(
      { error: "Please enter your company and contact name." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return NextResponse.json(
      { error: "Please enter a valid contact email." },
      { status: 400 }
    );
  }

  if (!validWebsite(websiteUrl)) {
    return NextResponse.json(
      { error: "Please enter a valid website URL beginning with http:// or https://." },
      { status: 400 }
    );
  }

  try {
    const { error } = await supabaseAdmin.from("sponsor_applications").insert({
      company_name: companyName,
      contact_name: contactName,
      contact_email: contactEmail,
      website_url: websiteUrl || null,
      message: message || null,
    });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: "Thanks — your sponsorship application has been received.",
    });
  } catch (error) {
    console.error("Sponsor application error:", error);
    return NextResponse.json(
      { error: "Applications are not available yet. Please try again later." },
      { status: 503 }
    );
  }
}
