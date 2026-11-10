"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    async function doLogout() {
      try {
        await fetch("/api/logout", { method: "POST" });
      } catch (err) {
        console.error("Logout error:", err);
      }
      router.push("/login");
    }

    doLogout();
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-black">
      <p className="text-sm text-gray-300">Logging you out...</p>
    </main>
  );
}
