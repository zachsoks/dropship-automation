// app/orders/page.tsx
import { getDb } from "../lib/mongodb";
import OrdersTable from "./OrdersTable";
import KevinPageContext from "../components/kevin/KevinPageContext";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OrdersPage() {
  const db = await getDb();

  const rawOrders = await db
    .collection("orders")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  const orders = rawOrders.map((o: any) => ({
    _id: o._id.toString(),
    orderNumber: o.orderNumber,
    channel: o.channel,
    customerName: o.customerName,
    productTitle: o.productTitle,
    status: o.status,
    trackingNumber: o.trackingNumber ?? null,
    createdAt: o.createdAt ? new Date(o.createdAt).toISOString() : null,
    fulfilledAt: o.fulfilledAt ? new Date(o.fulfilledAt).toISOString() : null,
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <KevinPageContext page="orders" />

      <h1 className="text-3xl font-bold mb-2">Orders</h1>
      <p className="text-sm text-gray-500 mb-6">
        This is where we simulate auto-fulfillment from Shopify, TikTok, and Depop.
      </p>

      <div className="flex gap-3 mb-6">
        <form action="/api/orders/seed-demo" method="POST">
          <button type="submit" className="px-4 py-2 text-sm rounded bg-blue-600 text-white">
            Seed Demo Orders
          </button>
        </form>

        <form action="/api/orders/auto-fulfill" method="POST">
          <button type="submit" className="px-4 py-2 text-sm rounded bg-slate-800 text-white">
            Run Auto-Fulfillment
          </button>
        </form>
      </div>

      <OrdersTable initialOrders={orders} />
    </div>
  );
}
