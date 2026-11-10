// app/components/KevinDockMount.tsx
"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import KevinDock from "./KevinDock";

function prettyPage(pathname: string) {
  if (!pathname) return "dashboard";
  if (pathname === "/") return "dashboard";
  return pathname; // you can make this prettier later
}

export default function KevinDockMount() {
  const pathname = usePathname();

  const pageLabel = useMemo(() => prettyPage(pathname || ""), [pathname]);

  useEffect(() => {
    // keep Kevin in sync with page changes
    window.dispatchEvent(
      new CustomEvent("kevin:page_context", {
        detail: { page: pageLabel, product: null },
      })
    );
  }, [pageLabel]);

  return <KevinDock page={pageLabel} />;
}
