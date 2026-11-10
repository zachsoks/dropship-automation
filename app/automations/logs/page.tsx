// app/automations/logs/page.tsx
import Link from "next/link";
import { getDb } from "../../lib/mongodb";
import KevinPageContext from "../../components/kevin/KevinPageContext";

type AutomationLog = {
  _id: any;
  automation: string;
  status: "success" | "error" | string;
  updatedCount?: number;
  ranAt?: string | Date;
  errorMessage?: string;
};

export default async function AutomationLogsPage() {
  const db = await getDb();

  const logs = (await db
    .collection("automation_logs")
    .find({})
    .sort({ ranAt: -1 })
    .limit(50)
    .toArray()) as AutomationLog[];

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <KevinPageContext page="unknown" />

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Automation logs</h1>

        <Link href="/products" className="text-sm text-blue-600 hover:underline">
          ← Back to products
        </Link>
      </div>

      {logs.length === 0 ? (
        <p className="text-sm text-gray-500">
          No automation runs logged yet. Try running the price sync.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Time</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Automation</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Updated</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Error</th>
              </tr>
            </thead>

            <tbody>
              {logs.map((log) => {
                const ranAt = log.ranAt
                  ? new Date(log.ranAt).toLocaleString("en-US", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })
                  : "—";

                const statusColor =
                  log.status === "success"
                    ? "text-green-600"
                    : log.status === "error"
                    ? "text-red-600"
                    : "text-gray-700";

                return (
                  <tr key={log._id.toString()} className="border-t border-gray-100">
                    <td className="px-4 py-2 whitespace-nowrap text-gray-700">{ranAt}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-gray-700">{log.automation}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className={statusColor}>{log.status}</span>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-gray-700">
                      {typeof log.updatedCount === "number" ? log.updatedCount : "—"}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-500 max-w-xs truncate">
                      {log.status === "error" ? log.errorMessage || "Error" : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
