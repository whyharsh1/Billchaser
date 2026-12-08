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
        // Keep the five placements visible if the API is temporarily unavailable.
      }
    }

    void loadSlots();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {slots.map((slot) => {
        const hasSponsor = slot.is_active && Boolean(slot.sponsor_name);
        const content = (
          <>
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-violet-200/55">
              Sponsor {String(slot.slot_number).padStart(2, "0")}
            </span>
            <span className="mt-2 flex min-h-8 items-center justify-center gap-2 text-center">
              {hasSponsor ? (
                <>
                  {slot.logo_url ? (
                    // Sponsor logos are supplied by an administrator after approval.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={slot.logo_url} alt="" className="h-7 max-w-16 object-contain" />
                  ) : null}
                  <span className="line-clamp-2 text-sm font-semibold text-white">{slot.sponsor_name}</span>
                </>
              ) : (
                <span className="text-sm font-medium text-white/45">Your brand here</span>
              )}
            </span>
            {hasSponsor && slot.tagline ? (
              <span className="mt-1 line-clamp-1 text-[10px] text-violet-100/45">{slot.tagline}</span>
            ) : null}
          </>
        );

        const className = "flex min-h-[82px] flex-col items-center justify-center rounded-xl border border-violet-200/15 bg-white/[0.035] px-3 py-3 text-center transition hover:border-violet-200/35 hover:bg-white/[0.06]";

        return hasSponsor && slot.website_url ? (
          <a key={slot.slot_number} href={slot.website_url} target="_blank" rel="noopener noreferrer" className={className}>
            {content}
          </a>
        ) : (
          <div key={slot.slot_number} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
