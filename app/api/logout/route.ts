// app/api/logout/route.ts

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "../../lib/mongodb";
import { getUserFromSession } from "../../lib/auth";
import { logEvent } from "../../lib/logEvent";

async function handleLogout() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("session")?.value ?? null;

  // Use your shared DB helper
  const db = await getDb();

  // Try to get user tied to this session so we can log the event
  let user: any = null;
  try {
    user = await getUserFromSession();
  } catch (e) {
    console.error("Error getting user from session during logout:", e);
  }

  if (user) {
    await logEvent(user._id.toString(), "logout", {
      email: user.email,
    });
  }

  // Remove session from DB if we have a token
  if (sessionToken) {
    await db.collection("sessions").deleteOne({ token: sessionToken });
  }

  // Build response and clear cookie
  const res = NextResponse.json({ success: true });
  res.cookies.set("session", "", { path: "/", maxAge: 0 });

  return res;
}

// Support BOTH GET and POST so links and form submissions both work
export async function GET() {
  return handleLogout();
}

export async function POST() {
  return handleLogout();
}
