"use client";

import { useEffect, useState } from "react";
import { connect, sign } from "@/lib/wallet";

type Pending = { xdr: string; waiting: string[] } | null; // waiting settlement, if any

// "?t=" makes each request unique, so an old answer is never reused.
const latest = (): Promise<Pending> =>
  fetch(`/api/settle?t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json());

export default function SettlePanel({ onSettled }: { onSettled: () => void }) {
  const [pending, setPending] = useState<Pending>(null);
  const [message, setMessage] = useState("");
  const [hash, setHash] = useState(""); // proof of payment
  const [busy, setBusy] = useState(false); // stops double clicks

  useEffect(() => { latest().then(setPending).catch(console.error); }, []); // on page open

  async function start() {
    setHash("");
    const res = await fetch("/api/settle", { method: "POST" });
    setMessage(res.ok ? "" : (await res.json()).error);
    setPending(await latest());
  }

  async function signNow() {
    setBusy(true);
    try {
      setMessage("Connecting wallet...");
      const address = await connect(); // account selected in Varial
      const current = await latest(); // newest copy to sign
      if (!current) { setPending(null); setMessage("Nothing to sign."); return; }
      setMessage("Approve in your wallet...");
      const signedXdr = await sign(current.xdr, address);
      setMessage("Saving...");
      const res = await fetch("/api/settle", { method: "PUT", body: JSON.stringify({ signedXdr, address }) });
      const data = await res.json();
      if (data.error) { setMessage(data.error); setPending(await latest()); return; }

      setPending(data.pending); // name disappears right away
      setMessage(`✅ ${data.name} approved`);
      if (data.hash) { // everyone approved
        const mine = JSON.parse(sessionStorage.getItem("myHashes") ?? "[]"); // this tab's proofs
        sessionStorage.setItem("myHashes", JSON.stringify([...mine, data.hash]));
        setHash(data.hash);
        onSettled(); // refresh bills and history
      }
      await new Promise((done) => setTimeout(done, 2000)); // show the tick briefly
      setMessage("");
    } catch (e: any) {
      console.error(e);
      setMessage(`Failed: ${e?.message ?? "try again"}`);
    } finally {
      setBusy(false); // buttons work again
    }
  }

  const button = "bg-green-600 text-white rounded px-4 py-2 mr-2 disabled:opacity-50";

  return (
    <section className="border rounded p-4 space-y-2">
      <button className={button} onClick={start} disabled={busy}>Start settlement</button>
      {pending && (
        <>
          <button className={button} onClick={signNow} disabled={busy}>Approve and sign</button>
          <p>Waiting for: {pending.waiting.join(", ")}</p>
        </>
      )}
      {hash && <a className="underline" href={`https://stellar.expert/explorer/testnet/tx/${hash}`} target="_blank">Settled! View proof</a>}
      <p>{message}</p>
    </section>
  );
}