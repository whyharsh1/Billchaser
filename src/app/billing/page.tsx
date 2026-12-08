"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function BillingPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/sponsors");
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
      Redirecting to sponsorship information...
    </main>
  );
}
