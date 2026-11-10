// app/components/kevin/KevinPageContext.tsx
"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import type {
  KevinPage,
  KevinProductContext,
  KevinPageContextPayload,
} from "../../lib/kevin/types";

type Props = {
  // ✅ optional now (auto-detect if not provided)
  page?: KevinPage;
  product?: KevinProductContext | null;
};

function guessPageFromPath(pathname: string): KevinPage {
  // Normalize
  const path = (pathname || "/").toLowerCase();

  // ✅ add/adjust these mappings to match your app's pages
  if (path === "/") return "home" as KevinPage;
  if (path.startsWith("/dashboard")) return "dashboard" as KevinPage;
  if (path.startsWith("/products/")) return "product_detail" as KevinPage;
  if (path.startsWith("/products")) return "products" as KevinPage;
  if (path.startsWith("/orders")) return "orders" as KevinPage;
  if (path.startsWith("/automations/logs")) return "automation_logs" as KevinPage;
  if (path.startsWith("/automations")) return "automations" as KevinPage;

  // fallback — still not "unknown"
  return "global" as KevinPage;
}

export default function KevinPageContext({ page, product = null }: Props) {
  const pathname = usePathname();

  const resolvedPage: KevinPage = useMemo(() => {
    // If caller provides page, trust it.
    if (page) return page;
    return guessPageFromPath(pathname || "/");
  }, [page, pathname]);

  // memoize payload so effect doesn’t fire from new object identity every render
  const detail: KevinPageContextPayload = useMemo(() => {
    return { page: resolvedPage, product };
  }, [resolvedPage, product]);

  useEffect(() => {
    // Debug (optional)
    console.log("✅ KevinPageContext fired", detail);

    window.dispatchEvent(
      new CustomEvent<KevinPageContextPayload>("kevin:page_context", { detail })
    );
  }, [detail]);

  return null;
}
