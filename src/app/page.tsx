"use client"; // runs in the browser, because it reacts to typing and clicks

import { FormEvent, useState } from "react";
import { Invoice, netPayments } from "@/lib/netting"; // our brain from last step

// Example bills, so the page is never empty.
const SAMPLE: Invoice[] = [
  { from: "Asha", to: "Bolt", cents: 10000 },
  { from: "Bolt", to: "Cedar", cents: 8000 },
  { from: "Cedar", to: "Asha", cents: 5000 },
  { from: "Cedar", to: "Delta", cents: 3000 },
  { from: "Delta", to: "Bolt", cents: 2000 },
];

// Turns 4000 cents into "40.00".
const money = (cents: number) => (cents / 100).toFixed(2);

export default function Home() {
  // "state" = data the page remembers. When it changes, the screen redraws.
  const [invoices, setInvoices] = useState<Invoice[]>(SAMPLE);
  const [from, setFrom] = useState(""); // who owes
  const [to, setTo] = useState(""); // who is owed
  const [amount, setAmount] = useState(""); // how much
  const [error, setError] = useState("");

  // Recalculated on every redraw, so it is always up to date.
  const payments = netPayments(invoices);
  const billed = invoices.reduce((sum, i) => sum + i.cents, 0); // total of all bills
  const moved = payments.reduce((sum, p) => sum + p.cents, 0); // total actually paid
  const saved = billed ? Math.round((1 - moved / billed) * 100) : 0; // percent saved

  function addInvoice(event: FormEvent) {
    event.preventDefault(); // stop the page from reloading
    const cents = Math.round(Number(amount) * 100);
    const debtor = from.trim();
    const creditor = to.trim();

    // Reject empty names, paying yourself, and zero or invalid amounts.
    if (!debtor || !creditor || debtor === creditor || !(cents > 0)) {
      setError("Enter two different names and an amount above 0.");
      return;
    }

    setInvoices([...invoices, { from: debtor, to: creditor, cents }]); // old bills + new one
    setFrom("");
    setTo("");
    setAmount("");
    setError("");
  }

  const input = "border rounded p-2 w-full bg-transparent"; // shared input style

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">NetSettle</h1>

      {/* Form to add a bill */}
      <form onSubmit={addInvoice} className="flex flex-col sm:flex-row gap-2">
        <input className={input} placeholder="Who owes" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className={input} placeholder="Owes to" value={to} onChange={(e) => setTo(e.target.value)} />
        <input className={input} placeholder="Amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button className="bg-blue-600 text-white rounded px-4 py-2">Add</button>
      </form>
      {error && <p className="text-red-500">{error}</p>}

      <section>
        <h2 className="text-xl font-semibold">Bills ({money(billed)})</h2>
        {invoices.map((bill, index) => (
          <div key={index} className="flex justify-between border-b py-2">
            <span>{bill.from} owes {bill.to}: {money(bill.cents)}</span>
            {/* Keep every bill except the clicked one */}
            <button className="text-red-500" onClick={() => setInvoices(invoices.filter((_, i) => i !== index))}>
              Remove
            </button>
          </div>
        ))}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Payments needed ({money(moved)})</h2>
        {payments.map((pay) => (
          <p key={pay.from + pay.to} className="py-1">{pay.from} pays {pay.to}: {money(pay.cents)}</p>
        ))}
        <p className="mt-3 text-green-500 font-bold">{saved}% less money moved</p>
      </section>
    </main>
  );
}