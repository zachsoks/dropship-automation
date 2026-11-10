// app/settings/page.tsx
import Link from "next/link";
import { getUserFromSession } from "../lib/auth";
import { logEvent } from "../lib/logEvent";
import KevinPageContext from "../components/kevin/KevinPageContext";

const SHOPIFY_DEV_STORE =
  process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN ?? "dropship-auto-dev.myshopify.com";

export default async function SettingsPage() {
  const user = await getUserFromSession();

  if (!user) {
    return <div>You are not logged in.</div>;
  }

  await logEvent(user._id.toString(), "settings_visit", {
    email: user.email,
  });

  const shopParam = encodeURIComponent(SHOPIFY_DEV_STORE);
  const installUrl = `/api/shopify/start?shop=${shopParam}`;

  return (
    <div className="p-6 space-y-8">
      <KevinPageContext page="settings" />

      <section>
        <h1 className="text-2xl font-bold mb-2">Settings – Store Connections</h1>
        <p className="text-sm text-gray-600 mb-6">
          Connect your store to start pulling orders into your dashboard. You can add
          Shopify, TikTok Shop, Etsy, or other platforms later.
        </p>

        <div className="border rounded-lg p-4 mb-4">
          <h2 className="font-semibold mb-1">Connect Shopify Store</h2>
          <p className="text-sm text-gray-600 mb-3">
            Connect your Shopify shop so we can sync orders automatically.
          </p>

          <Link
            href={installUrl}
            className="inline-block bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
          >
            Connect Shopify
          </Link>

          <p className="mt-2 text-[11px] text-gray-500">
            Using dev store: <code>{SHOPIFY_DEV_STORE}</code>
          </p>
        </div>

        <div className="border rounded-lg p-4 mb-4">
          <h2 className="font-semibold mb-1">Connect TikTok Shop</h2>
          <p className="text-sm text-gray-600 mb-3">
            Coming soon — TikTok Shop API integration.
          </p>
          <button
            className="bg-gray-200 text-gray-500 px-4 py-2 rounded cursor-not-allowed"
            disabled
          >
            Coming Soon
          </button>
        </div>
      </section>

      <section className="border rounded-lg p-4">
        <h2 className="font-semibold mb-3">Account Settings</h2>
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-semibold">Email:</span> {user.email}
          </p>
          <p>
            <span className="font-semibold">Subscription:</span> {user.subscription ?? "free"}
          </p>
          {user.createdAt && (
            <p>
              <span className="font-semibold">Account created:</span>{" "}
              {new Date(user.createdAt).toLocaleString()}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
