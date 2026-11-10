import { NextResponse } from "next/server";
import { logEvent } from "../../lib/logEvent";

export const GET = async () => {
  await logEvent("test-user-id", "log_test", { msg: "testing logs" });

  return NextResponse.json({ success: true });
};
