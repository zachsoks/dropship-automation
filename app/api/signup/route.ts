// app/api/signup/route.ts
import { NextResponse } from "next/server";
import { getDb } from "../../lib/mongodb";
import { hashPassword } from "../../lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // ⬇️ Use new Mongo helper (no clientPromise)
    const db = await getDb();
    const users = db.collection("users");

    const existing = await users.findOne<{ email: string }>({ email });

    if (existing) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 400 }
      );
    }

    const hashed = await hashPassword(password);

    await users.insertOne({
      email,
      password: hashed,
      subscription: "free",      // new field
      createdAt: new Date(),     // new field
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
