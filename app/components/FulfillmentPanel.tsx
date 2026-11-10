"use client";

import { useEffect, useState } from "react";

type Order = {
  orderNumber: string;
  channel: string;
  customerName: string;
  productTitle: string;
  status: string;
  trackingNumber?: string | null;
  createdAt?: string | null;
  fulfilledAt?: string | null;
};

type FulfillmentPanelProps = {
  order: Order;
  onClose: () => void;
};

// helper to format dates safely
function formatDate(value?: string | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

// build demo steps if the order doesn't have real steps
function buildDemoSteps(order: Order) {
  const base = order.createdAt ? new Date(order.createdAt) : new Date();
  const fulfilled = order.fulfilledAt ? new Date(order.fulfilledAt) : undefined;

  const plus = (mins: number) => {
    const d = new Date(base.getTime() + mins * 60 * 1000);
    return d;
  };

  const steps = [
    {
      title: "Order received in DropshipAuto",
      timestamp: formatDate(base.toISOString()),
    },
    {
      title: "Order sent to vendor (Shopify/TikTok/Depop mapped)",
      timestamp: formatDate(plus(1).toISOString()),
    },
    {
      title: "Vendor confirms & prepares shipment",
      timestamp: formatDate(plus(3).toISOString()),
    },
    {
      title: "Tracking number created & returned",
      timestamp: formatDate(plus(5).toISOString()),
    },
    {
      title: "Channel updated and customer notified",
      timestamp: fulfilled
        ? formatDate(fulfilled.toISOString())
        : formatDate(plus(7).toISOString()),
    },
  ];

  return steps;
}

export default function FulfillmentPanel({ order, onClose }: FulfillmentPanelProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // trigger slide-in after mount
    setVisible(true);
  }, []);

  function handleClose() {
    // play slide-out first, then actually unmount via onClose
    setVisible(false);
    setTimeout(() => {
      onClose();
    }, 200); // match duration-200 below
  }

  const steps = buildDemoSteps(order);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* backdrop */}
      <div
        className={`absolute inset-0 bg-black/30 transition-opacity duration-200 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        onClick={handleClose}
      />

      {/* panel */}
      <aside
        className={`relative h-full w-full max-w-md bg-white border-l shadow-xl transform transition-transform duration-200 ${
          visible ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div>
            <p className="text-[11px] uppercase text-gray-400 tracking-wide">
              Fulfillment workflow
            </p>
            <p className="text-sm font-semibold">
              {order.orderNumber}
            </p>
          </div>

          <button
            onClick={handleClose}
            className="text-xs text-gray-500 hover:text-gray-700"
          >
            Close
          </button>
        </div>

        <div className="p-4 space-y-6 overflow-y-auto h-full">
          {/* Order summary card */}
          <div className="border rounded-lg p-3 bg-slate-50">
            <p className="text-[11px] uppercase text-gray-400 mb-1">
              Order summary
            </p>
            <p className="text-sm font-semibold">{order.productTitle}</p>
            <p className="text-xs text-gray-600">{order.customerName}</p>
            <p className="mt-2 text-xs text-gray-500">
              Status:{" "}
              <span className="font-semibold text-green-600">
                {order.status}
              </span>
              {order.trackingNumber && (
                <>
                  {" — Tracking: "}
                  <span className="font-mono text-[11px]">
                    {order.trackingNumber}
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Steps */}
          <div>
            <p className="text-md font-semibold mb-3">Fulfillment steps</p>
            <ul className="space-y-3">
              {steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-green-500" />
                  <div>
                    <p className="text-sm font-medium">{step.title}</p>
                    {step.timestamp && (
                      <p className="text-xs text-gray-500">{step.timestamp}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
