// app/automations/page.tsx
import Link from "next/link";
import KevinPageContext from "../components/kevin/KevinPageContext";

export default function AutomationsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <KevinPageContext page="unknown" />

      <h1 className="text-3xl font-bold mb-2">Automations</h1>
      <p className="text-gray-600 mb-6">
        Run your Shopify, TikTok, and Depop automations from here.
      </p>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="border rounded-lg p-5 bg-white shadow-sm">
          <h2 className="text-lg font-semibold">Import Products</h2>
          <p className="text-sm text-gray-500 mb-4">
            Pull products from Shopify into DropshipAuto.
          </p>

          <form action="/api/automations/import-products" method="POST">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm rounded">
              Run Import
            </button>
          </form>
        </div>

        <div className="border rounded-lg p-5 bg-white shadow-sm">
          <h2 className="text-lg font-semibold">Price Sync</h2>
          <p className="text-sm text-gray-500 mb-4">
            Sync updated product prices back into Shopify.
          </p>

          <form action="/api/automations/price-sync" method="POST">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm rounded">
              Run Price Sync
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8">
        <Link href="/automations/logs" className="text-blue-600 underline text-sm">
          View Automation Logs →
        </Link>
      </div>
    </div>
  );
}
