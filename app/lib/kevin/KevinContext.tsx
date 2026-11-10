// app/lib/kevin/KevinContext.tsx
"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { KevinPage, KevinProductContext, KevinPageContextPayload } from "./types";

type KevinContextValue = {
  page: KevinPage;
  product: KevinProductContext | null;
  setContext: (next: { page?: KevinPage; product?: KevinProductContext | null }) => void;
};

const KevinContext = createContext<KevinContextValue | null>(null);

export function KevinProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<KevinPage>("unknown");
  const [product, setProduct] = useState<KevinProductContext | null>(null);

  const setContext: KevinContextValue["setContext"] = (next) => {
    if (typeof next.page !== "undefined") setPage(next.page);
    if (typeof next.product !== "undefined") setProduct(next.product);
  };

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<KevinPageContextPayload>;
      console.log("✅ KevinContext received", ce.detail);

      setPage(ce.detail.page ?? "unknown");
      setProduct(ce.detail.product ?? null);
    };

    window.addEventListener("kevin:page_context", handler);
    return () => window.removeEventListener("kevin:page_context", handler);
  }, []);

  return (
    <KevinContext.Provider value={{ page, product, setContext }}>
      {children}
    </KevinContext.Provider>
  );
}

export function useKevinContext() {
  const ctx = useContext(KevinContext);
  if (!ctx) throw new Error("useKevinContext must be used inside <KevinProvider />");
  return ctx;
}
