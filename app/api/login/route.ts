// app/api/login/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { getDb } from "../../lib/mongodb";
import { logEvent } from "../../lib/logEvent";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // ⬇️ Get MongoDB instance (REPLACES clientPromise)
    const db = await getDb();
    const users = db.collection("users");

    const user = await users.findOne<{ 
      _id: any; 
      email: string; 
      password: string; 
    }>({ email });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 400 }
      );
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 400 }
      );
    }

    // Create session token
    const token = crypto.randomUUID();

    await db.collection("sessions").insertOne({
      userId: user._id.toString(),
      token,
      createdAt: new Date(),
    });

    const res = NextResponse.json({ success: true });

    // ⬇️ Set HTTP-only cookie
    res.cookies.set("session", token, {
      httpOnly: true,
      path: "/",
    });

    await logEvent(user._id.toString(), "login", {
      email: user.email,
    });

    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
