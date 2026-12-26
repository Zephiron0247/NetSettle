"use client";

import { FormEvent, useEffect, useState } from "react";
import WalletPanel from "@/components/WalletPanel";
import { Invoice, netPayments } from "@/lib/netting";
import SettlePanel from "@/components/SettlePanel";
import HistoryPanel from "@/components/HistoryPanel";

type Bill = Invoice & { id: number }; // a bill plus its database number

const money = (cents: number) => (cents / 100).toFixed(2); // 4000 -> "40.00"

// Ask our server for the unpaid bills.
async function fetchBills(): Promise<Bill[]> {
  const res = await fetch("/api/bills");
  if (!res.ok) throw new Error("Could not load bills");
  return res.json();
}

export default function Home() {
  const [invoices, setInvoices] = useState<Bill[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  // Load bills once, when the page opens.
  useEffect(() => {
    fetchBills().then(setInvoices).catch(() => setError("Could not load bills."));
  }, []);

  const payments = netPayments(invoices); // the netting result
  const billed = invoices.reduce((sum, i) => sum + i.cents, 0); // total billed
  const moved = payments.reduce((sum, p) => sum + p.cents, 0); // total to pay
  const saved = billed ? Math.round((1 - moved / billed) * 100) : 0; // percent saved

  async function addInvoice(event: FormEvent) {
    event.preventDefault(); // no page reload
    const cents = Math.round(Number(amount) * 100);
    const res = await fetch("/api/bills", { method: "POST", body: JSON.stringify({ from, to, cents }) });
    if (!res.ok) return setError("Enter two different names and an amount above 0.");

    setFrom("");
    setTo("");
    setAmount("");
    setError("");
    setInvoices(await fetchBills()); // refresh the list
  }

  async function removeBill(id: number) {
    await fetch(`/api/bills?id=${id}`, { method: "DELETE" });
    setInvoices(await fetchBills());
  }

  const input = "border rounded p-2 w-full bg-transparent";

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">NetSettle</h1>
      <WalletPanel />

      <form onSubmit={addInvoice} className="flex flex-col sm:flex-row gap-2">
        <input className={input} placeholder="Who owes" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className={input} placeholder="Owes to" value={to} onChange={(e) => setTo(e.target.value)} />
        <input className={input} placeholder="Amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button className="bg-blue-600 text-white rounded px-4 py-2">Add</button>
      </form>
      {error && <p className="text-red-500">{error}</p>}

      <section>
        <h2 className="text-xl font-semibold">Bills ({money(billed)})</h2>
        {invoices.map((bill) => (
          <div key={bill.id} className="flex justify-between border-b py-2">
            <span>{bill.from} owes {bill.to}: {money(bill.cents)}</span>
            <button className="text-red-500" onClick={() => removeBill(bill.id)}>Remove</button>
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
      <SettlePanel onSettled={() => fetchBills().then(setInvoices)} />
      <HistoryPanel key={invoices.length} />
    </main>
  );
}