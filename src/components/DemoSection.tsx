"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Invoice, netPayments } from "@/lib/netting";

const SAMPLE_BILLS: Invoice[] = [
  { from: "Asha", to: "Bolt", cents: 10000 },
  { from: "Bolt", to: "Cedar", cents: 8000 },
  { from: "Cedar", to: "Asha", cents: 5000 },
  { from: "Cedar", to: "Delta", cents: 3000 },
  { from: "Delta", to: "Bolt", cents: 2000 },
];

const formatWhole = (cents: number) => {
  const value = cents / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
};

export default function DemoSection() {
  const [netted, setNetted] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const payments = useMemo(() => netPayments(SAMPLE_BILLS), []);
  const totalOwed = useMemo(
    () => SAMPLE_BILLS.reduce((sum, bill) => sum + bill.cents, 0),
    []
  );
  const totalMoved = useMemo(
    () => payments.reduce((sum, payment) => sum + payment.cents, 0),
    [payments]
  );

  // Replay the 1.6s lift/accent-border animation on every "Try the demo" click.
  useEffect(() => {
    function handlePulse() {
      const card = cardRef.current;
      if (!card) return;
      card.classList.remove("demo-pulse");
      void card.offsetWidth; // force reflow so the animation replays cleanly
      card.classList.add("demo-pulse");
    }

    function handleAnimationEnd() {
      cardRef.current?.classList.remove("demo-pulse");
    }

    const card = cardRef.current;
    window.addEventListener("netsettle:pulse-demo", handlePulse);
    card?.addEventListener("animationend", handleAnimationEnd);
    return () => {
      window.removeEventListener("netsettle:pulse-demo", handlePulse);
      card?.removeEventListener("animationend", handleAnimationEnd);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className="mx-auto w-full max-w-[640px] rounded-[8px] border border-border bg-bg p-6 sm:p-8"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-muted">
          {netted ? "After netting" : "Sample bills"}
        </p>
        <p className="text-sm text-muted">No wallet needed</p>
      </div>

      {/* The five sample rows fold smoothly into the netted result. */}
      <div className="demo-fold" data-open={String(!netted)} aria-hidden={netted}>
        <div className="demo-fold-inner">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4 font-medium">Owes</th>
                <th className="py-2 pr-4 font-medium">To</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_BILLS.map((bill) => (
                <tr
                  key={`${bill.from}-${bill.to}-${bill.cents}`}
                  className="border-b border-border last:border-b-0"
                >
                  <td className="py-2 pr-4 font-medium text-text">{bill.from}</td>
                  <td className="py-2 pr-4 text-text">{bill.to}</td>
                  <td className="py-2 text-right tabular-nums text-text">
                    {formatWhole(bill.cents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="demo-fold" data-open={String(netted)} aria-hidden={!netted}>
        <div className="demo-fold-inner">
          <div className="space-y-2">
            {payments.map((payment) => (
              <div
                key={`${payment.from}-${payment.to}`}
                className="flex items-center justify-between gap-4 rounded-[8px] border border-border bg-surface px-4 py-4"
              >
                <span className="font-medium text-text">
                  {payment.from} pays {payment.to}
                </span>
                <span className="font-semibold tabular-nums text-success">
                  {formatWhole(payment.cents)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm font-medium tabular-nums text-success">
            {formatWhole(totalOwed)} owed, {formatWhole(totalMoved)} actually moves
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {!netted ? (
          <button
            type="button"
            onClick={() => setNetted(true)}
            className="btn-filled cursor-pointer rounded-[8px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent"
          >
            Net these bills
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setNetted(false)}
            className="btn-outline cursor-pointer rounded-[8px] border border-border bg-bg px-4 py-2 text-sm font-medium text-text"
          >
            Reset
          </button>
        )}
        <span className="sr-only" aria-live="polite">
          {netted
            ? `${formatWhole(totalOwed)} owed, ${formatWhole(totalMoved)} actually moves.`
            : "Showing five sample bills."}
        </span>
      </div>
    </div>
  );
}
