// app/lib/auth.ts
"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { getDb } from "./mongodb";
import { ObjectId } from "mongodb";

// Shared user type for MongoDB
export type DbUser = {
  _id: ObjectId;
  email: string;
  password: string;
  createdAt?: Date;
  subscription?: string; // optional
};

// ---------- PASSWORD HELPERS ----------

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  const hash = await bcrypt.hash(password, saltRounds);
  return hash;
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ---------- SESSION / AUTH HELPER ----------

export async function getUserFromSession(): Promise<DbUser | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("session")?.value;

  if (!sessionToken) {
    return null;
  }

  // ⬇️ Use new Mongo helper (no clientPromise)
  const db = await getDb();
  const sessionsCollection = db.collection<{
    userId: string;
    token: string;
    createdAt: Date;
    expiresAt?: Date;
  }>("sessions");

  const usersCollection = db.collection<DbUser>("users");

  const session = await sessionsCollection.findOne({ token: sessionToken });

  if (!session || !session.userId) {
    return null;
  }

  // userId is stored as a string in sessions; convert back to ObjectId
  const user = await usersCollection.findOne({
    _id: new ObjectId(session.userId),
  });

  if (!user) {
    return null;
  }

  return user;
}
