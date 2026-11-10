// app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

// ✅ Kevin global shell
import { KevinProvider } from "./lib/kevin/KevinContext";
import KevinShell from "./components/kevin/KevinShell";

export const metadata: Metadata = {
  title: "DropshipAuto",
  description: "Dropship automation dev build",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-gray-900">
        <KevinProvider>
          {/* Dev environment banner */}
          <div className="w-full bg-yellow-50 border-b text-[11px] text-center py-1">
            <span className="font-semibold">DEV BUILD</span> — dummy Shopify
            keys, fake store domain. No real stores are being connected yet.
          </div>

          {/* Top nav */}
          <header className="w-full bg-white border-b">
            <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3 text-sm">
              {/* Brand */}
              <Link href="/" className="font-semibold tracking-tight">
                <span className="text-gray-900">Dropship</span>
                <span className="text-blue-600">Auto</span>
              </Link>

              {/* Main navigation */}
              <nav className="flex items-center gap-4">
                <Link href="/" className="hover:text-blue-600">
                  Home
                </Link>
                <Link href="/dashboard" className="hover:text-blue-600">
                  Dashboard
                </Link>
                <Link href="/products" className="hover:text-blue-600">
                  Products
                </Link>
                <Link href="/orders" className="hover:text-blue-600">
                  Orders
                </Link>
                <Link href="/automations" className="hover:text-blue-600">
                  Automations
                </Link>
                <Link href="/automations/logs" className="hover:text-blue-600">
                  Logs
                </Link>
                <Link href="/settings" className="hover:text-blue-600">
                  Settings
                </Link>
              </nav>

              {/* User section (placeholder / dev) */}
              <div className="flex items-center gap-2 text-xs">
                <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-semibold text-gray-700">
                  DA
                </div>
                <span className="uppercase tracking-wide text-gray-500">
                  Beta user
                </span>
                <Link
                  href="/logout"
                  className="text-red-500 hover:text-red-600 hover:underline"
                >
                  Logout
                </Link>
              </div>
            </div>
          </header>

          {/* Page content */}
          <div className="min-h-screen">{children}</div>

          {/* ✅ Kevin everywhere (mounted once) */}
          <KevinShell />
        </KevinProvider>
      </body>
    </html>
  );
}
