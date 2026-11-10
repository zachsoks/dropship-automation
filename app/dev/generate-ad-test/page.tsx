"use client";

import { useState } from "react";

const defaultBody = {
  product: {
    title: "Test Product",
    price: 19.99,
    channel: "tiktok",
    demandLevel: "HOT",
    createdAt: "2025-12-21",
  },
  prefs: {
    targetAudience: "college students",
    mainGoal: "sales",
    vibe: "confident and funny",
    platform: "tiktok",
  },
};

export default function GenerateAdTestPage() {
  const [body, setBody] = useState(JSON.stringify(defaultBody, null, 2));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>("");

  async function run() {
    setLoading(true);
    setResult("");

    try {
      const res = await fetch("/api/ai/generate-ad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      const text = await res.text();
      setResult(`STATUS: ${res.status}\n\n${text}`);
    } catch (e: any) {
      setResult(`CLIENT ERROR:\n${e?.message || String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: 24, maxWidth: 900 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>Generate Ad Test</h1>

      <p style={{ opacity: 0.8 }}>
        Edit JSON and click Run. This avoids terminal/curl issues entirely.
      </p>

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={18}
        style={{
          width: "100%",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
          fontSize: 13,
          padding: 12,
          borderRadius: 8,
          border: "1px solid #333",
          background: "#0b0b0b",
          color: "#fff",
        }}
      />

      <div style={{ marginTop: 12 }}>
        <button
          onClick={run}
          disabled={loading}
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            border: "1px solid #444",
            background: loading ? "#333" : "#111",
            color: "#fff",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Running..." : "Run /api/ai/generate-ad"}
        </button>
      </div>

      <pre
        style={{
          marginTop: 16,
          padding: 12,
          borderRadius: 8,
          background: "#0b0b0b",
          border: "1px solid #333",
          color: "#ddd",
          whiteSpace: "pre-wrap",
        }}
      >
        {result || "Output will show here..."}
      </pre>
    </div>
  );
}
