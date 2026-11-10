"use client";

export default function ImportProductsButton() {
  async function handleClick() {
    try {
      const res = await fetch("/api/automations/run-product-import", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "Request failed");
      }

      const importedCount = data.imported ?? 0;

      alert(`Product import complete. Imported ${importedCount} products.`);
    } catch (err) {
      console.error("Failed to import products:", err);
      alert("Failed to import products. Check server logs.");
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="border rounded-lg p-4 text-left text-sm hover:bg-gray-50 transition"
    >
      <div className="font-semibold mb-1">Import products</div>
      <p className="text-gray-500">
        Import products from your connected Shopify store into your database.
      </p>
    </button>
  );
}
