// app/lib/mongodb.ts
import { MongoClient, Db } from "mongodb";

// Tell TS this env var MUST exist
const uri = process.env.MONGODB_URI!;

if (!uri) {
  throw new Error("Please define the MONGODB_URI environment variable");
}

let client: MongoClient | null = null;
let db: Db | null = null;

export async function getDb(): Promise<Db> {
  if (db) return db;

  if (!client) {
    client = new MongoClient(uri, {
      maxPoolSize: 10,
    });
  }

  if (!db) {
    await client.connect();
    db = client.db(); // uses the DB from the URI
  }

  return db;
}
