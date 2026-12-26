"use client";

import { useEffect, useState } from "react";
import { AlertIcon, CheckIcon } from "@/components/StatusIcon";

type Item = { hash: string; count: number; verified: boolean };

export default function HistoryPanel({ groupId }: { groupId: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!groupId) return;
    // Proofs made in this tab. Closing the tab empties this.
    const mine: string[] = JSON.parse(sessionStorage.getItem("myHashes") ?? "[]");
    if (mine.length === 0) return;

    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setLoading(true);
        return fetch(`/api/history?g=${encodeURIComponent(groupId)}`);
      })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load history");
        return r.json();
      })
      .then((all: Item[]) => {
        if (cancelled) return;
        setItems(all.filter((i) => mine.includes(i.hash))); // show only mine
        setError("");
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setError("Could not load history. Try refreshing.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [groupId]);

  return (
    <section aria-labelledby="history-title" className="border-t border-border pt-8">
      <h3 id="history-title" className="text-lg font-semibold text-text">
        History
      </h3>
      <p className="mt-2 text-sm text-muted">
        Proofs from settlements completed in this browser tab.
      </p>

      <div aria-live="polite" className="mt-4">
        {loading ? (
          <p className="text-sm text-muted">Loading history...</p>
        ) : error ? (
          <p className="inline-flex items-center gap-2 text-sm text-error">
            <AlertIcon />
            <span>{error}</span>
          </p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted">
            No settlements from this tab yet. Proofs appear here after everyone
            approves a payment.
          </p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {items.map((item) => (
              <li
                key={item.hash}
                className="flex flex-wrap items-center justify-between gap-4 py-4 text-sm"
              >
                <div className="flex flex-wrap items-center gap-4">
                  <span className="tabular-nums text-text">
                    {item.count} {item.count === 1 ? "bill" : "bills"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 font-medium ${
                      item.verified ? "text-success" : "text-error"
                    }`}
                  >
                    {item.verified ? <CheckIcon /> : <AlertIcon />}
                    <span>{item.verified ? "Verified" : "No match"}</span>
                  </span>
                </div>
                <a
                  className="font-medium text-link underline underline-offset-4 transition-colors duration-150 hover:opacity-80"
                  href={`https://stellar.expert/explorer/testnet/tx/${item.hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View proof
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
