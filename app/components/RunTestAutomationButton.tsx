"use client";

export default function RunTestAutomationButton() {
  async function handleClick() {
    try {
      const res = await fetch("/api/run-test-automation", {
        method: "POST",
      });

      if (!res.ok) {
        throw new Error("Request failed");
      }

      alert("Automation run complete! Check your logs.");
    } catch (err) {
      console.error("Failed to run automation:", err);
      alert("Failed to run automation.");
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="border rounded-lg p-4 text-left text-sm hover:bg-gray-50 transition"
    >
      <div className="font-semibold mb-1">Run test automation</div>
      <p className="text-gray-500">
        Trigger a dummy automation run to validate the pipeline.
      </p>
    </button>
  );
}
