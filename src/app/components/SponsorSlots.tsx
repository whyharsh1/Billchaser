"use client";

import { useEffect, useState } from "react";

type SponsorSlot = {
  slot_number: number;
  sponsor_name: string | null;
  tagline: string | null;
  website_url: string | null;
  logo_url: string | null;
  is_active: boolean;
};

const emptySlots: SponsorSlot[] = [1, 2, 3, 4, 5].map((slot_number) => ({
  slot_number,
  sponsor_name: null,
  tagline: null,
  website_url: null,
  logo_url: null,
  is_active: false,
}));

export default function SponsorSlots() {
  const [slots, setSlots] = useState<SponsorSlot[]>(emptySlots);

  useEffect(() => {
    let cancelled = false;

    async function loadSlots() {
      try {
        const response = await fetch("/api/sponsors", { cache: "no-store" });
        if (!response.ok) return;
        const result: { slots?: SponsorSlot[] } = await response.json();

        if (!cancelled && Array.isArray(result.slots)) {
          const byNumber = new Map(result.slots.map((slot) => [slot.slot_number, slot]));
          setSlots(emptySlots.map((slot) => byNumber.get(slot.slot_number) || slot));
        }
      } catch {
        // Keep the five empty placement cards visible if the API is unavailable.
      }
    }

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {slots.map((slot) => (
        <div key={slot.slot_number} className="rounded-2xl border border-violet-300/20 bg-[#181522] p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">
              Sponsor slot {slot.slot_number}
            </span>
            <span className={slot.is_active ? "rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-[10px] font-semibold text-violet-200" : "rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-semibold text-emerald-200"}>
              {slot.is_active && slot.sponsor_name ? "Featured sponsor" : "Available"}
            </span>
          </div>

          <div className="mt-7 flex h-16 items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/[0.025] p-3">
            {slot.is_active && slot.sponsor_name ? (
              <div className="flex items-center gap-3">
                {slot.logo_url ? (
                  // Sponsor logos are supplied by an administrator after approval.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={slot.logo_url} alt="" className="h-9 max-w-24 object-contain" />
                ) : null}
                <span className="font-semibold text-white">{slot.sponsor_name}</span>
              </div>
            ) : (
              <span className="text-sm text-white/35">Your brand could appear here</span>
            )}
          </div>

          <p className="mt-5 min-h-10 text-sm leading-6 text-white/45">
            {slot.is_active && slot.tagline
              ? slot.tagline
              : "A limited placement for products and services relevant to business owners."}
          </p>

          {slot.is_active && slot.website_url ? (
            <a href={slot.website_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-semibold text-violet-300 hover:text-white">
              Visit sponsor →
            </a>
          ) : null}
        </div>
      ))}
    </div>
  );
}
