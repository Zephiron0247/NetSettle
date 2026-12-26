"use client";

import { useEffect, useState } from "react";

type Item = { hash: string; count: number; verified: boolean };

export default function HistoryPanel() {
  const [items, setItems] = useState<Item[]>([]);

  // Load the history once, when this panel appears.
  useEffect(() => {
    fetch("/api/history").then((r) => r.json()).then(setItems).catch(console.error);
  }, []);

  return (
    <section>
      <h2 className="text-xl font-semibold">History</h2>
      {items.map((item) => (
        <p key={item.hash} className="py-1">
          {item.count} bills: {item.verified ? "✅ Verified" : "⚠️ No match"}{" "}
          <a className="underline" href={`https://stellar.expert/explorer/testnet/tx/${item.hash}`} target="_blank">proof</a>
        </p>
      ))}
    </section>
  );
}