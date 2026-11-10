// app/layout.tsx
import "./globals.css";
import KevinDock from "./components/KevinDock";

export const metadata = {
  title: "DropshipAuto",
  description: "DropshipAuto",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}

        {/* ✅ Kevin is GLOBAL (every page) */}
        <KevinDock />
      </body>
    </html>
  );
}
