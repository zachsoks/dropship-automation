// app/dashboard/page.tsx
import Link from "next/link";
import { getDb } from "../lib/mongodb";
import KevinDock from "../components/KevinDock";
import KevinPageContext from "../components/kevin/KevinPageContext";

type AutomationLog = {
  type: string;
  createdAt?: Date | string;
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const db = await getDb();

  const productsCount = await db.collection("products").countDocuments();
  const ordersCount = await db.collection("orders").countDocuments();

  const lastImport = (
    await db
      .collection("automationLogs")
      .find<AutomationLog>({ type: "IMPORT_PRODUCTS" })
      .sort({ createdAt: -1 })
      .limit(1)
      .toArray()
  )[0];

  const lastAutomation = (
    await db
      .collection("automationLogs")
      .find<AutomationLog>({})
      .sort({ createdAt: -1 })
      .limit(1)
      .toArray()
  )[0];

  const formatDate = (value?: Date | string) => {
    if (!value) return "Never";
    const date = typeof value === "string" ? new Date(value) : value;
    if (Number.isNaN(date.getTime())) return "Invalid Date";
    return date.toLocaleString();
  };

  return (
    <>
      <KevinPageContext page="dashboard" />

      <div className="max-w-5xl mx-auto py-10 px-4">
        <h1 className="text-4xl font-bold mb-3">DropshipAuto Dashboard</h1>
        <p className="text-sm text-gray-400 mb-10">
          Quick snapshot of your demo store: catalog, orders, and automation activity.
        </p>

        <div className="grid gap-4 md:grid-cols-3 mb-10">
          <div className="rounded-lg border p-4 bg-black/20">
            <p className="text-xs uppercase text-gray-400">Products in catalog</p>
            <p className="text-3xl font-semibold mt-2">{productsCount}</p>
            <p className="text-xs text-gray-500 mt-1">
              Imported from your Shopify dev store.
            </p>
          </div>

          <div className="rounded-lg border p-4 bg-black/20">
            <p className="text-xs uppercase text-gray-400">Demo orders</p>
            <p className="text-3xl font-semibold mt-2">{ordersCount}</p>
            <p className="text-xs text-gray-500 mt-1">
              0 still waiting for auto-fulfillment.
            </p>
          </div>

          <div className="rounded-lg border p-4 bg-black/20">
            <p className="text-xs uppercase text-gray-400">Last automation run</p>
            <p className="mt-2 text-sm font-semibold">
              {lastAutomation
                ? `${lastAutomation.type} – ${formatDate(lastAutomation.createdAt)}`
                : "No automations run yet"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Full history available in{" "}
              <Link href="/automations/logs" className="underline text-blue-300">
                Automation logs
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="rounded-lg border p-6 bg-black/20 mb-10">
          <h2 className="text-lg font-semibold mb-3">How to demo DropshipAuto in 60s</h2>
          <ol className="list-decimal list-inside text-sm text-gray-300 space-y-1">
            <li>
              Go to <code>/products</code> and hit Import products to pull items from your Shopify dev store.
            </li>
            <li>Trigger Run price sync to show prices updating in place.</li>
            <li>
              Visit <code>/orders</code> and run auto-fulfillment on demo orders.
            </li>
            <li>
              Open <code>/automations/logs</code> to show the behind-the-scenes automation trail.
            </li>
          </ol>
        </div>
      </div>

      <KevinDock />
    </>
  );
}
