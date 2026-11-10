"use client";

import { useState } from "react";
import FulfillmentPanel from "../components/FulfillmentPanel";

type Order = {
  _id: string;
  orderNumber: string;
  channel: string;
  customerName: string;
  productTitle: string;
  status: string;
  trackingNumber: string | null;
  createdAt: string | null;
  fulfilledAt: string | null;
};

type Props = {
  initialOrders: Order[];
};

export default function OrdersTable({ initialOrders }: Props) {
  const [orders] = useState<Order[]>(initialOrders);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const pendingCount = orders.filter(
    (o) => o.status && o.status.toUpperCase() === "PENDING"
  ).length;

  return (
    <>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3 text-left">Order</th>
              <th className="px-4 py-3 text-left">Channel</th>
              <th className="px-4 py-3 text-left">Customer</th>
              <th className="px-4 py-3 text-left">Product</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Tracking</th>
              <th className="px-4 py-3 text-left">Created</th>
              <th className="px-4 py-3 text-left">Fulfilled</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  No orders yet. Use “Seed Demo Orders” to create some sample
                  orders.
                </td>
              </tr>
            )}

            {orders.map((order) => (
              <tr
                key={order._id}
                className="border-t hover:bg-slate-50 cursor-pointer"
                onClick={() => setSelectedOrder(order)}
              >
                <td className="px-4 py-3 text-xs font-mono text-blue-700 underline">
                  {order.orderNumber}
                </td>
                <td className="px-4 py-3 text-xs capitalize">
                  {order.channel}
                </td>
                <td className="px-4 py-3 text-xs">{order.customerName}</td>
                <td className="px-4 py-3 text-xs">{order.productTitle}</td>
                <td className="px-4 py-3 text-xs">
                  <span
                    className={
                      order.status === "FULFILLED"
                        ? "inline-flex rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700"
                        : "inline-flex rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold text-yellow-700"
                    }
                  >
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">
                  {order.trackingNumber ?? "—"}
                </td>
                <td className="px-4 py-3 text-xs">
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : "—"}
                </td>
                <td className="px-4 py-3 text-xs">
                  {order.fulfilledAt
                    ? new Date(order.fulfilledAt).toLocaleString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pendingCount > 0 && (
        <p className="mt-2 text-xs text-gray-500">
          {pendingCount} order(s) still pending. Run Auto-Fulfillment to process
          them.
        </p>
      )}

      {selectedOrder && (
        <FulfillmentPanel
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </>
  );
}
