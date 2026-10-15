"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-renders the server components on this page every `every` ms while the tab
// is visible. Public pages poll instead of subscribing (see specs/redesign/README.md rule 3).
export function AutoRefresh({ every = 30_000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) router.refresh();
    }, every);
    return () => window.clearInterval(id);
  }, [router, every]);
  return null;
}
