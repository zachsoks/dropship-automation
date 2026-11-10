// lib/logEvent.ts
import { getDb } from "./mongodb";

export async function logEvent(
  userId: string,
  event: string,
  metadata: Record<string, any> = {}
) {
  const db = await getDb();

  await db.collection("logs").insertOne({
    userId,
    event,
    metadata,
    timestamp: new Date(),
  });
}
