import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI!;
const DB_NAME = "dropship-automation";

let cachedClient: MongoClient | null = null;

async function getDb() {
  if (!cachedClient) {
    cachedClient = await MongoClient.connect(MONGODB_URI);
  }
  return cachedClient.db(DB_NAME);
}

type LogEntry = {
  _id: any;
  event?: string;
  userId?: string;
  shop?: string;
  createdAt?: string | Date;
  metadata?: any;
};

async function getLatestLogs(limit = 50): Promise<LogEntry[]> {
  const db = await getDb();
  const logs = (await db
    .collection("logs")
    .find({})
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .toArray()) as LogEntry[];
  return logs;
}

export default async function LogsPage() {
  const logs = await getLatestLogs();

  return (
    <main className="w-full max-w-5xl mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold mb-2">Logs</h1>
        <p className="text-sm text-gray-500">
          Recent events for your DropshipAuto dev environment.
        </p>
      </header>

      {logs.length === 0 ? (
        <p className="text-sm text-gray-500">
          No logs found yet. Once you run installs or automations, entries will
          show up here.
        </p>
      ) : (
        <div className="border rounded-lg overflow-hidden bg-white/60">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr className="text-left">
                <th className="px-4 py-2">Time</th>
                <th className="px-4 py-2">Event</th>
                <th className="px-4 py-2">Shop / User</th>
                <th className="px-4 py-2">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const created =
                  log.createdAt instanceof Date
                    ? log.createdAt
                    : log.createdAt
                    ? new Date(log.createdAt)
                    : null;

                const timeString = created
                  ? created.toLocaleString()
                  : "—";

                const detailSnippet =
                  log.metadata && typeof log.metadata === "object"
                    ? JSON.stringify(log.metadata).slice(0, 80) + "..."
                    : "";

                return (
                  <tr key={String(log._id)} className="border-t">
                    <td className="px-4 py-2 align-top">{timeString}</td>
                    <td className="px-4 py-2 align-top">
                      {log.event || "—"}
                    </td>
                    <td className="px-4 py-2 align-top">
                      {log.shop || log.userId || "—"}
                    </td>
                    <td className="px-4 py-2 align-top text-gray-600">
                      {detailSnippet || "—"}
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
