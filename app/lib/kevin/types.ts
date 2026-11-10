// app/lib/kevin/types.ts

export type KevinPage =
  | "unknown"
  | "home"
  | "dashboard"
  | "products"
  | "product_detail"
  | "orders"
  | "automations"
  | "settings"; // ✅ ADD THIS

export type KevinProductContext = {
  id: string;
  title: string;
  description?: string;
  price?: number;
  channel?: string;
  demandLevel?: "HOT" | "WARM" | "COLD";
};

export type KevinPageContextPayload = {
  page: KevinPage;
  product?: KevinProductContext | null;
};

export type KevinMessageType = "intro" | "user" | "kevin" | "system";

export type KevinMessage = {
  id: string;
  type: KevinMessageType;
  text: string;
  ts: number;
};
